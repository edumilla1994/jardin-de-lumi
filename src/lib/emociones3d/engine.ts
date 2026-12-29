import * as THREE from 'three'
import type { EmotionId, Intensity } from '../../types'
import { EMOTIONS } from '../../data/emotions'
import { createGardenStage, type GardenStage } from '../jardin3d/stage'
import { createLumi, createBlobShadow, type LumiMood } from '../jardin3d/characters'
import { pathFrameAt, terrainHeight, type PathFrame } from '../jardin3d/path'
import { PALETTE_NUM as C } from '../jardin3d/palette'
import { createEmotionCreature } from './creature'
import type { Turnos3DSfx } from '../turnos3d/engine'

export type Emociones3DPhase = 'intro' | 'round' | 'self' | 'done'

export interface Emociones3DState {
  phase: Emociones3DPhase
  emotion: EmotionId | null
  status: 'idle' | 'wrong' | 'correct'
  selfEmotions: EmotionId[]
  intensity: Intensity | null
}

export interface Emociones3DOptions {
  reducedMotion?: boolean
  onReady?: () => void
  onContextLost?: () => void
  onSfx?: (name: Turnos3DSfx) => void
}

export type ComfortKind = 'escuchar' | 'quedarse' | 'respirar'

export interface Emociones3DController {
  update: (state: Emociones3DState) => void
  comfort: (kind: ComfortKind) => void
  setReducedMotion: (value: boolean) => void
  dispose: () => void
}

function enableShadows(root: THREE.Object3D) {
  root.traverse((object) => {
    if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).castShadow = true
  })
}

function easeOutBack(t: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

interface MiniOrb {
  group: THREE.Group
  orbMat: THREE.MeshStandardMaterial
  glowMat: THREE.SpriteMaterial
  cheekMat: THREE.MeshBasicMaterial
}

function createMiniOrb(textures: Emociones3DControllerTextures): MiniOrb {
  const group = new THREE.Group()
  group.visible = false
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xffc857,
    emissive: new THREE.Color(0xffc857),
    emissiveIntensity: 0.3,
    roughness: 0.46,
  })
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 22), orbMat)
  body.scale.set(1, 0.95, 0.95)
  body.castShadow = true
  group.add(body)
  const glowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: 0xffc857,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const glow = new THREE.Sprite(glowMat)
  glow.scale.set(1.35, 1.35, 1)
  group.add(glow)
  const dark = new THREE.MeshBasicMaterial({ color: 0x1b2f2b, toneMapped: false })
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), dark)
    eye.position.set(side * 0.1, 0.05, 0.245)
    group.add(eye)
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), white)
    glint.position.set(side * 0.085, 0.065, 0.28)
    group.add(glint)
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18, Math.PI), dark)
  smile.rotation.z = Math.PI
  smile.position.set(0, -0.03, 0.262)
  group.add(smile)
  const cheekMat = new THREE.MeshBasicMaterial({
    color: 0xff8a70,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    toneMapped: false,
  })
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), cheekMat)
    cheek.scale.set(1, 0.6, 0.28)
    cheek.position.set(side * 0.185, -0.035, 0.205)
    group.add(cheek)
  }
  return { group, orbMat, glowMat, cheekMat }
}

// Alias de tipos de textura para el helper de minis orbes
type Emociones3DControllerTextures = GardenStage['textures']

/** Crea el jardín 3D de "Detectives de emociones". */
export function createEmociones3D(
  host: HTMLElement,
  options: Emociones3DOptions = {},
): Emociones3DController {
  const focusFrame: PathFrame = pathFrameAt(0.2)
  const clearing = focusFrame.point
    .clone()
    .addScaledVector(focusFrame.tangent, 0.9)
    .addScaledVector(focusFrame.right, 0.4)
  clearing.y = terrainHeight(clearing.x, clearing.z)
  const lumiBase = clearing
    .clone()
    .addScaledVector(focusFrame.right, -1.72)
    .addScaledVector(focusFrame.tangent, -0.12)
  lumiBase.y = terrainHeight(lumiBase.x, lumiBase.z) + 1.0

  const stage: GardenStage = createGardenStage(
    host,
    {
      reducedMotion: options.reducedMotion,
      onReady: options.onReady,
      onContextLost: options.onContextLost,
      cameraFov: 50,
      lightPath: 10,
    },
    (dt, time) => frame(dt, time),
  )
  stage.canvas.setAttribute(
    'aria-label',
    'Claro del jardín en 3D: Lumi y un amigo-burbuja muestran emociones entre flores y el estanque.',
  )
  const { scene, camera, textures, fx, scenery } = stage

  // --- Lumi guía ---
  const lumi = createLumi(textures)
  enableShadows(lumi.group)
  lumi.group.position.copy(lumiBase)
  scene.add(lumi.group)
  const lumiShadow = createBlobShadow(textures, 0.8)
  lumiShadow.position.set(lumiBase.x, lumiBase.y - 0.92, lumiBase.z)
  scene.add(lumiShadow)

  // --- Amigo-burbuja de las emociones ---
  const creature = createEmotionCreature(textures)
  enableShadows(creature.group)
  creature.group.position.copy(clearing)
  scene.add(creature.group)

  // --- Aro mágico y resplandor en el suelo del claro ---
  const ringMat = new THREE.MeshBasicMaterial({
    color: C.sun,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    toneMapped: false,
  })
  const ringGeo = new THREE.TorusGeometry(0.98, 0.042, 8, 56)
  ringGeo.rotateX(Math.PI / 2)
  const clearingRing = new THREE.Mesh(ringGeo, ringMat)
  clearingRing.position.set(clearing.x, clearing.y + 0.17, clearing.z)
  scene.add(clearingRing)

  const groundGlowMat = new THREE.MeshBasicMaterial({
    map: textures.glow,
    color: C.sun,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const groundGlowGeo = new THREE.CircleGeometry(1.9, 32)
  groundGlowGeo.rotateX(-Math.PI / 2)
  const groundGlow = new THREE.Mesh(groundGlowGeo, groundGlowMat)
  groundGlow.position.set(clearing.x, clearing.y + 0.14, clearing.z)
  groundGlow.renderOrder = 1
  scene.add(groundGlow)

  // --- Orbes de autoevaluación ---
  const orbs: MiniOrb[] = [createMiniOrb(textures), createMiniOrb(textures)]
  for (const orb of orbs) scene.add(orb.group)

  // --- Estado / animación ---
  let reducedMotion = options.reducedMotion ?? false
  let currentEmotion: EmotionId | null = null
  let currentPhase: Emociones3DPhase = 'intro'
  let currentStatus: 'idle' | 'wrong' | 'correct' = 'idle'
  let currentSelf: EmotionId[] = []
  let currentIntensity: Intensity | null = null
  let spawnT = 0
  let uiShift = 0
  let snapCamera = true
  const lastOrbColors: Array<string | null> = [null, null]

  const ringColor = new THREE.Color(C.sun)
  const targetRingColor = new THREE.Color(C.sun)

  const lumiMood: { value: LumiMood } = { value: 'happy' }

  const creatureWorld = clearing.clone()
  creatureWorld.y += 1.0

  const triggerSparkleAtCreature = (colors: number[], count = 28, speed = 1.5) => {
    _tmp.copy(creatureWorld)
    fx.burst(_tmp, {
      count,
      colors,
      speed,
      size: 0.28,
      life: 0.95,
      upBias: 0.85,
      gravity: 0.9,
      spread: 0.22,
    })
  }

  const update = (state: Emociones3DState) => {
    const previousPhase = currentPhase
    const previousEmotion = currentEmotion
    const previousStatus = currentStatus

    currentPhase = state.phase
    currentEmotion = state.emotion
    currentStatus = state.status
    currentSelf = state.selfEmotions
    currentIntensity = state.intensity

    // Nueva ronda / emoción
    if (state.phase === 'round' && state.emotion) {
      if (state.emotion !== previousEmotion || previousPhase !== 'round') {
        creature.setEmotion(state.emotion)
        spawnT = 0
        targetRingColor.set(EMOTIONS[state.emotion].color)
        triggerSparkleAtCreature(
          [new THREE.Color(EMOTIONS[state.emotion].color).getHex(), 0xfff0b8, 0x8fe3c0],
          26,
          1.35,
        )
        _tmp.copy(clearing)
        _tmp.y += 0.17
        fx.ring(_tmp, {
          color: new THREE.Color(EMOTIONS[state.emotion].color).getHex(),
          startScale: 0.5,
          endScale: 2.3,
          duration: 0.75,
          opacity: 0.8,
        })
      }
    } else if (state.phase !== 'round') {
      targetRingColor.set(state.phase === 'self' || state.phase === 'done' ? C.mint : C.sun)
    }

    // Acierto / error
    if (state.phase === 'round' && state.status !== previousStatus) {
      if (state.status === 'correct' && state.emotion) {
        creature.react('cheer')
        lumi.react()
        const hex = new THREE.Color(EMOTIONS[state.emotion].color).getHex()
        triggerSparkleAtCreature([hex, 0xffd966, 0x8fe3c0, 0xc7b6ff, 0xfff0b8], 34, 1.85)
        _tmp.copy(clearing)
        _tmp.y += 0.17
        fx.ring(_tmp, {
          color: hex,
          startScale: 0.6,
          endScale: 2.6,
          duration: 0.8,
          opacity: 0.85,
        })
        options.onSfx?.('chime')
      } else if (state.status === 'wrong') {
        creature.react('wrong')
      }
    }

    // Inicio de autoevaluación o cierre
    if (state.phase !== previousPhase) {
      if (state.phase === 'self') {
        lumi.react()
        options.onSfx?.('chime')
      } else if (state.phase === 'done') {
        lumi.react()
        _tmp.copy(lumiBase)
        fx.burst(_tmp, {
          count: 40,
          colors: [0xffd966, 0x8fe3c0, 0xff8370, 0xc7b6ff, 0xfff0b8],
          speed: 1.9,
          size: 0.3,
          life: 1.1,
          upBias: 0.9,
          gravity: 0.8,
        })
        fx.ring(
          _tmp.set(lumiBase.x, lumiBase.y - 0.75, lumiBase.z),
          { color: C.sun, startScale: 0.4, endScale: 1.6, duration: 0.65, opacity: 0.85, camera },
        )
        options.onSfx?.('chime')
      }
    }

    // Ánimo de Lumi
    if (state.phase === 'done') lumiMood.value = 'cheer'
    else if (state.phase === 'round' && state.status === 'correct') lumiMood.value = 'cheer'
    else if (state.phase === 'round' && state.status === 'wrong') lumiMood.value = 'wow'
    else if (state.phase === 'self') lumiMood.value = 'calm'
    else lumiMood.value = 'happy'
    lumi.setMood(lumiMood.value)
  }

  // --- Cámara, punteros y bucle ---
  const camPos = new THREE.Vector3()
  const camTarget = new THREE.Vector3()
  const camFrame: PathFrame = {
    point: focusFrame.point.clone(),
    tangent: focusFrame.tangent.clone(),
    right: focusFrame.right.clone(),
  }
  const desiredPos = new THREE.Vector3()
  const desiredTarget = new THREE.Vector3()
  const _tmp = new THREE.Vector3()
  const _v1 = new THREE.Vector3()
  const _ndc = new THREE.Vector3()
  const UP = new THREE.Vector3(0, 1, 0)
  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  const pointerTarget = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0 }
  let orbitYaw = 0
  let orbitYawTarget = 0
  let uiShiftTarget = 0
  const pointerState = { active: false, id: -1, startX: 0, startY: 0, moved: false, startYaw: 0 }

  const projectHit = (world: THREE.Vector3, radius: number): { x: number; y: number; r: number } => {
    const rect = host.getBoundingClientRect()
    _ndc.copy(world).project(camera)
    const dist = Math.max(0.5, camera.position.distanceTo(world))
    const halfFov = (camera.fov * Math.PI) / 360
    return {
      x: (_ndc.x * 0.5 + 0.5) * rect.width,
      y: (-_ndc.y * 0.5 + 0.5) * rect.height,
      r: Math.max((radius / (dist * Math.tan(halfFov))) * (rect.height / 2), 34),
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rect = host.getBoundingClientRect()
    pointerState.active = true
    pointerState.id = event.pointerId
    pointerState.startX = event.clientX - rect.left
    pointerState.startY = event.clientY - rect.top
    pointerState.moved = false
    pointerState.startYaw = orbitYawTarget
  }

  const onPointerMove = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    if (event.pointerType !== 'touch') {
      pointerTarget.x = Math.min(1, Math.max(-1, (px / rect.width - 0.5) * 2))
      pointerTarget.y = Math.min(1, Math.max(-1, -((py / rect.height - 0.5) * 2)))
    }
    if (pointerState.active && event.pointerId === pointerState.id) {
      const dx = px - pointerState.startX
      const dy = py - pointerState.startY
      if (!pointerState.moved && Math.hypot(dx, dy) > 10) pointerState.moved = true
      if (pointerState.moved && !reducedMotion) {
        orbitYawTarget = Math.min(0.55, Math.max(-0.55, pointerState.startYaw - dx * 0.0048))
      }
      return
    }
    if (event.pointerType === 'touch') return
    // Cursor sobre personajes
    let over = false
    if (currentPhase === 'round' && currentEmotion) {
      const hit = projectHit(creatureWorld, 0.62)
      over = Math.hypot(px - hit.x, py - hit.y) <= hit.r
    }
    const hitL = projectHit(lumi.group.position, 0.7)
    if (Math.hypot(px - hitL.x, py - hitL.y) <= hitL.r) over = true
    host.style.cursor = over ? 'pointer' : reducedMotion ? '' : 'grab'
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!pointerState.active || event.pointerId !== pointerState.id) return
    const rect = host.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const wasTap = !pointerState.moved
    pointerState.active = false
    orbitYawTarget = 0
    host.style.cursor = ''
    if (!wasTap) return

    if (currentPhase === 'round' && currentEmotion) {
      const hit = projectHit(creatureWorld, 0.62)
      if (Math.hypot(px - hit.x, py - hit.y) <= hit.r) {
        creature.react('cheer')
        const hex = new THREE.Color(EMOTIONS[currentEmotion].color).getHex()
        triggerSparkleAtCreature([hex, 0xfff0b8, 0x8fe3c0], 12, 0.9)
        return
      }
    }
    const hitL = projectHit(lumi.group.position, 0.7)
    if (Math.hypot(px - hitL.x, py - hitL.y) <= hitL.r) {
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
      _tmp.copy(hit.point)
      _tmp.y += 0.12
      fx.burst(_tmp, {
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
      _tmp.copy(hit.point)
      _tmp.y += 0.08
      fx.burst(_tmp, {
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
      _tmp.copy(hit.point)
      _tmp.y += 0.12
      fx.burst(_tmp, {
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

  const onPointerLeave = () => {
    pointerTarget.x = 0
    pointerTarget.y = 0
    host.style.cursor = ''
  }

  const cancelPointer = () => {
    if (!pointerState.active) return
    pointerState.active = false
    orbitYawTarget = 0
    host.style.cursor = ''
  }

  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', cancelPointer)

  // Posición inicial de cámara
  camPos
    .copy(focusFrame.point)
    .addScaledVector(focusFrame.tangent, -5.65)
    .addScaledVector(focusFrame.right, 2.2)
  camPos.y = focusFrame.point.y + 3.18
  camTarget.copy(clearing).addScaledVector(focusFrame.tangent, 0.28)
  camTarget.y = clearing.y + 0.88

  const frame = (dt: number, time: number) => {
    const t = reducedMotion ? 0 : time

    // Cámara: paneo suave, paralaje y órbita elástica
    uiShiftTarget = currentPhase === 'self' || currentPhase === 'done' ? 1 : 0
    uiShift += (uiShiftTarget - uiShift) * (snapCamera ? 1 : 1 - Math.exp(-dt * 4))
    const aspect = camera.aspect
    const fit = aspect < 1.15 ? Math.min(1.15 / Math.max(aspect, 0.45), 1.75) : 1
    const zoom = (1 + 0.06 * uiShift) * fit

    camFrame.point.copy(focusFrame.point)
    camFrame.tangent.copy(focusFrame.tangent)
    camFrame.right.copy(focusFrame.right)

    desiredPos
      .copy(camFrame.point)
      .addScaledVector(camFrame.tangent, -5.65 * zoom)
      .addScaledVector(camFrame.right, 2.2 * zoom)
    desiredPos.y += 3.18 * zoom
    if (!reducedMotion) {
      pointer.x += (pointerTarget.x - pointer.x) * (1 - Math.exp(-dt * 3.5))
      pointer.y += (pointerTarget.y - pointer.y) * (1 - Math.exp(-dt * 3.5))
      desiredPos.addScaledVector(camFrame.right, pointer.x * 0.32 + Math.sin(t * 0.19) * 0.1)
      desiredPos.y += pointer.y * 0.18
    }

    desiredTarget.copy(clearing).addScaledVector(camFrame.tangent, 0.28)
    desiredTarget.y = clearing.y + 0.88 - uiShift * 0.36

    if (reducedMotion) orbitYawTarget = 0
    orbitYaw += (orbitYawTarget - orbitYaw) * (snapCamera ? 1 : 1 - Math.exp(-dt * (orbitYawTarget === 0 ? 5 : 14)))
    if (orbitYaw !== 0) {
      _v1.copy(desiredPos).sub(desiredTarget)
      _v1.applyAxisAngle(UP, orbitYaw)
      desiredPos.copy(desiredTarget).add(_v1)
    }

    if (snapCamera) {
      camPos.copy(desiredPos)
      camTarget.copy(desiredTarget)
      snapCamera = false
    } else {
      camPos.lerp(desiredPos, 1 - Math.exp(-dt * (reducedMotion ? 6 : 2.6)))
      camTarget.lerp(desiredTarget, 1 - Math.exp(-dt * (reducedMotion ? 6 : 3.2)))
    }
    camera.position.copy(camPos)
    camera.lookAt(camTarget)

    // Lumi mira hacia la cámara
    lumi.group.rotation.y = Math.atan2(
      camera.position.x - lumi.group.position.x,
      camera.position.z - lumi.group.position.z,
    )
    lumi.animate(time, dt, {
      flying: false,
      active: currentPhase === 'round' && currentStatus === 'idle',
      cheer: currentPhase === 'done' || (currentPhase === 'round' && currentStatus === 'correct'),
      reducedMotion,
    })
    lumiShadow.position.y = lumiBase.y - 0.92

    // Amigo-burbuja
    const showCreature = currentPhase === 'round' && currentEmotion !== null
    if (showCreature) {
      creature.group.visible = true
      spawnT = Math.min(1, spawnT + dt / 0.45)
      const s = Math.max(0.02, easeOutBack(spawnT)) * 1.12
      creature.group.scale.setScalar(s)
      creature.animate(time, dt, { reducedMotion })
    } else {
      creature.group.visible = false
      spawnT = 0
    }

    // Aro del claro y resplandor
    ringColor.lerp(targetRingColor, 1 - Math.exp(-dt * 4))
    ringMat.color.copy(ringColor)
    const ringPulse = reducedMotion ? 1 : 1 + 0.05 * Math.sin(t * 2.4)
    clearingRing.scale.set(ringPulse, 1, ringPulse)
    ringMat.opacity = 0.68 + 0.16 * Math.sin(t * 2.1)
    groundGlowMat.color.copy(ringColor)
    groundGlowMat.opacity = 0.18 + 0.06 * Math.sin(t * 1.8)

    // Orbes de autoevaluación
    const intensityScale = currentIntensity === 'mucha' ? 1.5 : currentIntensity === 'media' ? 1.28 : 1.05
    orbs.forEach((orb, index) => {
      const emotion = index < currentSelf.length ? currentSelf[index] : null
      const visible = (currentPhase === 'self' || currentPhase === 'done') && emotion !== null
      orb.group.visible = visible
      if (!visible || !emotion) return
      if (lastOrbColors[index] !== emotion) {
        lastOrbColors[index] = emotion
        const color = new THREE.Color(EMOTIONS[emotion].color)
        orb.orbMat.color.copy(color)
        orb.orbMat.emissive.copy(color)
        orb.glowMat.color.copy(color)
      }
      const slotSide = currentSelf.length === 1 ? 0.55 : index === 0 ? 0.2 : 1.05
      const slotFwd = currentSelf.length === 1 ? 0.12 : index === 0 ? 0.2 : 0.02
      const bob = Math.sin(time * 1.8 + index * 1.7) * 0.08
      orb.group.position
        .copy(clearing)
        .addScaledVector(focusFrame.right, slotSide)
        .addScaledVector(focusFrame.tangent, slotFwd)
      orb.group.position.y = clearing.y + 1.14 + bob
      orb.group.scale.setScalar(intensityScale * (0.94 + 0.06 * Math.sin(time * 2.1 + index)))
      orb.group.rotation.y = Math.atan2(
        camera.position.x - orb.group.position.x,
        camera.position.z - orb.group.position.z,
      )
      orb.glowMat.opacity =
        (currentIntensity === 'mucha' ? 0.66 : currentIntensity === 'media' ? 0.52 : 0.4) +
        0.08 * Math.sin(time * 2.4 + index)
    })
  }

  /** Reacción del amigo-burbuja cuando el niño lo acompaña con un gesto. */
  const comfort = (kind: ComfortKind) => {
    creature.react('cheer')
    const colors =
      kind === 'quedarse'
        ? [0xffb3c1, 0xffd966, 0xfff0b8]
        : kind === 'respirar'
          ? [0x8fe3c0, 0xc7f7e4, 0xfff0b8]
          : [0xfff0b8, 0xffd966, 0x8fe3c0]
    triggerSparkleAtCreature(
      colors,
      kind === 'quedarse' ? 20 : 14,
      kind === 'quedarse' ? 1.25 : 0.95,
    )
    if (kind === 'respirar') {
      _tmp.copy(creatureWorld)
      fx.ring(_tmp, {
        color: 0x8fe3c0,
        startScale: 0.55,
        endScale: 2.2,
        duration: 1.45,
        opacity: 0.8,
        camera,
      })
    } else {
      _tmp.copy(clearing)
      _tmp.y += 0.17
      fx.ring(_tmp, {
        color: kind === 'quedarse' ? 0xffb3c1 : 0xffd966,
        startScale: 0.55,
        endScale: kind === 'quedarse' ? 2.2 : 1.7,
        duration: kind === 'quedarse' ? 1 : 0.75,
        opacity: 0.8,
      })
    }
    options.onSfx?.('chime')
  }

  const dispose = () => {
    host.removeEventListener('pointerdown', onPointerDown)
    host.removeEventListener('pointermove', onPointerMove)
    host.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', cancelPointer)
    host.style.cursor = ''
    stage.dispose()
  }

  return {
    update,
    comfort,
    setReducedMotion: (value: boolean) => {
      reducedMotion = value
      stage.setReducedMotion(value)
    },
    dispose,
  }
}
