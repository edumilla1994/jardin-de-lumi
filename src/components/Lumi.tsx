import { useId } from 'react'

export type LumiMood = 'happy' | 'cheer' | 'calm' | 'wow'

interface LumiProps {
  size?: number
  mood?: LumiMood
  className?: string
  title?: string
}

/** Lumi: luciérnaga del jardín, mascota y guía de los tres juegos. */
export function Lumi({ size = 180, mood = 'happy', className, title }: LumiProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const glowId = `lumi-glow-${uid}`
  const bodyId = `lumi-body-${uid}`

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 240 240"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE58F" stopOpacity="0.75" />
          <stop offset="55%" stopColor="#FFC857" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFC857" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={bodyId} cx="42%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#FFF5C4" />
          <stop offset="55%" stopColor="#FFD96A" />
          <stop offset="100%" stopColor="#F2B33C" />
        </radialGradient>
      </defs>

      <circle cx="120" cy="132" r="114" fill={`url(#${glowId})`} />

      <g className="lumi__wings">
        <ellipse
          cx="52"
          cy="96"
          rx="36"
          ry="21"
          fill="#DCFFF2"
          opacity="0.55"
          transform="rotate(-34 52 96)"
        />
        <ellipse
          cx="188"
          cy="96"
          rx="36"
          ry="21"
          fill="#DCFFF2"
          opacity="0.55"
          transform="rotate(34 188 96)"
        />
      </g>

      <g>
        <path
          d="M120 70 C120 54 118 44 113 35"
          stroke="#2C7C59"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M113 40 C96 38 86 27 84 12 C101 12 113 23 115 37 Z" fill="#72CF9F" />
        <path d="M118 45 C132 38 147 40 157 51 C143 59 128 57 118 49 Z" fill="#3FA97E" />
      </g>

      <path
        d="M120 70 C178 70 206 108 206 148 C206 191 170 214 120 214 C70 214 34 191 34 148 C34 108 62 70 120 70 Z"
        fill={`url(#${bodyId})`}
      />

      <ellipse cx="120" cy="168" rx="43" ry="27" fill="#FFF8D2" opacity="0.62" />

      <ellipse cx="66" cy="152" rx="14" ry="9" fill="#FF8A70" opacity="0.42" />
      <ellipse cx="174" cy="152" rx="14" ry="9" fill="#FF8A70" opacity="0.42" />

      {mood === 'calm' && (
        <g
          fill="none"
          stroke="#2B3A35"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M77 141 Q88 150 99 141" />
          <path d="M141 141 Q152 150 163 141" />
          <path d="M101 166 Q120 178 139 166" />
        </g>
      )}

      {mood === 'wow' && (
        <g>
          <circle cx="88" cy="139" r="12" fill="#FFFFFF" />
          <circle cx="152" cy="139" r="12" fill="#FFFFFF" />
          <circle cx="88" cy="140" r="6" fill="#2B3A35" />
          <circle cx="152" cy="140" r="6" fill="#2B3A35" />
          <circle cx="90" cy="137" r="2" fill="#FFFFFF" />
          <circle cx="154" cy="137" r="2" fill="#FFFFFF" />
          <ellipse cx="120" cy="169" rx="8" ry="10" fill="#2B3A35" />
        </g>
      )}

      {(mood === 'happy' || mood === 'cheer') && (
        <g>
          {mood === 'happy' ? (
            <>
              <ellipse cx="88" cy="139" rx="8" ry="10" fill="#2B3A35" />
              <ellipse cx="152" cy="139" rx="8" ry="10" fill="#2B3A35" />
              <circle cx="91" cy="135" r="3" fill="#FFFFFF" />
              <circle cx="155" cy="135" r="3" fill="#FFFFFF" />
              <path
                d="M100 164 Q120 180 140 164"
                fill="none"
                stroke="#2B3A35"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d="M77 141 Q88 128 99 141"
                fill="none"
                stroke="#2B3A35"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d="M141 141 Q152 128 163 141"
                fill="none"
                stroke="#2B3A35"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path d="M98 162 Q120 190 142 162 Z" fill="#2B3A35" />
              <path d="M108 175 Q120 186 132 175 Q120 180 108 175 Z" fill="#FF8370" />
            </>
          )}
        </g>
      )}

      <ellipse cx="41" cy="170" rx="15" ry="10" fill="#F2B33C" transform="rotate(-18 41 170)" />
      <ellipse cx="199" cy="170" rx="15" ry="10" fill="#F2B33C" transform="rotate(18 199 170)" />

      {mood === 'cheer' && (
        <g fill="#FFF3B0">
          <path d="M36 48 L40 58 L50 62 L40 66 L36 76 L32 66 L22 62 L32 58 Z" opacity="0.9" />
          <path d="M204 118 L207 126 L215 129 L207 132 L204 140 L201 132 L193 129 L201 126 Z" opacity="0.85" />
        </g>
      )}
    </svg>
  )
}
