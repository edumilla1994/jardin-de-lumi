const STARS = [
  [110, 90, 2.2, 0.7],
  [250, 150, 1.6, 0.5],
  [410, 62, 2.4, 0.8],
  [560, 130, 1.5, 0.45],
  [700, 70, 2, 0.6],
  [860, 120, 1.7, 0.5],
  [980, 54, 2.3, 0.75],
  [1330, 230, 2, 0.55],
  [1260, 72, 1.6, 0.5],
  [520, 240, 1.4, 0.35],
  [160, 250, 1.8, 0.4],
  [790, 210, 1.5, 0.35],
] as const

const FIREFLIES = [
  { left: '7%', top: '32%', delay: '0s', duration: '7s', scale: 0.8 },
  { left: '18%', top: '64%', delay: '1.4s', duration: '8.5s', scale: 0.6 },
  { left: '31%', top: '18%', delay: '2.6s', duration: '9s', scale: 0.7 },
  { left: '46%', top: '42%', delay: '0.8s', duration: '7.8s', scale: 0.55 },
  { left: '62%', top: '15%', delay: '3.2s', duration: '8.2s', scale: 0.7 },
  { left: '76%', top: '36%', delay: '1.9s', duration: '7.2s', scale: 0.65 },
  { left: '89%', top: '20%', delay: '0.4s', duration: '9.4s', scale: 0.75 },
  { left: '93%', top: '62%', delay: '2.2s', duration: '8.8s', scale: 0.55 },
  { left: '55%', top: '76%', delay: '3.8s', duration: '9.8s', scale: 0.5 },
  { left: '24%', top: '84%', delay: '1.1s', duration: '8s', scale: 0.55 },
]

/** Fondo ilustrado: jardín al anochecer, colinas, hojas grandes y luciérnagas. */
export function GardenBackdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <svg
        className="backdrop__svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#082321" />
            <stop offset="46%" stopColor="#0F3733" />
            <stop offset="100%" stopColor="#1C564B" />
          </linearGradient>
          <radialGradient id="garden-horizon" cx="50%" cy="92%" r="70%">
            <stop offset="0%" stopColor="#F7B267" stopOpacity="0.32" />
            <stop offset="45%" stopColor="#F7B267" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#F7B267" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="garden-moon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0BD" stopOpacity="0.55" />
            <stop offset="40%" stopColor="#FFE7A0" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFE7A0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="garden-hill-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B574C" />
            <stop offset="100%" stopColor="#113D37" />
          </linearGradient>
          <linearGradient id="garden-hill-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#113F39" />
            <stop offset="100%" stopColor="#0B2D2A" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#garden-sky)" />
        <rect width="1440" height="900" fill="url(#garden-horizon)" />

        {STARS.map(([x, y, r, o], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#FFF4CF" opacity={o} />
        ))}

        <circle cx="1160" cy="170" r="230" fill="url(#garden-moon)" />
        <circle cx="1160" cy="170" r="48" fill="#FFF2C2" opacity="0.88" />
        <circle cx="1142" cy="158" r="10" fill="#F3DFA6" opacity="0.4" />
        <circle cx="1178" cy="186" r="7" fill="#F3DFA6" opacity="0.35" />

        <path
          d="M0 610 C190 540 350 560 540 606 C760 658 920 545 1130 585 C1270 612 1370 598 1440 572 L1440 900 L0 900 Z"
          fill="url(#garden-hill-far)"
        />
        <path
          d="M0 692 C170 628 350 668 530 702 C740 742 900 648 1090 676 C1250 700 1360 708 1440 684 L1440 900 L0 900 Z"
          fill="url(#garden-hill-mid)"
        />

        <g fill="#0A2A27">
          <path d="M-30 900 C10 720 110 600 250 520 C230 650 160 790 90 900 Z" />
          <path d="M-30 900 C50 790 170 720 310 690 C250 790 160 860 70 900 Z" opacity="0.92" />
          <path d="M1470 900 C1430 720 1330 600 1190 520 C1210 650 1280 790 1350 900 Z" />
          <path d="M1470 900 C1390 790 1270 720 1130 690 C1190 790 1280 860 1370 900 Z" opacity="0.92" />
        </g>

        <g stroke="#1C564B" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55">
          <path d="M52 900 C60 800 96 720 148 660" />
          <path d="M92 900 C112 812 150 764 204 738" />
          <path d="M1388 900 C1380 800 1344 720 1292 660" />
          <path d="M1348 900 C1328 812 1290 764 1236 738" />
        </g>

        <g opacity="0.85">
          <ellipse cx="1090" cy="838" rx="50" ry="16" fill="#0B2D2A" />
          <rect x="1080" y="806" width="20" height="36" rx="9" fill="#F1D7B0" />
          <path d="M1058 808 Q1090 766 1122 808 Z" fill="#FF8370" />
          <circle cx="1072" cy="792" r="5" fill="#FFF3D6" />
          <circle cx="1100" cy="784" r="4" fill="#FFF3D6" />
          <ellipse cx="1196" cy="846" rx="42" ry="14" fill="#0B2D2A" />
          <rect x="1188" y="818" width="16" height="30" rx="8" fill="#F1D7B0" />
          <path d="M1170 820 Q1196 786 1222 820 Z" fill="#FFC857" />
        </g>
      </svg>

      <div className="fireflies">
        {FIREFLIES.map((f, i) => (
          <span
            key={i}
            className="firefly"
            style={{
              left: f.left,
              top: f.top,
              animationDelay: f.delay,
              animationDuration: f.duration,
              transform: `scale(${f.scale})`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
