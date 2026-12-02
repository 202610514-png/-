import { ChampId, getChampSkin, SkinDef } from './types';

function skinAccentsOverlay(s: SkinDef, uid: string): string {
  const t = s.tag;
  if (t === 'project' || t === 'mecha') {
    return `
      <path d="M98 104 L138 112 L134 120 L102 114 Z M202 104 L162 112 L166 120 L198 114 Z" fill="${s.accent}" opacity="0.55"/>
      <path d="M18 46 L72 46 L84 58 M282 46 L228 46 L216 58" stroke="${s.accent}" stroke-width="1.6" fill="none" opacity="0.5"/>
    `;
  }
  if (t === 'bloodmoon' || t === 'nightbringer') {
    return `
      <path d="M104 66 L76 22 L120 48 Z M196 66 L224 22 L180 48 Z" fill="${s.accent}" opacity="0.72"/>
      <circle cx="150" cy="60" r="88" fill="none" stroke="${s.accent}" stroke-width="1.4" stroke-dasharray="14 8" opacity="0.35"/>
    `;
  }
  if (t === 'godking' || t === 'dawnbringer' || t === 'sentinel') {
    return `
      <circle cx="150" cy="84" r="78" fill="none" stroke="${s.trim}" stroke-width="2" opacity="0.45"/>
      <path d="M150 18 L158 38 L150 48 L142 38 Z" fill="${s.trim}" opacity="0.9"/>
      <path d="M122 30 L134 46 M178 30 L166 46" stroke="${s.trim}" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
    `;
  }
  if (t === 'spirit' || t === 'lunar') {
    return `
      <ellipse cx="48" cy="78" rx="7" ry="3.5" transform="rotate(-24 48 78)" fill="${s.accent}" opacity="0.65"/>
      <ellipse cx="252" cy="112" rx="8" ry="4" transform="rotate(28 252 112)" fill="${s.accent}" opacity="0.65"/>
      <ellipse cx="76" cy="214" rx="6" ry="3" transform="rotate(18 76 214)" fill="${s.trim}" opacity="0.55"/>
    `;
  }
  if (t === 'darkstar' || t === 'starguardian' || t === 'kda') {
    return `
      <path d="M44 58 L48 70 L60 74 L48 78 L44 90 L40 78 L28 74 L40 70 Z" fill="${s.accent}" opacity="0.75"/>
      <path d="M254 90 L257 98 L265 101 L257 104 L254 112 L251 104 L243 101 L251 98 Z" fill="${s.trim}" opacity="0.7"/>
    `;
  }
  if (t === 'winter' || t === 'freljord') {
    return `
      <path d="M40 50 L54 64 M54 50 L40 64 M246 72 L262 88 M262 72 L246 88" stroke="${s.accent}" stroke-width="1.8" opacity="0.55"/>
      <circle cx="150" cy="72" r="96" fill="none" stroke="${s.accent}" stroke-width="1" stroke-dasharray="4 10" opacity="0.35"/>
    `;
  }
  if (t === 'pool') {
    return `
      <circle cx="48" cy="72" r="10" fill="none" stroke="#bae6fd" stroke-width="2" opacity="0.72"/>
      <circle cx="246" cy="94" r="14" fill="none" stroke="#fde047" stroke-width="2" opacity="0.65"/>
      <circle cx="72" cy="240" r="7" fill="#ffffff" opacity="0.45"/>
    `;
  }
  if (t === 'special' || t === 'empyrean') {
    return `
      <circle cx="150" cy="110" r="92" fill="none" stroke="${s.accent}" stroke-width="1.6" stroke-dasharray="10 6" opacity="0.48"/>
      <path d="M36 62 L52 72 L36 82 M264 62 L248 72 L264 82" stroke="${s.trim}" stroke-width="2.4" fill="none" opacity="0.7"/>
    `;
  }
  if (t === 'skt') {
    return `
      <path d="M28 42 H74 L62 62 H28 Z" fill="${s.trim}" opacity="0.7"/>
      <path d="M272 42 H226 L238 62 H272 Z" fill="${s.trim}" opacity="0.7"/>
    `;
  }
  return `<!-- ${uid} -->`;
}

export function champSvg(id: ChampId, vb = '0 0 300 330', pa = 'xMidYMid slice', skinIdx = 0): string {
  const skin = getChampSkin(id, skinIdx);
  if (id === 'yasuo') return yasuoSvg(vb, pa, skin);
  if (id === 'yone') return yoneSvg(vb, pa, skin);
  if (id === 'diana') return dianaSvg(vb, pa, skin);
  if (id === 'pyke') return pykeSvg(vb, pa, skin);
  if (id === 'akali') return akaliSvg(vb, pa, skin);
  if (id === 'mordekaiser') return mordekaiserSvg(vb, pa, skin);
  if (id === 'sylas') return sylasSvg(vb, pa, skin);
  if (id === 'volibear') return volibearSvg(vb, pa, skin);
  if (id === 'zac') return zacSvg(vb, pa, skin);
  if (id === 'hecarim') return hecarimSvg(vb, pa, skin);
  if (id === 'darius') return dariusSvg(vb, pa, skin);
  if (id === 'pantheon') return pantheonSvg(vb, pa, skin);
  if (id === 'sett') return settSvg(vb, pa, skin);
  if (id === 'missfortune') return missfortuneSvg(vb, pa, skin);
  if (id === 'leblanc') return leblancSvg(vb, pa, skin);
  if (id === 'lucian') return lucianSvg(vb, pa, skin);
  if (id === 'masteryi') return masteryiSvg(vb, pa, skin);
  if (id === 'leesin') return leesinSvg(vb, pa, skin);
  if (id === 'viego') return viegoSvg(vb, pa, skin);
  if (id === 'blitzcrank') return blitzcrankSvg(vb, pa, skin);
  if (id === 'xinzhao') return xinZhaoSvg(vb, pa, skin);
  if (id === 'aatrox') return aatroxSvg(vb, pa, skin);
  if (id === 'kayn') return kaynSvg(vb, pa, skin);
  return garenSvg(vb, pa, skin);
}

export function garenSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('garen', 0)): string {
  const uid = `ga_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.32" r="0.8">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.5" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_halo" cx="0.5" cy="0.36" r="0.5">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.45"/>
        <stop offset="0.6" stop-color="${s.cloak}" stop-opacity="0.18"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_plate" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#f8fafc"/>
        <stop offset="0.42" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#784b10"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#a86d4c"/>
        <stop offset="1" stop-color="#683b27"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.55" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>`;

  const body = `
    <!-- Storm-lit Demacian Vanguard Sky & Rim Glow -->
    <circle cx="150" cy="126" r="128" fill="url(#${uid}_halo)"/>
    <path d="M-20 260 Q95 190 190 232 T330 185 L330 350 L-20 350 Z" fill="${s.bgOuter}" opacity="0.55"/>

    <!-- Flowing Mantle / Cape Behind Massive Pauldrons -->
    <path d="M22 336 C12 224, 48 156, 108 134 L192 134 C252 156, 288 224, 278 336 Z" fill="${s.cloak}"/>
    <path d="M44 336 C36 246, 62 182, 108 152 L116 336 Z" fill="#071124" opacity="0.45"/>

    <!-- Broadsword of Demacia Slung Over Shoulder -->
    <g transform="translate(86 168) rotate(-32)">
      <path d="M-165 0 L-112 -18 L28 -25 L28 25 L-112 18 Z" fill="url(#${uid}_blade)" stroke="#1e293b" stroke-width="1.6"/>
      <path d="M-135 0 L22 0" stroke="${s.accent}" stroke-width="3.2" opacity="0.8"/>
      <path d="M24 -38 L44 -32 L44 32 L24 38 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.5"/>
      <circle cx="34" cy="0" r="8" fill="${s.accent}" stroke="#fef08a" stroke-width="1.5"/>
    </g>

    <!-- Colossal Winged Shoulder Pauldrons (High-Contrast Metallic Shading) -->
    <path d="M12 252 C14 178, 56 146, 114 166 L124 236 L58 292 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_gold)" stroke-width="4"/>
    <path d="M288 252 C286 178, 244 146, 186 166 L176 236 L242 292 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_gold)" stroke-width="4"/>
    <path d="M26 232 Q62 184 102 198 M274 232 Q238 184 198 198" stroke="url(#${uid}_gold)" stroke-width="2.6" fill="none"/>
    <circle cx="58" cy="218" r="12" fill="#091322" stroke="url(#${uid}_gold)" stroke-width="2.5"/>
    <circle cx="58" cy="218" r="6" fill="${s.accent}"/>
    <circle cx="242" cy="218" r="12" fill="#091322" stroke="url(#${uid}_gold)" stroke-width="2.5"/>
    <circle cx="242" cy="218" r="6" fill="${s.accent}"/>

    <!-- Sculpted Breastplate & Golden Demacian Wing Crest -->
    <path d="M84 210 Q150 186 216 210 L224 336 L76 336 Z" fill="url(#${uid}_plate)" stroke="${s.secondary}" stroke-width="2"/>
    <path d="M98 214 L150 264 L202 214" fill="none" stroke="url(#${uid}_gold)" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M150 262 L150 330" stroke="${s.secondary}" stroke-width="3" opacity="0.65"/>
    <polygon points="150,220 162,238 150,256 138,238" fill="${s.accent}" stroke="#fef08a" stroke-width="1.6"/>

    <!-- Neck & Chiseled Warrior Jawline -->
    <path d="M126 154 H174 V206 Q150 222 126 206 Z" fill="#9a6345"/>
    <path d="M110 100 C110 58, 190 58, 190 100 C190 136, 176 168, 150 176 C124 168, 110 136, 110 100 Z" fill="url(#${uid}_skin)"/>
    <!-- Dramatic Cheek & Jaw Shadow -->
    <path d="M110 112 C114 148, 132 168, 150 175 C132 162, 120 138, 118 112 Z" fill="#4e2618" opacity="0.48"/>
    <path d="M190 112 C186 148, 168 168, 150 175 C168 162, 180 138, 182 112 Z" fill="#3a1c12" opacity="0.58"/>
    <!-- Fierce Brow & Narrowed Determined Eyes -->
    <path d="M116 102 L144 111 M184 102 L156 111" stroke="#1e120c" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M120 112 L142 115 L136 120 L122 118 Z" fill="#0f172a"/>
    <path d="M180 112 L158 115 L164 120 L178 118 Z" fill="#0f172a"/>
    <circle cx="132" cy="115" r="2.8" fill="${s.eye}"/>
    <circle cx="168" cy="115" r="2.8" fill="${s.eye}"/>
    <!-- Nose Bridge & Stern Mouth / Chin Scar -->
    <path d="M150 112 L146 135 L154 137" stroke="#7c4730" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M134 150 Q150 146 166 150" stroke="#451c16" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M138 158 Q150 162 162 158" stroke="#854d36" stroke-width="1.8" fill="none" opacity="0.7"/>

    <!-- Textured Swept-Back Warrior Hair -->
    <path d="M104 106 C96 56, 128 36, 156 38 C192 40, 206 72, 196 108 C188 86, 174 74, 152 76 C132 76, 114 88, 104 106 Z" fill="${s.hair}"/>
    <path d="M120 56 Q150 46 180 58 M132 70 Q154 62 174 72" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.22"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function yasuoSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('yasuo', 0)): string {
  const uid = `ya_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_wind" cx="0.5" cy="0.4" r="0.55">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.45"/>
        <stop offset="0.6" stop-color="${s.primary}" stop-opacity="0.16"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_scarf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.cloak}"/>
        <stop offset="0.55" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8fafc"/>
        <stop offset="0.45" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#9e6548"/>
        <stop offset="1" stop-color="#583021"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.55" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>`;

  const body = `
    <!-- Atmospheric Tempest Haze -->
    <circle cx="148" cy="140" r="126" fill="url(#${uid}_wind)"/>
    <path d="M-24 220 Q92 152 184 214 T332 162" stroke="${s.accent}" stroke-width="4" fill="none" opacity="0.48"/>
    <path d="M-30 116 Q84 82 172 116 T330 78" stroke="${s.accent}" stroke-width="2.4" fill="none" opacity="0.34"/>

    <!-- Flowing High Spiky Ponytail -->
    <path d="M166 60 C206 14, 258 14, 288 58 C258 46, 236 52, 224 64 C250 64, 274 78, 286 104 C254 88, 228 84, 204 88 C222 100, 236 116, 240 132 C214 114, 188 102, 166 90 Z" fill="${s.hair}"/>
    <path d="M174 66 C206 32, 244 30, 270 54" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.22" stroke-linecap="round"/>
    <circle cx="170" cy="70" r="7.5" fill="#d4a84a" stroke="#523308" stroke-width="2"/>

    <!-- Katana Drawn Diagonally -->
    <g transform="translate(86 216) rotate(-32)">
      <path d="M-150 -8 Q-45 -18 55 -7 L55 5 Q-45 -4 -150 0 Z" fill="url(#${uid}_blade)" stroke="#0f172a" stroke-width="1.2"/>
      <path d="M-135 -4 Q-95 -10 -65 -5 T0 -7 T48 -5" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.85"/>
      <path d="M52 -24 C66 -22, 68 -10, 58 -2 C68 6, 66 20, 52 22 C44 14, 48 4, 48 -2 C48 -8, 44 -16, 52 -24 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="1.6"/>
      <rect x="58" y="-7" width="54" height="12" rx="2" fill="#452714"/>
      <path d="M62 -6 L70 5 M70 -6 L78 5 M78 -6 L86 5 M86 -6 L94 5 M70 -6 L62 5 M78 -6 L70 5 M86 -6 L78 5 M94 -6 L86 5" stroke="#e2d2be" stroke-width="1.5"/>
    </g>

    <!-- Torso Muscle & Leather Chest Strap -->
    <path d="M84 180 L216 180 L228 334 L72 334 Z" fill="url(#${uid}_skin)"/>
    <path d="M114 234 Q150 248 186 234" stroke="#5c3322" stroke-width="3" fill="none" opacity="0.72"/>
    <path d="M148 238 L148 292" stroke="#5c3322" stroke-width="2.4" opacity="0.6"/>
    <path d="M106 188 L200 258 L192 270 L98 198 Z" fill="#4a2815"/>

    <!-- Braided Obi Rope & Hakama -->
    <path d="M74 286 Q150 302 226 286 L230 312 Q150 328 70 312 Z" fill="#7c4824"/>
    <path d="M80 294 Q108 304 134 296 T184 298 T222 294" stroke="#b87c4e" stroke-width="3.6" fill="none"/>
    <path d="M70 308 Q150 324 230 308 L236 336 L64 336 Z" fill="${s.secondary}"/>

    <!-- Wind-Swept Shoulder Scarf / Mantle -->
    <path d="M60 178 C84 146, 124 138, 150 144 C180 138, 218 148, 240 182 L222 232 C185 212, 118 214, 82 232 Z" fill="url(#${uid}_scarf)" stroke="${s.secondary}" stroke-width="1.6"/>
    <path d="M92 162 Q150 202 208 162" stroke="${s.secondary}" stroke-width="3" fill="none"/>
    <path d="M98 148 Q150 186 202 148" stroke="${s.accent}" stroke-width="1.6" fill="none" opacity="0.55"/>

    <!-- Neck & Shadowed Wanderer Face -->
    <path d="M128 144 H172 V176 Q150 186 128 176 Z" fill="#9a6445"/>
    <path d="M108 98 C108 60, 192 60, 192 98 C192 138, 178 164, 150 172 C122 164, 108 138, 108 98 Z" fill="url(#${uid}_skin)"/>
    <!-- Lower Face Mask -->
    <path d="M107 130 Q150 146 193 130 L188 168 Q150 184 112 168 Z" fill="url(#${uid}_scarf)" stroke="${s.secondary}" stroke-width="1.5"/>
    <path d="M110 132 Q150 146 190 132" stroke="${s.accent}" stroke-width="1.6" fill="none" opacity="0.72"/>

    <!-- Sharp Shadowed Brow, Glowing Eyes & Bridge Scar -->
    <path d="M116 102 L143 111 M184 102 L157 111" stroke="#180d14" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M119 112 L141 114 L136 119 L121 118 Z" fill="#0f172a"/>
    <path d="M181 112 L159 114 L164 119 L179 118 Z" fill="#0f172a"/>
    <circle cx="131" cy="115" r="3" fill="${s.eye}"/>
    <circle cx="169" cy="115" r="3" fill="${s.eye}"/>
    <path d="M137 118 L161 129" stroke="#853d32" stroke-width="2.6" stroke-linecap="round"/>

    <!-- Hairline & Wild Front Strands -->
    <path d="M104 106 C100 66, 128 46, 154 48 C184 48, 198 70, 196 106 C188 86, 176 76, 162 76 L150 94 L138 76 C122 78, 112 88, 104 106 Z" fill="${s.hair}"/>

    <!-- Feathered Layered Steel Shoulder Pauldron -->
    <g>
      <path d="M196 168 L268 102 L254 164 L196 196 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="2"/>
      <path d="M202 184 L282 132 L258 188 L198 212 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="2"/>
      <path d="M202 204 L282 174 L254 218 L198 230 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="2"/>
      <path d="M202 224 L270 212 L242 246 L196 248 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="2"/>
    </g>

    <!-- Forearm Bracer -->
    <path d="M52 224 L94 208 L104 246 L62 262 Z" fill="url(#${uid}_steel)" stroke="${s.secondary}" stroke-width="2"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function yoneSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('yone', 0)): string {
  const uid = `yn_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.48" cy="0.24" r="0.78">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.48" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_moon" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#f8fafc" stop-opacity="0.88"/>
        <stop offset="0.42" stop-color="${s.accent}" stop-opacity="0.34"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_mask" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.55" stop-color="${s.cloak}"/>
        <stop offset="1" stop-color="#1e060b"/>
      </linearGradient>
      <linearGradient id="${uid}_aza" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#280512"/>
        <stop offset="0.4" stop-color="${s.accent}"/>
        <stop offset="1" stop-color="${s.blade}"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.6" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>`;

  const body = `
    <circle cx="150" cy="70" r="94" fill="url(#${uid}_moon)"/>
    <circle cx="150" cy="54" r="24" fill="#f8fafc" opacity="0.22"/>

    <!-- Sweeping Long Hair & Ribbons -->
    <path d="M168 78 C220 74, 265 110, 294 180 C268 164, 250 165, 238 175 C266 196, 286 226, 296 266 C262 242, 232 232, 206 234 L176 150 Z" fill="${s.hair}"/>
    <path d="M164 62 C204 38, 252 38, 286 64 C254 58, 224 62, 198 78" stroke="${s.cloak}" stroke-width="5" fill="none" stroke-linecap="round"/>

    <!-- Left Hand: Azakana Demon Blade Upright -->
    <g transform="translate(216 146) rotate(4)">
      <path d="M-8 60 L-12 -118 L2 -148 L12 -102 L6 -56 L11 -32 L7 60 Z" fill="url(#${uid}_aza)" stroke="#fff1f2" stroke-width="1.2"/>
      <path d="M-2 52 L-3 -120" stroke="#ffffff" stroke-width="2" opacity="0.75"/>
      <path d="M-18 60 L18 60 L10 72 L-10 72 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.2"/>
      <circle cx="0" cy="65" r="4" fill="${s.accent}"/>
      <rect x="-5" y="72" width="10" height="42" fill="#0f172a"/>
    </g>

    <!-- Scarred Pale Torso + Bandage Wraps -->
    <path d="M92 178 L208 178 L218 332 L82 332 Z" fill="${s.skin}"/>
    <path d="M114 218 Q150 232 186 218" stroke="#707c8c" stroke-width="2.5" fill="none"/>
    <path d="M88 212 L212 232 L210 250 L86 230 Z" fill="#f1f5f9" opacity="0.9"/>
    <path d="M84 246 L216 260 L214 278 L82 264 Z" fill="#e2e8f0" opacity="0.88"/>

    <!-- Crimson/Theme Obi Sash & Hakama -->
    <path d="M74 268 Q150 288 226 268 L234 336 L66 336 Z" fill="${s.secondary}"/>
    <path d="M78 268 Q150 288 222 268 L226 296 Q150 314 74 296 Z" fill="${s.cloak}"/>
    <path d="M168 272 L192 256 L218 268 L226 298 L194 312 L166 294 Z" fill="${s.primary}" stroke="${s.trim}" stroke-width="1.5"/>

    <!-- Neck & Face -->
    <path d="M130 144 H170 V182 Q150 192 130 182 Z" fill="#9eaabb"/>
    <path d="M108 98 C108 60, 192 60, 192 98 C192 138, 178 164, 150 172 C122 164, 108 138, 108 98 Z" fill="${s.skin}"/>
    <path d="M116 108 L140 114" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M119 116 Q129 112 139 117 Q129 122 119 116 Z" fill="#ffffff"/>
    <circle cx="129" cy="116" r="3.2" fill="${s.eye}"/>

    <!-- Half-Face Horned Azakana Mask -->
    <path d="M148 76 C168 68, 194 74, 198 104 C198 130, 184 156, 152 164 L148 136 L158 124 L146 106 Z" fill="url(#${uid}_mask)" stroke="${s.trim}" stroke-width="1.4"/>
    <path d="M146 82 L134 42 L158 70 Z" fill="${s.cloak}"/>
    <path d="M174 78 L208 38 L192 84 Z" fill="${s.accent}"/>
    <path d="M158 114 Q171 107 185 113 Q173 120 158 114 Z" fill="#090d16"/>
    <circle cx="172" cy="113" r="3.8" fill="${s.eye}"/>
    <circle cx="172" cy="113" r="1.6" fill="#ffffff"/>

    <!-- Hair Crown -->
    <path d="M104 106 C100 66, 128 46, 154 48 C176 48, 190 62, 194 84 C178 72, 162 72, 148 82 L134 106 L124 84 C114 90, 108 98, 104 106 Z" fill="${s.hair}"/>

    <!-- Right Hand Steel Katana -->
    <g transform="translate(86 244) rotate(-36)">
      <path d="M-130 -6 Q-40 -14 48 -6 L48 5 Q-40 -2 -130 1 Z" fill="url(#${uid}_steel)"/>
      <rect x="46" y="-14" width="7" height="28" rx="2" fill="${s.trim}"/>
      <rect x="53" y="-5" width="44" height="10" rx="2" fill="${s.secondary}"/>
    </g>
    <path d="M52 246 L94 226 L104 256 L62 276 Z" fill="#e2e8f0" stroke="${s.trim}" stroke-width="1.4"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function dianaSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('diana', 0)): string {
  const uid = `di_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.54" cy="0.3" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_moon" cx="0.55" cy="0.28" r="0.48">
        <stop offset="0" stop-color="#f8fafc" stop-opacity="0.92"/>
        <stop offset="0.4" stop-color="${s.accent}" stop-opacity="0.48"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_armor" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.55" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#0a0c16"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.45" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.7" stop-color="#b58d8c"/>
        <stop offset="1" stop-color="#6b4b52"/>
      </linearGradient>
    </defs>`;

  const body = `
    <!-- Mount Targon Eclipse Aura & Moonlight Silhouette -->
    <circle cx="168" cy="84" r="114" fill="url(#${uid}_moon)"/>
    <path d="M122 68 a58 58 0 1 1 84 72 a46 46 0 1 0 -84 -72 z" fill="#f8fafc" opacity="0.24"/>
    <path d="M-20 278 Q120 218 220 256 L330 225 L330 350 L-20 350 Z" fill="${s.bgOuter}" opacity="0.72"/>

    <!-- Flowing Silver-Moon Hair Sweeping High -->
    <path d="M108 82 C72 32, 92 6, 154 8 C208 10, 240 44, 244 96 C224 74, 208 76, 194 86 C168 64, 136 64, 108 82 Z" fill="${s.hair}"/>
    <path d="M196 105 C236 120, 264 162, 260 224 C240 190, 222 170, 198 162 Z" fill="${s.hair}" opacity="0.88"/>

    <!-- Towering Crescent Moonblade -->
    <path d="M236 28 C276 86, 282 188, 212 284 C230 208, 222 124, 198 72 L216 48 Z" fill="url(#${uid}_blade)" stroke="${s.trim}" stroke-width="2"/>
    <path d="M242 46 C268 94, 272 176, 228 256" fill="none" stroke="${s.accent}" stroke-width="3" opacity="0.8"/>

    <!-- Sculpted Lunari Armor & Crescent Pauldrons -->
    <path d="M64 334 C74 246, 100 206, 150 200 C200 206, 226 246, 236 334 Z" fill="url(#${uid}_armor)"/>
    <path d="M56 248 C68 202, 96 184, 134 198 L152 232 L106 262 Z" fill="url(#${uid}_armor)" stroke="${s.cloak}" stroke-width="2.4"/>
    <path d="M244 248 C232 202, 204 184, 166 198 L148 232 L194 262 Z" fill="url(#${uid}_armor)" stroke="${s.cloak}" stroke-width="2.4"/>

    <!-- Chest Lunar Crest -->
    <path d="M128 192 L150 268 L172 192" fill="${s.bgOuter}" stroke="${s.accent}" stroke-width="2.2"/>
    <circle cx="150" cy="224" r="11" fill="${s.accent}"/>
    <circle cx="154" cy="222" r="7.5" fill="${s.bgOuter}"/>

    <!-- Neck & Sculpted Face -->
    <rect x="137" y="156" width="26" height="38" rx="9" fill="#9e787a"/>
    <path d="M114 106 C114 78, 186 78, 186 106 C186 142, 170 168, 150 168 C130 168, 114 142, 114 106 Z" fill="url(#${uid}_skin)"/>
    <!-- Eye Shadow Markings & Piercing Moon Eyes -->
    <path d="M118 115 L143 122 L138 133 L117 127 Z M182 115 L157 122 L162 133 L183 127 Z" fill="${s.secondary}" opacity="0.68"/>
    <ellipse cx="135" cy="122" rx="6" ry="3.2" fill="#0f172a"/>
    <circle cx="135" cy="122" r="2.6" fill="${s.eye}"/>
    <ellipse cx="165" cy="122" rx="6" ry="3.2" fill="#0f172a"/>
    <circle cx="165" cy="122" r="2.6" fill="${s.eye}"/>
    <path d="M122 113 L143 118 M178 113 L157 118" stroke="#1e0b2e" stroke-width="3" stroke-linecap="round"/>
    <path d="M142 146 Q150 149 158 146" stroke="#7d3b46" stroke-width="2.2" fill="none" stroke-linecap="round"/>

    <!-- Forehead Lunari Crescent Sigil & Twin Horns -->
    <path d="M112 110 C114 76, 134 58, 150 58 C166 58, 186 76, 188 110 C178 92, 166 82, 150 82 C134 82, 122 92, 112 110 Z" fill="${s.hair}"/>
    <circle cx="150" cy="96" r="10.5" fill="#ffffff" opacity="0.95"/>
    <path d="M142 92 A9 9 0 0 0 158 92 A7 7 0 0 1 142 92 Z" fill="${s.accent}"/>
    <path d="M114 96 C106 78, 110 62, 124 54 C120 70, 122 82, 128 90 Z M186 96 C194 78, 190 62, 176 54 C180 70, 178 82, 172 90 Z" fill="${s.secondary}" stroke="${s.accent}" stroke-width="1.6"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function pykeSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('pyke', 0)): string {
  const uid = `py_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.32" r="0.8">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_abyss" cx="0.5" cy="0.4" r="0.52">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.48"/>
        <stop offset="0.65" stop-color="${s.primary}" stop-opacity="0.16"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_bone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f5f1e4"/>
        <stop offset="0.55" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#4e493c"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.6" stop-color="#4b564a"/>
        <stop offset="1" stop-color="#222a25"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="${s.secondary}"/>
        <stop offset="0.55" stop-color="#647474"/>
        <stop offset="1" stop-color="${s.blade}"/>
      </linearGradient>
    </defs>`;

  const body = `
    <!-- Abyssal Mist & Spectral Bioluminescence -->
    <circle cx="150" cy="138" r="122" fill="url(#${uid}_abyss)"/>
    <circle cx="92" cy="88" r="5" fill="${s.accent}" opacity="0.34"/>
    <circle cx="212" cy="72" r="4" fill="${s.accent}" opacity="0.28"/>
    <path d="M-20 265 Q90 220 185 262 T325 235" stroke="${s.accent}" stroke-width="2.5" fill="none" opacity="0.28"/>

    <!-- Bandana Tails -->
    <path d="M170 68 C196 42, 224 38, 246 46 C224 54, 206 60, 186 74 Z" fill="${s.cloak}"/>
    <path d="M174 74 C202 64, 226 68, 240 82 C218 76, 196 76, 178 82 Z" fill="${s.hair}"/>

    <!-- Leviathan Jawbone Shoulder Mantle -->
    <path d="M34 334 C42 238, 86 198, 150 198 C214 198, 258 238, 266 334 Z" fill="${s.secondary}"/>
    <path d="M56 254 C36 168, 62 78, 114 54 C96 96, 94 146, 108 188 L128 228 L94 268 Z" fill="url(#${uid}_bone)" stroke="#24221d" stroke-width="2"/>
    <path d="M244 254 C264 168, 238 78, 186 54 C204 96, 206 146, 192 188 L172 228 L206 268 Z" fill="url(#${uid}_bone)" stroke="#24221d" stroke-width="2"/>
    <path d="M98 92 L116 98 L104 114 Z M92 122 L114 126 L100 142 Z M202 92 L184 98 L196 114 Z M208 122 L186 126 L200 142 Z" fill="#f8f5ea"/>
    <circle cx="98" cy="236" r="15" fill="${s.primary}" stroke="#8b7344" stroke-width="3"/>
    <circle cx="202" cy="236" r="15" fill="${s.primary}" stroke="#8b7344" stroke-width="3"/>

    <!-- Scarred Skull & Piercing Glowing Eyes -->
    <path d="M110 106 C110 62, 190 62, 190 106 C190 142, 174 176, 150 184 C126 176, 110 142, 110 106 Z" fill="url(#${uid}_skin)" stroke="#1b221e" stroke-width="1.6"/>
    <path d="M132 76 L146 92 M162 84 L174 74" stroke="#222a26" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M118 112 L144 122 M182 112 L156 122" stroke="#111715" stroke-width="5.2" stroke-linecap="round"/>
    <ellipse cx="131" cy="123" rx="7" ry="3.8" fill="${s.eye}"/>
    <circle cx="131" cy="123" r="2.8" fill="#ffffff"/>
    <ellipse cx="169" cy="123" rx="7" ry="3.8" fill="${s.eye}"/>
    <circle cx="169" cy="123" r="2.8" fill="#ffffff"/>

    <!-- Crimson Shark-Tooth Mask -->
    <path d="M111 134 Q150 146 189 134 L182 174 Q150 192 118 174 Z" fill="${s.cloak}" stroke="#220505" stroke-width="1.6"/>
    <path d="M122 152 L132 168 L140 154 L150 174 L160 154 L168 168 L178 152" stroke="#e2e8f0" stroke-width="2.5" fill="none" stroke-linejoin="round"/>

    <!-- Serrated Boneharpooon Skewer -->
    <g transform="translate(48 160) rotate(-3)">
      <path d="M-14 140 L-16 -46 L-6 -64 L-15 -84 L-4 -102 L-14 -124 L4 -154 L18 -96 L10 -78 L16 -56 L12 140 Z" fill="url(#${uid}_blade)" stroke="#162022" stroke-width="2"/>
      <path d="M-2 110 L-2 -118" stroke="${s.accent}" stroke-width="2.2" opacity="0.78"/>
      <circle cx="3" cy="-58" r="4" fill="${s.accent}"/>
      <rect x="-18" y="138" width="36" height="14" rx="2" fill="#3b362b" stroke="#8b7344" stroke-width="1.5"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function akaliSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('akali', 0)): string {
  const uid = `ak_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.6" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.48" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.6" stop-color="#b87656"/>
        <stop offset="1" stop-color="#763e2c"/>
      </linearGradient>
      <linearGradient id="${uid}_jade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.5" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <radialGradient id="${uid}_mist" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#e2e8f0" stop-opacity="0.3"/>
        <stop offset="0.6" stop-color="${s.accent}" stop-opacity="0.18"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const body = `
    <circle cx="245" cy="210" r="120" fill="url(#${uid}_mist)"/>
    <circle cx="48" cy="145" r="95" fill="url(#${uid}_mist)"/>
    <path d="M-20 265 Q75 215 155 245 Q235 270 330 200 L330 350 L-20 350 Z" fill="${s.bgOuter}" opacity="0.68"/>

    <!-- Back Kunai -->
    <g transform="translate(214 148) rotate(28)">
      <path d="M-4 -40 L0 -68 L4 -40 L3 14 L-3 14 Z" fill="${s.blade}" stroke="#0f172a" stroke-width="1.2"/>
      <circle cx="0" cy="-3" r="6" fill="none" stroke="${s.trim}" stroke-width="2.5"/>
    </g>

    <!-- Swept High Ponytail -->
    <path d="M132 52 C164 16, 224 14, 268 48 C236 58, 222 86, 178 102 C196 90, 212 80, 240 84 C200 106, 166 112, 134 94 Z" fill="${s.hair}"/>
    <path d="M118 46 Q142 36 164 52 L152 68 Q134 56 114 64 Z" fill="url(#${uid}_jade)" stroke="${s.secondary}" stroke-width="1.5"/>

    <!-- Athletic Back & Sash -->
    <path d="M84 224 Q150 204 218 226 L238 334 L62 334 Z" fill="${s.cloak}" stroke="${s.secondary}" stroke-width="1.8"/>
    <path d="M96 130 C112 108, 186 106, 206 134 L194 224 Q150 236 108 220 Z" fill="url(#${uid}_skin)" stroke="#5c2f21" stroke-width="1.4"/>
    <path d="M108 176 Q152 198 196 172 L192 196 Q152 218 110 198 Z" fill="url(#${uid}_jade)" stroke="${s.trim}" stroke-width="1.8"/>
    <path d="M132 132 C148 122, 176 134, 172 152 C168 166, 144 162, 148 176 M160 138 Q180 148 184 168" stroke="${s.accent}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.58"/>

    <!-- Arms & Bracers -->
    <path d="M106 128 L66 198 L94 214 L126 154 Z" fill="url(#${uid}_skin)"/>
    <path d="M64 188 L88 202 L78 222 L54 206 Z" fill="url(#${uid}_jade)" stroke="${s.trim}" stroke-width="1.5"/>
    <path d="M192 132 L212 204 L184 214 L168 156 Z" fill="url(#${uid}_skin)"/>
    <path d="M182 196 L210 188 L216 214 L188 222 Z" fill="url(#${uid}_jade)" stroke="${s.trim}" stroke-width="1.5"/>

    <!-- Face & Sharp Eyes -->
    <path d="M108 82 C108 46, 182 46, 182 84 C182 114, 166 138, 145 142 C124 138, 108 114, 108 82 Z" fill="url(#${uid}_skin)" stroke="#5c2f21" stroke-width="1.4"/>
    <path d="M106 88 C108 42, 188 42, 186 88 C172 64, 134 64, 114 96 Z" fill="${s.hair}"/>
    <path d="M116 90 L136 95 L120 98 Z" fill="${s.eye}"/>
    <circle cx="127" cy="94" r="2.4" fill="#0f172a"/>
    <path d="M168 90 L148 95 L164 98 Z" fill="${s.eye}"/>
    <circle cx="157" cy="94" r="2.4" fill="#0f172a"/>

    <!-- Assassin Mask -->
    <path d="M110 101 Q145 112 180 101 L174 136 Q145 152 116 136 Z" fill="url(#${uid}_jade)" stroke="${s.secondary}" stroke-width="1.6"/>
    <path d="M122 116 L145 128 L168 116" stroke="${s.trim}" stroke-width="1.8" fill="none" stroke-linecap="round"/>

    <!-- Curved Kama -->
    <g transform="translate(216 242) rotate(-18)">
      <rect x="-6" y="-22" width="12" height="106" rx="3" fill="#451a03" stroke="${s.trim}" stroke-width="1.5"/>
      <path d="M-2 -22 L12 -74 C28 -114, 62 -118, 72 -88 C48 -92, 26 -72, 16 -22 Z" fill="${s.blade}" stroke="#0f172a" stroke-width="1.8"/>
      <path d="M18 -86 C36 -104, 56 -100, 66 -86" stroke="${s.accent}" stroke-width="2.4" fill="none"/>
    </g>
    <path d="M196 310 Q232 238 278 162 Q296 130 278 88" stroke="${s.accent}" stroke-width="14" stroke-linecap="round" fill="none" opacity="0.16"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function mordekaiserSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('mordekaiser', 0)): string {
  const uid = `mk_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.48" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <linearGradient id="${uid}_iron" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.trim}"/>
        <stop offset="0.45" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <radialGradient id="${uid}_core" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="${s.eye}" stop-opacity="0.92"/>
        <stop offset="0.55" stop-color="${s.accent}" stop-opacity="0.45"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const body = `
    <circle cx="150" cy="148" r="115" fill="url(#${uid}_core)"/>
    <path d="M18 110 L42 66 L54 115 Z M246 92 L274 44 L268 112 Z" fill="${s.secondary}" opacity="0.65"/>
    <path d="M-20 280 Q150 230 320 278 L320 350 L-20 350 Z" fill="${s.bgOuter}" opacity="0.82"/>

    <!-- Nightfall Mace -->
    <g transform="translate(46 218) rotate(-24)">
      <rect x="-7" y="-20" width="14" height="160" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.5"/>
      <path d="M-42 -58 L-16 -86 L16 -86 L42 -58 L32 10 L-32 10 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.8"/>
      <path d="M-18 -56 L0 -26 L18 -56 M0 -68 L0 -12" stroke="${s.blade}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Pauldrons -->
    <path d="M40 164 L12 104 L68 122 L114 96 L132 148 L74 188 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.8"/>
    <path d="M260 164 L294 82 L226 116 L186 92 L170 148 L234 192 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.8"/>

    <!-- Spectral Ribcage Core -->
    <ellipse cx="150" cy="186" rx="58" ry="68" fill="url(#${uid}_core)"/>
    <path d="M88 156 L212 156 L194 334 L106 334 Z" fill="${s.skin}" stroke="${s.secondary}" stroke-width="1.5"/>
    <path d="M88 144 L150 174 L212 144 L204 176 L150 202 L96 176 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.6"/>
    <path d="M102 198 Q150 220 198 198" stroke="${s.secondary}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M106 232 Q150 254 194 232" stroke="${s.secondary}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M116 212 Q150 228 184 212 M118 246 Q150 262 182 246" stroke="${s.eye}" stroke-width="3.6" fill="none" opacity="0.88"/>

    <!-- Gauntlets -->
    <path d="M52 178 L98 182 L94 282 L44 268 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.5"/>
    <path d="M248 178 L202 182 L214 286 L266 268 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.5"/>

    <!-- Horned Iron Crown Helm -->
    <g transform="translate(150 86)">
      <path d="M-24 -12 L-46 -64 L-12 -32 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.5"/>
      <path d="M24 -12 L46 -64 L12 -32 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.5"/>
      <path d="M-30 14 C-34 -26, 34 -26, 30 14 L22 46 L0 56 L-22 46 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.8"/>
      <path d="M-24 2 L0 16 L24 2 L16 42 L0 50 L-16 42 Z" fill="#091112"/>
      <path d="M-17 12 L-5 18 L-15 21 Z" fill="${s.eye}"/>
      <path d="M17 12 L5 18 L15 21 Z" fill="${s.eye}"/>
      <path d="M0 16 L0 46" stroke="${s.accent}" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function sylasSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('sylas', 0)): string {
  const uid = `sy_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.52" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <linearGradient id="${uid}_skin" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.48" stop-color="#987870"/>
        <stop offset="1" stop-color="#584342"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.trim}"/>
        <stop offset="0.45" stop-color="#6c7b94"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_gauntlet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.55" stop-color="#8b95a7"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <radialGradient id="${uid}_arcane" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.92"/>
        <stop offset="0.45" stop-color="${s.accent}" stop-opacity="0.7"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const body = `
    <ellipse cx="154" cy="176" rx="126" ry="112" fill="url(#${uid}_arcane)" opacity="0.34"/>
    <path d="M138 22 C132 10, 174 8, 172 28 L160 44 L140 42 Z" fill="${s.hair}"/>

    <!-- Broad Bare Torso -->
    <path d="M18 336 C12 214, 34 140, 82 108 Q150 86 226 110 C274 144, 290 218, 286 336 Z" fill="url(#${uid}_skin)" stroke="#3e2d2d" stroke-width="1.4"/>
    <path d="M74 176 Q116 200 148 188 M154 188 Q194 202 232 174" stroke="#6b514e" stroke-width="3.2" fill="none" stroke-linecap="round"/>

    <!-- Glowing Petricite Arcane Tattoos -->
    <circle cx="88" cy="196" r="48" fill="url(#${uid}_arcane)" opacity="0.52"/>
    <circle cx="226" cy="204" r="44" fill="url(#${uid}_arcane)" opacity="0.48"/>
    <path d="M76 144 L64 174 L82 192 L58 226 L70 258" stroke="${s.blade}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M226 148 L240 182 L222 208 L238 242" stroke="${s.blade}" stroke-width="2.8" fill="none" stroke-linecap="round"/>

    <!-- Prisoner Waistband -->
    <path d="M98 274 L204 274 L212 336 L90 336 Z" fill="${s.cloak}" stroke="#334155" stroke-width="1.5"/>

    <!-- Iron Neck Collar & Pendant -->
    <path d="M88 94 C84 148, 126 172, 152 174 C180 172, 220 144, 214 92 L198 86 C198 128, 174 148, 152 150 C128 148, 104 128, 104 88 Z" fill="url(#${uid}_steel)" stroke="#94a3b8" stroke-width="1.6"/>
    <path d="M128 214 L182 214 L154 252 Z" fill="url(#${uid}_steel)" stroke="#cbd5e1" stroke-width="1.6"/>
    <path d="M144 222 L166 222 L154 240 Z" fill="${s.eye}" opacity="0.55"/>

    <!-- Head & Smirk -->
    <g transform="translate(154 88)">
      <path d="M-24 22 L24 22 L20 56 L-20 56 Z" fill="#826560"/>
      <path d="M-28 -26 C-30 16, -24 40, 0 48 C24 40, 30 16, 28 -26 Z" fill="url(#${uid}_skin)"/>
      <path d="M-24 14 Q-12 38 0 45 Q12 38 24 14 L20 32 Q0 48 -20 32 Z" fill="#373c4a" opacity="0.58"/>
      <path d="M-21 -12 L-5 -5 M21 -12 L5 -5" stroke="#11131a" stroke-width="4.2" stroke-linecap="round"/>
      <ellipse cx="-12" cy="-1" rx="5.2" ry="2.8" fill="#0f172a"/>
      <ellipse cx="12" cy="-1" rx="5.2" ry="2.8" fill="#0f172a"/>
      <circle cx="-11" cy="-1" r="2.6" fill="${s.eye}"/>
      <circle cx="11" cy="-1" r="2.6" fill="${s.eye}"/>
      <path d="M-12 24 Q2 32 14 22 Q4 29 -12 24 Z" fill="#e2e8f0" stroke="#3f2d2e" stroke-width="1.5"/>
      <path d="M-32 -12 C-38 -52, 34 -56, 36 -14 C34 -26, 14 -38, 0 -34 C-16 -38, -28 -24, -32 -12 Z" fill="${s.hair}"/>
      <path d="M-8 -36 C-16 -10, -24 18, -18 46" stroke="${s.hair}" stroke-width="5.2" fill="none" stroke-linecap="round"/>
      <path d="M24 -28 C34 -2, 38 28, 30 56" stroke="${s.hair}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Petricite Shackles & Chains -->
    <ellipse cx="236" cy="288" rx="48" ry="42" fill="url(#${uid}_arcane)" opacity="0.55"/>
    <g transform="translate(60 282) rotate(18)">
      <rect x="-34" y="-30" width="76" height="62" rx="18" fill="url(#${uid}_gauntlet)" stroke="${s.trim}" stroke-width="2"/>
      <circle cx="24" cy="4" r="10" fill="${s.eye}" opacity="0.88"/>
    </g>
    <g transform="translate(238 280) rotate(-16)">
      <rect x="-42" y="-34" width="84" height="66" rx="20" fill="url(#${uid}_gauntlet)" stroke="${s.trim}" stroke-width="2.2"/>
      <ellipse cx="-18" cy="14" rx="18" ry="12" fill="${s.blade}" opacity="0.92"/>
    </g>
    <g stroke="${s.trim}" stroke-width="4" fill="${s.secondary}">
      <ellipse cx="116" cy="316" rx="14" ry="8" transform="rotate(-20 116 316)"/>
      <ellipse cx="144" cy="324" rx="14" ry="8" transform="rotate(8 144 324)"/>
      <ellipse cx="174" cy="322" rx="14" ry="8" transform="rotate(-12 174 322)"/>
      <ellipse cx="202" cy="312" rx="14" ry="8" transform="rotate(24 202 312)"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function volibearSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('volibear', 0)): string {
  const uid = `vb_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.52" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <linearGradient id="${uid}_fur" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.45" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_ice" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#e0f2fe"/>
        <stop offset="0.45" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <radialGradient id="${uid}_storm" cx="0.5" cy="0.48" r="0.52">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/>
        <stop offset="0.4" stop-color="${s.accent}" stop-opacity="0.72"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const body = `
    <!-- Storm Nimbus & Back Lightning -->
    <ellipse cx="164" cy="116" rx="138" ry="118" fill="url(#${uid}_storm)" opacity="0.45"/>
    <path d="M214 14 L196 58 L224 66 L192 124" stroke="${s.accent}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
    <path d="M72 48 L96 84 L74 96 L108 134" stroke="${s.trim}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.72"/>

    <!-- Dorsal True Ice Spikes Erupting Behind Shoulders -->
    <path d="M188 92 L254 22 L236 108 Z" fill="url(#${uid}_ice)" stroke="#e0f2fe" stroke-width="1.6"/>
    <path d="M208 128 L286 72 L248 164 Z" fill="url(#${uid}_ice)" stroke="${s.accent}" stroke-width="1.5"/>
    <path d="M98 112 L48 56 L78 136 Z" fill="url(#${uid}_ice)" stroke="${s.trim}" stroke-width="1.4" opacity="0.9"/>

    <!-- Massive Polar Bear Shoulders & Fur Torso -->
    <path d="M14 336 C6 226, 22 140, 74 106 C108 84, 198 84, 238 114 C280 146, 294 230, 290 336 Z" fill="url(#${uid}_fur)" stroke="${s.secondary}" stroke-width="1.8"/>
    <!-- Fur Ruff & Shoulder Tufts -->
    <path d="M186 116 C228 112, 266 138, 282 172 L254 168 L272 204 L236 190 Z" fill="url(#${uid}_fur)"/>
    <path d="M56 146 L26 176 L58 184 L38 214 L74 206 Z" fill="url(#${uid}_fur)"/>

    <!-- Glowing Freljord War Runes on Left Arm & Chest -->
    <path d="M224 164 L246 188 L226 208 L248 236 M246 188 L266 182" stroke="${s.accent}" stroke-width="4.2" fill="none" stroke-linecap="round" opacity="0.88"/>
    <path d="M114 214 L138 238 L118 264 M154 226 L176 254" stroke="${s.trim}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0.72"/>

    <!-- Braided Mane & Carved Blue Freljord Rune-Stone Shoulder Bracers -->
    <path d="M168 104 C188 128, 184 188, 162 232 C142 268, 114 296, 122 328 C142 302, 166 266, 182 226 C198 182, 202 128, 184 102 Z" fill="${s.hair}" stroke="${s.secondary}" stroke-width="1.4"/>
    <g transform="translate(174 166) rotate(16)">
      <rect x="-20" y="-34" width="40" height="68" rx="14" fill="${s.secondary}" stroke="${s.trim}" stroke-width="2.2"/>
      <path d="M-8 -16 L10 0 L-8 16 M0 -20 V20" stroke="${s.accent}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    </g>
    <g transform="translate(96 164) rotate(-14)">
      <rect x="-15" y="-26" width="30" height="52" rx="11" fill="${s.secondary}" stroke="${s.trim}" stroke-width="2"/>
      <path d="M-5 -10 L6 2 L-5 12" stroke="${s.accent}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Ursine Head, Snout, Braids & Storm Eyes -->
    <g transform="translate(132 88)">
      <!-- Ears -->
      <circle cx="-26" cy="-32" r="13" fill="url(#${uid}_fur)" stroke="${s.secondary}" stroke-width="1.4"/>
      <circle cx="30" cy="-34" r="13" fill="url(#${uid}_fur)" stroke="${s.secondary}" stroke-width="1.4"/>
      <circle cx="-26" cy="-32" r="6" fill="${s.secondary}"/>
      <circle cx="30" cy="-34" r="6" fill="${s.secondary}"/>
      <!-- Skull & Mane -->
      <path d="M-42 -8 C-46 -46, 46 -46, 44 -4 C46 28, 28 52, 0 56 C-28 52, -40 28, -42 -8 Z" fill="url(#${uid}_fur)"/>
      <!-- Beard Tufts -->
      <path d="M-28 32 L-16 62 L-2 46 L12 64 L26 32 Z" fill="url(#${uid}_fur)"/>
      <!-- Furrow Brow & Glowing Lightning Eyes -->
      <path d="M-32 -14 L-8 -4 M32 -14 L8 -4" stroke="${s.secondary}" stroke-width="5.2" stroke-linecap="round"/>
      <ellipse cx="-16" cy="-4" rx="6.5" ry="3.4" fill="#06121e"/>
      <ellipse cx="16" cy="-4" rx="6.5" ry="3.4" fill="#06121e"/>
      <circle cx="-15" cy="-4" r="3.4" fill="${s.eye}"/>
      <circle cx="15" cy="-4" r="3.4" fill="${s.eye}"/>
      <!-- Bear Snout & Fangs -->
      <path d="M-18 6 Q0 -2 18 6 L15 26 Q0 34 -15 26 Z" fill="${s.primary}" stroke="${s.secondary}" stroke-width="1.4"/>
      <path d="M-10 10 L10 10 L6 19 L0 22 L-6 19 Z" fill="#0f172a"/>
      <path d="M-14 26 L14 26 L10 34 L-10 34 Z" fill="#090d16"/>
      <path d="M-11 26 L-8 33 L-5 26 M5 26 L8 33 L11 26" fill="#f8fafc"/>
    </g>

    <!-- Storm-Charged Right Paw & Claws -->
    <ellipse cx="78" cy="284" rx="54" ry="44" fill="url(#${uid}_storm)" opacity="0.62"/>
    <g transform="translate(76 284) rotate(-14)">
      <ellipse cx="0" cy="0" rx="34" ry="28" fill="url(#${uid}_fur)" stroke="${s.secondary}" stroke-width="1.8"/>
      <path d="M-24 14 L-36 38 L-14 20 M-6 18 L-10 46 L4 20 M12 16 L18 42 L22 14" fill="${s.blade}" stroke="#ffffff" stroke-width="1.1"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function zacSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('zac', 0)): string {
  const uid = `zc_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.56" cy="0.36" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.5" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_vatGlow" cx="0.6" cy="0.38" r="0.55">
        <stop offset="0" stop-color="${s.trim}" stop-opacity="0.7"/>
        <stop offset="0.45" stop-color="${s.primary}" stop-opacity="0.35"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_slime" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="${s.trim}"/>
        <stop offset="0.35" stop-color="${s.primary}"/>
        <stop offset="0.85" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="${s.cloak}"/>
      </linearGradient>
      <linearGradient id="${uid}_darkSlime" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </linearGradient>
      <radialGradient id="${uid}_orbTip" cx="0.5" cy="0.5" r="0.55">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.45" stop-color="${s.accent}"/>
        <stop offset="1" stop-color="${s.blade}"/>
      </radialGradient>
    </defs>`;

  const body = `
    <!-- Zaun Lab Vat Chambers & Emerald Rim Backlight -->
    <ellipse cx="182" cy="118" rx="135" ry="125" fill="url(#${uid}_vatGlow)"/>
    <g opacity="0.35">
      <rect x="18" y="34" width="66" height="196" rx="16" fill="#06201a" stroke="${s.trim}" stroke-width="1.5"/>
      <rect x="28" y="68" width="16" height="44" rx="8" fill="${s.primary}" opacity="0.65"/>
      <rect x="49" y="68" width="16" height="44" rx="8" fill="${s.primary}" opacity="0.55"/>
      <circle cx="52" cy="156" r="14" fill="none" stroke="${s.trim}" stroke-width="2"/>
    </g>

    <!-- Massive Right Support Leg & Left Elastic Back Arm -->
    <path d="M188 188 C222 146, 264 134, 294 170 L294 336 L224 336 C214 276, 198 228, 188 188 Z" fill="url(#${uid}_slime)" stroke="${s.trim}" stroke-width="1.6"/>
    <path d="M240 162 C258 176, 266 230, 262 292" stroke="${s.trim}" stroke-width="5" fill="none" opacity="0.6" stroke-linecap="round"/>

    <!-- Towering Gelatinous Upper Traps & Chest -->
    <path d="M108 164 C114 96, 138 36, 194 24 C236 16, 272 52, 262 114 C252 168, 224 214, 182 230 C138 242, 114 210, 108 164 Z" fill="url(#${uid}_slime)" stroke="${s.trim}" stroke-width="1.8"/>
    <!-- Translucent Internal Gel Bubbles & Muscle Masses -->
    <ellipse cx="176" cy="122" rx="34" ry="26" transform="rotate(-18 176 122)" fill="url(#${uid}_darkSlime)" opacity="0.55"/>
    <ellipse cx="212" cy="88" rx="28" ry="20" transform="rotate(14 212 88)" fill="${s.trim}" opacity="0.32"/>
    <circle cx="152" cy="162" r="13" fill="${s.trim}" opacity="0.3"/>
    <circle cx="204" cy="154" r="9" fill="${s.cloak}" opacity="0.55"/>

    <!-- Huge Foreground Melting Slime Arm & Fist (Left) -->
    <path d="M18 336 C16 244, 42 152, 92 134 C128 122, 162 158, 152 214 C144 260, 158 300, 174 336 Z" fill="url(#${uid}_slime)" stroke="${s.trim}" stroke-width="1.8"/>
    <ellipse cx="78" cy="242" rx="22" ry="38" transform="rotate(12 78 242)" fill="url(#${uid}_darkSlime)" opacity="0.48"/>
    <path d="M52 190 C44 226, 46 274, 56 306" stroke="${s.trim}" stroke-width="6" fill="none" opacity="0.72" stroke-linecap="round"/>
    <!-- Dripping Slime Drops -->
    <path d="M148 258 C144 276, 154 292, 150 308" stroke="${s.primary}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="150" cy="314" r="4.5" fill="${s.trim}"/>

    <!-- Signature Long Sweeping Head Tendril & Glowing Magenta Orb Tip -->
    <path d="M174 166 C172 114, 152 62, 110 42 C72 24, 52 54, 70 84 C78 96, 94 102, 102 98" fill="none" stroke="${s.primary}" stroke-width="16" stroke-linecap="round"/>
    <path d="M174 166 C172 114, 152 62, 110 42 C72 24, 52 54, 70 84 C78 96, 94 102, 102 98" fill="none" stroke="${s.trim}" stroke-width="5" stroke-linecap="round" opacity="0.82"/>
    <circle cx="104" cy="96" r="14" fill="url(#${uid}_orbTip)" opacity="0.85"/>
    <circle cx="104" cy="96" r="7" fill="#ffffff" opacity="0.9"/>

    <!-- Hunched Slime Head, Fierce Yellow Eyes & Jagged Maw -->
    <g transform="translate(174 198)">
      <path d="M-38 -18 C-42 -50, 34 -46, 36 -10 C38 28, 22 52, 0 54 C-24 54, -38 24, -38 -18 Z" fill="url(#${uid}_slime)" stroke="${s.trim}" stroke-width="1.8"/>
      <!-- Glowing Yellow Eyes -->
      <path d="M-24 -18 L-6 -10 L-18 -2 Z" fill="${s.eye}" stroke="#451a03" stroke-width="1"/>
      <path d="M22 -18 L4 -10 L16 -2 Z" fill="${s.eye}" stroke="#451a03" stroke-width="1"/>
      <!-- Jagged Dark Slime Grin -->
      <path d="M-24 6 Q0 -2 24 6 L18 32 L10 18 L2 34 L-6 18 L-14 32 Z" fill="#051910" stroke="${s.secondary}" stroke-width="1.4"/>
      <path d="M-16 6 L-12 15 L-8 6 M-4 6 L0 16 L4 6 M8 6 L12 15 L16 6" fill="${s.trim}" opacity="0.85"/>
    </g>

    <!-- Specular Wet Gel Highlights -->
    <ellipse cx="196" cy="48" rx="18" ry="8" transform="rotate(-14 196 48)" fill="#ffffff" opacity="0.55"/>
    <ellipse cx="104" cy="148" rx="14" ry="7" transform="rotate(-24 104 148)" fill="#ffffff" opacity="0.48"/>
    <ellipse cx="238" cy="162" rx="11" ry="6" transform="rotate(28 238 162)" fill="#ffffff" opacity="0.42"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function hecarimSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('hecarim', 0)): string {
  const uid = `hec_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_mist" cx="0.5" cy="0.45" r="0.58">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.52"/>
        <stop offset="0.55" stop-color="${s.cloak}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_armor" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.trim}" stop-opacity="0.6"/>
        <stop offset="0.35" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_mane" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.45" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="${s.accent}" stop-opacity="0.25"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.4" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <ellipse cx="150" cy="148" rx="145" ry="145" fill="url(#${uid}_mist)"/>
    <!-- Spectral Mist & Galloping Speed Streaks -->
    <path d="M10 218 Q76 196 156 210 Q232 222 292 192" stroke="${s.accent}" stroke-width="2.6" fill="none" opacity="0.48"/>
    <path d="M18 144 Q82 118 158 134 Q228 148 286 116" stroke="${s.trim}" stroke-width="1.8" fill="none" opacity="0.36"/>
    <path d="M22 288 C68 250, 124 238, 184 252 C232 262, 266 248, 290 226 L290 340 L10 340 Z" fill="${s.cloak}" opacity="0.42"/>

    <!-- Flowing Spectral Horsehair Plume Behind Helm -->
    <path d="M142 62 C110 42, 62 46, 26 84 C58 76, 94 78, 120 96 C82 96, 46 112, 20 144 C64 128, 102 126, 134 134 Z" fill="url(#${uid}_mane)" opacity="0.9"/>

    <!-- Warhorse Armored Body / Barding Silhouette -->
    <path d="M36 330 L56 254 C76 232, 114 224, 152 224 C194 224, 232 238, 260 272 L276 330 Z" fill="url(#${uid}_armor)" stroke="${s.trim}" stroke-width="1.6"/>
    <!-- Glowing Spectral Rib Vents on Warhorse Chest -->
    <path d="M174 256 L220 264 L214 274 L170 266 Z M178 276 L228 284 L222 294 L174 286 Z" fill="${s.accent}" opacity="0.82"/>
    <!-- Front Horse Crest Plate -->
    <path d="M150 222 L174 248 L150 288 L126 248 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="2"/>
    <path d="M150 232 L162 248 L150 272 L138 248 Z" fill="${s.accent}" opacity="0.88"/>

    <!-- Centaur Torso & Massive Spiked Pauldrons -->
    <path d="M98 228 L86 150 L150 134 L214 150 L202 228 Z" fill="url(#${uid}_armor)" stroke="${s.trim}" stroke-width="1.6"/>
    <!-- Glowing Soul Core on Chest -->
    <polygon points="150,152 168,176 150,208 132,176" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.8"/>
    <polygon points="150,160 160,176 150,196 140,176" fill="${s.eye}" opacity="0.95"/>

    <!-- Left & Right Jagged Shadow Isles Shoulder Pauldrons -->
    <path d="M44 176 L70 116 L112 132 L116 178 L66 196 Z" fill="url(#${uid}_armor)" stroke="${s.trim}" stroke-width="1.8"/>
    <path d="M52 126 L36 86 L74 114 Z M78 118 L72 78 L96 114 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.4"/>
    <path d="M256 176 L230 116 L188 132 L184 178 L234 196 Z" fill="url(#${uid}_armor)" stroke="${s.trim}" stroke-width="1.8"/>
    <path d="M248 126 L264 86 L226 114 Z M222 118 L228 78 L204 114 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.4"/>

    <!-- Iconic Twin-Pronged Shadow Isles Halberd / Glaive -->
    <g transform="translate(238 178) rotate(14)">
      <rect x="-5" y="-138" width="10" height="270" rx="3" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.5"/>
      <!-- Curved Crescent Outer Blade -->
      <path d="M4 -128 C46 -118, 62 -70, 32 -36 C16 -52, 8 -72, 4 -94 Z" fill="url(#${uid}_blade)" stroke="${s.trim}" stroke-width="1.6"/>
      <!-- Rear Spear Spike & Glowing Rune Core -->
      <path d="M-4 -120 L-34 -146 L-12 -96 Z" fill="url(#${uid}_blade)" stroke="${s.trim}" stroke-width="1.3"/>
      <polygon points="0,-152 10,-122 0,-108 -10,-122" fill="${s.trim}"/>
      <circle cx="8" cy="-88" r="7" fill="${s.eye}"/>
    </g>

    <!-- Horned Spectral Knight Helm & Twin Glowing Visor Eyes -->
    <g transform="translate(150 96)">
      <!-- Sweeping Bull/Warhorse Horns -->
      <path d="M-24 -10 C-48 -24, -62 -56, -42 -82 C-42 -56, -30 -36, -14 -24 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.8"/>
      <path d="M24 -10 C48 -24, 62 -56, 42 -82 C42 -56, 30 -36, 14 -24 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.8"/>
      <!-- Helmet Crown & Cheek Guards -->
      <path d="M-28 -16 L-16 -40 L0 -46 L16 -40 L28 -16 L24 24 L0 42 L-24 24 Z" fill="url(#${uid}_armor)" stroke="${s.trim}" stroke-width="1.8"/>
      <path d="M-16 -24 L0 -36 L16 -24 L8 6 L-8 6 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.2"/>
      <!-- Visor Dark Void & Blazing Spectral Eyes -->
      <path d="M-20 -4 L0 4 L20 -4 L16 18 L0 28 L-16 18 Z" fill="#03090c"/>
      <path d="M-17 0 L-4 5 L-13 9 Z" fill="${s.eye}"/>
      <path d="M17 0 L4 5 L13 9 Z" fill="${s.eye}"/>
      <!-- Armored Chin Grille -->
      <path d="M-10 18 L0 36 L10 18 L4 14 L-4 14 Z" fill="${s.trim}" opacity="0.8"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function dariusSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('darius', 0)): string {
  const uid = `dar_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.38" cy="0.34" r="0.86">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.54" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_slashGlow" cx="0.24" cy="0.28" r="0.62">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.72"/>
        <stop offset="0.48" stop-color="${s.cloak}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_plate" x1="0.08" y1="0" x2="0.92" y2="1">
        <stop offset="0" stop-color="#cbd5e1"/>
        <stop offset="0.38" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_trim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#5c4018"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#9a644b"/>
        <stop offset="1" stop-color="#5c3424"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8fafc"/>
        <stop offset="0.42" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Battlefield Crimson Slash Glow & Embers -->
    <ellipse cx="90" cy="112" rx="158" ry="158" fill="url(#${uid}_slashGlow)"/>
    <path d="M-20 120 Q85 45 215 18" stroke="${s.accent}" stroke-width="26" fill="none" opacity="0.26" stroke-linecap="round"/>
    <path d="M-10 184 Q72 115 162 56" stroke="#fbbf24" stroke-width="6" fill="none" opacity="0.34" stroke-linecap="round"/>
    <circle cx="48" cy="68" r="3" fill="#fde047" opacity="0.72"/>
    <circle cx="246" cy="54" r="2.4" fill="${s.accent}" opacity="0.78"/>
    <circle cx="72" cy="196" r="2.6" fill="#fb923c" opacity="0.65"/>

    <!-- Flowing Crimson Noxian War Cloak Behind Shoulders -->
    <path d="M24 336 C20 218, 56 126, 126 106 L256 96 C284 128, 294 176, 286 218 L244 206 L252 336 Z" fill="${s.cloak}" stroke="#2b0709" stroke-width="1.6"/>
    <path d="M188 104 C228 118, 266 156, 282 198 L244 196 L180 156 Z" fill="#450a0a" opacity="0.65"/>

    <!-- Muscular Right Arm & Massive Double-Crescent Noxian War Axe -->
    <g transform="translate(80 236)">
      <path d="M-26 -42 C-42 -8, -56 32, -62 72 L-22 86 C-12 46, 4 10, 22 -24 Z" fill="url(#${uid}_skin)" stroke="#4a2618" stroke-width="1.4"/>
      <!-- Iron Vambrace & Crimson Forearm Straps -->
      <path d="M-56 20 L-18 30 L-26 76 L-64 64 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="2.4"/>
    </g>
    <!-- Diagonal Heavy Axe Shaft Across Chest -->
    <g transform="translate(116 208) rotate(62)">
      <rect x="-7" y="-156" width="14" height="316" rx="3" fill="${s.secondary}" stroke="url(#${uid}_trim)" stroke-width="1.6"/>
      <!-- Massive Curved Crescent Noxian Axe Head (Bottom-Left Foreground) -->
      <path d="M-6 78 C-56 72, -88 116, -66 156 C-34 140, -14 114, -6 94 Z" fill="url(#${uid}_blade)" stroke="url(#${uid}_trim)" stroke-width="2"/>
      <path d="M6 74 C58 64, 96 108, 72 152 C38 138, 16 112, 6 92 Z" fill="url(#${uid}_blade)" stroke="url(#${uid}_trim)" stroke-width="2"/>
      <!-- Crimson Blood Edge Glow & Spine Spike -->
      <path d="M-66 156 C-74 128, -56 96, -24 84" stroke="${s.accent}" stroke-width="3.6" fill="none" opacity="0.88"/>
      <path d="M72 152 C80 124, 60 92, 26 82" stroke="${s.accent}" stroke-width="3.6" fill="none" opacity="0.88"/>
      <polygon points="0,152 12,110 0,94 -12,110" fill="url(#${uid}_trim)"/>
    </g>

    <!-- Heavy Gunmetal Chestplate & Bronze Trim -->
    <path d="M88 336 L82 228 L108 132 L198 132 L222 228 L216 336 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="2.4"/>
    <!-- Central Beveled Breastplate Cross-Armor -->
    <path d="M122 142 L182 142 L198 206 L154 252 L110 206 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="2.6"/>
    <path d="M154 144 L154 248" stroke="${s.secondary}" stroke-width="2.4" opacity="0.72"/>
    <!-- Crimson Noxian Neck Sash & Waist Sash -->
    <path d="M110 124 C104 164, 118 204, 134 226 L146 218 C132 190, 124 156, 128 124 Z" fill="${s.cloak}" stroke="#450a0a" stroke-width="1.2"/>
    <path d="M96 246 Q152 276 214 254 L222 288 Q154 310 92 278 Z" fill="${s.cloak}" stroke="#450a0a" stroke-width="1.4"/>
    <!-- Spiked Thigh Tasset -->
    <path d="M188 262 L248 250 L264 316 L196 328 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="2.2"/>
    <polygon points="214,258 206,228 228,252" fill="#cbd5e1" stroke="${s.secondary}" stroke-width="1.2"/>
    <polygon points="242,270 268,254 248,286" fill="#cbd5e1" stroke="${s.secondary}" stroke-width="1.2"/>

    <!-- Towering Asymmetrical Spiked Right Shoulder Pauldron (Splash Foreground!) -->
    <g transform="translate(88 134)">
      <path d="M-66 44 C-72 -18, -32 -54, 24 -48 L48 -8 L28 54 L-38 72 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="4.2"/>
      <path d="M-50 28 C-52 -12, -24 -38, 16 -34" stroke="#ffffff" stroke-width="2.2" fill="none" opacity="0.42"/>
      <!-- 3 Iconic Forged Steel Shoulder Spikes -->
      <polygon points="-24,-40 -36,-76 -6,-44" fill="url(#${uid}_blade)" stroke="${s.secondary}" stroke-width="1.4"/>
      <polygon points="-58,-4 -88,-16 -54,18" fill="url(#${uid}_blade)" stroke="${s.secondary}" stroke-width="1.4"/>
      <polygon points="-36,42 -64,64 -20,58" fill="url(#${uid}_blade)" stroke="${s.secondary}" stroke-width="1.4"/>
    </g>

    <!-- Left Armored Spiked Pauldron & Extended Left Arm -->
    <g transform="translate(222 124)">
      <path d="M-24 -28 C12 -44, 52 -24, 62 22 L18 42 L-26 24 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="3.6"/>
      <polygon points="36,-20 68,-44 48,-4" fill="url(#${uid}_blade)" stroke="${s.secondary}" stroke-width="1.3"/>
      <path d="M36 22 C66 28, 84 44, 96 64 L70 84 C56 66, 38 52, 16 44 Z" fill="url(#${uid}_skin)" stroke="#4a2618" stroke-width="1.4"/>
    </g>

    <!-- Sculpted Grimacing Darius Head, Scar & Silver-Streaked Temples -->
    <g transform="translate(154 96)">
      <!-- Strong Muscular Neck & Armored Gorget -->
      <path d="M-24 24 L24 24 L28 48 L-28 48 Z" fill="url(#${uid}_skin)"/>
      <path d="M-36 32 Q0 52 36 32 L32 50 Q0 68 -32 50 Z" fill="url(#${uid}_plate)" stroke="url(#${uid}_trim)" stroke-width="2.4"/>
      <!-- Chiseled Square Jaw & Face -->
      <path d="M-28 -24 C-30 -44, 28 -44, 28 -24 L26 14 L10 34 L-10 34 L-26 14 Z" fill="url(#${uid}_skin)" stroke="#5c3424" stroke-width="1.4"/>
      <!-- Heavy Furrowed Brows & Glowing Crimson-Stern Eyes -->
      <path d="M-22 -12 L-4 -5 L-20 -1 Z" fill="#18181b"/>
      <path d="M22 -12 L4 -5 L20 -1 Z" fill="#18181b"/>
      <ellipse cx="-12" cy="-5" rx="4.5" ry="2.2" fill="${s.eye}"/>
      <ellipse cx="12" cy="-5" rx="4.5" ry="2.2" fill="${s.eye}"/>
      <!-- Cheek Scar -->
      <path d="M-18 2 L-10 18" stroke="#7f1d1d" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Fierce Battle Roar Mouth -->
      <path d="M-12 14 Q0 10 12 14 L10 24 Q0 27 -10 24 Z" fill="#2a0909" stroke="#5c3424" stroke-width="1.1"/>
      <path d="M-9 15 H9 L8 18 H-8 Z" fill="#f8fafc"/>
      <!-- Swept-Back Hair with Signature Silver-Grey Temple Streaks -->
      <path d="M-30 -16 C-34 -42, -16 -56, 4 -54 C24 -54, 34 -38, 30 -16 C24 -28, 12 -32, 0 -30 C-14 -32, -24 -26, -30 -16 Z" fill="${s.hair}" stroke="#0f172a" stroke-width="1.2"/>
      <path d="M-28 -12 C-32 -26, -24 -36, -16 -38 C-20 -26, -22 -18, -22 -10 Z" fill="#cbd5e1" opacity="0.88"/>
      <path d="M28 -12 C32 -26, 24 -36, 16 -38 C20 -26, 22 -18, 22 -10 Z" fill="#cbd5e1" opacity="0.88"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function pantheonSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('pantheon', 0)): string {
  const uid = `pan_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.52" cy="0.3" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.54" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_plumeGlow" cx="0.5" cy="0.22" r="0.48">
        <stop offset="0" stop-color="${s.hair}" stop-opacity="0.72"/>
        <stop offset="0.5" stop-color="${s.blade}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}_shieldCore" cx="0.5" cy="0.5" r="0.55">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.38" stop-color="${s.accent}"/>
        <stop offset="1" stop-color="${s.cloak}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_bronze" x1="0.08" y1="0" x2="0.92" y2="1">
        <stop offset="0" stop-color="#fde68a"/>
        <stop offset="0.34" stop-color="${s.primary}"/>
        <stop offset="0.76" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#141114"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef9c3"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#6b4410"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#9e6b4d"/>
        <stop offset="1" stop-color="#5c3622"/>
      </linearGradient>
      <linearGradient id="${uid}_plume" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff7ed"/>
        <stop offset="0.45" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="${s.blade}" stop-opacity="0.18"/>
      </linearGradient>
      <linearGradient id="${uid}_spear" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fffbeb"/>
        <stop offset="0.45" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Mount Targon Dusty Storm Sky & Celestial Ruins Silhouettes -->
    <circle cx="154" cy="72" r="130" fill="url(#${uid}_plumeGlow)"/>
    <path d="M-20 120 Q45 55 110 105 L110 240 L-20 240 Z" fill="${s.bgOuter}" opacity="0.38"/>
    <path d="M210 70 Q265 40 330 85 L330 245 L210 245 Z" fill="${s.bgOuter}" opacity="0.42"/>
    <circle cx="104" cy="48" r="2.2" fill="#fde68a" opacity="0.72"/>
    <circle cx="198" cy="56" r="2.5" fill="${s.hair}" opacity="0.75"/>
    <circle cx="238" cy="182" r="2.2" fill="${s.blade}" opacity="0.7"/>

    <!-- Blazing Comet Plume Streaming from Spartan Helm -->
    <path d="M150 42 C118 14, 72 34, 88 78 C98 102, 128 96, 134 78 C118 82, 108 66, 118 50 C128 36, 146 38, 152 46 Z" fill="url(#${uid}_plume)" opacity="0.92"/>
    <path d="M164 46 C188 74, 210 116, 200 152 C192 128, 178 104, 158 84 Z" fill="url(#${uid}_plume)" opacity="0.74"/>
    <path d="M152 24 C178 24, 198 44, 192 68 C186 88, 172 104, 166 116 C168 90, 166 64, 152 44 Z" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.8"/>

    <!-- Tattered Royal-Blue Targon Shoulder Cloak & Trailing Tails -->
    <path d="M62 152 C88 122, 146 112, 196 124 L212 162 C188 176, 166 168, 146 154 L94 176 L62 152 Z" fill="${s.cloak}" stroke="#0b1736" stroke-width="1.6"/>
    <path d="M180 232 Q226 248 254 276 L214 282 L172 256 Z" fill="${s.cloak}" opacity="0.9"/>

    <!-- Muscular Bare Scarred Torso, Braided Shoulder Straps & Waist Sash -->
    <path d="M106 290 L102 186 L124 134 L190 138 L208 192 L198 290 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <!-- Aspect Scar Glow Across Chest -->
    <path d="M132 166 L176 218" stroke="#7f1d1d" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M135 169 L173 215" stroke="${s.blade}" stroke-width="1.2" opacity="0.65" stroke-linecap="round"/>
    <!-- Braided Shoulder Cords & Golden Cloak Clasp -->
    <path d="M130 136 Q138 174 128 214" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>
    <path d="M180 138 Q166 172 156 208" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>
    <circle cx="136" cy="142" r="9.5" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.6"/>

    <!-- Right Arm (background shoulder) & Belt Emblem -->
    <path d="M98 152 C74 166, 62 204, 68 242 L106 238 C108 206, 114 176, 124 154 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <path d="M104 236 Q152 254 198 238 L206 276 Q154 294 100 272 Z" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <circle cx="152" cy="252" r="14" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="2.4"/>
    <circle cx="152" cy="252" r="6" fill="#090d16"/>

    <!-- Diagonal Comet Spear Shaft & Twin-Winged Glowing Spearhead -->
    <g transform="translate(148 214) rotate(22)">
      <!-- Glowing Solar Trail Behind Spearhead -->
      <path d="M24 22 Q72 26 112 32" stroke="${s.blade}" stroke-width="4.5" fill="none" opacity="0.65" stroke-linecap="round"/>
      <!-- Spear Shaft -->
      <rect x="-152" y="-4" width="278" height="8" rx="3" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
      <!-- Spear Butt Blade (Top-Left) -->
      <polygon points="-164,0 -142,-8 -142,8" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1"/>
      <!-- Crimson Grip Wrap -->
      <rect x="26" y="-5" width="46" height="10" rx="2" fill="#991b1b" stroke="#450a0a" stroke-width="1"/>
      <!-- Twin Winged Side Fins + Glowing Eye Star Socket + Sharp Spear Tip (Bottom-Right) -->
      <polygon points="94,-10 120,-30 132,-12" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.4"/>
      <polygon points="94,10 120,30 132,12" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.4"/>
      <polygon points="106,0 132,-18 164,0 132,18" fill="url(#${uid}_spear)" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <circle cx="128" cy="0" r="6" fill="#fef9c3" stroke="${s.accent}" stroke-width="2"/>
    </g>

    <!-- Left Muscular Arm & Bronze Gauntlet Holding Comet Spear -->
    <path d="M188 150 C208 168, 222 198, 226 226 L194 234 C188 206, 178 182, 168 160 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <path d="M192 204 L228 214 L222 246 L186 236 Z" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="2"/>

    <!-- Sculpted Corinthian Helmet with Deep Shadow Visor & Glowing Aspect Eyes -->
    <g transform="translate(154 96)">
      <path d="M-20 26 L18 28 L22 50 L-22 48 Z" fill="url(#${uid}_skin)"/>
      <!-- Cheek Guards & Crest -->
      <path d="M-26 -14 C-28 -44, 24 -44, 26 -12 L22 28 L8 38 L-4 28 L-8 38 L-22 26 Z" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="2.4"/>
      <!-- Deep Dark T-Visor Recess -->
      <path d="M-16 -6 L16 -4 L12 8 L4 8 L2 28 L-4 28 L-6 8 L-14 8 Z" fill="#09070a"/>
      <!-- Glowing Fierce Aspect Eyes -->
      <ellipse cx="-8" cy="0" rx="4.2" ry="1.8" fill="${s.eye}"/>
      <ellipse cx="8" cy="1" rx="4.2" ry="1.8" fill="${s.eye}"/>
      <!-- Nose Guard Ridge -->
      <path d="M-2 -22 L4 -22 L3 14 L-1 14 Z" fill="url(#${uid}_gold)"/>
    </g>

    <!-- Iconic Massive Spiked Bronze Targon Shield (Bottom-Left Foreground!) -->
    <g transform="translate(76 268) rotate(-14)">
      <!-- Radial Rim Spikes -->
      <polygon points="-4,-56 4,-96 14,-56" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <polygon points="28,-46 54,-82 44,-36" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <polygon points="-38,-44 -68,-74 -26,-52" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <polygon points="-54,-8 -92,-16 -52,12" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <!-- Outer Bronze Shield Rim & Dark Inner Face -->
      <circle cx="0" cy="0" r="64" fill="url(#${uid}_bronze)" stroke="url(#${uid}_gold)" stroke-width="3.6"/>
      <circle cx="0" cy="0" r="48" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="2"/>
      <!-- Battle Notch Crack & Glowing Cyan Targon Energy Core -->
      <path d="M6 -46 L2 0 L12 44" stroke="#090d16" stroke-width="3" fill="none"/>
      <circle cx="0" cy="12" r="24" fill="url(#${uid}_shieldCore)"/>
      <circle cx="0" cy="12" r="10" fill="none" stroke="${s.accent}" stroke-width="3"/>
      <path d="M-22 22 Q-6 28 8 18" stroke="${s.accent}" stroke-width="2.5" fill="none" opacity="0.85"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function settSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('sett', 0)): string {
  const uid = `set_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.28" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.55" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_grit" cx="0.5" cy="0.5" r="0.55">
        <stop offset="0" stop-color="#fffbeb"/>
        <stop offset="0.35" stop-color="${s.blade}"/>
        <stop offset="0.72" stop-color="${s.accent}" stop-opacity="0.55"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_fur" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.28" stop-color="${s.cloak}"/>
        <stop offset="0.75" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="#0d090c"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef9c3"/>
        <stop offset="0.45" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#6b4410"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#b47958"/>
        <stop offset="1" stop-color="#6e3e28"/>
      </linearGradient>
      <linearGradient id="${uid}_hair" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fda4af"/>
        <stop offset="0.35" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="#581c2c"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Ionian Underground Pit Arena Backlight & Flying Gold Coins -->
    <ellipse cx="150" cy="82" rx="125" ry="96" fill="url(#${uid}_grit)" opacity="0.36"/>
    <ellipse cx="46" cy="248" rx="11" ry="7" transform="rotate(-24 46 248)" fill="url(#${uid}_gold)" opacity="0.82"/>
    <ellipse cx="256" cy="232" rx="9" ry="6" transform="rotate(28 256 232)" fill="url(#${uid}_gold)" opacity="0.78"/>
    <circle cx="84" cy="48" r="2.2" fill="${s.blade}" opacity="0.7"/>
    <circle cx="222" cy="54" r="2.4" fill="${s.accent}" opacity="0.72"/>

    <!-- Towering Spiked Vastayan Beast Fur Mantle Collar (Back Layer) -->
    <path d="M26 178 C36 122, 66 86, 102 68 L112 96 L150 94 L188 96 L198 68 C234 86, 264 122, 274 178 L244 218 L194 192 L106 192 L56 218 Z" fill="url(#${uid}_fur)" stroke="#12090e" stroke-width="2"/>
    <!-- Fiery Golden-Amber Fur Mane Spikes -->
    <polygon points="56,128 32,96 76,104" fill="url(#${uid}_fur)" stroke="${s.accent}" stroke-width="1.2"/>
    <polygon points="82,98 72,56 106,84" fill="url(#${uid}_fur)" stroke="${s.accent}" stroke-width="1.2"/>
    <polygon points="244,128 268,96 224,104" fill="url(#${uid}_fur)" stroke="${s.accent}" stroke-width="1.2"/>
    <polygon points="218,98 228,56 194,84" fill="url(#${uid}_fur)" stroke="${s.accent}" stroke-width="1.2"/>

    <!-- Bare Muscular Boss Torso, Collarbone & Gold V-Necklace -->
    <path d="M104 294 L98 182 L120 128 L180 128 L202 182 L196 294 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <!-- Sculpted Chest & Abs Definition -->
    <path d="M114 174 Q132 184 150 176 Q168 184 186 174" stroke="#6e3e28" stroke-width="2.4" fill="none"/>
    <path d="M150 162 V246 M132 198 H168 M134 218 H166 M136 238 H164" stroke="#7c452d" stroke-width="1.8" opacity="0.65" fill="none"/>
    <!-- Gold Boss Necklace & Belt Crest -->
    <path d="M126 128 L150 156 L174 128" stroke="url(#${uid}_gold)" stroke-width="5.2" fill="none" stroke-linejoin="round"/>
    <path d="M110 264 L150 282 L190 264 L196 312 L104 312 Z" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <polygon points="150,256 168,270 150,286 132,270" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.5"/>

    <!-- Sleeveless Pit-Boss Coat Lapels & Golden Beast-Head Pauldrons -->
    <path d="M90 142 L114 134 L118 266 L82 260 Z" fill="${s.primary}" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M210 142 L186 134 L182 266 L218 260 Z" fill="${s.primary}" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <!-- Sculpted Golden Beast Shoulder Crests -->
    <path d="M74 148 L108 118 L122 146 L94 166 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.8"/>
    <path d="M226 148 L192 118 L178 146 L206 166 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.8"/>

    <!-- Right Arm (Bandaged + Blazing Golden Grit Fist!) -->
    <path d="M84 156 C52 178, 40 218, 56 254 L92 246 C86 218, 92 186, 102 162 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <circle cx="68" cy="252" r="46" fill="url(#${uid}_grit)" opacity="0.88"/>
    <path d="M46 226 L88 220 L92 268 L50 274 Z" fill="#cbd5e1" stroke="${s.accent}" stroke-width="2.2"/>
    <path d="M48 240 H90 M50 254 H90" stroke="${s.blade}" stroke-width="2.4"/>

    <!-- Left Arm & Heavy Spiked Brass Knuckle Gauntlet -->
    <path d="M216 156 C248 178, 258 216, 244 252 L208 244 C214 216, 208 186, 198 162 Z" fill="url(#${uid}_skin)" stroke="#4c2818" stroke-width="1.4"/>
    <path d="M206 218 L248 224 L242 266 L202 260 Z" fill="#18181b" stroke="url(#${uid}_gold)" stroke-width="2.6"/>
    <circle cx="212" cy="248" r="5" fill="url(#${uid}_gold)"/>
    <circle cx="224" cy="252" r="5" fill="url(#${uid}_gold)"/>
    <circle cx="236" cy="250" r="5" fill="url(#${uid}_gold)"/>

    <!-- Vastayan Wolverine/Fox Ears, Jawline, Nose Scar & Swept Crimson-Pink Hair -->
    <g transform="translate(150 86)">
      <!-- Neck -->
      <path d="M-18 22 L18 22 L24 48 L-24 48 Z" fill="url(#${uid}_skin)"/>
      <!-- Vastayan Pointed Fox Ears -->
      <polygon points="-24,-10 -44,-46 -10,-28" fill="url(#${uid}_hair)" stroke="#2c0d16" stroke-width="1.6"/>
      <polygon points="-24,-14 -37,-37 -14,-25" fill="#1f1218"/>
      <polygon points="24,-10 44,-46 10,-28" fill="url(#${uid}_hair)" stroke="#2c0d16" stroke-width="1.6"/>
      <polygon points="24,-14 37,-37 14,-25" fill="#1f1218"/>
      <!-- Chiseled Head & Cheekbones -->
      <path d="M-24 -16 C-24 -42, 24 -42, 24 -16 L22 14 L8 32 L-8 32 L-22 14 Z" fill="url(#${uid}_skin)" stroke="#5c3622" stroke-width="1.4"/>
      <!-- Fierce Golden Eyes & Nose Scar -->
      <ellipse cx="-10" cy="-2" rx="4.5" ry="2.2" fill="${s.eye}"/>
      <ellipse cx="10" cy="-2" rx="4.5" ry="2.2" fill="${s.eye}"/>
      <path d="M-12 -8 L-5 -5 M12 -8 L5 -5" stroke="#2c1418" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-8 6 L10 12" stroke="#7f1d1d" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Confident Boss Smirk -->
      <path d="M-7 19 Q2 23 11 17" stroke="#5c281c" stroke-width="2" fill="none" stroke-linecap="round"/>
      <!-- Swept Crimson-Pink Hair Fringe over Right/Center Brow -->
      <path d="M-30 -12 C-34 -46, 22 -52, 32 -18 C24 -26, 12 -24, 4 -12 C-4 2, -16 4, -22 -4 C-18 -14, -24 -18, -30 -12 Z" fill="url(#${uid}_hair)" stroke="#3b0d1b" stroke-width="1.5"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function missfortuneSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('missfortune', 0)): string {
  const uid = `mf_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.56" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_aura" cx="0.5" cy="0.38" r="0.56">
        <stop offset="0" stop-color="${s.trim}" stop-opacity="0.52"/>
        <stop offset="0.45" stop-color="${s.accent}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_hair" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="#ff6b6b"/>
        <stop offset="0.28" stop-color="${s.hair}"/>
        <stop offset="0.72" stop-color="#991b1b"/>
        <stop offset="1" stop-color="#450a0a"/>
      </linearGradient>
      <linearGradient id="${uid}_hairHi" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fecaca" stop-opacity="0.8"/>
        <stop offset="0.5" stop-color="#fb7185" stop-opacity="0.5"/>
        <stop offset="1" stop-color="${s.hair}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${uid}_skin" cx="0.48" cy="0.36" r="0.68">
        <stop offset="0" stop-color="#fff0e8"/>
        <stop offset="0.55" stop-color="${s.skin}"/>
        <stop offset="1" stop-color="#c98b74"/>
      </radialGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef9c3"/>
        <stop offset="0.45" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#78350f"/>
      </linearGradient>
      <linearGradient id="${uid}_corset" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.35" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="#2a0612"/>
      </linearGradient>
      <linearGradient id="${uid}_velvet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#0b060d"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8fafc"/>
        <stop offset="0.48" stop-color="#94a3b8"/>
        <stop offset="1" stop-color="#334155"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Bilgewater Sunset Glow & Golden Sparkles -->
    <ellipse cx="150" cy="108" rx="132" ry="118" fill="url(#${uid}_aura)"/>
    <circle cx="52" cy="74" r="2.2" fill="${s.blade}" opacity="0.82"/>
    <circle cx="248" cy="64" r="2.6" fill="${s.trim}" opacity="0.78"/>
    <circle cx="72" cy="172" r="1.8" fill="#fef08a" opacity="0.65"/>
    <circle cx="234" cy="184" r="2.0" fill="${s.accent}" opacity="0.7"/>

    <!-- Lush Voluminous Wavy Crimson Hair (Back Cascade Layer) -->
    <path d="M84 88 C52 118, 38 176, 48 242 C54 274, 72 308, 98 320 C94 282, 102 238, 114 202 L186 202 C198 238, 206 282, 202 320 C228 308, 246 274, 252 242 C262 176, 248 118, 216 88 Z" fill="url(#${uid}_hair)" stroke="#2b070c" stroke-width="1.6"/>
    <!-- Flowing Silk Hair Waves & Lustrous Highlights -->
    <path d="M74 114 C56 150, 52 198, 66 248 C76 220, 82 184, 94 150" stroke="url(#${uid}_hairHi)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M226 114 C244 150, 248 198, 234 248 C224 220, 218 184, 206 150" stroke="url(#${uid}_hairHi)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M62 188 C54 222, 62 256, 78 286" stroke="#fda4af" stroke-width="2.2" opacity="0.45" fill="none" stroke-linecap="round"/>
    <path d="M238 188 C246 222, 238 256, 222 286" stroke="#fda4af" stroke-width="2.2" opacity="0.45" fill="none" stroke-linecap="round"/>

    <!-- Tricorne Pirate Plume Feather (Behind Hat Crown) -->
    <path d="M188 42 C222 14, 266 18, 274 44 C252 40, 236 46, 216 64 C202 74, 192 64, 188 42 Z" fill="${s.accent}" stroke="#4c0519" stroke-width="1.3"/>
    <path d="M196 46 C224 26, 254 28, 266 42" stroke="#fff1f2" stroke-width="2" fill="none" opacity="0.72" stroke-linecap="round"/>

    <!-- Ornate Gold-Trimmed Pirate Tricorne Hat -->
    <path d="M68 78 C86 64, 108 32, 150 28 C192 32, 214 64, 232 78 C206 94, 178 72, 150 74 C122 72, 94 94, 68 78 Z" fill="url(#${uid}_velvet)" stroke="url(#${uid}_gold)" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M104 66 C118 40, 134 32, 150 32 C166 32, 182 40, 196 66" fill="none" stroke="url(#${uid}_gold)" stroke-width="2" opacity="0.85"/>
    <!-- Hat Front Gold Emblem & Ruby Gem -->
    <polygon points="150,40 159,53 150,66 141,53" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
    <circle cx="150" cy="53" r="3.6" fill="${s.accent}"/>

    <!-- Graceful Bare Shoulders, Neck & Ruffled White Pirate Blouse + Laced Crimson Corset -->
    <path d="M132 132 L168 132 L174 164 L126 164 Z" fill="url(#${uid}_skin)"/>
    <path d="M84 198 C98 166, 122 158, 150 162 C178 158, 202 166, 216 198 L206 238 L94 238 Z" fill="url(#${uid}_skin)" stroke="#9f6956" stroke-width="1.1"/>
    <!-- Delicate Collarbone Shading -->
    <path d="M116 174 Q134 182 146 178 M184 174 Q166 182 154 178" stroke="#b97b65" stroke-width="1.4" fill="none" opacity="0.65" stroke-linecap="round"/>

    <!-- Ruffled Ivory Pirate Blouse & Gold Choker -->
    <path d="M131 146 Q150 154 169 146" stroke="${s.secondary}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="150" cy="150" r="4.2" fill="url(#${uid}_gold)"/>
    <path d="M86 200 C98 184, 118 184, 132 196 C142 190, 158 190, 168 196 C182 184, 202 184, 214 200 L204 226 C184 214, 166 218, 150 226 C134 218, 116 214, 96 226 Z" fill="#fff7ed" stroke="#e2c8b8" stroke-width="1.5"/>

    <!-- Fitted Hourglass Crimson-Gold Captain Corset & Captain Coat Lapels -->
    <path d="M104 210 L150 220 L196 210 L186 324 L114 324 Z" fill="url(#${uid}_corset)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <!-- Corset Gold Lacing -->
    <path d="M138 228 L162 240 M162 228 L138 240 M138 246 L162 258 M162 246 L138 258 M140 264 L160 276 M160 264 L140 276" stroke="url(#${uid}_gold)" stroke-width="2" stroke-linecap="round"/>
    <!-- Captain Coat Shoulders & Gold Epaulettes -->
    <path d="M72 206 C80 184, 102 182, 114 206 L112 318 L64 318 Z" fill="url(#${uid}_velvet)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M228 206 C220 184, 198 182, 186 206 L188 318 L236 318 Z" fill="url(#${uid}_velvet)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <ellipse cx="90" cy="196" rx="19" ry="8" transform="rotate(-14 90 196)" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
    <ellipse cx="210" cy="196" rx="19" ry="8" transform="rotate(14 210 196)" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
    <!-- Captain Sash & Golden Buckle -->
    <path d="M110 278 L192 264 L194 290 L108 302 Z" fill="${s.cloak}" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <circle cx="150" cy="282" r="10" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.4"/>
    <circle cx="150" cy="282" r="4.5" fill="${s.accent}"/>

    <!-- Pretty Delicate Feminine Face, Emerald Eyes, Rosy Cheeks & Wavy Front Curls -->
    <g transform="translate(150 102)">
      <!-- Gold Hoop Earrings -->
      <circle cx="-30" cy="14" r="6.5" fill="none" stroke="url(#${uid}_gold)" stroke-width="2.4"/>
      <circle cx="30" cy="14" r="6.5" fill="none" stroke="url(#${uid}_gold)" stroke-width="2.4"/>

      <!-- Soft Oval-Heart Chin & Jawline -->
      <path d="M-27 -12 C-28 -38, 28 -38, 27 -12 C27 8, 17 28, 0 36 C-17 28, -27 8, -27 -12 Z" fill="url(#${uid}_skin)" stroke="#b97b65" stroke-width="1.1"/>

      <!-- Soft Rose Cheek Blush -->
      <ellipse cx="-16" cy="10" rx="7.5" ry="4" fill="#fb7185" opacity="0.28"/>
      <ellipse cx="16" cy="10" rx="7.5" ry="4" fill="#fb7185" opacity="0.28"/>

      <!-- Expressive Luminous Emerald Eyes with Eyelashes & Catchlights -->
      <!-- Left Eye -->
      <path d="M-19 0 Q-12 -6 -5 0 Q-12 5 -19 0 Z" fill="#fffaf7"/>
      <circle cx="-12" cy="0" r="4.3" fill="${s.eye}"/>
      <circle cx="-12" cy="0" r="2.1" fill="#052e16"/>
      <circle cx="-13.6" cy="-1.6" r="1.4" fill="#ffffff"/>
      <circle cx="-10.3" cy="1.3" r="0.8" fill="#d1fae5"/>
      <path d="M-21 -1 Q-12 -8 -4 -0.5" stroke="#240b12" stroke-width="2.3" fill="none" stroke-linecap="round"/>
      <path d="M-21 -1 L-24 -3.5" stroke="#240b12" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Right Eye -->
      <path d="M5 0 Q12 -6 19 0 Q12 5 5 0 Z" fill="#fffaf7"/>
      <circle cx="12" cy="0" r="4.3" fill="${s.eye}"/>
      <circle cx="12" cy="0" r="2.1" fill="#052e16"/>
      <circle cx="10.4" cy="-1.6" r="1.4" fill="#ffffff"/>
      <circle cx="13.7" cy="1.3" r="0.8" fill="#d1fae5"/>
      <path d="M4 -0.5 Q12 -8 21 -1" stroke="#240b12" stroke-width="2.3" fill="none" stroke-linecap="round"/>
      <path d="M21 -1 L24 -3.5" stroke="#240b12" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Arched Auburn Brows -->
      <path d="M-21 -8 Q-12 -13 -5 -9" stroke="#7f1d1d" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <path d="M5 -9 Q12 -13 21 -8" stroke="#7f1d1d" stroke-width="1.9" fill="none" stroke-linecap="round"/>

      <!-- Delicate Nose & Beauty Mark -->
      <path d="M-1.5 9 Q0 12 2 10" stroke="#b97b65" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <circle cx="-9" cy="15" r="1.15" fill="#451a1a" opacity="0.85"/>

      <!-- Charming Confident Glossy Rose-Red Smile -->
      <path d="M-8 19 Q0 17 8 19 Q4 24.5 0 24.5 Q-4 24.5 -8 19 Z" fill="#e11d48" stroke="#881337" stroke-width="0.9"/>
      <path d="M-5 20.5 Q0 22 5 20.5" stroke="#fecdd3" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.85"/>

      <!-- Sculpted Parted Crimson Bangs & Cheek-Framing S-Waves -->
      <path d="M-32 -14 C-34 -34, -8 -42, 6 -34 C20 -40, 34 -30, 32 -12 C28 -18, 22 -18, 16 -10 C22 2, 26 20, 22 42 C18 26, 20 8, 12 -12 C2 -22, -8 -20, -14 -10 C-20 8, -20 26, -24 44 C-28 22, -26 2, -20 -12 C-24 -18, -28 -18, -32 -14 Z" fill="url(#${uid}_hair)" stroke="#3b0712" stroke-width="1.2"/>
      <path d="M-12 -26 Q-2 -20 10 -26" stroke="#fda4af" stroke-width="1.8" opacity="0.55" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Twin Ornate Bilgewater Flintlock Pistols ("Shock and Awe") -->
    <g transform="translate(52 248) rotate(-22)">
      <path d="M-14 14 Q-12 34 -24 46 L-10 50 Q2 32 4 14 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.5"/>
      <rect x="-12" y="-12" width="18" height="28" rx="3" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <path d="M-9 -48 L7 -48 L10 -10 L-12 -10 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <ellipse cx="-1" cy="-50" rx="10" ry="4" fill="url(#${uid}_gold)"/>
      <circle cx="-1" cy="-54" r="14" fill="url(#${uid}_aura)"/>
      <circle cx="-1" cy="-54" r="4" fill="#fef08a"/>
    </g>
    <g transform="translate(248 248) rotate(22) scale(-1 1)">
      <path d="M-14 14 Q-12 34 -24 46 L-10 50 Q2 32 4 14 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.5"/>
      <rect x="-12" y="-12" width="18" height="28" rx="3" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <path d="M-9 -48 L7 -48 L10 -10 L-12 -10 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <ellipse cx="-1" cy="-50" rx="10" ry="4" fill="url(#${uid}_gold)"/>
      <circle cx="-1" cy="-54" r="14" fill="url(#${uid}_aura)"/>
      <circle cx="-1" cy="-54" r="4" fill="#fef08a"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function leblancSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('leblanc', 0)): string {
  const uid = `lb_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.56" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_aura" cx="0.5" cy="0.4" r="0.56">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.52"/>
        <stop offset="0.45" stop-color="${s.trim}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_hair" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="#3b2654"/>
        <stop offset="0.45" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="#090512"/>
      </linearGradient>
      <radialGradient id="${uid}_skin" cx="0.48" cy="0.36" r="0.68">
        <stop offset="0" stop-color="#fff4ee"/>
        <stop offset="0.55" stop-color="${s.skin}"/>
        <stop offset="1" stop-color="#c99386"/>
      </radialGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef9c3"/>
        <stop offset="0.45" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#78350f"/>
      </linearGradient>
      <linearGradient id="${uid}_bodice" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.35" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_cloak" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.cloak}"/>
        <stop offset="1" stop-color="#17041c"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Black Rose Mirror Aura & Floating Shimmer Petals -->
    <ellipse cx="150" cy="112" rx="135" ry="120" fill="url(#${uid}_aura)"/>
    <path d="M46 78 C54 68, 64 74, 58 84 C52 86, 46 84, 46 78 Z" fill="${s.accent}" opacity="0.72"/>
    <path d="M248 70 C256 60, 266 66, 260 76 C254 78, 248 76, 248 70 Z" fill="${s.trim}" opacity="0.75"/>
    <circle cx="64" cy="176" r="2.2" fill="${s.blade}" opacity="0.8"/>
    <circle cx="236" cy="182" r="2.4" fill="${s.accent}" opacity="0.78"/>

    <!-- High Regal Feathered Collar & Asymmetric Magenta-Plum Cloak -->
    <path d="M74 166 C56 206, 48 258, 56 322 L244 322 C252 258, 244 206, 226 166 C204 186, 178 198, 150 202 C122 198, 96 186, 74 166 Z" fill="url(#${uid}_cloak)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M76 164 C90 132, 114 128, 128 162 L116 196 C98 188, 84 178, 76 164 Z" fill="url(#${uid}_cloak)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <path d="M224 164 C210 132, 186 128, 172 162 L184 196 C202 188, 216 178, 224 164 Z" fill="url(#${uid}_cloak)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>

    <!-- Sleek Chin-Length Bob Hair (Back & Side Layer) -->
    <path d="M88 94 C72 118, 72 154, 88 180 C102 172, 110 156, 114 142 L186 142 C190 156, 198 172, 212 180 C228 154, 228 118, 212 94 Z" fill="url(#${uid}_hair)" stroke="#090512" stroke-width="1.5"/>

    <!-- Graceful Neck, Collarbone & Black Rose Choker -->
    <path d="M132 132 L168 132 L174 168 L126 168 Z" fill="url(#${uid}_skin)"/>
    <path d="M90 198 C102 166, 124 160, 150 164 C176 160, 198 166, 210 198 L202 238 L98 238 Z" fill="url(#${uid}_skin)" stroke="#a87066" stroke-width="1.1"/>
    <path d="M118 176 Q135 184 146 180 M182 176 Q165 184 154 180" stroke="#b97b6d" stroke-width="1.4" fill="none" opacity="0.65" stroke-linecap="round"/>

    <!-- Velvet Choker & Black Rose Brooch -->
    <path d="M130 148 Q150 156 170 148" stroke="${s.secondary}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <polygon points="150,144 157,151 150,159 143,151" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1"/>
    <circle cx="150" cy="151" r="2.8" fill="${s.accent}"/>

    <!-- Sculpted Noir-Violet & Gold Filigree Corset Bodice -->
    <path d="M102 204 C122 222, 138 226, 150 218 C162 226, 178 222, 198 204 L188 324 L112 324 Z" fill="url(#${uid}_bodice)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <path d="M126 226 L150 248 L174 226 M132 252 L150 274 L168 252 M136 278 L150 298 L164 278" stroke="url(#${uid}_gold)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="150,236 158,248 150,260 142,248" fill="${s.accent}" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
    <!-- Ornate Shoulder Pauldron Filigree -->
    <path d="M84 198 Q98 182 114 198 L108 224 Q94 218 84 198 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
    <path d="M216 198 Q202 182 186 198 L192 224 Q206 218 216 198 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>

    <!-- Black Rose Sorceress Crown (Perched Gracefully Above Forehead) -->
    <g transform="translate(150 64)">
      <path d="M-42 10 C-48 -14, -36 -30, -24 -38 C-26 -18, -20 -4, -10 2 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.3"/>
      <path d="M42 10 C48 -14, 36 -30, 24 -38 C26 -18, 20 -4, 10 2 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.3"/>
      <path d="M-24 6 L-14 -24 L0 -8 L14 -24 L24 6 Z" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="2"/>
      <polygon points="0,-24 9,-7 0,10 -9,-7" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
      <polygon points="0,-19 5,-7 0,5 -5,-7" fill="${s.accent}"/>
    </g>

    <!-- Pretty Enchantress Face Centered at (150, 102) -->
    <g transform="translate(150 102)">
      <!-- Drop Jewel Earrings -->
      <polygon points="-30,10 -26,18 -30,26 -34,18" fill="${s.accent}" stroke="url(#${uid}_gold)" stroke-width="1.2"/>
      <polygon points="30,10 34,18 30,26 26,18" fill="${s.accent}" stroke="url(#${uid}_gold)" stroke-width="1.2"/>

      <!-- Delicate Oval-Heart Face Contour -->
      <path d="M-26 -12 C-27 -37, 27 -37, 26 -12 C26 8, 16 28, 0 36 C-16 28, -26 8, -26 -12 Z" fill="url(#${uid}_skin)" stroke="#b3786e" stroke-width="1.1"/>

      <!-- Subtle Enchanting Rose Cheek Tint -->
      <ellipse cx="-16" cy="10" rx="7" ry="3.8" fill="#e879f9" opacity="0.22"/>
      <ellipse cx="16" cy="10" rx="7" ry="3.8" fill="#e879f9" opacity="0.22"/>

      <!-- Classic LeBlanc Under-Eye Arcane Beauty Markings -->
      <path d="M-12 5 L-13 10" stroke="${s.primary}" stroke-width="1.6" stroke-linecap="round" opacity="0.78"/>
      <path d="M12 5 L13 10" stroke="${s.primary}" stroke-width="1.6" stroke-linecap="round" opacity="0.78"/>

      <!-- Luminous Almond Eyes with Violet Eyeshadow & Winged Eyeliner -->
      <path d="M-20 0 Q-12 -6.5 -4.5 0 Q-12 4.8 -20 0 Z" fill="#fffaf9"/>
      <circle cx="-12" cy="0" r="4.2" fill="${s.eye}"/>
      <circle cx="-12" cy="0" r="2.0" fill="#0f172a"/>
      <circle cx="-13.6" cy="-1.6" r="1.4" fill="#ffffff"/>
      <circle cx="-10.4" cy="1.2" r="0.8" fill="#e9d5ff"/>
      <path d="M-22 -1 Q-12 -8.5 -4 -0.5" stroke="#180a1e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M-22 -1 L-25.5 -4" stroke="#180a1e" stroke-width="1.7" stroke-linecap="round"/>

      <path d="M4.5 0 Q12 -6.5 20 0 Q12 4.8 4.5 0 Z" fill="#fffaf9"/>
      <circle cx="12" cy="0" r="4.2" fill="${s.eye}"/>
      <circle cx="12" cy="0" r="2.0" fill="#0f172a"/>
      <circle cx="10.4" cy="-1.6" r="1.4" fill="#ffffff"/>
      <circle cx="13.6" cy="1.2" r="0.8" fill="#e9d5ff"/>
      <path d="M4 -0.5 Q12 -8.5 22 -1" stroke="#180a1e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M22 -1 L25.5 -4" stroke="#180a1e" stroke-width="1.7" stroke-linecap="round"/>

      <!-- Arched Brows -->
      <path d="M-21 -8 Q-12 -13.5 -5 -8.5" stroke="${s.hair}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <path d="M5 -8.5 Q12 -13.5 21 -8" stroke="${s.hair}" stroke-width="1.9" fill="none" stroke-linecap="round"/>

      <!-- Delicate Nose & Alluring Glossy Plum-Rose Smirk -->
      <path d="M-1.5 9 Q0 12 2 10" stroke="#b3786e" stroke-width="1.35" fill="none" stroke-linecap="round"/>
      <path d="M-8 19 Q0 16.8 8 19 Q4 24.5 0 24.5 Q-4 24.5 -8 19 Z" fill="#be185d" stroke="#500724" stroke-width="0.9"/>
      <path d="M-5 20.4 Q0 22 5 20.4" stroke="#fbcfe8" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.88"/>

      <!-- Sleek Asymmetrical Parted Bob Bangs & Cheek Strands -->
      <path d="M-30 -12 C-32 -34, -8 -42, 6 -34 C22 -40, 32 -28, 30 -12 C26 -18, 20 -18, 16 -10 C22 4, 24 22, 18 42 C16 24, 18 6, 10 -12 C0 -22, -10 -18, -16 -8 C-22 6, -22 24, -18 42 C-24 22, -26 4, -22 -12 C-25 -18, -28 -16, -30 -12 Z" fill="url(#${uid}_hair)" stroke="#090512" stroke-width="1.2"/>
      <path d="M-10 -24 Q0 -18 12 -24" stroke="${s.accent}" stroke-width="1.6" opacity="0.45" fill="none" stroke-linecap="round"/>
    </g>

    <!-- Ornate Black Rose Arcane Staff (Right Foreground) -->
    <g transform="translate(242 182) rotate(14)">
      <rect x="-3.5" y="18" width="7" height="140" rx="3" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
      <circle cx="0" cy="-6" r="24" fill="url(#${uid}_aura)"/>
      <circle cx="0" cy="-6" r="18" fill="none" stroke="url(#${uid}_gold)" stroke-width="4.2"/>
      <circle cx="0" cy="-6" r="11" fill="none" stroke="${s.accent}" stroke-width="2.2"/>
      <polygon points="0,-24 6,-12 0,0 -6,-12" fill="url(#${uid}_gold)"/>
      <circle cx="0" cy="-6" r="6.5" fill="${s.accent}"/>
      <circle cx="-1.5" cy="-7.5" r="2.2" fill="#ffffff"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function lucianSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('lucian', 0)): string {
  const uid = `luc_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.55" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_aura" cx="0.5" cy="0.45" r="0.56">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.62"/>
        <stop offset="0.45" stop-color="${s.blade}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}_skin" cx="0.46" cy="0.35" r="0.72">
        <stop offset="0" stop-color="#a56a4c"/>
        <stop offset="0.55" stop-color="${s.skin}"/>
        <stop offset="1" stop-color="#3c1e12"/>
      </radialGradient>
      <linearGradient id="${uid}_coat" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.55" stop-color="${s.cloak}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef3c7"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#78350f"/>
      </linearGradient>
      <linearGradient id="${uid}_hair" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2c2832"/>
        <stop offset="0.55" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="#07070b"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#f8fafc"/>
        <stop offset="0.5" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="#475569"/>
      </linearGradient>
    </defs>
  `;

  const body = `
    <!-- Sentinel Light Halo & Purifying Embers -->
    <ellipse cx="150" cy="126" rx="140" ry="125" fill="url(#${uid}_aura)"/>
    <path d="M150 20 L153 38 L170 41 L153 44 L150 62 L147 44 L130 41 L147 38 Z" fill="${s.accent}" opacity="0.62"/>
    <circle cx="52" cy="96" r="2.3" fill="${s.blade}" opacity="0.8"/>
    <circle cx="248" cy="108" r="2.3" fill="${s.accent}" opacity="0.8"/>

    <!-- Back Swept Dreadlocks Fan -->
    <g fill="url(#${uid}_hair)" stroke="#07070c" stroke-width="1.3">
      <path d="M104 72 C74 84, 58 118, 66 164 C74 146, 84 128, 96 112 Z"/>
      <path d="M196 72 C226 84, 242 118, 234 164 C226 146, 216 128, 204 112 Z"/>
      <path d="M112 60 C84 62, 62 92, 58 134 C72 114, 86 98, 104 88 Z"/>
      <path d="M188 60 C216 62, 238 92, 242 134 C228 114, 214 98, 196 88 Z"/>
    </g>

    <!-- High-Collar Sentinel Trench Coat & Armor Torso -->
    <path d="M58 214 C72 174, 98 158, 126 154 L174 154 C202 158, 228 174, 242 214 L254 326 L46 326 Z" fill="url(#${uid}_coat)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <!-- Upright Sculpted Trench Collars -->
    <path d="M96 174 L112 126 L132 156 L124 196 Z" fill="url(#${uid}_coat)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M204 174 L188 126 L168 156 L176 196 Z" fill="url(#${uid}_coat)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M108 138 L124 156 M192 138 L176 156" stroke="${s.accent}" stroke-width="2.2" stroke-linecap="round"/>

    <!-- Dark Sentinel Inner Vest & Glowing Stone Core -->
    <path d="M118 164 L150 202 L182 164 L178 326 L122 326 Z" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
    <path d="M126 206 L150 228 L174 206" stroke="url(#${uid}_gold)" stroke-width="2.2" fill="none"/>
    <polygon points="150,188 162,205 150,224 138,205" fill="url(#${uid}_gold)" stroke="#1e293b" stroke-width="1.4"/>
    <polygon points="150,193 158,205 150,218 142,205" fill="${s.accent}"/>
    <circle cx="150" cy="205" r="4.2" fill="#e0f2fe"/>

    <!-- Sculpted Shoulder Pauldrons -->
    <path d="M62 204 C76 172, 102 166, 118 186 L108 214 L64 218 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M238 204 C224 172, 198 166, 182 186 L192 214 L236 218 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="2"/>
    <path d="M74 196 L104 192 M226 196 L196 192" stroke="${s.accent}" stroke-width="2.5" stroke-linecap="round"/>

    <!-- Strong Muscular Neck & Jaw Shadow -->
    <path d="M128 128 L172 128 L176 168 L124 168 Z" fill="url(#${uid}_skin)"/>
    <path d="M128 136 Q150 154 172 136" fill="#2d150b" opacity="0.5"/>

    <!-- Chiseled Sentinel Face Centered at (150, 100) -->
    <g transform="translate(150 100)">
      <!-- Strong Square Jaw & Cheekbones -->
      <path d="M-28 -16 C-30 -40, 30 -40, 28 -16 C28 6, 22 24, 10 34 L0 38 L-10 34 C-22 24, -28 6, -28 -16 Z" fill="url(#${uid}_skin)" stroke="#3c1e12" stroke-width="1.3"/>
      <!-- Cheekbone Highlights -->
      <path d="M-22 4 Q-15 10 -10 16 M22 4 Q15 10 10 16" stroke="#532b19" stroke-width="1.4" fill="none" opacity="0.65"/>

      <!-- Furrowed Determined Brows & Intense Sentinel Eyes -->
      <path d="M-23 -8 L-5 -3" stroke="#0d090a" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M23 -8 L5 -3" stroke="#0d090a" stroke-width="3.2" stroke-linecap="round"/>

      <path d="M-21 -1 Q-13 -5 -6 0 Q-13 3.5 -21 -1 Z" fill="#f8fafc"/>
      <circle cx="-13.5" cy="-1" r="3.4" fill="${s.eye}"/>
      <circle cx="-13.5" cy="-1" r="1.5" fill="#0c4a6e"/>
      <circle cx="-14.6" cy="-2.1" r="1.1" fill="#ffffff"/>

      <path d="M6 0 Q13 -5 21 -1 Q13 3.5 6 0 Z" fill="#f8fafc"/>
      <circle cx="13.5" cy="-1" r="3.4" fill="${s.eye}"/>
      <circle cx="13.5" cy="-1" r="1.5" fill="#0c4a6e"/>
      <circle cx="12.4" cy="-2.1" r="1.1" fill="#ffffff"/>

      <!-- Nose Bridge & Firm Resolved Mouth -->
      <path d="M0 -4 L-1 10 Q0 13 3 11" stroke="#3c1e12" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M-9 20 Q0 18 9 20" stroke="#2c140b" stroke-width="2.2" fill="none" stroke-linecap="round"/>

      <!-- Sculpted Goatee & Chin Beard -->
      <path d="M-11 18 C-14 28, -9 37, 0 39 C9 37, 14 28, 11 18 C7 22, -7 22, -11 18 Z" fill="url(#${uid}_hair)" opacity="0.9"/>
      <path d="M-8 17 Q0 14 8 17" stroke="url(#${uid}_hair)" stroke-width="2.6" fill="none" stroke-linecap="round"/>

      <!-- Iconic Swept Dreadlocks Forehead & Temples with Gold Clasps -->
      <g fill="url(#${uid}_hair)" stroke="#06060a" stroke-width="1.2">
        <path d="M-28 -16 C-26 -36, -6 -44, 14 -38 C28 -34, 34 -20, 30 -8 C22 -20, 8 -26, -10 -22 C-18 -20, -24 -12, -28 -16 Z"/>
        <path d="M-26 -24 C-38 -10, -40 16, -32 40 C-26 24, -24 6, -20 -14 Z"/>
        <path d="M24 -24 C38 -10, 42 16, 34 42 C28 24, 24 6, 20 -14 Z"/>
        <path d="M-14 -36 C-28 -26, -34 -4, -30 22 C-24 6, -20 -14, -8 -28 Z"/>
        <path d="M12 -36 C28 -26, 36 -4, 32 22 C26 6, 20 -14, 6 -28 Z"/>
      </g>
      <!-- Gold Hair Clasps -->
      <rect x="-34" y="6" width="6" height="4" rx="1" fill="url(#${uid}_gold)"/>
      <rect x="28" y="8" width="6" height="4" rx="1" fill="url(#${uid}_gold)"/>
    </g>

    <!-- Twin Relic Pistols ("Lightslinger") Aimed Forward with Radiant Sentinel Glow -->
    <g transform="translate(56 242) rotate(-18)">
      <path d="M-10 10 L-16 42 L-4 44 L4 12 Z" fill="url(#${uid}_gold)" stroke="#1e293b" stroke-width="1.3"/>
      <rect x="-12" y="-16" width="22" height="30" rx="3" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <path d="M-8 -58 L8 -58 L11 -14 L-11 -14 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <rect x="-3" y="-52" width="6" height="36" rx="2" fill="${s.accent}"/>
      <circle cx="0" cy="-62" r="15" fill="url(#${uid}_aura)"/>
      <polygon points="0,-74 4,-62 0,-50 -4,-62" fill="#e0f2fe"/>
      <polygon points="-12,-62 0,-58 12,-62 0,-66" fill="#e0f2fe"/>
    </g>
    <g transform="translate(244 242) rotate(18) scale(-1 1)">
      <path d="M-10 10 L-16 42 L-4 44 L4 12 Z" fill="url(#${uid}_gold)" stroke="#1e293b" stroke-width="1.3"/>
      <rect x="-12" y="-16" width="22" height="30" rx="3" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <path d="M-8 -58 L8 -58 L11 -14 L-11 -14 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <rect x="-3" y="-52" width="6" height="36" rx="2" fill="${s.accent}"/>
      <circle cx="0" cy="-62" r="15" fill="url(#${uid}_aura)"/>
      <polygon points="0,-74 4,-62 0,-50 -4,-62" fill="#e0f2fe"/>
      <polygon points="-12,-62 0,-58 12,-62 0,-66" fill="#e0f2fe"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function masteryiSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('masteryi', 0)): string {
  const uid = `yi_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_aura" cx="0.5" cy="0.4" r="0.55">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.58"/>
        <stop offset="0.58" stop-color="${s.cloak}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}_lens" cx="0.4" cy="0.35" r="0.65">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.45" stop-color="${s.eye}"/>
        <stop offset="1" stop-color="${s.primary}"/>
      </radialGradient>
      <linearGradient id="${uid}_armor" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.55" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#05080d"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#713f12"/>
      </linearGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="0.48" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="${s.accent}"/>
      </linearGradient>
      <linearGradient id="${uid}_hair" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#334155"/>
        <stop offset="0.45" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="#04060b"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;

  const body = `
    <circle cx="150" cy="128" r="136" fill="url(#${uid}_aura)"/>
    <!-- Cosmic Wuju Speed Arcs -->
    <g opacity="0.72" fill="none" stroke-linecap="round">
      <path d="M18 214 C74 148, 224 146, 286 196" stroke="${s.accent}" stroke-width="2.6" stroke-dasharray="14 8"/>
      <path d="M26 94 C98 42, 206 42, 278 96" stroke="${s.trim}" stroke-width="1.8" opacity="0.65"/>
      <path d="M12 246 L94 206 M288 122 L206 164" stroke="${s.blade}" stroke-width="2.2" opacity="0.55"/>
    </g>

    <!-- Sweeping High Topknot Plume & Flowing Ionian Sash -->
    <path d="M148 56 C132 16, 178 12, 228 24 C252 30, 266 54, 246 72 C222 58, 186 58, 160 72 Z" fill="url(#${uid}_hair)" stroke="#06080f" stroke-width="1.6"/>
    <path d="M168 38 C206 24, 248 36, 272 64" stroke="${s.accent}" stroke-width="2.4" fill="none" opacity="0.6" stroke-linecap="round"/>
    <path d="M150 182 C96 196, 56 232, 34 294 L72 298 C88 244, 118 216, 154 204 Z" fill="${s.cloak}" stroke="${s.trim}" stroke-width="1.5" opacity="0.92"/>

    <!-- Layered Wuju Pauldrons with Curved Upward Horn Guards & Chest Armor -->
    <g>
      <path d="M36 226 C42 184, 80 166, 114 176 L112 222 L56 244 Z" fill="url(#${uid}_armor)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
      <path d="M38 196 C26 176, 36 150, 62 152 C52 166, 58 184, 74 190 Z" fill="url(#${uid}_gold)"/>
      <path d="M264 226 C258 184, 220 166, 186 176 L188 222 L244 244 Z" fill="url(#${uid}_armor)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
      <path d="M262 196 C274 176, 264 150, 238 152 C248 166, 242 184, 226 190 Z" fill="url(#${uid}_gold)"/>

      <!-- Central Cuirass & Emerald Jade Medallion -->
      <path d="M98 178 L150 194 L202 178 L216 326 L84 326 Z" fill="url(#${uid}_armor)" stroke="url(#${uid}_gold)" stroke-width="2"/>
      <path d="M116 194 L150 264 L184 194" fill="none" stroke="url(#${uid}_gold)" stroke-width="2.6"/>
      <polygon points="150,206 164,228 150,252 136,228" fill="url(#${uid}_lens)" stroke="url(#${uid}_gold)" stroke-width="2"/>
      <path d="M126 270 H174 L166 286 H134 Z" fill="${s.primary}" stroke="url(#${uid}_gold)" stroke-width="1.5"/>
    </g>

    <!-- High Armored Collar & Masked Lower Face -->
    <path d="M118 164 L150 184 L182 164 L172 196 L128 196 Z" fill="${s.secondary}" stroke="url(#${uid}_gold)" stroke-width="1.8"/>

    <!-- Head & Iconic 7-Lens Cosmic Wuju Goggles Helmet -->
    <g transform="translate(150 116)">
      <!-- Helm Dome & Crest -->
      <path d="M-38 -12 C-42 -48, -16 -64, 0 -64 C16 -64, 42 -48, 38 -12 L34 26 C24 44, 12 52, 0 54 C-12 52, -24 44, -34 26 Z" fill="url(#${uid}_armor)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
      <!-- Topknot Gold Hairband -->
      <rect x="-12" y="-72" width="24" height="12" rx="4" fill="url(#${uid}_gold)" stroke="#111827" stroke-width="1.4"/>
      <!-- Ventilated Mask Plate -->
      <path d="M-26 14 L0 22 L26 14 L22 40 L0 52 L-22 40 Z" fill="#0b1220" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <path d="M-14 28 L0 34 L14 28 M-10 38 L0 43 L10 38" stroke="${s.trim}" stroke-width="1.5" fill="none" opacity="0.8"/>

      <!-- 7 Iconic Optical Visor Lenses (Top 1, Mid 3, Lower 2, Center Chin 1) -->
      <g filter="url(#${uid}_glow)">
        <!-- Top center optical lens -->
        <circle cx="0" cy="-34" r="9.2" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
        <circle cx="0" cy="-34" r="6.4" fill="url(#${uid}_lens)"/>
        <circle cx="-2" cy="-36" r="2" fill="#ffffff" opacity="0.9"/>

        <!-- Middle row 3 primary optical lenses -->
        <circle cx="-20" cy="-14" r="9.6" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
        <circle cx="-20" cy="-14" r="6.8" fill="url(#${uid}_lens)"/>
        <circle cx="-22" cy="-16" r="2" fill="#ffffff" opacity="0.9"/>

        <circle cx="0" cy="-15" r="8.2" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="2"/>
        <circle cx="0" cy="-15" r="5.6" fill="url(#${uid}_lens)"/>
        <circle cx="-1.8" cy="-16.8" r="1.7" fill="#ffffff" opacity="0.9"/>

        <circle cx="20" cy="-14" r="9.6" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
        <circle cx="20" cy="-14" r="6.8" fill="url(#${uid}_lens)"/>
        <circle cx="18" cy="-16" r="2" fill="#ffffff" opacity="0.9"/>

        <!-- Lower cheek 2 lenses + nose bridge 1 -->
        <circle cx="-15" cy="5" r="7.4" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="1.9"/>
        <circle cx="-15" cy="5" r="4.8" fill="url(#${uid}_lens)"/>
        <circle cx="15" cy="5" r="7.4" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="1.9"/>
        <circle cx="15" cy="5" r="4.8" fill="url(#${uid}_lens)"/>
        <circle cx="0" cy="6" r="5.4" fill="#09101a" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
        <circle cx="0" cy="6" r="3.4" fill="url(#${uid}_lens)"/>
      </g>
    </g>

    <!-- Diagonal Foregrounded Wuju Ring-Pommel Katana with Luminous Rune Edge -->
    <g transform="translate(208 228) rotate(-38)">
      <!-- Glowing Aura Arc Behind Katana -->
      <path d="M-8 -168 C22 -96, 22 -14, -4 34" stroke="${s.accent}" stroke-width="9" fill="none" opacity="0.35" stroke-linecap="round"/>
      <!-- Curved Katana Blade -->
      <path d="M-7 6 L-5 -162 Q1 -188 12 -192 Q9 -150 8 6 Z" fill="url(#${uid}_blade)" stroke="#ffffff" stroke-width="1.1"/>
      <!-- Glowing Fuller Groove -->
      <path d="M0 -8 L1 -156" stroke="${s.accent}" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Signature Spine Rings along Blade Base -->
      <circle cx="10" cy="-22" r="4.2" fill="none" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <circle cx="10" cy="-38" r="3.6" fill="none" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
      <!-- Tsuba Guard & Tsuka Hilt & Iconic Ring Pommel -->
      <rect x="-15" y="4" width="30" height="7" rx="3" fill="url(#${uid}_gold)" stroke="#0f172a" stroke-width="1.2"/>
      <rect x="-5" y="11" width="10" height="36" rx="2" fill="#0f172a" stroke="url(#${uid}_gold)" stroke-width="1.3"/>
      <circle cx="0" cy="54" r="8.5" fill="none" stroke="url(#${uid}_gold)" stroke-width="3.2"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function leesinSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('leesin', 0)): string {
  const uid = `ls_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_chi" cx="0.5" cy="0.4" r="0.56">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.56"/>
        <stop offset="0.58" stop-color="${s.cloak}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.65" stop-color="#a56a49"/>
        <stop offset="1" stop-color="#5d3221"/>
      </linearGradient>
      <linearGradient id="${uid}_cloth" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.cloak}"/>
        <stop offset="0.55" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="#2b0709"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.48" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#713f12"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;

  const body = `
    <circle cx="150" cy="134" r="136" fill="url(#${uid}_chi)"/>
    <!-- Dragon Spirit Chi Swirling Arcs -->
    <g opacity="0.72" fill="none" stroke-linecap="round">
      <path d="M16 218 C72 146, 224 142, 286 206" stroke="${s.accent}" stroke-width="3.2" stroke-dasharray="16 8"/>
      <path d="M24 94 C94 42, 206 42, 276 96" stroke="${s.trim}" stroke-width="2" opacity="0.62"/>
      <circle cx="150" cy="128" r="96" stroke="${s.accent}" stroke-width="1.4" opacity="0.34"/>
    </g>

    <!-- Long Braided Crimson Ponytail Flowing Behind with Gold Rings -->
    <path d="M162 46 C198 18, 246 20, 276 54 C262 66, 242 54, 218 56 C196 58, 178 72, 162 76 Z" fill="url(#${uid}_cloth)" stroke="#230709" stroke-width="1.6"/>
    <path d="M250 40 C266 56, 274 78, 284 96" stroke="url(#${uid}_cloth)" stroke-width="11" stroke-linecap="round"/>
    <circle cx="234" cy="42" r="5" fill="none" stroke="url(#${uid}_gold)" stroke-width="2.4"/>
    <circle cx="268" cy="64" r="5.5" fill="none" stroke="url(#${uid}_gold)" stroke-width="2.4"/>
    <circle cx="164" cy="54" r="8" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.6"/>

    <!-- Bare Muscular Monk Chest & Dragon Spirit Tattoo Markings -->
    <path d="M64 218 C78 176, 110 164, 150 166 C190 164, 222 176, 236 218 L244 334 L56 334 Z" fill="url(#${uid}_skin)"/>
    <path d="M98 228 Q150 246 202 228" stroke="#5e3222" stroke-width="3.2" fill="none" opacity="0.72"/>
    <path d="M150 236 L150 302 M122 258 H178 M124 278 H176" stroke="#5e3222" stroke-width="2.2" fill="none" opacity="0.58"/>
    <!-- Ionian Dragon Tattoo across Collar & Chest -->
    <path d="M84 198 C102 186, 122 196, 134 214 M216 198 C198 186, 178 196, 166 214" stroke="${s.primary}" stroke-width="3.4" fill="none" opacity="0.65" stroke-linecap="round"/>

    <!-- Waist Gold Dual-Rings & Crimson Silk Martial Sash -->
    <path d="M74 288 Q150 306 226 288 L234 334 L66 334 Z" fill="${s.secondary}"/>
    <path d="M76 286 Q150 304 224 286 L226 306 Q150 324 74 306 Z" fill="url(#${uid}_cloth)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
    <circle cx="196" cy="296" r="12" fill="none" stroke="url(#${uid}_gold)" stroke-width="3.4"/>
    <circle cx="212" cy="302" r="10" fill="none" stroke="url(#${uid}_gold)" stroke-width="3"/>

    <!-- Neck & Chiseled Blindfolded Monk Head -->
    <path d="M126 146 H174 V196 Q150 212 126 196 Z" fill="#9c6143"/>
    <g transform="translate(150 112)">
      <!-- Shaved Scalp & Jawline -->
      <path d="M-36 -16 C-36 -56, 36 -56, 36 -16 C36 22, 24 50, 0 58 C-24 50, -36 22, -36 -16 Z" fill="url(#${uid}_skin)"/>
      <path d="M-36 -6 C-32 28, -16 48, 0 56 C-16 44, -26 20, -28 -6 Z" fill="#522818" opacity="0.45"/>
      <path d="M36 -6 C32 28, 16 48, 0 56 C16 44, 26 20, 28 -6 Z" fill="#3c1b10" opacity="0.54"/>
      <!-- Nose, Focused Lips & Goatee -->
      <path d="M0 4 L-4 22 L4 24" stroke="#7c4730" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M-12 34 Q0 31 12 34" stroke="#451c16" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="M-16 32 C-16 48, -8 56, 0 59 C8 56, 16 48, 16 32 L10 42 L0 48 L-10 42 Z" fill="#1e1310"/>

      <!-- Iconic Crimson Blindfold & Golden Forehead Jewel Emblem -->
      <path d="M-38 -20 C-14 -24, 14 -24, 38 -20 L38 6 C14 12, -14 12, -38 6 Z" fill="url(#${uid}_cloth)" stroke="#230709" stroke-width="1.5"/>
      <path d="M-36 -12 Q0 -7 36 -12 M-36 0 Q0 5 36 0" stroke="#7f1d1d" stroke-width="1.8" fill="none" opacity="0.8"/>
      <g filter="url(#${uid}_glow)">
        <circle cx="0" cy="-10" r="8.5" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.6"/>
        <circle cx="0" cy="-10" r="4.5" fill="${s.eye}"/>
      </g>
    </g>

    <!-- Foregrounded Crimson-and-White Bandaged Martial Arts Fists with Chi Glow -->
    <g transform="translate(52 246) rotate(-18)">
      <ellipse cx="0" cy="-6" rx="28" ry="28" fill="url(#${uid}_chi)"/>
      <rect x="-15" y="-12" width="30" height="44" rx="12" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
      <path d="M-15 -2 L15 6 M-15 10 L15 18 M-15 22 L15 12" stroke="${s.primary}" stroke-width="5.2"/>
      <rect x="-17" y="-22" width="34" height="22" rx="9" fill="url(#${uid}_skin)" stroke="${s.primary}" stroke-width="2.5"/>
    </g>
    <g transform="translate(248 242) rotate(18)">
      <ellipse cx="0" cy="-6" rx="28" ry="28" fill="url(#${uid}_chi)"/>
      <rect x="-15" y="-12" width="30" height="44" rx="12" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
      <path d="M-15 6 L15 -2 M-15 18 L15 10 M-15 12 L15 22" stroke="${s.primary}" stroke-width="5.2"/>
      <rect x="-17" y="-22" width="34" height="22" rx="9" fill="url(#${uid}_skin)" stroke="${s.primary}" stroke-width="2.5"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function viegoSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('viego', 0)): string {
  const uid = `vg_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.34" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.5" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_mist" cx="0.5" cy="0.45" r="0.58">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.58"/>
        <stop offset="0.55" stop-color="${s.cloak}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_blade" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="${s.accent}"/>
        <stop offset="0.5" stop-color="${s.blade}"/>
        <stop offset="1" stop-color="#ecfeff"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="#e2e8f0"/>
        <stop offset="0.55" stop-color="${s.skin}"/>
        <stop offset="1" stop-color="#64748b"/>
      </linearGradient>
      <linearGradient id="${uid}_jacket" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.6" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#030712"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4.5" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;

  const body = `
    <circle cx="150" cy="144" r="142" fill="url(#${uid}_mist)"/>
    <!-- Swirling Black Mist Backdrop Ribbons -->
    <g fill="none" stroke-linecap="round">
      <path d="M-12 224 C34 152, 84 114, 152 132 C226 152, 266 102, 314 146" stroke="${s.cloak}" stroke-width="18" opacity="0.72"/>
      <path d="M12 204 C62 146, 114 134, 168 158 C220 182, 260 132, 304 120" stroke="${s.accent}" stroke-width="3" opacity="0.55"/>
      <path d="M24 94 C78 62, 128 84, 154 78 C194 68, 240 44, 290 74" stroke="${s.cloak}" stroke-width="12" opacity="0.58"/>
    </g>

    <!-- Colossal Spectral Zweihander ("Blade of the Ruined King") Held Diagonally -->
    <g transform="translate(132 186) rotate(-52)" filter="url(#${uid}_glow)">
      <path d="M-12 -180 L0 -216 L12 -180 L15 -42 L26 -28 L13 -14 L13 24 L-13 24 L-13 -14 L-26 -28 L-15 -42 Z" fill="url(#${uid}_blade)" opacity="0.92" stroke="#ecfeff" stroke-width="1.3"/>
      <path d="M0 -196 L0 12" stroke="#ffffff" stroke-width="2.4" opacity="0.75"/>
      <!-- Jagged Crescent Crossguard -->
      <path d="M-54 10 C-36 -8, -16 8, 0 18 C16 8, 36 -8, 54 10 C42 26, 20 34, 0 36 C-20 34, -42 26, -54 10 Z" fill="url(#${uid}_blade)" stroke="#0f172a" stroke-width="1.6"/>
      <rect x="-7" y="34" width="14" height="34" rx="4" fill="#0f172a" stroke="${s.trim}" stroke-width="1.4"/>
    </g>

    <!-- Bare Pale Shirtless Chest + Ruined Chest Heart Void -->
    <path d="M74 216 C88 172, 114 162, 150 162 C186 162, 212 172, 226 216 L232 336 L68 336 Z" fill="url(#${uid}_skin)"/>
    <path d="M104 224 Q150 242 196 224" stroke="#64748b" stroke-width="2.4" fill="none" opacity="0.62"/>
    <path d="M150 246 L150 314 M126 266 H174 M128 286 H172" stroke="#64748b" stroke-width="2" fill="none" opacity="0.48"/>
    <!-- Hollowed Ruined King Chest Crest -->
    <g filter="url(#${uid}_glow)">
      <polygon points="150,204 168,220 150,252 132,220" fill="#041517" stroke="${s.accent}" stroke-width="2"/>
      <polygon points="150,210 161,221 150,242 139,221" fill="${s.accent}" opacity="0.78"/>
      <path d="M120 198 C134 206, 144 214, 150 220 C156 214, 166 206, 180 198" stroke="${s.accent}" stroke-width="2.2" fill="none" opacity="0.8"/>
    </g>

    <!-- Dark Obsidian Cropped Open Jacket & Spiked Pauldrons -->
    <path d="M50 336 L64 208 L92 172 L124 176 L112 232 L98 274 L106 336 Z" fill="url(#${uid}_jacket)" stroke="${s.trim}" stroke-width="1.3" stroke-opacity="0.45"/>
    <path d="M250 336 L236 208 L208 172 L176 176 L188 232 L202 274 L194 336 Z" fill="url(#${uid}_jacket)" stroke="${s.trim}" stroke-width="1.3" stroke-opacity="0.45"/>
    <!-- Upturned High Jacket Collar & Spiked Shoulder Armor -->
    <path d="M96 172 L116 126 L132 164 Z M204 172 L184 126 L168 164 Z" fill="${s.primary}" stroke="${s.accent}" stroke-width="1.3" stroke-opacity="0.5"/>
    <path d="M52 212 L84 168 L112 192 L82 224 Z M248 212 L216 168 L188 192 L218 224 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.4" stroke-opacity="0.55"/>

    <!-- Neck & Sharp Noble Ruined Face -->
    <path d="M130 144 H170 V184 Q150 198 130 184 Z" fill="#94a3b8"/>
    <g transform="translate(150 112)">
      <!-- Windswept Silver-White Hair Back Layer -->
      <path d="M-54 -4 C-66 -30, -48 -58, -14 -58 C18 -64, 52 -46, 56 -12 C62 12, 46 32, 30 34 C38 8, 30 -18, 0 -24 C-32 -18, -36 10, -28 34 C-46 30, -56 14, -54 -4 Z" fill="${s.hair}" stroke="#64748b" stroke-width="1.4"/>
      <!-- Face Contour -->
      <path d="M-28 -16 C-28 -44, 28 -44, 28 -16 C28 16, 17 42, 0 49 C-17 42, -28 16, -28 -16 Z" fill="url(#${uid}_skin)"/>
      <path d="M-28 0 C-22 24, -10 40, 0 47 C-12 34, -18 14, -20 0 Z" fill="#475569" opacity="0.38"/>
      <!-- Glowing Spectral Emerald-Teal Eyes -->
      <g filter="url(#${uid}_glow)">
        <polygon points="-19,-4 -7,-1 -10,4 -20,1" fill="${s.eye}"/>
        <polygon points="19,-4 7,-1 10,4 20,1" fill="${s.eye}"/>
      </g>
      <path d="M-21 -7 L-6 -3 M21 -7 L6 -3" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M0 4 L-3 20 L3 21" stroke="#64748b" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M-10 31 Q0 28 10 31" stroke="#475569" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <!-- Swept Silver Forehead Hair Locks -->
      <path d="M-32 -20 C-18 -46, 18 -48, 34 -18 C22 -28, 12 -24, 6 -8 C0 -22, -10 -24, -18 -8 C-24 -18, -30 -16, -32 -20 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
      <path d="M-46 -6 C-56 -22, -46 -40, -24 -44 M46 -6 C58 -22, 48 -40, 26 -44" stroke="#e2e8f0" stroke-width="5" fill="none" stroke-linecap="round"/>

      <!-- Floating 3-Pronged Spectral Ruined King's Crown -->
      <g transform="translate(0 -52)" filter="url(#${uid}_glow)">
        <path d="M-40 16 L-18 6 L-12 12 L0 -28 L12 12 L18 6 L40 16 L15 18 L0 22 L-15 18 Z" fill="url(#${uid}_blade)" stroke="#ffffff" stroke-width="1.2"/>
        <polygon points="-24,10 -32,-10 -14,6" fill="${s.blade}"/>
        <polygon points="24,10 32,-10 14,6" fill="${s.blade}"/>
        <line x1="-50" y1="15" x2="50" y2="15" stroke="#ffffff" stroke-width="1.4" opacity="0.8"/>
      </g>
    </g>

    <!-- Swirling Black Mist Foreground Wisps -->
    <path d="M22 252 C68 232, 92 268, 128 242 C108 272, 74 282, 34 288 Z" fill="${s.cloak}" opacity="0.82"/>
    <path d="M276 236 C234 226, 212 266, 184 246 C204 276, 238 286, 280 278 Z" fill="${s.cloak}" opacity="0.82"/>
    <circle cx="88" cy="212" r="4" fill="${s.accent}" filter="url(#${uid}_glow)"/>
    <circle cx="222" cy="184" r="3.5" fill="${s.trim}" filter="url(#${uid}_glow)"/>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function blitzcrankSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('blitzcrank', 0)): string {
  const uid = `bl_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.38" cy="0.46" r="0.82">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.52" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_arc" cx="0.28" cy="0.52" r="0.52">
        <stop offset="0" stop-color="#f8fafc" stop-opacity="0.9"/>
        <stop offset="0.32" stop-color="${s.accent}" stop-opacity="0.65"/>
        <stop offset="0.72" stop-color="${s.blade}" stop-opacity="0.25"/>
        <stop offset="1" stop-color="${s.bgOuter}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_brass" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.32" stop-color="${s.primary}"/>
        <stop offset="0.78" stop-color="#92400e"/>
        <stop offset="1" stop-color="#451a03"/>
      </linearGradient>
      <linearGradient id="${uid}_iron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#475569"/>
        <stop offset="0.45" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#020617"/>
      </linearGradient>
      <linearGradient id="${uid}_steam" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#94a3b8" stop-opacity="0.6"/>
        <stop offset="1" stop-color="#e2e8f0" stop-opacity="0"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.6" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>`;

  const body = `
    <!-- Hextech Lightning & Zaun Steam Backdrop -->
    <circle cx="88" cy="176" r="132" fill="url(#${uid}_arc)"/>
    <path d="M126 68 Q154 24 188 10 Q218 4 238 42 Q206 58 172 78 Z" fill="url(#${uid}_steam)"/>
    <path d="M188 58 Q218 14 252 -4 Q280 -8 286 30 Q246 46 210 72 Z" fill="url(#${uid}_steam)"/>

    <!-- Twin Dorsal Steam Exhaust Stacks -->
    <g>
      <path d="M150 96 L140 56 L172 52 L176 92 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.6"/>
      <ellipse cx="156" cy="54" rx="17" ry="6.5" fill="#0f172a" stroke="${s.trim}" stroke-width="1.8"/>
      <path d="M196 106 L192 64 L224 66 L220 108 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.6"/>
      <ellipse cx="208" cy="65" rx="17" ry="6.5" fill="#0f172a" stroke="${s.trim}" stroke-width="1.8"/>
    </g>

    <!-- Massive Rounded Golden-Brass Steam Golem Chassis & Spiked Pauldrons -->
    <path d="M104 202 C100 120, 134 78, 186 78 C242 78, 276 122, 274 206 C272 268, 240 318, 188 322 C134 324, 108 268, 104 202 Z" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="2.2"/>
    <!-- Left Mechanical Arm & Ribbed Pressurized Hose -->
    <path d="M254 148 C278 164, 294 202, 286 254 L252 248 C258 214, 246 184, 232 172 Z" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
    <path d="M226 176 C248 184, 256 206, 242 222" fill="none" stroke="#0f172a" stroke-width="9" stroke-linecap="round"/>
    <path d="M226 176 C248 184, 256 206, 242 222" fill="none" stroke="#475569" stroke-width="3" stroke-dasharray="4 5" stroke-linecap="round"/>

    <!-- Spiked Dark-Iron Shoulder Pauldrons -->
    <path d="M118 118 C142 84, 186 76, 224 94 C248 106, 266 134, 268 166 L234 166 C224 128, 184 114, 146 132 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.5" stroke-opacity="0.7"/>
    <polygon points="154,90 144,64 168,84" fill="#334155" stroke="${s.trim}" stroke-width="1.2"/>
    <polygon points="184,82 186,54 198,82" fill="#475569" stroke="${s.trim}" stroke-width="1.2"/>
    <polygon points="214,90 226,64 226,96" fill="#334155" stroke="${s.trim}" stroke-width="1.2"/>
    <polygon points="242,108 262,88 250,118" fill="#475569" stroke="${s.trim}" stroke-width="1.2"/>

    <!-- Recessed Dark Cowl Collar & Spherical Brass Head with Glowing Cyan Eyes -->
    <circle cx="176" cy="148" r="38" fill="#090d16" stroke="#64748b" stroke-width="4.5"/>
    <circle cx="176" cy="148" r="31" fill="#020617" stroke="#1e293b" stroke-width="2"/>
    <circle cx="176" cy="148" r="24" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.6"/>
    <!-- Vertical Mouthplate Seam & Glowing Eyes -->
    <path d="M176 154 V170" stroke="#451a03" stroke-width="2.2"/>
    <g filter="url(#${uid}_glow)">
      <circle cx="166" cy="146" r="5.6" fill="#ffffff" stroke="${s.eye}" stroke-width="2.2"/>
      <circle cx="186" cy="146" r="5.6" fill="#ffffff" stroke="${s.eye}" stroke-width="2.2"/>
    </g>

    <!-- Heavy Mechanical Waist / Piston Legs Silhouette -->
    <rect x="152" y="254" width="66" height="22" rx="6" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.4"/>
    <rect x="148" y="276" width="26" height="60" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.6"/>
    <rect x="196" y="276" width="26" height="60" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.6"/>

    <!-- Ribbed Rocket-Cable Tether Connecting Chassis to Launched Rocket Fist -->
    <path d="M148 228 C126 264, 96 294, 72 326" fill="none" stroke="#0f172a" stroke-width="18" stroke-linecap="round"/>
    <path d="M148 228 C126 264, 96 294, 72 326" fill="none" stroke="#64748b" stroke-width="14" stroke-dasharray="5 6" stroke-linecap="round"/>

    <!-- Hextech Arc Lightning Bolts Crackling Behind Knuckle Coils -->
    <g filter="url(#${uid}_glow)">
      <path d="M18 144 L44 158 L30 172 L62 184" fill="none" stroke="${s.accent}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M62 114 L76 140 L90 132 L98 164" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M112 106 L116 134 L132 138 L128 168" fill="none" stroke="${s.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <!-- Foreground Giant Articulated Brass Rocket Fist Thrusting Toward Viewer! -->
    <g transform="translate(88 214) rotate(-18)">
      <!-- Knuckle Hextech Coil Bolts (4 Studs) -->
      <g>
        <rect x="-48" y="-56" width="14" height="20" rx="3" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
        <ellipse cx="-41" cy="-58" rx="11" ry="4.5" fill="#cbd5e1" stroke="${s.accent}" stroke-width="1.5"/>
        <rect x="-22" y="-66" width="15" height="22" rx="3" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
        <ellipse cx="-14.5" cy="-68" rx="12" ry="5" fill="#e2e8f0" stroke="${s.accent}" stroke-width="1.6"/>
        <rect x="6" y="-68" width="15" height="22" rx="3" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
        <ellipse cx="13.5" cy="-70" rx="12" ry="5" fill="#e2e8f0" stroke="${s.accent}" stroke-width="1.6"/>
        <rect x="34" y="-58" width="14" height="20" rx="3" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
        <ellipse cx="41" cy="-60" rx="11" ry="4.5" fill="#cbd5e1" stroke="${s.accent}" stroke-width="1.5"/>
      </g>
      <!-- Main Fist Gauntlet Housing -->
      <path d="M-56 -34 C-56 -48, 44 -48, 52 -32 L58 24 C56 44, 34 52, 0 52 C-38 52, -56 42, -56 20 Z" fill="url(#${uid}_iron)" stroke="#451a03" stroke-width="2.2"/>
      <!-- Heavy Golden-Brass Curled Finger Armor Plates -->
      <rect x="-52" y="-38" width="24" height="44" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
      <rect x="-26" y="-44" width="26" height="48" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
      <rect x="2" y="-44" width="26" height="48" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
      <rect x="30" y="-36" width="24" height="42" rx="5" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
      <!-- Articulated Thumb Plate -->
      <path d="M24 2 L64 -6 L72 18 L34 32 Z" fill="url(#${uid}_brass)" stroke="#451a03" stroke-width="1.8"/>
      <circle cx="54" cy="4" r="4" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
      <!-- Glowing Hextech Energy Core Crack Between Plates -->
      <path d="M-42 12 Q0 24 44 10" fill="none" stroke="${s.accent}" stroke-width="3.2" filter="url(#${uid}_glow)"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function passiveSvg(id: ChampId): string {
  switch (id) {
    case 'yasuo':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_yas" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#07192c"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_yas)"/><path d="M14 40 C24 24, 40 20, 50 28 C40 34, 28 38, 18 46" stroke="#bae6fd" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M18 24 C28 14, 44 16, 48 22" stroke="#7dd3fc" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 48 L42 16" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/></svg>`;
    case 'yone':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_yone" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#9f1239"/><stop offset="1" stop-color="#0f0714"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_yone)"/><path d="M16 48 L44 14" stroke="#e2e8f0" stroke-width="4.5" stroke-linecap="round"/><path d="M20 14 L48 48" stroke="#fb7185" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="32" r="8" fill="#0f172a" stroke="#f43f5e" stroke-width="2.5"/></svg>`;
    case 'diana':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_dia" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#0b081c"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_dia)"/><path d="M40 12 A20 20 0 1 0 46 50 A15 15 0 1 1 40 12 Z" fill="#e9d5ff"/><path d="M16 46 L48 18" stroke="#c4b5fd" stroke-width="3.5" stroke-linecap="round"/></svg>`;
    case 'pyke':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_pyk" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#0d9488"/><stop offset="1" stop-color="#051314"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_pyk)"/><path d="M20 48 L44 14 L48 26 L36 30 L42 40 L26 42 Z" fill="#99f6e4"/><path d="M16 32 Q32 22 48 32 Q32 42 16 32 Z" fill="none" stroke="#2dd4bf" stroke-width="2.5"/></svg>`;
    case 'akali':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_aka" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#059669"/><stop offset="1" stop-color="#041510"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_aka)"/><circle cx="32" cy="32" r="20" fill="none" stroke="#34d399" stroke-width="3" stroke-dasharray="10 4"/><path d="M22 46 L36 22 C44 14, 52 18, 48 28 L34 32 Z" fill="#e2e8f0" stroke="#10b981" stroke-width="1.5"/></svg>`;
    case 'mordekaiser':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_mord" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#051110"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_mord)"/><circle cx="32" cy="32" r="21" fill="none" stroke="#5eead4" stroke-width="3"/><path d="M18 32 A14 14 0 0 1 46 32 M46 32 A14 14 0 0 1 18 32" fill="none" stroke="#99f6e4" stroke-width="2.5"/><path d="M22 22 L42 42 M42 22 L22 42" stroke="#2dd4bf" stroke-width="3.5" stroke-linecap="round"/></svg>`;
    case 'sylas':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_syl" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#7e22ce"/><stop offset="1" stop-color="#0c0818"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_syl)"/><circle cx="32" cy="32" r="19" fill="none" stroke="#c084fc" stroke-width="3.2"/><path d="M18 38 L28 24 L36 38 L46 24" stroke="#e9d5ff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="5" fill="#d8b4fe"/></svg>`;
    case 'volibear':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_vol" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#0284c7"/><stop offset="1" stop-color="#041122"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_vol)"/><path d="M36 10 L20 32 H32 L26 54 L46 28 H34 Z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/><path d="M14 20 L20 24 M48 42 L42 38" stroke="#7dd3fc" stroke-width="2.8" stroke-linecap="round"/></svg>`;
    case 'zac':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_zac" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#041a10"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_zac)"/><circle cx="32" cy="32" r="12" fill="#4ade80" stroke="#86efac" stroke-width="2"/><circle cx="16" cy="18" r="6" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.5"/><circle cx="48" cy="18" r="6" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.5"/><circle cx="16" cy="46" r="6" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.5"/><circle cx="48" cy="46" r="6" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.5"/></svg>`;
    case 'hecarim':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_hec" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#10b981"/><stop offset="1" stop-color="#041815"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_hec)"/><path d="M12 40 L34 22 L28 34 L52 24 L32 44 L38 32 Z" fill="#6ee7b7" stroke="#10b981" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 22 H28 M14 50 H36" stroke="#34d399" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    case 'darius':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_dar" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#dc2626"/><stop offset="1" stop-color="#180406"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_dar)"/><path d="M16 48 L44 16" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><path d="M26 14 C40 10, 52 20, 48 34 C38 28, 32 22, 26 14 Z" fill="#e2e8f0" stroke="#c29b61" stroke-width="1.6"/><path d="M46 36 C49 42, 49 46, 46 49 C43 46, 43 42, 46 36 Z M30 42 C33 48, 33 52, 30 55 C27 52, 27 48, 30 42 Z M20 26 C22 31, 22 34, 20 37 C18 34, 18 31, 20 26 Z" fill="#ef4444"/></svg>`;
    case 'pantheon':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_pan" cx="0.5" cy="0.42" r="0.62"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#170e07"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_pan)"/><path d="M14 50 L44 14" stroke="#fde68a" stroke-width="3.6" stroke-linecap="round"/><polygon points="48,10 38,14 44,22" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5"/><circle cx="30" cy="34" r="10" fill="none" stroke="#38bdf8" stroke-width="2.4"/><circle cx="14" cy="14" r="2.6" fill="#fef08a"/><circle cx="24" cy="10" r="2.6" fill="#fef08a"/><circle cx="34" cy="10" r="2.6" fill="#fef08a"/><circle cx="52" cy="30" r="2.6" fill="#fef08a"/><circle cx="50" cy="42" r="2.6" fill="#fef08a"/></svg>`;
    case 'sett':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_set" cx="0.5" cy="0.45" r="0.62"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#1d0b0e"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_set)"/><path d="M16 42 L26 24 L38 24 L46 38 L36 50 L22 50 Z" fill="#fef08a" stroke="#b45309" stroke-width="2"/><path d="M24 24 V34 M30 24 V34 M36 24 V34" stroke="#92400e" stroke-width="2.2"/><path d="M10 18 Q32 8 54 18" stroke="#fbbf24" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
    case 'missfortune':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_mf" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#e11d48"/><stop offset="1" stop-color="#1c060e"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_mf)"/><path d="M32 50 C18 40, 12 28, 16 18 C20 12, 28 14, 32 20 C36 14, 44 12, 48 18 C52 28, 46 40, 32 50 Z" fill="#fb7185" stroke="#fef08a" stroke-width="2"/><path d="M14 48 L50 14" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/><polygon points="52,12 42,15 49,22" fill="#fffbeb"/><circle cx="32" cy="30" r="5" fill="#fde047"/></svg>`;
    case 'leblanc':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_lb" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#a21caf"/><stop offset="1" stop-color="#14041f"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_lb)"/><circle cx="23" cy="32" r="11" fill="none" stroke="#f0abfc" stroke-width="2.6"/><circle cx="41" cy="32" r="11" fill="none" stroke="#f59e0b" stroke-width="2.6" stroke-dasharray="4 2"/><polygon points="32,14 38,32 32,50 26,32" fill="#f5d0fe" stroke="#f59e0b" stroke-width="1.5"/></svg>`;
    case 'lucian':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_luc" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#0284c7"/><stop offset="1" stop-color="#06101f"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_luc)"/><path d="M12 46 L36 14" stroke="#7dd3fc" stroke-width="4.2" stroke-linecap="round"/><path d="M26 52 L50 20" stroke="#e0f2fe" stroke-width="4.2" stroke-linecap="round"/><polygon points="38,10 42,18 34,20" fill="#e0f2fe"/><polygon points="52,16 56,24 48,26" fill="#7dd3fc"/><circle cx="20" cy="34" r="3" fill="#fde68a"/><circle cx="34" cy="40" r="3" fill="#fde68a"/></svg>`;
    case 'masteryi':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_yi" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#10b981"/><stop offset="1" stop-color="#041510"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_yi)"/><path d="M12 46 C22 24, 38 14, 52 16 C40 24, 28 36, 18 52 Z" fill="#a7f3d0" stroke="#34d399" stroke-width="1.5"/><path d="M20 54 C30 34, 44 24, 56 26 C46 34, 36 44, 26 58 Z" fill="#fef08a" stroke="#eab308" stroke-width="1.4"/><circle cx="32" cy="32" r="24" fill="none" stroke="#34d399" stroke-width="1.8" stroke-dasharray="10 5" opacity="0.75"/></svg>`;
    case 'leesin':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_lee" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#dc2626"/><stop offset="1" stop-color="#1a0608"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_lee)"/><circle cx="32" cy="32" r="22" fill="none" stroke="#f59e0b" stroke-width="2.4" stroke-dasharray="12 5"/><path d="M22 44 C18 32, 24 20, 34 18 C42 16, 48 24, 46 34 C44 42, 36 48, 28 48 Z" fill="#f59e0b" opacity="0.85"/><path d="M24 38 L32 22 L40 36 L32 42 Z" fill="#fef08a" stroke="#b91c1c" stroke-width="2"/><path d="M14 22 Q32 10 50 22" stroke="#fca5a5" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
    case 'viego':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_vgo" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#041215"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_vgo)"/><path d="M10 38 L22 28 L26 32 L32 10 L38 32 L42 28 L54 38 L38 38 L32 43 L26 38 Z" fill="#5eead4" stroke="#ecfeff" stroke-width="1.6"/><polygon points="32,38 40,46 32,56 24,46" fill="#041517" stroke="#2dd4bf" stroke-width="2"/><circle cx="32" cy="46" r="3" fill="#5eead4"/></svg>`;
    case 'blitzcrank':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_blz" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#1d4ed8"/><stop offset="1" stop-color="#050b1a"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_blz)"/><path d="M32 10 L50 18 V34 C50 45, 41 53, 32 56 C23 53, 14 45, 14 34 V18 Z" fill="#0f172a" stroke="#60a5fa" stroke-width="2.6"/><circle cx="32" cy="31" r="10" fill="#eab308" stroke="#78350f" stroke-width="1.8"/><circle cx="28" cy="30" r="2.6" fill="#e0f2fe"/><circle cx="36" cy="30" r="2.6" fill="#e0f2fe"/><path d="M18 22 L12 16 M46 22 L52 16" stroke="#93c5fd" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    case 'xinzhao':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_xin" cx="0.5" cy="0.42" r="0.65"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#091326"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_xin)"/><path d="M12 52 L44 20" stroke="#93c5fd" stroke-width="3.6" stroke-linecap="round"/><path d="M52 10 L36 22 L42 28 Z" fill="#f8fafc" stroke="#facc15" stroke-width="1.3"/><path d="M32 16 C38 14, 46 18, 48 24 C42 20, 36 20, 32 24 Z" fill="#fef08a"/><path d="M40 32 C46 38, 46 46, 40 50 C36 44, 34 38, 40 32 Z" fill="#fde047"/><circle cx="32" cy="32" r="23" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="14 6"/></svg>`;
    case 'aatrox':
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_aat" cx="0.5" cy="0.45" r="0.65"><stop offset="0" stop-color="#dc2626"/><stop offset="1" stop-color="#140407"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_aat)"/><path d="M14 52 L48 10 L54 14 L22 56 Z" fill="#18181b" stroke="#f97316" stroke-width="1.6"/><circle cx="24" cy="40" r="6" fill="#f97316"/><circle cx="24" cy="40" r="2.8" fill="#fef08a"/><path d="M10 18 C22 10, 42 12, 54 22 C44 20, 26 20, 12 28 Z" fill="#ef4444" opacity="0.88"/></svg>`;
    case 'kayn':
      return `<svg viewBox="0 0 64 64"><defs><linearGradient id="p_kyn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4ed8"/><stop offset="0.5" stop-color="#090d16"/><stop offset="1" stop-color="#b91c1c"/></linearGradient></defs><rect width="64" height="64" fill="url(#p_kyn)"/><path d="M12 52 L38 24 C44 10, 56 12, 54 32 C48 26, 40 28, 36 36 L16 56 Z" fill="#1e293b" stroke="#ef4444" stroke-width="1.6"/><circle cx="38" cy="24" r="5.5" fill="#111827" stroke="#ef4444" stroke-width="1.5"/><ellipse cx="38" cy="24" rx="1.6" ry="3.8" fill="#fca5a5"/><path d="M12 20 Q20 12 28 22" stroke="#38bdf8" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
    default:
      return `<svg viewBox="0 0 64 64"><defs><radialGradient id="p_gar" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#071124"/></radialGradient></defs><rect width="64" height="64" fill="url(#p_gar)"/><path d="M32 10 L48 18 V34 C48 44, 40 52, 32 56 C24 52, 16 44, 16 34 V18 Z" fill="#1e3a8a" stroke="#eab308" stroke-width="2.5"/><path d="M32 18 V44 M23 30 H41" stroke="#4ade80" stroke-width="4.5" stroke-linecap="round"/></svg>`;
  }
}

export function xinZhaoSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('xinzhao', 0)): string {
  const uid = `xin_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.34" cy="0.64" r="0.88">
        <stop offset="0" stop-color="#fde68a"/>
        <stop offset="0.28" stop-color="#f59e0b" stop-opacity="0.72"/>
        <stop offset="0.64" stop-color="${s.bgInner}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <linearGradient id="${uid}_steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f1f5f9"/>
        <stop offset="0.4" stop-color="#94a3b8"/>
        <stop offset="0.78" stop-color="#475569"/>
        <stop offset="1" stop-color="#1e293b"/>
      </linearGradient>
      <linearGradient id="${uid}_blue" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.55" stop-color="${s.cloak}"/>
        <stop offset="1" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.5" stop-color="${s.trim}"/>
        <stop offset="1" stop-color="#78350f"/>
      </linearGradient>
      <linearGradient id="${uid}_skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="1" stop-color="#b47458"/>
      </linearGradient>
      <linearGradient id="${uid}_hair" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#334155"/>
        <stop offset="0.45" stop-color="${s.hair}"/>
        <stop offset="1" stop-color="#050811"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.2" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
  `;

  const body = `
    <!-- Demacian Battlefield Sunrise Rays & Storm Clouds -->
    <ellipse cx="95" cy="212" rx="135" ry="62" fill="#fde047" opacity="0.28"/>
    <path d="M-20 236 Q140 202 320 228" fill="none" stroke="#fef08a" stroke-width="6" opacity="0.45"/>
    <path d="M-20 262 Q150 226 320 256" fill="none" stroke="#fbbf24" stroke-width="3" opacity="0.35"/>
    <!-- Distant Demacian Banners -->
    <polygon points="24,185 38,118 46,185" fill="#1e3a8a" opacity="0.45"/>
    <polygon points="266,178 278,108 286,178" fill="#1e3a8a" opacity="0.45"/>

    <!-- Diagonal Three-Talon Spear Behind Shoulders (Blue/White Spiral Shaft + Ribbons) -->
    <g>
      <line x1="-18" y1="248" x2="314" y2="124" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
      <line x1="-18" y1="248" x2="314" y2="124" stroke="${s.primary}" stroke-width="8" stroke-linecap="round"/>
      <line x1="12" y1="237" x2="34" y2="229" stroke="#f8fafc" stroke-width="8.5"/>
      <line x1="58" y1="220" x2="80" y2="212" stroke="#f8fafc" stroke-width="8.5"/>
      <line x1="258" y1="145" x2="280" y2="137" stroke="#f8fafc" stroke-width="8.5"/>
      <!-- Flowing Blue Spear Ribbons -->
      <path d="M52 222 C34 252, 16 266, 4 282 C26 272, 46 258, 62 230 Z" fill="${s.primary}" opacity="0.9"/>
      <path d="M70 218 C62 254, 46 278, 32 296 C54 280, 72 256, 80 222 Z" fill="${s.accent}" opacity="0.72"/>
    </g>

    <!-- High-Tied Long Dark Ponytail Flowing Upper-Left -->
    <g>
      <path d="M126 34 C96 2, 40 -4, -10 18 C22 26, 54 32, 92 44 Z" fill="url(#${uid}_hair)"/>
      <path d="M124 38 C86 14, 34 14, -8 40 C26 36, 62 38, 108 48 Z" fill="#090d16"/>
      <path d="M120 42 C78 24, 36 28, 6 58 C42 46, 78 44, 118 52 Z" fill="url(#${uid}_hair)" opacity="0.92"/>
      <ellipse cx="122" cy="40" rx="8" ry="6" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.2"/>
    </g>

    <!-- Armored Legs & Greaves Base -->
    <path d="M72 252 L54 335 H120 L144 268 Z" fill="#1e293b"/>
    <path d="M178 262 L212 335 H278 L244 250 Z" fill="#334155"/>
    <!-- Steel Waist Tassets / Faulds -->
    <path d="M84 226 C52 232, 26 248, 18 268 L94 262 L116 236 Z" fill="url(#${uid}_steel)" stroke="#0f172a" stroke-width="1.6"/>
    <path d="M190 232 L242 268 C252 246, 232 228, 200 222 Z" fill="url(#${uid}_steel)" stroke="#0f172a" stroke-width="1.6"/>
    <!-- Royal Blue Loin Surcoat & Gold Belt Sash -->
    <polygon points="122,226 176,226 154,302 128,274" fill="url(#${uid}_blue)" stroke="url(#${uid}_gold)" stroke-width="1.6"/>
    <path d="M104 214 Q150 228 198 212 L202 234 Q150 248 100 234 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.6"/>
    <path d="M196 222 C232 214, 268 196, 294 180 C272 204, 236 226, 198 234 Z" fill="#1e293b" stroke="url(#${uid}_gold)" stroke-width="1.2"/>

    <!-- Brushed Steel Breastplate & Diagonal Demacian Blue Drape -->
    <path d="M84 128 L138 112 L198 118 L220 156 L192 222 L106 222 Z" fill="url(#${uid}_steel)" stroke="#0f172a" stroke-width="1.8"/>
    <path d="M104 126 L196 198 L174 224 L94 156 Z" fill="url(#${uid}_blue)" stroke="url(#${uid}_gold)" stroke-width="1.5"/>
    <!-- Upturned High Blue & Gold Demacian Collar -->
    <path d="M90 132 L78 86 L122 104 L126 132 Z" fill="url(#${uid}_blue)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <path d="M174 106 L212 88 L196 136 L170 130 Z" fill="url(#${uid}_blue)" stroke="url(#${uid}_gold)" stroke-width="2.2"/>
    <!-- Gold Braided Rope Collar Trim -->
    <path d="M116 122 Q150 134 182 122" fill="none" stroke="url(#${uid}_gold)" stroke-width="5" stroke-linecap="round"/>

    <!-- Right Arm Gripping Spear Shaft -->
    <path d="M88 144 C64 162, 54 190, 56 218 L76 222 C76 196, 86 178, 102 164 Z" fill="url(#${uid}_skin)"/>
    <path d="M46 212 L74 202 L82 224 L52 232 Z" fill="url(#${uid}_gold)" stroke="#451a03" stroke-width="1.4"/>
    <ellipse cx="52" cy="224" rx="11" ry="9" fill="url(#${uid}_skin)" stroke="#7c2d12" stroke-width="1.2"/>

    <!-- Neck, Jawline & Resolute Face -->
    <path d="M128 102 L134 128 Q150 136 168 128 L166 100 Z" fill="url(#${uid}_skin)"/>
    <path d="M122 68 C122 50, 174 50, 174 72 C174 92, 162 110, 146 112 C130 112, 122 92, 122 68 Z" fill="url(#${uid}_skin)"/>
    <!-- Cheekbone & Nose Shading -->
    <path d="M148 76 L151 92 L143 94" fill="none" stroke="#7c2d12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M138 100 Q147 103 156 100" fill="none" stroke="#7c2d12" stroke-width="1.8" stroke-linecap="round"/>
    <!-- Fierce Brows & Eyes -->
    <path d="M130 74 L144 77 M152 77 L166 73" stroke="#090d16" stroke-width="2.8" stroke-linecap="round"/>
    <ellipse cx="137" cy="80" rx="4.2" ry="2.4" fill="#0f172a"/>
    <ellipse cx="158" cy="80" rx="4.2" ry="2.4" fill="#0f172a"/>
    <circle cx="138" cy="79.5" r="1.2" fill="#e0f2fe"/>
    <circle cx="159" cy="79.5" r="1.2" fill="#e0f2fe"/>

    <!-- Dark Spiky Hair + Iconic Sweeping Silver-White Forelock Streak! -->
    <path d="M118 76 C114 52, 134 38, 162 42 C178 46, 184 62, 178 76 C172 60, 152 54, 132 62 Z" fill="url(#${uid}_hair)"/>
    <path d="M148 44 C166 36, 186 44, 198 54 C180 54, 168 56, 154 62 Z" fill="#e2e8f0" stroke="#f8fafc" stroke-width="0.9"/>
    <path d="M116 64 L104 54 L120 56 Z" fill="#cbd5e1"/>

    <!-- Layered Asymmetric Left Steel Pauldron with Glowing Sapphire Crystal -->
    <g>
      <path d="M158 106 C176 74, 214 68, 240 84 C220 96, 198 112, 176 132 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.8"/>
      <path d="M174 114 C198 86, 240 86, 260 112 C234 116, 206 128, 182 148 Z" fill="url(#${uid}_steel)" stroke="#0f172a" stroke-width="1.6"/>
      <path d="M168 96 C192 84, 224 90, 238 104 C216 106, 190 108, 172 118 Z" fill="url(#${uid}_blue)" opacity="0.88"/>
      <!-- Glowing Sapphire Pauldron Gem -->
      <polygon points="164,126 174,116 184,128 174,140" fill="${s.accent}" stroke="url(#${uid}_gold)" stroke-width="1.6" filter="url(#${uid}_glow)"/>
    </g>

    <!-- Left Gauntlet & Open Combat Hand Extending Forward -->
    <g>
      <path d="M220 118 C252 124, 276 142, 266 164 C248 168, 226 164, 208 156 Z" fill="#334155" stroke="#0f172a" stroke-width="1.6"/>
      <path d="M198 144 L222 140 L226 162 L198 164 Z" fill="url(#${uid}_steel)" stroke="url(#${uid}_gold)" stroke-width="1.5"/>
      <!-- Open Hand Fingers -->
      <path d="M198 144 L172 134 L176 144 L196 150 Z" fill="url(#${uid}_skin)"/>
      <path d="M196 148 L166 146 L168 154 L196 155 Z" fill="url(#${uid}_skin)"/>
      <path d="M196 154 L172 158 L175 166 L198 162 Z" fill="url(#${uid}_skin)"/>
      <path d="M202 158 L186 168 L192 174 L208 164 Z" fill="url(#${uid}_skin)"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function aatroxSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('aatrox', 0)): string {
  const uid = `aat_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.62" cy="0.46" r="0.86">
        <stop offset="0" stop-color="${s.trim}" stop-opacity="0.72"/>
        <stop offset="0.34" stop-color="${s.bgInner}"/>
        <stop offset="0.7" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_core" cx="0.5" cy="0.5" r="0.55">
        <stop offset="0" stop-color="#fef08a"/>
        <stop offset="0.4" stop-color="${s.trim}"/>
        <stop offset="0.82" stop-color="${s.accent}"/>
        <stop offset="1" stop-color="${s.accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_iron" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#475569"/>
        <stop offset="0.45" stop-color="${s.secondary}"/>
        <stop offset="1" stop-color="#09090b"/>
      </linearGradient>
      <linearGradient id="${uid}_flesh" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="${s.primary}"/>
        <stop offset="0.6" stop-color="${s.cloak}"/>
        <stop offset="1" stop-color="#1c060a"/>
      </linearGradient>
      <linearGradient id="${uid}_wing" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.92"/>
        <stop offset="0.65" stop-color="${s.cloak}" stop-opacity="0.72"/>
        <stop offset="1" stop-color="#28050a" stop-opacity="0.18"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
  `;

  const body = `
    <!-- Ash Battlefield Ruins & Fallen Swords Silhouette -->
    <g opacity="0.55">
      <line x1="28" y1="215" x2="20" y2="275" stroke="#18181b" stroke-width="3.5"/>
      <line x1="16" y1="226" x2="36" y2="224" stroke="#18181b" stroke-width="3"/>
      <line x1="56" y1="224" x2="62" y2="278" stroke="#18181b" stroke-width="3"/>
      <ellipse cx="150" cy="310" rx="185" ry="62" fill="#09090b" opacity="0.65"/>
    </g>

    <!-- Giant Ragged Crimson Demonic Banner Wings -->
    <g>
      <!-- Left Sweeping Wing -->
      <path d="M126 112 C94 64, 34 28, -14 26 L4 78 L-10 112 L28 118 L18 156 L54 146 L74 176 L118 144 Z" fill="url(#${uid}_wing)" stroke="${s.accent}" stroke-width="1.3"/>
      <circle cx="28" cy="88" r="5" fill="${s.bgOuter}" opacity="0.55"/>
      <circle cx="52" cy="112" r="4" fill="${s.bgOuter}" opacity="0.55"/>
      <!-- Right Sweeping Wing -->
      <path d="M174 114 C216 56, 266 26, 314 20 L294 78 L310 118 L272 132 L286 168 L244 162 L222 192 L182 148 Z" fill="url(#${uid}_wing)" stroke="${s.accent}" stroke-width="1.3"/>
      <!-- Glowing Wing Bone Ridges -->
      <path d="M128 114 C94 72, 46 44, -4 34" fill="none" stroke="url(#${uid}_iron)" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M174 116 C214 68, 258 38, 308 26" fill="none" stroke="url(#${uid}_iron)" stroke-width="5.5" stroke-linecap="round"/>
    </g>

    <!-- Colossal Darkin Greatsword Held Vertically Right with Molten Living Heart Core -->
    <g>
      <circle cx="234" cy="128" r="58" fill="url(#${uid}_core)" opacity="0.72" filter="url(#${uid}_glow)"/>
      <!-- Sword Hilt & Spine -->
      <rect x="228" y="4" width="12" height="58" rx="4" fill="url(#${uid}_iron)" stroke="#09090b" stroke-width="1.4"/>
      <!-- Massive Curved Darkin Blade Descending -->
      <path d="M214 146 L252 140 L264 218 L250 242 L262 325 L220 330 L214 246 L226 220 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="2"/>
      <!-- Inner Flesh/Molten Vein Channel Down Blade -->
      <path d="M233 156 L242 292" stroke="${s.trim}" stroke-width="5" stroke-linecap="round" filter="url(#${uid}_glow)"/>
      <path d="M233 156 L242 292" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
      <!-- Curved Thorn Quillons & Living Core Socket -->
      <path d="M234 62 C210 68, 194 98, 204 128 C212 108, 222 98, 234 96 C246 98, 256 108, 266 132 C276 98, 260 68, 234 62 Z" fill="url(#${uid}_iron)" stroke="${s.trim}" stroke-width="1.8"/>
      <ellipse cx="234" cy="116" rx="14" ry="20" fill="${s.trim}" filter="url(#${uid}_glow)"/>
      <ellipse cx="234" cy="116" rx="7" ry="11" fill="#fef08a"/>
    </g>

    <!-- Massive Crimson-Veined Torso & Jagged Obsidian Chestplates -->
    <g>
      <path d="M68 188 L112 146 L188 148 L220 202 L198 308 L92 308 Z" fill="url(#${uid}_flesh)" stroke="#09090b" stroke-width="2"/>
      <!-- Dark-Iron Pectoral & Rib Plates -->
      <path d="M84 176 L140 184 L126 238 L78 220 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
      <path d="M206 180 L152 184 L166 238 L212 220 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
      <!-- Molten Crimson Heart Fissure -->
      <polygon points="146,184 156,214 146,248 136,214" fill="${s.trim}" filter="url(#${uid}_glow)"/>
      <polygon points="146,192 151,214 146,238 141,214" fill="#fef08a"/>
      <!-- Abdominal Muscle Striations -->
      <path d="M114 252 Q146 262 178 252 M116 274 Q146 284 176 274" fill="none" stroke="#09090b" stroke-width="2.6"/>
      <path d="M114 252 Q146 262 178 252" fill="none" stroke="${s.accent}" stroke-width="1.2" opacity="0.65"/>
    </g>

    <!-- Massive Jagged Obsidian Pauldrons -->
    <g>
      <path d="M44 186 C42 134, 84 96, 124 114 C112 142, 98 172, 74 202 Z" fill="url(#${uid}_iron)" stroke="#09090b" stroke-width="2"/>
      <path d="M52 152 L28 118 L74 134 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.4"/>
      <path d="M174 116 C214 102, 246 132, 246 178 L206 186 C198 158, 186 136, 174 116 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.6"/>
    </g>

    <!-- Muscular Right Arm & Clenched Gauntlet in Foreground -->
    <g>
      <path d="M48 192 C28 228, 28 274, 54 316 L104 316 C92 276, 86 244, 88 206 Z" fill="url(#${uid}_flesh)" stroke="#09090b" stroke-width="1.8"/>
      <path d="M46 254 L94 242 L106 310 L56 322 Z" fill="url(#${uid}_iron)" stroke="${s.accent}" stroke-width="1.5"/>
    </g>

    <!-- Pale Ash-Grey Darkin Jaw + Sweeping Curved Horned Helm & Glowing Crimson Eyes -->
    <g>
      <!-- Pale Scarred Chin & Jawline -->
      <path d="M126 112 L134 156 Q148 168 164 156 L172 112 Z" fill="${s.skin}" stroke="#334155" stroke-width="1.4"/>
      <path d="M140 144 Q149 148 158 144" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Fierce Glowing Crimson Eyes -->
      <ellipse cx="140" cy="122" rx="5.5" ry="2.6" fill="${s.eye}" filter="url(#${uid}_glow)"/>
      <ellipse cx="158" cy="122" rx="5.5" ry="2.6" fill="${s.eye}" filter="url(#${uid}_glow)"/>
      <!-- Sweeping Curved Dark-Iron Darkin Crown / Horns -->
      <path d="M124 128 C114 108, 108 72, 122 36 C128 66, 138 82, 148 92 C160 82, 174 62, 180 28 C192 68, 188 106, 176 128 L166 116 L149 124 L132 116 Z" fill="url(#${uid}_iron)" stroke="#64748b" stroke-width="1.5"/>
      <!-- Cheek Horn Extensions -->
      <path d="M124 128 C116 144, 122 158, 134 160 C128 148, 128 138, 132 128 Z" fill="url(#${uid}_iron)"/>
      <path d="M174 128 C182 144, 176 158, 164 160 C170 148, 170 138, 166 128 Z" fill="url(#${uid}_iron)"/>
      <!-- Edge Rim Highlight on Crown -->
      <path d="M122 38 C130 68, 138 82, 149 92 C160 82, 172 64, 179 32" fill="none" stroke="#94a3b8" stroke-width="1.6" opacity="0.65"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

export function kaynSvg(vb = '0 0 300 330', pa = 'xMidYMid slice', s: SkinDef = getChampSkin('kayn', 0)): string {
  const uid = `kyn_${s.id}`;
  const defs = `
    <defs>
      <radialGradient id="${uid}_bg" cx="0.5" cy="0.42" r="0.86">
        <stop offset="0" stop-color="${s.bgInner}"/>
        <stop offset="0.58" stop-color="${s.bgMid}"/>
        <stop offset="1" stop-color="${s.bgOuter}"/>
      </radialGradient>
      <radialGradient id="${uid}_blueMist" cx="0.22" cy="0.32" r="0.48">
        <stop offset="0" stop-color="${s.trim}" stop-opacity="0.42"/>
        <stop offset="1" stop-color="${s.trim}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}_redMist" cx="0.8" cy="0.34" r="0.52">
        <stop offset="0" stop-color="${s.accent}" stop-opacity="0.48"/>
        <stop offset="1" stop-color="${s.accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}_skin" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="${s.skin}"/>
        <stop offset="0.7" stop-color="#9e6d5d"/>
        <stop offset="1" stop-color="#4a2726"/>
      </linearGradient>
      <linearGradient id="${uid}_steel" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#94a3b8"/>
        <stop offset="0.45" stop-color="${s.primary}"/>
        <stop offset="1" stop-color="${s.secondary}"/>
      </linearGradient>
      <filter id="${uid}_glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.6" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
  `;

  const body = `
    <!-- Twin Spectral Silhouettes Behind Kayn: Blue Shadow Spirit (Left) & Red Horned Rhaast (Right) -->
    <rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_blueMist)"/>
    <rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_redMist)"/>

    <!-- Shadow Assassin Spirit Silhouette (Top Left) -->
    <g opacity="0.52">
      <path d="M18 158 C24 96, 56 42, 102 38 C126 42, 134 74, 126 112 C112 138, 86 156, 62 172 Z" fill="#0f172a" stroke="${s.trim}" stroke-width="1.3"/>
      <path d="M22 146 C36 92, 64 52, 98 44" fill="none" stroke="${s.trim}" stroke-width="3" opacity="0.75"/>
      <ellipse cx="92" cy="84" rx="5.5" ry="2.4" fill="${s.trim}" filter="url(#${uid}_glow)"/>
      <ellipse cx="110" cy="84" rx="4.5" ry="2.2" fill="${s.trim}" filter="url(#${uid}_glow)"/>
    </g>

    <!-- Horned Crimson Rhaast Darkin Silhouette (Top Right) -->
    <g opacity="0.56">
      <path d="M188 154 L204 82 L182 32 L212 62 L236 16 L248 68 L286 42 L262 96 L278 164 Z" fill="#1c0609" stroke="${s.accent}" stroke-width="1.5"/>
      <polygon points="216,118 228,150 218,176 206,148" fill="${s.accent}" opacity="0.78" filter="url(#${uid}_glow)"/>
      <ellipse cx="210" cy="76" rx="5" ry="2.2" fill="${s.accent}" filter="url(#${uid}_glow)"/>
    </g>

    <!-- Long Thick Braided Hair Tail Sweeping Left -->
    <g>
      <path d="M138 118 C118 148, 92 176, 86 218 C100 202, 114 188, 126 166 C134 150, 142 134, 148 122 Z" fill="${s.hair}" stroke="#020617" stroke-width="1.5"/>
      <path d="M126 138 Q112 148 106 162 M116 158 Q102 170 98 184" fill="none" stroke="${s.trim}" stroke-width="1.4" opacity="0.72"/>
    </g>

    <!-- Sculpted Bare Chest + Crimson Darkin Vein Corruption on Left Side -->
    <g>
      <path d="M98 186 L128 152 L174 152 L202 192 L190 296 L106 296 Z" fill="url(#${uid}_skin)" stroke="#18181b" stroke-width="1.6"/>
      <path d="M122 196 Q148 206 174 196 M126 224 Q148 232 172 224" fill="none" stroke="#5c312c" stroke-width="2" opacity="0.65"/>
      <!-- Darkin Corruption Spreading Across Left Pectoral & Arm -->
      <path d="M160 158 C168 184, 184 214, 198 242 L212 214 L188 156 Z" fill="#2a070d" opacity="0.88"/>
      <path d="M164 172 L182 194 L172 212 M176 184 L194 206" fill="none" stroke="${s.accent}" stroke-width="2" filter="url(#${uid}_glow)"/>
    </g>

    <!-- Jagged Gunmetal Left Shoulder Pauldron -->
    <g>
      <path d="M164 152 C182 132, 214 134, 224 162 L198 176 L176 168 Z" fill="url(#${uid}_steel)" stroke="${s.accent}" stroke-width="1.5"/>
      <path d="M188 140 L218 124 L208 150 Z" fill="url(#${uid}_steel)" stroke="#94a3b8" stroke-width="1.1"/>
      <path d="M196 154 L232 148 L212 168 Z" fill="url(#${uid}_steel)" stroke="${s.accent}" stroke-width="1.2"/>
    </g>

    <!-- Head, Spiked Hair with Electric Cobalt Streak, Crimson Darkin Eye & Smirk -->
    <g>
      <path d="M132 104 L138 144 Q152 154 166 144 L172 104 Z" fill="url(#${uid}_skin)" stroke="#1e293b" stroke-width="1.3"/>
      <!-- Shadowed Half-Corrupted Left Face -->
      <path d="M153 106 L170 106 L166 142 L154 148 Z" fill="#27080d" opacity="0.45"/>
      <!-- Human Right Eye + Glowing Crimson Darkin Left Eye -->
      <ellipse cx="143" cy="122" rx="3.8" ry="2.1" fill="#e2e8f0"/>
      <circle cx="143" cy="122" r="1.4" fill="#0f172a"/>
      <ellipse cx="160" cy="122" rx="4.8" ry="2.5" fill="${s.eye}" filter="url(#${uid}_glow)"/>
      <circle cx="160" cy="122" r="1.6" fill="#fef08a"/>
      <!-- Confident Smirk -->
      <path d="M144 136 Q152 141 161 135" fill="none" stroke="#3f1d1d" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Spiked Black Hair + Electric Blue Lock on Right Side -->
      <path d="M126 122 C122 96, 134 74, 154 64 L156 82 L176 72 L168 96 L186 102 L172 116 L158 104 L142 108 Z" fill="${s.hair}" stroke="#020617" stroke-width="1.4"/>
      <path d="M130 118 C128 98, 138 82, 150 76 L146 102 L134 114 Z" fill="${s.trim}" filter="url(#${uid}_glow)"/>
      <path d="M168 106 C178 112, 186 124, 182 134 C174 126, 168 118, 164 112 Z" fill="${s.accent}" opacity="0.8"/>
    </g>

    <!-- Ornate Belt & Sash -->
    <g>
      <path d="M114 252 Q150 264 188 250 L192 274 Q150 286 108 274 Z" fill="${s.secondary}" stroke="${s.trim}" stroke-width="1.3"/>
      <circle cx="132" cy="264" r="9" fill="url(#${uid}_steel)" stroke="${s.accent}" stroke-width="1.4"/>
      <circle cx="168" cy="264" r="9" fill="url(#${uid}_steel)" stroke="${s.accent}" stroke-width="1.4"/>
    </g>

    <!-- Colossal Living Darkin Scythe (Rhaast) Held Diagonally Across Foreground with Glowing Crimson Eye -->
    <g>
      <!-- Long Curved Forged Shaft -->
      <path d="M18 272 L212 204 L218 216 L24 284 Z" fill="url(#${uid}_steel)" stroke="#09090b" stroke-width="1.5"/>
      <!-- Huge Jagged Crescent Scythe Blade -->
      <path d="M198 188 C232 168, 256 124, 248 64 C272 102, 286 154, 268 206 C256 232, 232 246, 206 244 L224 222 L202 214 Z" fill="url(#${uid}_steel)" stroke="${s.accent}" stroke-width="2"/>
      <!-- Glowing Crimson Inner Cutting Rim -->
      <path d="M248 70 C266 112, 266 164, 236 206" fill="none" stroke="${s.blade}" stroke-width="3.2" filter="url(#${uid}_glow)"/>
      <!-- Corrupted Left Hand Gripping Scythe Neck -->
      <path d="M174 228 L198 206 L212 222 L188 242 Z" fill="#2a070d" stroke="${s.accent}" stroke-width="1.6"/>
      <!-- Living Unblinking Crimson Darkin Eye in Scythe Socket -->
      <circle cx="222" cy="194" r="14" fill="#180508" stroke="${s.accent}" stroke-width="2"/>
      <ellipse cx="222" cy="194" rx="9" ry="11" fill="${s.eye}" filter="url(#${uid}_glow)"/>
      <ellipse cx="222" cy="194" rx="2.6" ry="8.5" fill="#140305"/>
      <ellipse cx="222" cy="194" rx="1.2" ry="5.5" fill="#fef08a"/>
    </g>
    ${skinAccentsOverlay(s, uid)}
  `;

  return `<svg viewBox="${vb}" preserveAspectRatio="${pa}">${defs}<rect x="-50" y="-50" width="400" height="450" fill="url(#${uid}_bg)"/>${body}</svg>`;
}

