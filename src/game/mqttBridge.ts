// Pure-browser MQTT v3.1.1 over WebSocket (WSS) serverless relay hub.
// Zero external dependencies; works identically on Vercel static builds, localhost, and standalone HTML.

const DEFAULT_MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function encodeRemainingLength(len: number): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  let x = len;
  do {
    let encoded = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) encoded |= 0x80;
    out.push(encoded);
  } while (x > 0);
  const buf = new Uint8Array(new ArrayBuffer(out.length));
  buf.set(out);
  return buf;
}

function encodeUtf8String(str: string): Uint8Array<ArrayBuffer> {
  const bytes = textEncoder.encode(str);
  const out = new Uint8Array(new ArrayBuffer(2 + bytes.length));
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function buildConnectPacket(mqttClientId: string, keepAliveSec = 25): Uint8Array<ArrayBuffer> {
  const protoName = encodeUtf8String('MQTT');
  const varHeader = concatBytes(
    protoName,
    new Uint8Array([4, 2, (keepAliveSec >> 8) & 0xff, keepAliveSec & 0xff]),
  );
  const payload = encodeUtf8String(mqttClientId);
  const remLen = encodeRemainingLength(varHeader.length + payload.length);
  return concatBytes(new Uint8Array([0x10]), remLen, varHeader, payload);
}

function buildSubscribePacket(packetId: number, topic: string): Uint8Array<ArrayBuffer> {
  const varHeader = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const payload = concatBytes(encodeUtf8String(topic), new Uint8Array([0]));
  const remLen = encodeRemainingLength(varHeader.length + payload.length);
  return concatBytes(new Uint8Array([0x82]), remLen, varHeader, payload);
}

function buildUnsubscribePacket(packetId: number, topic: string): Uint8Array<ArrayBuffer> {
  const varHeader = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const payload = encodeUtf8String(topic);
  const remLen = encodeRemainingLength(varHeader.length + payload.length);
  return concatBytes(new Uint8Array([0xa2]), remLen, varHeader, payload);
}

function buildPublishPacketBytes(topic: string, payload: Uint8Array): Uint8Array<ArrayBuffer> {
  const varHeader = encodeUtf8String(topic);
  const remLen = encodeRemainingLength(varHeader.length + payload.length);
  return concatBytes(new Uint8Array([0x30]), remLen, varHeader, payload);
}

const COMPRESS_MAGIC = 0x01;

async function encodeWirePayload(encodedJson: string): Promise<Uint8Array<ArrayBuffer>> {
  const raw = textEncoder.encode(encodedJson);
  const outRaw = new Uint8Array(new ArrayBuffer(raw.length));
  outRaw.set(raw);
  if (raw.length < 360 || typeof CompressionStream === 'undefined') {
    return outRaw;
  }
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    void writer.write(outRaw);
    void writer.close();
    const compressedBuf = await new Response(cs.readable).arrayBuffer();
    if (compressedBuf.byteLength + 1 < raw.length) {
      const packed = new Uint8Array(new ArrayBuffer(1 + compressedBuf.byteLength));
      packed[0] = COMPRESS_MAGIC;
      packed.set(new Uint8Array(compressedBuf), 1);
      return packed;
    }
  } catch {
    // fallback to uncompressed UTF-8 JSON
  }
  return outRaw;
}

async function decodeWirePayload(payload: Uint8Array): Promise<string> {
  if (payload.length > 1 && payload[0] === COMPRESS_MAGIC && typeof DecompressionStream !== 'undefined') {
    const body = new Uint8Array(new ArrayBuffer(payload.length - 1));
    body.set(payload.subarray(1));
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    void writer.write(body);
    void writer.close();
    const rawBuf = await new Response(ds.readable).arrayBuffer();
    return textDecoder.decode(rawBuf);
  }
  return textDecoder.decode(payload);
}

function buildPingReqPacket(): Uint8Array<ArrayBuffer> {
  return new Uint8Array([0xc0, 0x00]);
}

function buildDisconnectPacket(): Uint8Array<ArrayBuffer> {
  return new Uint8Array([0xe0, 0x00]);
}

export interface MqttEnvelope {
  s: string;
  id: string;
  d: unknown;
}

export type MqttTopicListener = (senderClientId: string, data: unknown, msgId: string) => void;

class BrokerConnection {
  readonly url: string;
  private ws: WebSocket | null = null;
  private connacked = false;
  private disposed = false;
  private retryMs = 1500;
  private retryTimer: number | null = null;
  private pingTimer: number | null = null;
  private rxBuf = new Uint8Array(0);
  private packetSeq = 1;
  private connectSentAt = 0;
  private pingSentAt = 0;
  connectRttMs = 9999;
  private getTopics: () => string[];
  private onEnvelope: (topic: string, env: MqttEnvelope) => void;
  private onStateChange: () => void;

  constructor(
    url: string,
    getTopics: () => string[],
    onEnvelope: (topic: string, env: MqttEnvelope) => void,
    onStateChange: () => void,
  ) {
    this.url = url;
    this.getTopics = getTopics;
    this.onEnvelope = onEnvelope;
    this.onStateChange = onStateChange;
    this.openSocket();
  }

  isReady(): boolean {
    return !this.disposed && this.connacked && this.ws?.readyState === WebSocket.OPEN;
  }

  wake() {
    if (this.disposed) return;
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
      if (this.retryTimer !== null) {
        window.clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
      this.retryMs = 1500;
      this.openSocket();
    }
  }

  subscribeTopic(topic: string) {
    if (!this.isReady() || !this.ws) return;
    try {
      this.ws.send(buildSubscribePacket(this.nextPacketId(), topic));
    } catch {
      // ignore send failure
    }
  }

  unsubscribeTopic(topic: string) {
    if (!this.isReady() || !this.ws) return;
    try {
      this.ws.send(buildUnsubscribePacket(this.nextPacketId(), topic));
    } catch {
      // ignore send failure
    }
  }

  publishBytes(topic: string, payloadBytes: Uint8Array): boolean {
    if (!this.isReady() || !this.ws) return false;
    try {
      this.ws.send(buildPublishPacketBytes(topic, payloadBytes));
      return true;
    } catch {
      return false;
    }
  }

  dispose() {
    this.disposed = true;
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    this.connacked = false;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(buildDisconnectPacket());
        }
        ws.close();
      } catch {
        // ignore close error
      }
    }
  }

  private nextPacketId(): number {
    this.packetSeq = (this.packetSeq % 65534) + 1;
    return this.packetSeq;
  }

  private openSocket() {
    if (this.disposed) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.scheduleReconnect();
      return;
    }

    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url, 'mqtt');
    } catch {
      this.scheduleReconnect();
      return;
    }

    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.connacked = false;
    this.rxBuf = new Uint8Array(0);

    const connectGuard = window.setTimeout(() => {
      if (this.ws === ws && !this.connacked) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    }, 5500);

    ws.onopen = () => {
      if (this.disposed || this.ws !== ws) return;
      const clientId = `ar_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      try {
        this.connectSentAt = performance.now();
        ws.send(buildConnectPacket(clientId, 25));
      } catch {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };

    ws.onmessage = evt => {
      if (this.disposed || this.ws !== ws) return;
      if (!(evt.data instanceof ArrayBuffer)) return;
      const chunk = new Uint8Array(evt.data);
      this.rxBuf = this.rxBuf.length === 0 ? chunk : concatBytes(this.rxBuf, chunk);
      this.drainPackets(connectGuard);
    };

    ws.onerror = () => {
      // handled in onclose
    };

    ws.onclose = () => {
      window.clearTimeout(connectGuard);
      if (this.ws !== ws) return;
      const wasReady = this.connacked;
      this.ws = null;
      this.connacked = false;
      if (this.pingTimer !== null) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (wasReady) {
        this.onStateChange();
      }
      if (!this.disposed) {
        this.scheduleReconnect();
      }
    };
  }

  private scheduleReconnect() {
    if (this.disposed || this.retryTimer !== null) return;
    const wait = this.retryMs;
    this.retryMs = Math.min(18000, Math.round(this.retryMs * 1.7));
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      this.openSocket();
    }, wait);
  }

  private drainPackets(connectGuard: number) {
    while (this.rxBuf.length >= 2) {
      let multiplier = 1;
      let remLen = 0;
      let idx = 1;
      let completeVarInt = false;

      while (idx < this.rxBuf.length && idx <= 4) {
        const byte = this.rxBuf[idx];
        remLen += (byte & 0x7f) * multiplier;
        idx += 1;
        if ((byte & 0x80) === 0) {
          completeVarInt = true;
          break;
        }
        multiplier *= 128;
      }

      if (!completeVarInt) return;
      const totalLen = idx + remLen;
      if (this.rxBuf.length < totalLen) return;

      const fixedHeader = this.rxBuf[0];
      const body = this.rxBuf.subarray(idx, totalLen);
      this.rxBuf = this.rxBuf.subarray(totalLen);

      const pktType = fixedHeader >> 4;
      if (pktType === 2) {
        // CONNACK
        window.clearTimeout(connectGuard);
        const returnCode = body.length >= 2 ? body[1] : 1;
        if (returnCode !== 0) {
          this.ws?.close();
          return;
        }
        this.connacked = true;
        this.connectRttMs = Math.max(1, Math.round(performance.now() - this.connectSentAt));
        this.retryMs = 1500;
        if (this.pingTimer !== null) window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(() => {
          if (this.isReady() && this.ws) {
            try {
              this.pingSentAt = performance.now();
              this.ws.send(buildPingReqPacket());
            } catch {
              // ignore
            }
          }
        }, 10000);
        for (const topic of this.getTopics()) {
          this.subscribeTopic(topic);
        }
        this.onStateChange();
      } else if (pktType === 3) {
        // PUBLISH
        this.handlePublish(fixedHeader, body);
      } else if (pktType === 13 && this.pingSentAt > 0) {
        // PINGRESP
        this.connectRttMs = Math.max(1, Math.round(performance.now() - this.pingSentAt));
        this.pingSentAt = 0;
      }
    }
  }

  private handlePublish(fixedHeader: number, body: Uint8Array) {
    if (body.length < 2) return;
    const topicLen = (body[0] << 8) | body[1];
    let offset = 2 + topicLen;
    if (offset > body.length) return;
    const topic = textDecoder.decode(body.subarray(2, offset));
    const qos = (fixedHeader >> 1) & 0x03;
    if (qos > 0) {
      offset += 2; // skip packet identifier
    }
    if (offset > body.length) return;
    const payloadBytes = new Uint8Array(new ArrayBuffer(body.length - offset));
    payloadBytes.set(body.subarray(offset));
    void decodeWirePayload(payloadBytes)
      .then(payloadStr => {
        if (this.disposed) return;
        const parsed = JSON.parse(payloadStr) as Partial<MqttEnvelope>;
        if (parsed && typeof parsed.s === 'string' && typeof parsed.id === 'string' && 'd' in parsed) {
          this.onEnvelope(topic, parsed as MqttEnvelope);
        }
      })
      .catch(() => {
        // ignore malformed or corrupt packets
      });
  }
}

export class MqttTopicHub {
  private readonly selfClientId: string;
  private brokers: BrokerConnection[] = [];
  private listeners = new Map<string, Set<MqttTopicListener>>();
  private seenIds = new Set<string>();
  private seenOrder: string[] = [];
  private seq = 0;
  private readyListeners = new Set<() => void>();
  private onReadyCountChange?: (count: number) => void;

  constructor(selfClientId: string, onReadyCountChange?: (count: number) => void, urls = DEFAULT_MQTT_BROKERS) {
    this.selfClientId = selfClientId;
    this.onReadyCountChange = onReadyCountChange;
    // Connect to primary + secondary brokers concurrently; third broker joins lazily if needed
    const activeUrls = urls.slice(0, 2);
    this.brokers = activeUrls.map(
      url =>
        new BrokerConnection(
          url,
          () => Array.from(this.listeners.keys()),
          (topic, env) => this.dispatchEnvelope(topic, env),
          () => this.handleBrokerStateChange(urls),
        ),
    );
  }

  private handleBrokerStateChange(allUrls: string[]) {
    const readyCount = this.getConnectedBrokerCount();
    if (readyCount > 0) {
      for (const resolve of this.readyListeners) resolve();
      this.readyListeners.clear();
    } else if (allUrls.length > this.brokers.length) {
      const nextUrl = allUrls[this.brokers.length];
      this.brokers.push(
        new BrokerConnection(
          nextUrl,
          () => Array.from(this.listeners.keys()),
          (topic, env) => this.dispatchEnvelope(topic, env),
          () => this.handleBrokerStateChange(allUrls),
        ),
      );
    }
    this.onReadyCountChange?.(readyCount);
  }

  private dispatchEnvelope(topic: string, env: MqttEnvelope) {
    if (env.s === this.selfClientId) return;
    if (this.seenIds.has(env.id)) return;
    this.seenIds.add(env.id);
    this.seenOrder.push(env.id);
    if (this.seenOrder.length > 1200) {
      const drop = this.seenOrder.splice(0, 400);
      for (const id of drop) this.seenIds.delete(id);
    }
    const handlers = this.listeners.get(topic);
    if (!handlers) return;
    for (const cb of handlers) {
      try {
        cb(env.s, env.d, env.id);
      } catch {
        // isolate listener errors
      }
    }
  }

  getConnectedBrokerCount(): number {
    let n = 0;
    for (const b of this.brokers) {
      if (b.isReady()) n += 1;
    }
    return n;
  }

  wakeAll() {
    for (const b of this.brokers) b.wake();
  }

  waitUntilReady(timeoutMs = 3500): Promise<boolean> {
    if (this.getConnectedBrokerCount() > 0) return Promise.resolve(true);
    return new Promise(resolve => {
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        this.readyListeners.delete(onReady);
        window.clearTimeout(timer);
        resolve(ok);
      };
      const onReady = () => finish(true);
      const timer = window.setTimeout(() => finish(this.getConnectedBrokerCount() > 0), timeoutMs);
      this.readyListeners.add(onReady);
    });
  }

  subscribe(topic: string, listener: MqttTopicListener): () => void {
    let set = this.listeners.get(topic);
    const isNew = !set;
    if (!set) {
      set = new Set();
      this.listeners.set(topic, set);
    }
    set.add(listener);
    if (isNew) {
      for (const b of this.brokers) b.subscribeTopic(topic);
    }
    return () => {
      const cur = this.listeners.get(topic);
      if (!cur) return;
      cur.delete(listener);
      if (cur.size === 0) {
        this.listeners.delete(topic);
        for (const b of this.brokers) b.unsubscribeTopic(topic);
      }
    };
  }

  private getFastestReadyBroker(): BrokerConnection | null {
    let best: BrokerConnection | null = null;
    for (const b of this.brokers) {
      if (!b.isReady()) continue;
      if (!best || b.connectRttMs < best.connectRttMs) {
        best = b;
      }
    }
    return best;
  }

  /** Reliable fan-out publish across all ready brokers (control / discovery / events). */
  publish(topic: string, data: unknown, customMsgId?: string): boolean {
    if (this.getConnectedBrokerCount() === 0) return false;
    const id = customMsgId ?? `${this.selfClientId}_${++this.seq}`;
    const encoded = JSON.stringify({ s: this.selfClientId, id, d: data } satisfies MqttEnvelope);
    if (encoded.length < 360 || typeof CompressionStream === 'undefined') {
      const raw = textEncoder.encode(encoded);
      let sent = false;
      for (const b of this.brokers) {
        if (b.publishBytes(topic, raw)) sent = true;
      }
      return sent;
    }
    void encodeWirePayload(encoded).then(bytes => {
      for (const b of this.brokers) b.publishBytes(topic, bytes);
    });
    return true;
  }

  /** Low-latency single-broker publish for high-frequency streams (snapshots / inputs). */
  publishFast(topic: string, data: unknown): boolean {
    const broker = this.getFastestReadyBroker();
    if (!broker) return false;
    const id = `${this.selfClientId}_${++this.seq}`;
    const encoded = JSON.stringify({ s: this.selfClientId, id, d: data } satisfies MqttEnvelope);
    if (encoded.length < 360 || typeof CompressionStream === 'undefined') {
      return broker.publishBytes(topic, textEncoder.encode(encoded));
    }
    void encodeWirePayload(encoded).then(bytes => {
      const target = this.getFastestReadyBroker() ?? broker;
      target.publishBytes(topic, bytes);
    });
    return true;
  }

  dispose() {
    this.readyListeners.clear();
    this.listeners.clear();
    this.seenIds.clear();
    this.seenOrder = [];
    for (const b of this.brokers) b.dispose();
    this.brokers = [];
  }
}
