const ink = "#f4f1ea";

function svg(body) {
  return `<svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="640" height="360" fill="#0b0b0d"/>
    <g fill="none" stroke="${ink}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${body}</g>
  </svg>`;
}

function figure(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-9 -36 L-5 -46 L0 -34 L5 -46 L9 -36"/>
    <circle cy="-28" r="6.5"/>
    <path d="M-13 -21 H13 L9 6 H-9 Z"/>
    <path d="M-5 6 L-8 30 M5 6 L8 30"/>
  </g>`;
}

const panels = {
  king: svg(`
    <path d="M70 262 H570"/>
    <path d="M248 262 V168 H392 V262"/>
    <path d="M248 168 L320 112 L392 168"/>
    <path d="M308 112 V96 H332 V112"/>
    ${figure(196, 262, 0.95)}
    <path d="M78 246 Q112 226 146 246"/>
    <path d="M112 234 L146 246"/>
    <path d="M458 240 Q492 220 526 240"/>
    <path d="M492 228 L526 240"/>
  `),

  tyrant: svg(`
    <path d="M90 196 H390"/>
    <path d="M130 196 V246 M350 196 V246"/>
    <ellipse cx="180" cy="184" rx="16" ry="7"/>
    <ellipse cx="250" cy="184" rx="16" ry="7"/>
    <g transform="translate(330 188) rotate(-62)">
      <ellipse rx="16" ry="7"/>
    </g>
    <path d="M168 246 H196"/>
    ${figure(500, 262, 1.05)}
  `),

  spring: svg(`
    <path d="M48 86 Q100 42 146 90"/>
    <path d="M118 64 Q168 22 214 78"/>
    <circle cx="176" cy="112" r="7"/>
    <path d="M166 120 H186 L182 146 H170 Z"/>
    ${figure(292, 268, 1.05)}
    <path d="M430 118 C478 118 496 176 534 214"/>
    <ellipse cx="548" cy="232" rx="52" ry="13"/>
    <path d="M512 232 V196 H572 V232"/>
    <path d="M512 196 L542 168 L572 196"/>
  `),

  chains: svg(`
    <circle cx="214" cy="168" r="26"/>
    <circle cx="258" cy="150" r="26"/>
    <circle cx="302" cy="168" r="26"/>
    <circle cx="250" cy="206" r="26"/>
    <circle cx="286" cy="118" r="9"/>
    <path d="M274 128 H298 L292 214 H280 Z"/>
    <path d="M360 188 H430"/>
    ${figure(492, 262, 1.05)}
  `),

  war: svg(`
    <path d="M110 262 L124 128"/>
    <path d="M176 262 L168 112"/>
    <path d="M236 262 L248 136"/>
    <ellipse cx="124" cy="124" rx="9" ry="4"/>
    <ellipse cx="168" cy="108" rx="9" ry="4"/>
    <ellipse cx="248" cy="132" rx="9" ry="4"/>
    <g transform="translate(470 262)">
      <path d="M-16 -78 Q0 -96 16 -78"/>
      <circle cy="-64" r="8"/>
      <path d="M-22 -54 H22 L16 -8 H-16 Z"/>
      <path d="M-22 -40 H-40 M22 -40 H40"/>
      <path d="M-8 -8 L-10 0 M8 -8 L10 0"/>
    </g>
  `),

  return: svg(`
    <path d="M320 36 V250"/>
    <path d="M78 176 H150"/>
    <path d="M102 176 V132"/>
    <circle cx="102" cy="118" r="9"/>
    <path d="M88 132 H116 L110 156 H94 Z"/>
    ${figure(230, 262)}
    <path d="M390 64 H520 V230 H390 Z"/>
    <path d="M390 64 L455 28 L520 64"/>
    ${figure(560, 262, 0.95)}
  `),

  stay: svg(`
    <path d="M78 262 V78 H168 V262"/>
    <path d="M78 78 L123 40 L168 78"/>
    <circle cx="500" cy="86" r="22"/>
    ${figure(300, 262, 1.05)}
    <path d="M392 262 C404 190 438 176 452 262"/>
    <path d="M446 214 V262"/>
  `),

  sentence: svg(`
    <path d="M70 286 L320 78 L570 286"/>
    <circle cx="246" cy="214" r="40"/>
    <g transform="translate(176 262)">
      <path d="M-8 -78 L-4 -90 L0 -76 L4 -90 L8 -78"/>
      <circle cy="-68" r="8"/>
      <path d="M-16 -58 H18 L12 -22 H-12 Z"/>
      <path d="M-14 -22 H16 L18 8 H-16 Z"/>
      <path d="M-6 8 L-16 36 M8 8 L16 36"/>
      <path d="M6 -52 L34 -86"/>
      <path d="M-8 -46 L-30 -22"/>
    </g>
  `),
};

export function drawPanel(id) {
  return panels[id] || panels.sentence;
}
