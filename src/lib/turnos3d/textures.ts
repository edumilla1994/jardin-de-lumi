import * as THREE from 'three'

type DrawCanvas = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

interface CanvasTextureEntry {
  texture: THREE.CanvasTexture
  redraw: () => void
}

function createCanvasTexture(
  width: number,
  height: number,
  draw: DrawCanvas,
  anisotropy: number,
): CanvasTextureEntry {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo crear el contexto 2D para las texturas del jardín 3D.')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = anisotropy
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  const redraw = () => {
    ctx.clearRect(0, 0, width, height)
    draw(ctx, width, height)
    texture.needsUpdate = true
  }
  redraw()
  return { texture, redraw }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
}

function drawStoneLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label: string,
  lit: boolean,
) {
  const cx = w / 2
  const cy = h / 2
  const gradient = ctx.createRadialGradient(w * 0.4, h * 0.36, w * 0.06, cx, cy, w * 0.72)
  if (lit) {
    gradient.addColorStop(0, '#fff0be')
    gradient.addColorStop(0.62, '#ffd666')
    gradient.addColorStop(1, '#f3b63f')
  } else {
    gradient.addColorStop(0, '#fdfaf0')
    gradient.addColorStop(0.62, '#efe8d7')
    gradient.addColorStop(1, '#dcd3bc')
  }
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(cx, cy, w * 0.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.lineWidth = w * 0.062
  ctx.strokeStyle = lit ? '#b87e12' : '#2a8064'
  ctx.beginPath()
  ctx.arc(cx, cy, w * 0.415, 0, Math.PI * 2)
  ctx.stroke()

  // Brillito superior para dar sensación de piedra pulida
  ctx.strokeStyle = lit ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.75)'
  ctx.lineWidth = w * 0.022
  ctx.beginPath()
  ctx.arc(cx, cy, w * 0.365, Math.PI * 1.08, Math.PI * 1.42)
  ctx.stroke()

  ctx.fillStyle = lit ? '#5c4308' : '#235e4f'
  if (label === '★') {
    drawStar(ctx, cx, cy + w * 0.005, w * 0.23, w * 0.1)
  } else {
    const fontSize = label.length > 1 ? w * 0.39 : w * 0.47
    ctx.font = `700 ${fontSize}px Fredoka, Nunito, "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, cx, cy + w * 0.025)
  }
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  background: string,
  border: string,
  foreground: string,
) {
  const inset = h * 0.06
  roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, h * 0.42)
  ctx.fillStyle = background
  ctx.fill()
  ctx.lineWidth = h * 0.055
  ctx.strokeStyle = border
  ctx.stroke()

  ctx.font = `600 ${h * 0.5}px Fredoka, Nunito, "Segoe UI", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = foreground
  ctx.fillText(text, w / 2, h * 0.52)
}

function drawDieHint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  const inset = h * 0.08
  roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, h * 0.44)
  ctx.fillStyle = 'rgba(17, 43, 39, 0.9)'
  ctx.fill()
  ctx.lineWidth = h * 0.06
  ctx.strokeStyle = '#ffd166'
  ctx.stroke()

  // Puntito dorado a la izquierda
  ctx.fillStyle = '#ffc857'
  ctx.beginPath()
  ctx.arc(h * 0.62, h * 0.5, h * 0.095, 0, Math.PI * 2)
  ctx.fill()

  ctx.font = `600 ${h * 0.46}px Fredoka, Nunito, "Segoe UI", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff4d6'
  ctx.fillText('Toca el dado', w / 2 + h * 0.16, h * 0.53)
}

function drawMoon(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const gradient = ctx.createRadialGradient(w * 0.38, h * 0.35, w * 0.05, w * 0.5, h * 0.5, w * 0.62)
  gradient.addColorStop(0, '#fffdf2')
  gradient.addColorStop(0.55, '#fff4d0')
  gradient.addColorStop(1, '#f0dca2')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)

  const craters: Array<[number, number, number, number]> = [
    [0.3, 0.35, 0.075, 0.2],
    [0.62, 0.5, 0.055, 0.17],
    [0.46, 0.67, 0.085, 0.15],
    [0.72, 0.29, 0.04, 0.13],
    [0.24, 0.63, 0.04, 0.13],
    [0.55, 0.25, 0.03, 0.11],
  ]
  for (const [x, y, r, alpha] of craters) {
    ctx.fillStyle = `rgba(196, 170, 112, ${alpha})`
    ctx.beginPath()
    ctx.ellipse(x * w, y * h, r * w, r * w * 0.85, 0.3, 0, Math.PI * 2)
    ctx.fill()
  }
}

export interface TextureSet {
  glow: THREE.CanvasTexture
  shadow: THREE.CanvasTexture
  moon: THREE.CanvasTexture
  stoneUnlit: THREE.CanvasTexture[]
  stoneLit: THREE.CanvasTexture[]
  childLabel: THREE.CanvasTexture
  lumiLabel: THREE.CanvasTexture
  dieHint: THREE.CanvasTexture
  refreshLabels: () => void
  dispose: () => void
}

/** Texturas procedurales dibujadas en canvas (sin descargas: funciona sin conexión). */
export function createTextureSet(maxAnisotropy = 4): TextureSet {
  const anisotropy = Math.min(8, Math.max(1, maxAnisotropy))
  const all: THREE.CanvasTexture[] = []
  const redraws: Array<() => void> = []

  const register = (entry: CanvasTextureEntry) => {
    all.push(entry.texture)
    redraws.push(entry.redraw)
    return entry.texture
  }

  const glow = register(
    createCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        g.addColorStop(0, 'rgba(255,255,255,1)')
        g.addColorStop(0.18, 'rgba(255,255,255,0.86)')
        g.addColorStop(0.46, 'rgba(255,255,255,0.28)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      },
      anisotropy,
    ),
  )

  const shadow = register(
    createCanvasTexture(
      128,
      128,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        g.addColorStop(0, 'rgba(0, 0, 0, 0.6)')
        g.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)')
        g.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      },
      anisotropy,
    ),
  )

  const moon = register(createCanvasTexture(512, 512, drawMoon, anisotropy))

  const stoneUnlit: THREE.CanvasTexture[] = []
  const stoneLit: THREE.CanvasTexture[] = []
  for (let i = 0; i <= 10; i++) {
    const label = i === 0 ? '★' : String(i)
    stoneUnlit.push(
      register(
        createCanvasTexture(
          512,
          512,
          (ctx, w, h) => drawStoneLabel(ctx, w, h, label, false),
          anisotropy,
        ),
      ),
    )
    stoneLit.push(
      register(
        createCanvasTexture(
          512,
          512,
          (ctx, w, h) => drawStoneLabel(ctx, w, h, label, true),
          anisotropy,
        ),
      ),
    )
  }

  const childLabel = register(
    createCanvasTexture(
      512,
      192,
      (ctx, w, h) =>
        drawPillLabel(
          ctx,
          w,
          h,
          'Tú',
          'rgba(27, 47, 43, 0.92)',
          'rgba(255, 244, 216, 0.55)',
          '#fff6e5',
        ),
      anisotropy,
    ),
  )

  const lumiLabel = register(
    createCanvasTexture(
      512,
      192,
      (ctx, w, h) =>
        drawPillLabel(
          ctx,
          w,
          h,
          'Lumi',
          'rgba(31, 111, 88, 0.94)',
          'rgba(255, 244, 214, 0.5)',
          '#fff6e5',
        ),
      anisotropy,
    ),
  )

  const dieHint = register(createCanvasTexture(512, 160, drawDieHint, anisotropy))

  return {
    glow,
    shadow,
    moon,
    stoneUnlit,
    stoneLit,
    childLabel,
    lumiLabel,
    dieHint,
    refreshLabels: () => {
      for (const redraw of redraws) redraw()
    },
    dispose: () => {
      for (const texture of all) texture.dispose()
    },
  }
}
