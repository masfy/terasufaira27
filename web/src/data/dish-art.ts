// Top-down square SVG plate & glass illustrations for Teras Ufaira.
// Transparent background so drop-shadows and the orbital arc blend cleanly.

function svgUrl(inner: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="260" height="260">` +
    inner +
    `</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const PLATE_BASE = `
  <defs>
    <radialGradient id="rim" cx="42%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#fffcf4"/>
      <stop offset="72%" stop-color="#f2e8d4"/>
      <stop offset="100%" stop-color="#d8cbb0"/>
    </radialGradient>
    <radialGradient id="well" cx="48%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="82%" stop-color="#efe5d1"/>
      <stop offset="100%" stop-color="#cfc0a2"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="114" fill="url(#rim)" stroke="#d4a853" stroke-width="2.5" stroke-opacity="0.65"/>
  <circle cx="130" cy="130" r="88" fill="url(#well)" stroke="#c5b493" stroke-width="1"/>
`

const GLASS_BASE = `
  <defs>
    <radialGradient id="coaster" cx="45%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#224532"/>
      <stop offset="100%" stop-color="#0f2318"/>
    </radialGradient>
    <radialGradient id="glassRim" cx="35%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
      <stop offset="65%" stop-color="#dbe9e1" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#8fb09e" stop-opacity="0.5"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="106" fill="url(#coaster)" stroke="#d4a853" stroke-width="2.5" stroke-opacity="0.7"/>
  <circle cx="130" cy="130" r="84" fill="none" stroke="#d4a853" stroke-width="1" stroke-dasharray="4 5" stroke-opacity="0.45"/>
`

export const ART_ROTI_MARIAM = svgUrl(`
  ${PLATE_BASE}
  <defs>
    <radialGradient id="rm" cx="45%" cy="42%" r="58%">
      <stop offset="0%" stop-color="#f6d591"/>
      <stop offset="55%" stop-color="#e0a952"/>
      <stop offset="100%" stop-color="#a86a24"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="74" fill="url(#rm)"/>
  <path d="M130 62 C168 62 198 92 198 130 C198 164 170 192 132 192 C98 192 72 166 72 132 C72 102 96 78 128 78 C154 78 176 98 176 126 C176 150 156 170 132 170 C112 170 96 154 96 134 C96 116 110 102 128 102 C142 102 154 114 154 128 C154 138 144 146 134 146" fill="none" stroke="#7c4711" stroke-width="4.5" stroke-linecap="round" stroke-opacity="0.45"/>
  <path d="M98 96 Q132 82 164 102" fill="none" stroke="#fff3d1" stroke-width="3.5" stroke-linecap="round" stroke-opacity="0.5"/>
  <ellipse cx="145" cy="138" rx="18" ry="12" fill="#b46a20" fill-opacity="0.22"/>
  <circle cx="96" cy="166" r="5" fill="#fff7e2" fill-opacity="0.7"/>
  <path d="M168 78 Q178 68 188 76 Q178 88 168 78 Z" fill="#2c7a4c"/>
  <path d="M174 84 Q186 78 192 88 Q180 94 174 84 Z" fill="#3a945f"/>
`)

export const ART_ROTI_COKELAT = svgUrl(`
  ${PLATE_BASE}
  <defs>
    <radialGradient id="rmc" cx="45%" cy="42%" r="58%">
      <stop offset="0%" stop-color="#f3cf87"/>
      <stop offset="60%" stop-color="#d89b44"/>
      <stop offset="100%" stop-color="#9b5c1c"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="74" fill="url(#rmc)"/>
  <path d="M130 62 C166 62 196 92 196 130 C196 164 168 190 132 190 C98 190 74 166 74 132 C74 104 98 80 128 80 C152 80 174 100 174 126" fill="none" stroke="#6e3a0a" stroke-width="4" stroke-linecap="round" stroke-opacity="0.4"/>
  <path d="M76 112 C98 92 152 96 184 114" fill="none" stroke="#3b1d12" stroke-width="9" stroke-linecap="round"/>
  <path d="M70 132 C108 118 154 144 190 128" fill="none" stroke="#4c2617" stroke-width="10" stroke-linecap="round"/>
  <path d="M84 156 C118 140 156 166 180 148" fill="none" stroke="#2d150c" stroke-width="8" stroke-linecap="round"/>
  <path d="M82 110 C112 96 148 98 176 112" fill="none" stroke="#7c472f" stroke-width="2" stroke-linecap="round" stroke-opacity="0.65"/>
  <circle cx="110" cy="108" r="3" fill="#faf0d8"/>
  <circle cx="146" cy="126" r="2.8" fill="#d4a853"/>
  <circle cx="122" cy="154" r="3" fill="#faf0d8"/>
  <circle cx="158" cy="104" r="2.5" fill="#faf0d8"/>
  <circle cx="96" cy="138" r="2.5" fill="#d4a853"/>
  <circle cx="164" cy="144" r="2.8" fill="#faf0d8"/>
  <circle cx="136" cy="166" r="2.5" fill="#d4a853"/>
`)

export const ART_NASGOR_TELUR = svgUrl(`
  ${PLATE_BASE}
  <defs>
    <radialGradient id="rice" cx="45%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#c97d3c"/>
      <stop offset="65%" stop-color="#9b5524"/>
      <stop offset="100%" stop-color="#6b3413"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="76" fill="url(#rice)"/>
  <g fill="#f0c98d" opacity="0.65">
    <ellipse cx="94" cy="112" rx="5" ry="2.6" transform="rotate(24 94 112)"/>
    <ellipse cx="114" cy="162" rx="5" ry="2.5" transform="rotate(-18 114 162)"/>
    <ellipse cx="166" cy="148" rx="4.5" ry="2.4" transform="rotate(42 166 148)"/>
    <ellipse cx="176" cy="118" rx="5" ry="2.5" transform="rotate(-35 176 118)"/>
    <ellipse cx="98" cy="144" rx="4.5" ry="2.3" transform="rotate(60 98 144)"/>
    <ellipse cx="144" cy="176" rx="5" ry="2.4" transform="rotate(15 144 176)"/>
    <ellipse cx="152" cy="84" rx="4.5" ry="2.5" transform="rotate(-12 152 84)"/>
  </g>
  <g fill="#d94e2a" opacity="0.85">
    <circle cx="102" cy="158" r="4"/>
    <circle cx="172" cy="136" r="3.5"/>
    <circle cx="146" cy="78" r="3.5"/>
  </g>
  <g fill="#2e7d47">
    <ellipse cx="82" cy="126" rx="14" ry="8" transform="rotate(-30 82 126)"/>
    <ellipse cx="88" cy="134" rx="12" ry="7" transform="rotate(-10 88 134)" fill="#7dc47f"/>
  </g>
  <path d="M108 102 C126 84 166 86 174 116 C180 140 156 160 132 156 C108 152 92 120 108 102 Z" fill="#fffdf7" stroke="#d49e46" stroke-width="2.5"/>
  <circle cx="139" cy="123" r="19" fill="#f5a623"/>
  <circle cx="133" cy="117" r="6" fill="#ffd97d" opacity="0.8"/>
  <g fill="#f5ede0" stroke="#d4b98d" stroke-width="1">
    <ellipse cx="164" cy="168" rx="18" ry="12" transform="rotate(-24 164 168)"/>
  </g>
`)

export const ART_CIRENG = svgUrl(`
  ${PLATE_BASE}
  <defs>
    <radialGradient id="sambal" cx="45%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#e04f2c"/>
      <stop offset="100%" stop-color="#8c1f10"/>
    </radialGradient>
  </defs>
  <g stroke="#d4b482" stroke-width="1.5">
    <ellipse cx="102" cy="108" rx="34" ry="22" transform="rotate(-22 102 108)" fill="#f4e6c7"/>
    <ellipse cx="158" cy="114" rx="34" ry="22" transform="rotate(26 158 114)" fill="#f2e1bc"/>
    <ellipse cx="110" cy="158" rx="36" ry="22" transform="rotate(14 110 158)" fill="#f6ebd3"/>
    <ellipse cx="164" cy="156" rx="30" ry="20" transform="rotate(-28 164 156)" fill="#efdcb5"/>
  </g>
  <g fill="#b86524" opacity="0.5">
    <ellipse cx="98" cy="104" rx="10" ry="5" transform="rotate(-22 98 104)"/>
    <ellipse cx="156" cy="112" rx="11" ry="5" transform="rotate(26 156 112)"/>
    <ellipse cx="112" cy="156" rx="12" ry="5" transform="rotate(14 112 156)"/>
  </g>
  <circle cx="130" cy="130" r="24" fill="#fffaf0" stroke="#cbbba0" stroke-width="2"/>
  <circle cx="130" cy="130" r="18" fill="url(#sambal)"/>
  <circle cx="124" cy="124" r="3" fill="#ff9f7f" opacity="0.7"/>
  <path d="M168 78 Q178 68 188 76 Q178 88 168 78 Z" fill="#2c7a4c"/>
`)

export const ART_KOPI_AREN = svgUrl(`
  ${GLASS_BASE}
  <defs>
    <radialGradient id="coffee" cx="42%" cy="38%" r="62%">
      <stop offset="0%" stop-color="#f2e1c6"/>
      <stop offset="45%" stop-color="#b97b45"/>
      <stop offset="100%" stop-color="#4e2a14"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="76" fill="url(#coffee)" stroke="url(#glassRim)" stroke-width="8"/>
  <path d="M90 120 Q130 156 170 112" fill="none" stroke="#3b1e0d" stroke-width="7" stroke-linecap="round" stroke-opacity="0.5"/>
  <path d="M98 152 Q134 128 164 156" fill="none" stroke="#fff4e0" stroke-width="6" stroke-linecap="round" stroke-opacity="0.55"/>
  <g fill="#ffffff" fill-opacity="0.38" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1">
    <rect x="96" y="92" width="28" height="28" rx="6" transform="rotate(18 110 106)"/>
    <rect x="134" y="102" width="26" height="26" rx="6" transform="rotate(-14 147 115)"/>
    <rect x="116" y="136" width="24" height="24" rx="5" transform="rotate(28 128 148)"/>
  </g>
  <circle cx="158" cy="100" r="8" fill="#1e6b45" stroke="#0b1710" stroke-width="1.5"/>
  <circle cx="158" cy="100" r="4" fill="#0b1710"/>
`)

export const ART_TEH_YAKULT = svgUrl(`
  ${GLASS_BASE}
  <defs>
    <radialGradient id="teaY" cx="40%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#fff4df"/>
      <stop offset="45%" stop-color="#e3a668"/>
      <stop offset="100%" stop-color="#a8531f"/>
    </radialGradient>
  </defs>
  <circle cx="130" cy="130" r="76" fill="url(#teaY)" stroke="url(#glassRim)" stroke-width="8"/>
  <path d="M84 114 C112 94 150 156 178 124" fill="none" stroke="#fffaf0" stroke-width="10" stroke-linecap="round" stroke-opacity="0.65"/>
  <g fill="#ffffff" fill-opacity="0.38" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1">
    <rect x="104" y="90" width="24" height="24" rx="6" transform="rotate(-16 116 102)"/>
    <rect x="140" y="128" width="24" height="24" rx="6" transform="rotate(20 152 140)"/>
    <rect x="92" y="134" width="22" height="22" rx="5" transform="rotate(10 103 145)"/>
  </g>
  <g transform="translate(152 96)">
    <circle r="20" fill="#f7c948" stroke="#fff7dc" stroke-width="3"/>
    <path d="M0 -15 L0 15 M-15 0 L15 0 M-11 -11 L11 11 M11 -11 L-11 11" stroke="#fff7dc" stroke-width="2" opacity="0.7"/>
  </g>
  <circle cx="102" cy="162" r="8" fill="#d4a853" stroke="#0b1710" stroke-width="1.5"/>
  <circle cx="102" cy="162" r="4" fill="#0b1710"/>
`)

export const ART_PIRING_GENERIC = svgUrl(`
  ${PLATE_BASE}
  <circle cx="130" cy="130" r="62" fill="#d4a853" fill-opacity="0.18"/>
  <path d="M96 136 C96 112 112 96 130 96 C148 96 164 112 164 136 Z" fill="#c45e34" fill-opacity="0.85"/>
  <rect x="88" y="136" width="84" height="10" rx="5" fill="#1e6b45"/>
  <path d="M126 84 C122 76 130 72 126 64" fill="none" stroke="#d4a853" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M138 84 C134 76 142 72 138 64" fill="none" stroke="#d4a853" stroke-width="3.5" stroke-linecap="round"/>
`)

export const ART_GELAS_GENERIC = svgUrl(`
  ${GLASS_BASE}
  <circle cx="130" cy="130" r="70" fill="#1e6b45" stroke="url(#glassRim)" stroke-width="8"/>
  <circle cx="130" cy="130" r="46" fill="#d4a853" fill-opacity="0.22"/>
  <rect x="106" y="104" width="22" height="22" rx="5" transform="rotate(14 117 115)" fill="#faf5ea" fill-opacity="0.35"/>
  <rect x="132" y="128" width="22" height="22" rx="5" transform="rotate(-18 143 139)" fill="#faf5ea" fill-opacity="0.3"/>
  <circle cx="152" cy="100" r="7" fill="#d4a853"/>
`)

export const DISH_ART_BY_ID: Record<string, string> = {
  MB01: ART_NASGOR_TELUR,
  MB08: ART_ROTI_MARIAM,
  MB09: ART_ROTI_COKELAT,
  GC12: ART_CIRENG,
  MN04: ART_KOPI_AREN,
  MN09: ART_TEH_YAKULT,
}

export function normalizeImageUrl(raw?: string): string {
  const url = (raw || "").trim()
  if (!url) return ""
  if (url.includes("drive.google.com")) {
    const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/)
    const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/)
    const id = fileMatch?.[1] || idMatch?.[1]
    if (id) return `https://lh3.googleusercontent.com/d/${id}=w1000`
  }
  return url
}

export function getDishArt(id: string, jenisVisual: "piring" | "gelas", fotoUrl?: string): string {
  const cleanUrl = normalizeImageUrl(fotoUrl)
  if (cleanUrl) return cleanUrl
  if (DISH_ART_BY_ID[id]) return DISH_ART_BY_ID[id]
  return jenisVisual === "gelas" ? ART_GELAS_GENERIC : ART_PIRING_GENERIC
}
