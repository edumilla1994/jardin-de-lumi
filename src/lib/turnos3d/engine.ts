import * as THREE from 'three'
import { COLORS, PALETTE_NUM as C } from '../jardin3d/palette'
import { createTextureSet } from '../jardin3d/textures'
import { buildScenery } from '../jardin3d/scenery'
import { createLumi, createSunBuddy, createBlobShadow, type LumiMood } from '../jardin3d/characters'
import { createDie, type DieWho } from './die'
import { createFx } from '../jardin3d/fx'
import { GOAL, STONE_POINTS, pathFrameAt, type PathFrame } from '../jardin3d/path'
import { makeRng } from '../jardin3d/rng'

export type { DieWho }

export type Turnos3DSfx = 'chime' | 'splash' | 'boing'

export type Turnos3DPhase =
  | 'child-ready'
  | 'lumi-prompt'
  | 'lumi-moving'
  | 'calm'
  | 'calm-emotion'
  | 'finished'

export type Turnos3DTurn = 'child' | 'lumi'

export interface Turnos3DState {
  childPos: number
  lumiPos: number
  turn: Turnos3DTurn
  phase: Turnos3DPhase
  lumiMood: LumiMood
  /** true solo cuando el dado puede tocarse (turno esperando tirada) */
  interactive: boolean
  /** valor del dado en juego (para el +1 / +2 flotante) */
  rollValue: number | null
  /** true mientras se muestra el resultado antes de mover */
  rollResult: boolean
}

export interface Turnos3DOptions {
  reducedMotion?: boolean
  onReady?: () => void
  onContextLost?: () => void
  onDieTap?: () => void
  onDieSettled?: (value: number, who: DieWho) => void
  onSfx?: (name: Turnos3DSfx) => void
}

export interface Turnos3DController {
  update: (state: Turnos3DState) => void
  setReducedMotion: (value: boolean) => void
  rollDie: (value: number, who: DieWho) => void
  celebrate: () => void
  resize: () => void
  dispose: () => void
}

interface CharTrack {
  /** progreso continuo (0..10) que se dibuja */
  progress: number
  /** destino entero (0..10) */
  animTo: number
  animFrom: number
  animT: number
  dur: number
  moving: boolean
  yaw: number
  // última posición calculada en el mundo
  x: number
  z: number
  groundY: number
  visualY: number
  travelYaw: number
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function shortestAngle(from: number, to: number): number {
  let delta = (to - from) % (Math.PI * 2)
  if (delta > Math.PI) delta -= Math.PI * 2
  if (delta < -Math.PI) delta += Math.PI * 2
  return delta
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function enableCharacterShadows(root: THREE.Object3D) {
  root.traverse((object) => {
    if ((object as THREE.Mesh).isMesh) {
      ;(object as THREE.Mesh).castShadow = true
    }
  })
}

/** Crea el jardín 3D interactivo de "Turnos con Lumi" dentro de `host`. */
export function createTurnos3D(host: HTMLElement, options: Turnos3DOptions = {}): Turnos3DController {
  const canvas = document.createElement('canvas')
  canvas.className = 't3d-canvas'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    'Jardín nocturno en 3D: Lumi y tu sol avanzan por un sendero de piedras, lanzando un dado, hacia la colina.',
  )
  host.appendChild(canvas)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const highQualityForced =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('calidad') === 'alta'
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(pixelRatio)

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(new THREE.Color(COLORS.fog), 0.0115)

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 330)
  const UP = new THREE.Vector3(0, 1, 0)

  // Luces: luz cálida frontal (luna estilizada) con sombras + rebote del cielo + contraluz menta
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b8f0e0'), new THREE.Color('#16433b'), 1.15)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight(new THREE.Color('#fff0d2'), 2.55)
  keyLight.position.set(-8, 16, 12)
  keyLight.target.position.set(0, 0, -12)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -26
  keyLight.shadow.camera.right = 26
  keyLight.shadow.camera.top = 30
  keyLight.shadow.camera.bottom = -30
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 90
  keyLight.shadow.bias = -0.0005
  keyLight.shadow.normalBias = 0.04
  scene.add(keyLight, keyLight.target)

  const rimLight = new THREE.DirectionalLight(new THREE.Color('#7fd6c6'), 0.75)
  rimLight.position.set(8, 7, -6)
  scene.add(rimLight)

  // Texturas (alta resolución + anisotropía), escenario y personajes
  const textures = createTextureSet(renderer.capabilities.getMaxAnisotropy())
  const scenery = buildScenery(scene, textures)
  const lumi = createLumi(textures)
  const sun = createSunBuddy(textures)
  enableCharacterShadows(sun.group)
  enableCharacterShadows(lumi.group)
  scene.add(sun.group, lumi.group)

  const sunShadow = createBlobShadow(textures, 0.95)
  const lumiShadow = createBlobShadow(textures, 0.8)
  scene.add(sunShadow, lumiShadow)

  // Dado en primer plano
  const die = createDie(textures)
  scene.add(die.group)

  // Chispas y ondas de luz reutilizables
  const fx = createFx(textures, pixelRatio)
  scene.add(fx.group)

  // "+1" / "+2" flotante sobre el dado cuando se muestra el resultado
  const calloutMat = new THREE.SpriteMaterial({
    map: textures.plusOne,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const callout = new THREE.Sprite(calloutMat)
  callout.scale.set(0.58, 0.58, 1)
  callout.renderOrder = 14
  callout.visible = false
  scene.add(callout)
  let calloutValue = 0

  // Anillo de turno
  const ringGeo = new THREE.TorusGeometry(0.66, 0.045, 8, 48)
  ringGeo.rotateX(Math.PI / 2)
  const ringMat = new THREE.MeshBasicMaterial({
    color: C.sun,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  })
  const turnRing = new THREE.Mesh(ringGeo, ringMat)
  turnRing.renderOrder = 3
  scene.add(turnRing)

  // Estallido de luciérnagas al llegar a la colina
  const BURST_COUNT = 140
  const burstPositions = new Float32Array(BURST_COUNT * 3)
  const burstColors = new Float32Array(BURST_COUNT * 3)
  const burstVelocities = new Float32Array(BURST_COUNT * 3)
  const burstGeo = new THREE.BufferGeometry()
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3))
  burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3))
  const burstMat = new THREE.PointsMaterial({
    size: 0.38,
    map: textures.glow,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    sizeAttenuation: true,
    toneMapped: false,
    fog: false,
  })
  const burstPoints = new THREE.Points(burstGeo, burstMat)
  burstPoints.visible = false
  burstPoints.frustumCulled = false
  burstPoints.renderOrder = 6
  scene.add(burstPoints)
  let burstTime = -1
  const burstPalette = [0xffd966, 0x8fe3c0, 0xff8370, 0xc7b6ff, 0xfff0b8].map(
    (hex) => new THREE.Color(hex),
  )

  const triggerBurst = (origin: THREE.Vector3) => {
    const rng = makeRng(20261228)
    for (let i = 0; i < BURST_COUNT; i++) {
      const theta = rng() * Math.PI * 2
      const phi = Math.acos(2 * rng() - 1)
      const dx = Math.sin(phi) * Math.cos(theta)
      const dy = Math.abs(Math.cos(phi)) * 0.85 + 0.15
      const dz = Math.sin(phi) * Math.sin(theta)
      const speed = 1.2 + rng() * 3.4
      burstPositions[i * 3] = origin.x + dx * 0.2
      burstPositions[i * 3 + 1] = origin.y + dy * 0.2
      burstPositions[i * 3 + 2] = origin.z + dz * 0.2
      burstVelocities[i * 3] = dx * speed
      burstVelocities[i * 3 + 1] = dy * speed + 1.1
      burstVelocities[i * 3 + 2] = dz * speed
      const color = burstPalette[i % burstPalette.length]
      burstColors[i * 3] = color.r
      burstColors[i * 3 + 1] = color.g
      burstColors[i * 3 + 2] = color.b
    }
    burstGeo.attributes.position.needsUpdate = true
    burstGeo.attributes.color.needsUpdate = true
    burstTime = 0
    burstMat.opacity = 1
    burstPoints.visible = true
  }

  const updateBurst = (dt: number) => {
    if (burstTime < 0) return
    burstTime += dt
    const life = 3.2
    if (burstTime >= life) {
      burstTime = -1
      burstPoints.visible = false
      return
    }
    const drag = Math.max(0, 1 - 0.5 * dt)
    for (let i = 0; i < BURST_COUNT; i++) {
      burstVelocities[i * 3 + 1] -= 1.8 * dt
      burstVelocities[i * 3] *= drag
      burstVelocities[i * 3 + 1] *= drag
      burstVelocities[i * 3 + 2] *= drag
      burstPositions[i * 3] += burstVelocities[i * 3] * dt
      burstPositions[i * 3 + 1] += burstVelocities[i * 3 + 1] * dt
      burstPositions[i * 3 + 2] += burstVelocities[i * 3 + 2] * dt
    }
    burstGeo.attributes.position.needsUpdate = true
    const fadeStart = 1.7
    burstMat.opacity =
      burstTime < fadeStart ? 1 : Math.max(0, 1 - (burstTime - fadeStart) / (life - fadeStart))
  }

  // Estado de juego y animación
  let disposed = false
  let readyNotified = false
  let reducedMotion = options.reducedMotion ?? false
  let lastState: Turnos3DState | null = null
  let currentTurn: Turnos3DTurn = 'child'
  let currentPhase: Turnos3DPhase = 'child-ready'
  let currentInteractive = true
  let currentRollValue: number | null = null
  let currentRollResult = false
  let time = 0
  let uiShift = 0
  let snapCamera = true

  const makeTrack = (): CharTrack => ({
    progress: 0,
    animTo: 0,
    animFrom: 0,
    animT: 1,
    dur: 0.68,
    moving: false,
    yaw: 0,
    x: 0,
    z: 0,
    groundY: 0,
    visualY: 0,
    travelYaw: Math.PI,
  })
  const childTrack = makeTrack()
  const lumiTrack = makeTrack()

  const frameA: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  const frameB: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  const camFrame: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  const camPos = new THREE.Vector3(0, 6, 12)
  const camTarget = new THREE.Vector3()
  const desiredPos = new THREE.Vector3()
  const desiredTarget = new THREE.Vector3()
  const pointerTarget = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0 }

  // Dado / interacción
  let pendingSettle: { value: number; who: DieWho } | null = null
  let dieTapLock = false
  let dieSparkleTimer = 0
  let lumiTrailTimer = 0
  const dieAnchor = new THREE.Vector3()
  const camForward = new THREE.Vector3()
  const camRight = new THREE.Vector3()
  const _v1 = new THREE.Vector3()
  const _ndc = new THREE.Vector3()
  const _fxTmp = new THREE.Vector3()
  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  let orbitYaw = 0
  let orbitPitch = 0
  let orbitYawTarget = 0
  let orbitPitchTarget = 0
  const pointerState = {
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    moved: false,
    onDie: false,
    orbitStartYaw: 0,
    orbitStartPitch: 0,
    touch: false,
  }

  const handleTrack = (track: CharTrack, next: number, duration: number) => {
    if (lastState === null) {
      track.progress = next
      track.animTo = next
      track.animFrom = next
      track.animT = 1
      track.moving = false
      return
    }
    const previousTarget = track.animTo
    if (next === previousTarget) return
    if (next < previousTarget || next - previousTarget > 2 || reducedMotion) {
      track.progress = next
      track.animTo = next
      track.animFrom = next
      track.animT = 1
      track.moving = false
      if (next < previousTarget) snapCamera = true
    } else {
      track.animFrom = track.progress
      track.animTo = next
      track.animT = 0
      track.dur = duration
      track.moving = true
    }
  }

  const update = (state: Turnos3DState) => {
    if (disposed) return
    const previousMax = lastState === null ? 0 : Math.max(lastState.childPos, lastState.lumiPos)
    handleTrack(childTrack, state.childPos, 0.68)
    handleTrack(lumiTrack, state.lumiPos, 0.86)
    const newMax = Math.max(state.childPos, state.lumiPos)
    if (newMax > previousMax) {
      scenery.setReached(newMax, newMax)
    } else if (newMax < previousMax || lastState === null) {
      scenery.setReached(newMax, null)
    }
    currentTurn = state.turn
    currentPhase = state.phase
    currentInteractive = state.interactive
    currentRollValue = state.rollValue
    currentRollResult = state.rollResult
    if (state.interactive) dieTapLock = false
    lumi.setMood(state.lumiMood)
    lastState = state
  }

  const setReducedMotion = (value: boolean) => {
    reducedMotion = value
  }

  const rollDie = (value: number, who: DieWho) => {
    if (disposed || die.isRolling()) return
    dieTapLock = true
    pendingSettle = { value, who }
    die.startRoll(value, who, reducedMotion)
    dieSparkleTimer = 0
  }

  const celebrate = () => {
    const end = STONE_POINTS[STONE_POINTS.length - 1]
    triggerBurst(new THREE.Vector3(end.x + 0.35, end.y + 2.5, end.z + 0.15))
  }

  // --- Utilidades de interacción ---
  const updateParallaxTarget = (clientX: number, clientY: number) => {
    const rect = host.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    pointerTarget.x = clamp(((clientX - rect.left) / rect.width - 0.5) * 2, -1, 1)
    pointerTarget.y = clamp(-(((clientY - rect.top) / rect.height - 0.5) * 2), -1, 1)
  }

  const findCharacterAt = (px: number, py: number, rect: DOMRect): 'sun' | 'lumi' | null => {
    const perspective = camera
    const halfFov = (perspective.fov * Math.PI) / 360
    const test = (world: THREE.Vector3, worldRadius: number) => {
      _ndc.copy(world).project(camera)
      const sx = (_ndc.x * 0.5 + 0.5) * rect.width
      const sy = (-_ndc.y * 0.5 + 0.5) * rect.height
      const dist = Math.max(0.5, camera.position.distanceTo(world))
      const radiusPx = (worldRadius / (dist * Math.tan(halfFov))) * (rect.height / 2)
      return Math.hypot(px - sx, py - sy) <= Math.max(radiusPx * 1.1, 34)
    }
    if (lastState === null) return null
    if (test(lumi.group.position, 0.78)) return 'lumi'
    if (test(sun.group.position, 0.52)) return 'sun'
    return null
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rect = host.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const dieInfo = die.getScreenInfo(camera, rect)
    const overDie = dieInfo.ready && Math.hypot(px - dieInfo.x, py - dieInfo.y) <= dieInfo.radius * 1.08
    pointerState.active = true
    pointerState.id = event.pointerId
    pointerState.startX = px
    pointerState.startY = py
    pointerState.moved = false
    pointerState.onDie = overDie
    pointerState.orbitStartYaw = orbitYawTarget
    pointerState.orbitStartPitch = orbitPitchTarget
    pointerState.touch = event.pointerType === 'touch'
    if (overDie) {
      die.press()
      host.style.cursor = 'pointer'
    } else if (!reducedMotion) {
      host.style.cursor = 'grabbing'
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') {
      updateParallaxTarget(event.clientX, event.clientY)
    }
    const rect = host.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top

    if (pointerState.active && event.pointerId === pointerState.id) {
      const dx = px - pointerState.startX
      const dy = py - pointerState.startY
      if (!pointerState.moved && Math.hypot(dx, dy) > 10) pointerState.moved = true
      if (pointerState.moved && !pointerState.onDie && !reducedMotion) {
        orbitYawTarget = clamp(pointerState.orbitStartYaw - dx * 0.0052, -0.62, 0.62)
        if (!pointerState.touch) {
          orbitPitchTarget = clamp(pointerState.orbitStartPitch + dy * 0.003, -0.2, 0.32)
        }
      }
      return
    }

    if (event.pointerType === 'touch') return
    // Hover con mouse: cursor según lo que hay debajo
    const dieInfo = die.getScreenInfo(camera, rect)
    const overDie =
      dieInfo.ready && Math.hypot(px - dieInfo.x, py - dieInfo.y) <= dieInfo.radius * 1.05
    if (overDie) {
      host.style.cursor = 'pointer'
    } else if (findCharacterAt(px, py, rect)) {
      host.style.cursor = 'pointer'
    } else {
      host.style.cursor = reducedMotion ? '' : 'grab'
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!pointerState.active || event.pointerId !== pointerState.id) return
    const rect = host.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const wasTap = !pointerState.moved
    const startedOnDie = pointerState.onDie
    pointerState.active = false
    orbitYawTarget = 0
    orbitPitchTarget = 0
    host.style.cursor = ''

    // Tocar o deslizar el dado: ambas cosas lo lanzan
    if (startedOnDie) {
      const dieInfo = die.getScreenInfo(camera, rect)
      if (dieInfo.ready) options.onDieTap?.()
      return
    }
    if (!wasTap) return

    const dieInfo = die.getScreenInfo(camera, rect)
    const hitDie =
      dieInfo.ready && Math.hypot(px - dieInfo.x, py - dieInfo.y) <= dieInfo.radius * 1.1
    if (hitDie) {
      options.onDieTap?.()
      return
    }
    const character = findCharacterAt(px, py, rect)
    if (character === 'lumi') {
      lumi.react()
      fx.burst(lumi.group.position, {
        count: 10,
        colors: [0x8fe3c0, 0xffd966, 0xfff0b8],
        speed: 0.9,
        size: 0.22,
        life: 0.7,
        upBias: 0.5,
      })
      return
    }
    if (character === 'sun') {
      sun.react()
      fx.burst(sun.group.position, {
        count: 10,
        colors: [0xffd966, 0xfff0b8, 0xff8370],
        speed: 0.9,
        size: 0.22,
        life: 0.7,
        upBias: 0.5,
      })
      return
    }

    // Interacciones con el mundo: hongos, estanque y suelo
    pointerNdc.set((px / rect.width) * 2 - 1, -(py / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointerNdc, camera)
    const targets: THREE.Object3D[] = [
      ...scenery.interactive.mushrooms,
      scenery.interactive.pond,
      scenery.interactive.ground,
    ]
    const hit = raycaster.intersectObjects(targets, false)[0]
    if (!hit) return
    if (scenery.interactive.mushrooms.includes(hit.object)) {
      scenery.bounceMushroom(hit.object)
      _fxTmp.copy(hit.point)
      _fxTmp.y += 0.12
      fx.burst(_fxTmp, {
        count: 16,
        colors: [0xfff1cf, 0xff8370, 0xffd966, 0xc7b6ff],
        speed: 0.95,
        size: 0.24,
        life: 0.85,
        upBias: 0.75,
        gravity: 0.5,
      })
      options.onSfx?.('boing')
    } else if (hit.object === scenery.interactive.pond) {
      scenery.rippleAt(hit.point)
      _fxTmp.copy(hit.point)
      _fxTmp.y += 0.08
      fx.burst(_fxTmp, {
        count: 14,
        colors: [0x8fe3c0, 0xbdeee2, 0xd9c6ff, 0xfff0b8],
        speed: 0.7,
        size: 0.22,
        life: 0.75,
        upBias: 0.9,
        gravity: 0.35,
      })
      options.onSfx?.('splash')
    } else {
      _fxTmp.copy(hit.point)
      _fxTmp.y += 0.12
      fx.burst(_fxTmp, {
        count: 8,
        colors: [0xffd966, 0x8fe3c0, 0xfff0b8],
        speed: 0.55,
        size: 0.19,
        life: 0.65,
        upBias: 0.55,
        gravity: 0.35,
      })
    }
  }

  const cancelPointer = () => {
    if (!pointerState.active) return
    pointerState.active = false
    orbitYawTarget = 0
    orbitPitchTarget = 0
    host.style.cursor = ''
  }

  const onPointerLeave = () => {
    pointerTarget.x = 0
    pointerTarget.y = 0
    if (!pointerState.active) host.style.cursor = ''
  }

  const onContextLost = (event: Event) => {
    event.preventDefault()
    options.onContextLost?.()
  }

  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', cancelPointer)
  canvas.addEventListener('webglcontextlost', onContextLost)

  const resize = () => {
    if (disposed) return
    const width = host.clientWidth
    const height = host.clientHeight
    if (width < 2 || height < 2) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    scenery.setPixelRatio(pixelRatio)
    fx.setPixelRatio(pixelRatio)
  }

  const resizeObserver = new ResizeObserver(() => resize())
  resizeObserver.observe(host)
  resize()

  // Si las fuentes terminan de cargar, redibujar números y etiquetas con Fredoka
  if (typeof document !== 'undefined' && 'fonts' in document) {
    document.fonts.ready
      .then(() => {
        if (!disposed) textures.refreshLabels()
      })
      .catch(() => undefined)
  }

  const placeCharacter = (
    track: CharTrack,
    laneSide: number,
    laneForward: number,
    baseHeight: number,
    hopHeight: number,
    frame: PathFrame,
  ) => {
    const t = clamp(track.progress / GOAL, 0, 1)
    pathFrameAt(t, frame)
    const p = frame.point
    const x = p.x + frame.right.x * laneSide + frame.tangent.x * laneForward
    const z = p.z + frame.right.z * laneSide + frame.tangent.z * laneForward
    const k = track.moving ? track.animT : 0
    const arc = track.moving ? Math.sin(Math.PI * k) * hopHeight : 0
    track.x = x
    track.z = z
    track.groundY = p.y
    track.visualY = p.y + baseHeight + arc
    track.travelYaw = Math.atan2(frame.tangent.x, frame.tangent.z)
  }

  const updateTrack = (track: CharTrack, dt: number) => {
    if (!track.moving) {
      track.progress = track.animTo
      return
    }
    track.animT = Math.min(1, track.animT + dt / track.dur)
    const eased = easeInOutCubic(track.animT)
    track.progress = track.animFrom + (track.animTo - track.animFrom) * eased
    if (track.animT >= 1) {
      track.moving = false
      track.progress = track.animTo
    }
  }

  let lastFrame = performance.now()
  let slowTime = 0

  const loop = (nowMs: number) => {
    if (disposed) return
    const rawDt = Math.max(0.001, (nowMs - lastFrame) / 1000)
    const dt = Math.min(0.05, rawDt)
    lastFrame = nowMs
    time += dt

    // Calidad adaptativa: si el dispositivo va lento, baja la resolución de render
    if (!highQualityForced && pixelRatio > 1) {
      if (rawDt > 0.036) slowTime += rawDt
      else slowTime = Math.max(0, slowTime - rawDt * 0.6)
      if (slowTime > 2.2) {
        pixelRatio = pixelRatio > 1.6 ? 1.5 : 1
        slowTime = 0
        resize()
      }
    }

    const childWasMoving = childTrack.moving
    const lumiWasMoving = lumiTrack.moving
    updateTrack(childTrack, dt)
    updateTrack(lumiTrack, dt)

    // Aterrizaje en las piedras: destello, onda y chispa
    if (childWasMoving && !childTrack.moving) {
      const landing = STONE_POINTS[Math.min(STONE_POINTS.length - 1, childTrack.animTo)]
      _fxTmp.copy(landing)
      _fxTmp.y += 0.42
      fx.burst(_fxTmp, {
        count: 26,
        colors: [0xffd966, 0xfff0b8, 0x8fe3c0],
        speed: 1.55,
        size: 0.3,
        life: 0.95,
        upBias: 0.85,
        gravity: 1.0,
      })
      _fxTmp.copy(landing)
      _fxTmp.y += 0.17
      fx.ring(_fxTmp, { color: C.sun, startScale: 0.7, endScale: 2.3, duration: 0.75, opacity: 0.88 })
      options.onSfx?.('chime')
    }
    if (lumiWasMoving && !lumiTrack.moving) {
      const landing = STONE_POINTS[Math.min(STONE_POINTS.length - 1, lumiTrack.animTo)]
      _fxTmp.copy(landing)
      _fxTmp.y += 0.55
      fx.burst(_fxTmp, {
        count: 30,
        colors: [0x8fe3c0, 0xffd966, 0xc7b6ff, 0xfff0b8],
        speed: 1.7,
        size: 0.31,
        life: 1.0,
        upBias: 0.95,
        gravity: 0.9,
      })
      _fxTmp.copy(landing)
      _fxTmp.y += 0.17
      fx.ring(_fxTmp, { color: C.mint, startScale: 0.7, endScale: 2.4, duration: 0.8, opacity: 0.9 })
      options.onSfx?.('chime')
    }

    // Posiciones de los personajes
    const childBase = 0.146 + 0.34 + 0.02
    const lumiBase = 0.146 + 0.44 + 0.38
    const childHop = 0.52 + Math.max(0, childTrack.animTo - childTrack.animFrom - 1) * 0.14
    const lumiHop = 0.24 + Math.max(0, lumiTrack.animTo - lumiTrack.animFrom - 1) * 0.12
    placeCharacter(childTrack, -0.34, -0.03, childBase, childHop, frameA)
    sun.group.position.set(childTrack.x, childTrack.visualY, childTrack.z)
    placeCharacter(lumiTrack, 0.38, 0.04, lumiBase, lumiHop, frameB)
    lumi.group.position.set(lumiTrack.x, lumiTrack.visualY, lumiTrack.z)

    // Estela de chispas de Lumi cuando vuela
    if (lumiTrack.moving && !reducedMotion) {
      lumiTrailTimer += dt
      if (lumiTrailTimer >= 0.07) {
        lumiTrailTimer = 0
        _fxTmp.copy(lumi.group.position)
        _fxTmp.y -= 0.15
        fx.burst(_fxTmp, {
          count: 2,
          colors: [0x8fe3c0, 0xffd966, 0xfff0b8],
          speed: 0.35,
          size: 0.22,
          life: 0.55,
          upBias: 0.15,
          gravity: 0.15,
          spread: 0.12,
        })
      }
    } else if (!lumiTrack.moving) {
      lumiTrailTimer = 0.06
    }

    const activeTurn = currentTurn
    const showRing =
      currentPhase === 'child-ready' ||
      currentPhase === 'lumi-prompt' ||
      currentPhase === 'lumi-moving'

    // Cámara: sigue el punto medio del sendero, sesgada hacia quien va detrás
    // para que ambos personajes queden siempre dentro del encuadre.
    const lo = Math.min(childTrack.progress, lumiTrack.progress)
    const hi = Math.max(childTrack.progress, lumiTrack.progress)
    const spread = Math.max(0, hi - lo)
    const focusT = clamp((lo + spread * 0.14) / GOAL, 0, 1)
    pathFrameAt(focusT, camFrame)
    const uiShiftTarget =
      currentPhase === 'calm' || currentPhase === 'calm-emotion' || currentPhase === 'finished'
        ? 1
        : 0
    uiShift += (uiShiftTarget - uiShift) * (snapCamera ? 1 : 1 - Math.exp(-dt * 4))
    const aspect = camera.aspect
    const fit = aspect < 1.15 ? Math.min(1.15 / Math.max(aspect, 0.45), 1.75) : 1
    const spreadZoom = 1 + spread * 0.055
    const zoom = (1 + 0.12 * uiShift) * fit * spreadZoom
    const behind = 6.6 * zoom
    const side = 2.6 * zoom
    const up = 3.0 * zoom

    desiredPos
      .copy(camFrame.point)
      .addScaledVector(camFrame.tangent, -behind)
      .addScaledVector(camFrame.right, side)
    desiredPos.y += up

    desiredTarget.copy(camFrame.point).addScaledVector(camFrame.tangent, 2.2)
    desiredTarget.y += 1.1 - uiShift * 0.95

    if (reducedMotion) {
      pointer.x = 0
      pointer.y = 0
    } else {
      pointer.x += (pointerTarget.x - pointer.x) * (1 - Math.exp(-dt * 3.5))
      pointer.y += (pointerTarget.y - pointer.y) * (1 - Math.exp(-dt * 3.5))
      desiredPos.addScaledVector(camFrame.right, pointer.x * 0.42)
      desiredPos.y += pointer.y * 0.22
    }

    // Órbita suave al arrastrar (vuelve sola al soltar)
    if (reducedMotion && (orbitYaw !== 0 || orbitYawTarget !== 0 || orbitPitch !== 0 || orbitPitchTarget !== 0)) {
      orbitYawTarget = 0
      orbitPitchTarget = 0
    }
    orbitYaw += (orbitYawTarget - orbitYaw) * (snapCamera ? 1 : 1 - Math.exp(-dt * (orbitYawTarget === 0 ? 5 : 14)))
    orbitPitch += (orbitPitchTarget - orbitPitch) * (snapCamera ? 1 : 1 - Math.exp(-dt * (orbitPitchTarget === 0 ? 5 : 14)))
    if (orbitYaw !== 0 || orbitPitch !== 0) {
      _v1.copy(desiredPos).sub(desiredTarget)
      _v1.applyAxisAngle(UP, orbitYaw)
      desiredPos.copy(desiredTarget).add(_v1)
      desiredPos.y += orbitPitch * 2.2
    }

    if (snapCamera) {
      camPos.copy(desiredPos)
      camTarget.copy(desiredTarget)
    } else {
      camPos.lerp(desiredPos, 1 - Math.exp(-dt * (reducedMotion ? 6 : 2.4)))
      camTarget.lerp(desiredTarget, 1 - Math.exp(-dt * (reducedMotion ? 6 : 3.1)))
    }
    camera.position.copy(camPos)
    camera.lookAt(camTarget)

    // Orientación de personajes: miran hacia donde viajan o hacia la cámara si esperan
    const updateYaw = (track: CharTrack) => {
      const idleYaw = Math.atan2(camera.position.x - track.x, camera.position.z - track.z)
      const targetYaw = track.moving ? track.travelYaw : idleYaw
      const blend = snapCamera || reducedMotion ? 1 : 1 - Math.exp(-dt * (track.moving ? 10 : 3.4))
      track.yaw += shortestAngle(track.yaw, targetYaw) * blend
    }
    updateYaw(childTrack)
    updateYaw(lumiTrack)
    sun.group.rotation.y = childTrack.yaw
    lumi.group.rotation.y = lumiTrack.yaw

    // Dado en primer plano (anclado a la cámara, con encuadre según el aspecto)
    camera.getWorldDirection(camForward)
    camRight.crossVectors(camForward, UP).normalize()
    const isNarrow = host.clientWidth < 640
    const isPortrait = camera.aspect < 1.08
    const dieDist = isNarrow ? 4.25 : 3.55
    const halfViewH = dieDist * Math.tan((camera.fov * Math.PI) / 360)
    const halfViewW = halfViewH * camera.aspect
    const dieScreenX = isPortrait ? 0.73 : 0.785
    const dieScreenY = isNarrow ? 0.515 : isPortrait ? 0.64 : 0.65
    const dieX = (dieScreenX - 0.5) * 2 * halfViewW
    const dieY = (dieScreenY - 0.5) * 2 * halfViewH
    dieAnchor
      .copy(camera.position)
      .addScaledVector(camForward, dieDist)
      .addScaledVector(camRight, dieX)
    dieAnchor.y -= dieY

    const showDie = currentPhase === 'child-ready' || currentPhase === 'lumi-prompt'
    const dieReady =
      showDie && currentInteractive && !die.isRolling() && !pendingSettle && !dieTapLock
    die.setVisibleTarget(showDie)
    die.setAccent(activeTurn)
    die.setInteractable(dieReady)
    die.update({ time, dt, camera, anchor: dieAnchor, reducedMotion, hint: !isNarrow })

    // Chispas girando alrededor del dado mientras rueda
    if (die.isRolling() && !reducedMotion) {
      dieSparkleTimer += dt
      if (dieSparkleTimer >= 0.075) {
        dieSparkleTimer = 0
        _fxTmp.copy(die.group.position)
        _fxTmp.x += (Math.random() - 0.5) * 0.85
        _fxTmp.y += (Math.random() - 0.5) * 0.75
        fx.burst(_fxTmp, {
          count: 2,
          colors: [0xffd966, 0xfff0b8, 0xc7b6ff, 0x8fe3c0],
          speed: 0.5,
          size: 0.2,
          life: 0.5,
          gravity: 0.25,
          upBias: 0.25,
          spread: 0.05,
        })
      }
    }

    if (pendingSettle && !die.isRolling()) {
      const settled = pendingSettle
      pendingSettle = null
      fx.burst(die.group.position, {
        count: 46,
        colors: [0xffd966, 0x8fe3c0, 0xffb19a, 0xc7b6ff, 0xfff0b8],
        speed: 2.2,
        size: 0.34,
        life: 1.05,
        upBias: 0.35,
        gravity: 0.8,
        spread: 0.24,
      })
      fx.ring(die.group.position, {
        color: settled.who === 'lumi' ? C.mint : C.sun,
        startScale: 0.4,
        endScale: 1.45,
        duration: 0.6,
        opacity: 0.85,
        camera,
      })
      options.onDieSettled?.(settled.value, settled.who)
    }

    // Resultado flotante "+1" / "+2" sobre el dado
    if (currentRollResult && currentRollValue !== null) {
      if (calloutValue !== currentRollValue) {
        calloutValue = currentRollValue
        calloutMat.map = currentRollValue >= 2 ? textures.plusTwo : textures.plusOne
        calloutMat.needsUpdate = true
        calloutMat.opacity = 0
      }
      callout.visible = true
      calloutMat.opacity += (1 - calloutMat.opacity) * (1 - Math.exp(-dt * 14))
      const pop = reducedMotion ? 1 : 1 + 0.12 * Math.sin(time * 9)
      callout.scale.set(0.58 * pop, 0.58 * pop, 1)
      callout.position.copy(die.group.position)
      callout.position.addScaledVector(UP, isNarrow ? 0.6 : 0.68)
      callout.position.addScaledVector(camForward, -0.12)
    } else {
      calloutMat.opacity += (0 - calloutMat.opacity) * (1 - Math.exp(-dt * 12))
      if (calloutMat.opacity < 0.02) {
        callout.visible = false
        calloutValue = 0
      }
    }

    snapCamera = false

    // Animación interna de los personajes
    const lumiActive = activeTurn === 'lumi' && showRing
    const childActive = activeTurn === 'child' && showRing
    const finished = currentPhase === 'finished'
    lumi.animate(time, dt, {
      flying: lumiTrack.moving,
      active: lumiActive,
      cheer: finished,
      reducedMotion,
    })
    sun.animate(time, dt, {
      moving: childTrack.moving,
      active: childActive,
      cheer: finished,
      reducedMotion,
    })

    // Sombras de contacto
    const childK = childTrack.moving ? childTrack.animT : 0
    const childShadowLift = childTrack.moving ? Math.sin(Math.PI * childK) * 0.085 : 0
    sunShadow.position.set(childTrack.x, childTrack.groundY + 0.15 - childShadowLift, childTrack.z)
    const childShadowScale = 0.95 * (1 - (childTrack.moving ? Math.sin(Math.PI * childK) * 0.22 : 0))
    sunShadow.scale.set(childShadowScale, 1, childShadowScale)

    const lumiK = lumiTrack.moving ? lumiTrack.animT : 0
    const lumiShadowLift = lumiTrack.moving ? Math.sin(Math.PI * lumiK) * 0.1 : 0
    lumiShadow.position.set(lumiTrack.x, lumiTrack.groundY + 0.15 - lumiShadowLift, lumiTrack.z)
    const lumiShadowScale = 0.8 * (1 - (lumiTrack.moving ? Math.sin(Math.PI * lumiK) * 0.25 : 0))
    lumiShadow.scale.set(lumiShadowScale, 1, lumiShadowScale)

    // Anillo de turno
    const ringTarget = showRing ? 0.82 : 0
    ringMat.opacity += (ringTarget - ringMat.opacity) * (snapCamera ? 1 : 1 - Math.exp(-dt * 6))
    if (ringMat.opacity > 0.01) {
      const activeTrack = activeTurn === 'lumi' ? lumiTrack : childTrack
      turnRing.position.set(activeTrack.x, activeTrack.groundY + 0.215, activeTrack.z)
      const pulse = reducedMotion ? 1 : 1 + 0.05 * Math.sin(time * 3.3)
      turnRing.scale.set(pulse, 1, pulse)
      ringMat.color.set(activeTurn === 'lumi' ? C.mint : C.sun)
    }

    // Etiquetas: la del personaje activo brilla un poco más
    const labelPulse = reducedMotion ? 1 : 1 + 0.035 * Math.sin(time * 3.2)
    sun.labelMat.opacity = childActive ? 1 : 0.68
    lumi.labelMat.opacity = lumiActive ? 1 : 0.68
    sun.label.scale.set(
      0.84 * (childActive ? labelPulse : 1),
      0.315 * (childActive ? labelPulse : 1),
      1,
    )
    lumi.label.scale.set(
      1.0 * (lumiActive ? labelPulse : 1),
      0.375 * (lumiActive ? labelPulse : 1),
      1,
    )

    scenery.update(time, dt, reducedMotion)
    fx.update(dt)
    updateBurst(dt)

    renderer.render(scene, camera)

    if (!readyNotified) {
      readyNotified = true
      options.onReady?.()
    }
  }

  renderer.setAnimationLoop(loop)

  if (import.meta.env.DEV) {
    ;(window as unknown as Record<string, unknown>).__lumi3d = {
      rippleAt: (x: number, z: number) => scenery.rippleAt(new THREE.Vector3(x, 0, z)),
      bounceFirstMushroom: () => scenery.bounceMushroom(scenery.interactive.mushrooms[0]),
      projectPond: () => {
        const v = scenery.interactive.pond.position.clone().project(camera)
        const rect = host.getBoundingClientRect()
        return {
          x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
          y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
        }
      },
    }
  }

  const dispose = () => {
    if (disposed) return
    disposed = true
    renderer.setAnimationLoop(null)
    if (import.meta.env.DEV) {
      delete (window as unknown as Record<string, unknown>).__lumi3d
    }
    resizeObserver.disconnect()
    host.removeEventListener('pointerdown', onPointerDown)
    host.removeEventListener('pointermove', onPointerMove)
    host.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', cancelPointer)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    scene.traverse((object) => {
      const resource = object as unknown as {
        geometry?: THREE.BufferGeometry
        material?: THREE.Material | THREE.Material[]
      }
      resource.geometry?.dispose()
      const material = resource.material
      if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
      else material?.dispose()
    })
    textures.dispose()
    renderer.dispose()
    canvas.remove()
  }

  return { update, setReducedMotion, rollDie, celebrate, resize, dispose }
}
