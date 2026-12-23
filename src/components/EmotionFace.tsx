import type { EmotionId } from '../types'
import { EMOTIONS } from '../data/emotions'

interface EmotionFaceProps {
  emotion: EmotionId
  size?: number
  className?: string
  title?: string
}

const INK = '#26332F'

/** Personajes-burbuja de las seis emociones, dibujados en SVG para que sean nítidos en tablet. */
export function EmotionFace({ emotion, size = 120, className, title }: EmotionFaceProps) {
  const data = EMOTIONS[emotion]

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="100" cy="104" r="88" fill={data.soft} />
      <circle cx="100" cy="104" r="74" fill={data.color} />
      <ellipse
        cx="73"
        cy="71"
        rx="25"
        ry="14"
        fill="#FFFFFF"
        opacity="0.28"
        transform="rotate(-24 73 71)"
      />

      {emotion === 'alegria' && (
        <g>
          <g stroke={data.deep} strokeWidth="5.5" strokeLinecap="round" opacity="0.85">
            <path d="M168 46 L176 34" />
            <path d="M180 64 L192 58" />
            <path d="M28 52 L20 40" />
            <path d="M18 72 L7 69" />
          </g>
          <path
            d="M65 99 Q77 86 89 99"
            fill="none"
            stroke={INK}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M111 99 Q123 86 135 99"
            fill="none"
            stroke={INK}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M71 122 Q100 155 129 122"
            fill="none"
            stroke={INK}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <ellipse cx="58" cy="127" rx="10" ry="6" fill="#FF8A70" opacity="0.55" />
          <ellipse cx="142" cy="127" rx="10" ry="6" fill="#FF8A70" opacity="0.55" />
        </g>
      )}

      {emotion === 'tristeza' && (
        <g>
          <path
            d="M63 91 Q77 85 91 80"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M137 91 Q123 85 109 80"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <ellipse cx="80" cy="108" rx="7" ry="9" fill={INK} />
          <ellipse cx="120" cy="108" rx="7" ry="9" fill={INK} />
          <circle cx="82" cy="105" r="2.5" fill="#FFFFFF" />
          <circle cx="122" cy="105" r="2.5" fill="#FFFFFF" />
          <path
            d="M79 140 Q100 124 121 140"
            fill="none"
            stroke={INK}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M133 118 Q124 132 133 139 Q142 132 133 118 Z"
            fill="#E8F5FF"
            stroke="#3F7FBF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse cx="57" cy="126" rx="9" ry="5.5" fill="#2E5C8A" opacity="0.25" />
        </g>
      )}

      {emotion === 'enojo' && (
        <g>
          <g fill="#FFE4DE" opacity="0.85">
            <circle cx="36" cy="48" r="11" />
            <circle cx="25" cy="65" r="6" />
            <circle cx="47" cy="33" r="5" />
            <circle cx="168" cy="46" r="9" />
            <circle cx="178" cy="62" r="5" />
          </g>
          <path
            d="M61 86 L92 100"
            fill="none"
            stroke={INK}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M139 86 L108 100"
            fill="none"
            stroke={INK}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <circle cx="81" cy="113" r="7.5" fill={INK} />
          <circle cx="119" cy="113" r="7.5" fill={INK} />
          <circle cx="83" cy="110" r="2.5" fill="#FFFFFF" />
          <circle cx="121" cy="110" r="2.5" fill="#FFFFFF" />
          <path
            d="M77 145 Q100 124 123 145"
            fill="none"
            stroke={INK}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <ellipse cx="56" cy="128" rx="10" ry="6" fill={data.deep} opacity="0.32" />
          <ellipse cx="144" cy="128" rx="10" ry="6" fill={data.deep} opacity="0.32" />
        </g>
      )}

      {emotion === 'miedo' && (
        <g>
          <path
            d="M64 80 Q77 67 90 77"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M136 80 Q123 67 110 77"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="78" cy="105" r="14" fill="#FFFFFF" />
          <circle cx="122" cy="105" r="14" fill="#FFFFFF" />
          <circle cx="81" cy="109" r="5.5" fill={INK} />
          <circle cx="119" cy="109" r="5.5" fill={INK} />
          <ellipse cx="100" cy="146" rx="11" ry="13" fill={INK} />
          <path
            d="M154 62 Q145 76 154 83 Q163 76 154 62 Z"
            fill="#E8F5FF"
            stroke="#3F7FBF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <g stroke={data.deep} strokeWidth="4" strokeLinecap="round" opacity="0.65">
            <path d="M27 98 L19 92" />
            <path d="M24 116 L15 116" />
            <path d="M173 98 L181 92" />
          </g>
        </g>
      )}

      {emotion === 'sorpresa' && (
        <g>
          <g fill={data.deep} opacity="0.75">
            <path d="M42 58 L45 67 L54 70 L45 73 L42 82 L39 73 L30 70 L39 67 Z" />
            <path d="M162 42 L165 50 L173 53 L165 56 L162 64 L159 56 L151 53 L159 50 Z" />
            <path d="M166 100 L168 106 L174 108 L168 110 L166 116 L164 110 L158 108 L164 106 Z" />
          </g>
          <path
            d="M64 76 Q77 65 90 75"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M136 76 Q123 65 110 75"
            fill="none"
            stroke={INK}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="78" cy="103" r="15" fill="#FFFFFF" />
          <circle cx="122" cy="103" r="15" fill="#FFFFFF" />
          <circle cx="78" cy="104" r="6" fill={INK} />
          <circle cx="122" cy="104" r="6" fill={INK} />
          <circle cx="80" cy="101" r="2" fill="#FFFFFF" />
          <circle cx="124" cy="101" r="2" fill="#FFFFFF" />
          <ellipse cx="100" cy="147" rx="12" ry="15" fill={INK} />
        </g>
      )}

      {emotion === 'calma' && (
        <g>
          <g>
            <path
              d="M100 42 C99 32 95 25 90 20"
              fill="none"
              stroke="#2B7A5B"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path d="M90 24 C80 23 73 17 72 9 C82 9 90 14 92 22 Z" fill="#7AD7A8" />
            <path d="M99 32 C108 27 118 28 125 34 C115 39 106 38 99 33 Z" fill="#3FA97E" />
          </g>
          <path
            d="M67 105 Q79 115 91 105"
            fill="none"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M109 105 Q121 115 133 105"
            fill="none"
            stroke={INK}
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M84 133 Q100 146 116 133"
            fill="none"
            stroke={INK}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <g stroke={data.deep} strokeWidth="4.5" strokeLinecap="round" opacity="0.55" fill="none">
            <path d="M30 116 Q42 108 54 116" />
            <path d="M146 120 Q158 112 170 120" />
          </g>
          <ellipse cx="60" cy="128" rx="9" ry="5.5" fill="#FF8A70" opacity="0.4" />
          <ellipse cx="140" cy="128" rx="9" ry="5.5" fill="#FF8A70" opacity="0.4" />
        </g>
      )}
    </svg>
  )
}
