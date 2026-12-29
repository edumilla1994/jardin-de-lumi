import * as THREE from 'three'
import { createGardenStage, type GardenStage } from '../jardin3d/stage'
import { createLumi, createBlobShadow, type LumiMood } from '../jardin3d/characters'
import { pathFrameAt, terrainHeight, type PathFrame } from '../jardin3d/path'
import { PALETTE_NUM as C } from '../jardin3d/palette'
import type { Turnos3DSfx } from '../turnos3d/engine'

export type Semaforo3DPhase =
  | 'intro'
  | 'waiting'
  | 'green'
  | 'early'
  | 'counting'
  | 'retry'
  | 'missed'
  | 'success'
  | 'done'

export interface Semaforo3DState {
  phase: Semaforo3DPhase
  round: number
  collected: number
}

export interface Semaforo3DOptions {
  reducedMotion?: boolean
  onReady?: () => void
  onContextLost?: () => void
  onSfx?: (name: Turnos3DSfx) => void
  onTap?: () => void
}

export interface Semaforo3DController {
  update: (state: Semaforo3DState) => void
  setReducedMotion: (value: boolean) => void
  dispose: () => void
}

function enableShadows(root: THREE.Object3D) {
  root.traverse((object) => {
    if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).castShadow = true
  })
}

interface SemaforoRig {
  group: THREE.Group
  targets: THREE.Object3D[]
  redMat: THREE.MeshStandardMaterial
  greenMat: THREE.MeshStandardMaterial
  redGlowMat: THREE.SpriteMaterial
  greenGlowMat: THREE.SpriteMaterial
  redGlow: THREE.Sprite
  greenGlow: THREE.Sprite
  groundMat: THREE.MeshBasicMaterial
  breathMat: THREE.MeshBasicMaterial
  breathRing: THREE.Mesh
  light: THREE.PointLight
}

function createSemaforoRig(textures: GardenStage['textures']): SemaforoRig {
  const group = new THREE.Group()
  const targets: THREE.Object3D[] = []

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9d3c2,
    roughness: 0.85,
    metalness: 0.02,
    emissive: new THREE.Color(0x6a6455),
    emissiveIntensity: 0.12,
  })
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd8b36a,
    roughness: 0.4,
    metalness: 0.35,
    emissive: new THREE.Color(0x6b4a12),
    emissiveIntensity: 0.25,
  })
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x1b4a41,
    roughness: 0.6,
    metalness: 0.08,
    emissive: new THREE.Color(0x0d2e28),
    emissiveIntensity: 0.4,
  })
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x2a5045,
    roughness: 0.8,
    emissive: new THREE.Color(0x10332c),
    emissiveIntensity: 0.35,
  })
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b9677,
    roughness: 0.7,
    emissive: new THREE.Color(0x1f6f58),
    emissiveIntensity: 0.2,
  })

  // Pedestal de piedra
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.24, 28), stoneMat)
  base.position.y = 0.12
  base.castShadow = true
  base.receiveShadow = true
  group.add(base)
  targets.push(base)
  const baseRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 10, 40), brassMat)
  baseRim.rotation.x = Math.PI / 2
  baseRim.position.y = 0.245
  group.add(baseRim)

  // Poste de madera
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.15, 9), woodMat)
  post.position.y = 0.24 + 0.575
  post.castShadow = true
  group.add(post)
  targets.push(post)

  // Hojitas y flores en la base
  const leafGeo = new THREE.SphereGeometry(1, 12, 8)
  const leaf1 = new THREE.Mesh(leafGeo, leafMat)
  leaf1.scale.set(0.16, 0.045, 0.08)
  leaf1.position.set(0.14, 0.62, 0.1)
  leaf1.rotation.z = -0.5
  group.add(leaf1)
  const leaf2 = new THREE.Mesh(leafGeo, leafMat)
  leaf2.scale.set(0.13, 0.04, 0.07)
  leaf2.position.set(-0.13, 0.86, 0.04)
  leaf2.rotation.z = 0.55
  group.add(leaf2)

  // Linterna (cuerpo redondeado con dos luces)
  const housing = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 0.52, 8, 28), housingMat)
  housing.position.y = 2.02
  housing.castShadow = true
  group.add(housing)
  targets.push(housing)

  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 10, 36), brassMat)
  rimTop.rotation.x = Math.PI / 2
  rimTop.position.y = 2.43
  group.add(rimTop)
  const rimBottom = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 10, 36), brassMat)
  rimBottom.rotation.x = Math.PI / 2
  rimBottom.position.y = 1.61
  group.add(rimBottom)

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.26, 10), housingMat)
  roof.position.y = 2.74
  roof.castShadow = true
  group.add(roof)
  const roofRim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.03, 8, 32), brassMat)
  roofRim.rotation.x = Math.PI / 2
  roofRim.position.y = 2.63
  group.add(roofRim)
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), brassMat)
  finial.position.y = 2.92
  group.add(finial)

  // Bombillas
  const bulbGeo = new THREE.SphereGeometry(0.25, 28, 20)
  const redMat = new THREE.MeshStandardMaterial({
    color: 0x5a2a25,
    emissive: new THREE.Color(0xff6b5a),
    emissiveIntensity: 0.06,
    roughness: 0.35,
  })
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x1f5142,
    emissive: new THREE.Color(0x6fe0ae),
    emissiveIntensity: 0.06,
    roughness: 0.35,
  })
  const redBulb = new THREE.Mesh(bulbGeo, redMat)
  redBulb.position.set(0, 2.24, 0.33)
  group.add(redBulb)
  targets.push(redBulb)
  const greenBulb = new THREE.Mesh(bulbGeo, greenMat)
  greenBulb.position.set(0, 1.74, 0.33)
  group.add(greenBulb)
  targets.push(greenBulb)

  const makeGlow = (color: number) => {
    const mat = new THREE.SpriteMaterial({
      map: textures.glow,
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const sprite = new THREE.Sprite(mat)
    sprite.scale.set(1.6, 1.6, 1)
    return { mat, sprite }
  }
  const redGlow = makeGlow(0xff6b5a)
  redGlow.sprite.position.set(0, 2.24, 0.4)
  group.add(redGlow.sprite)
  const greenGlow = makeGlow(0x7cf0b8)
  greenGlow.sprite.position.set(0, 1.74, 0.4)
  group.add(greenGlow.sprite)

  // Resplandor en el suelo (plano horizontal)
  const groundGeo = new THREE.CircleGeometry(2.3, 36)
  groundGeo.rotateX(-Math.PI / 2)
  const groundMat = new THREE.MeshBasicMaterial({
    map: textures.glow,
    color: 0xff6b5a,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const groundGlow = new THREE.Mesh(groundGeo, groundMat)
  groundGlow.position.y = 0.08
  groundGlow.renderOrder = 1
  group.add(groundGlow)

  // Aro de respiración alrededor del pedestal
  const breathGeo = new THREE.TorusGeometry(1, 0.035, 8, 56)
  breathGeo.rotateX(Math.PI / 2)
  const breathMat = new THREE.MeshBasicMaterial({
    color: 0xffd2c8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  const breathRing = new THREE.Mesh(breathGeo, breathMat)
  breathRing.position.y = 0.2
  breathRing.renderOrder = 2
  group.add(breathRing)

  // Luz puntual que tiñe el jardín
  const light = new THREE.PointLight(0xff5f4e, 0, 11, 2)
  light.position.set(0, 2.05, 0.95)
  group.add(light)

  return {
    group,
    targets,
    redMat,
    greenMat,
    redGlowMat: redGlow.mat,
    greenGlowMat: greenGlow.mat,
    redGlow: redGlow.sprite,
    greenGlow: greenGlow.sprite,
    groundMat,
    breathMat,
    breathRing,
    light,
  }
}

/** Crea el jardín 3D de "El semáforo de la calma". */
export function createSemaforo3D(
  host: HTMLElement,
  options: Semaforo3DOptions = {},
): Semaforo3DController {
  const focusFrame: PathFrame = pathFrameAt(0.12)
  const clearing = focusFrame.point
    .clone()
    .addScaledVector(focusFrame.tangent, 1.0)
    .addScaledVector(focusFrame.right, -0.28)
  clearing.y = terrainHeight(clearing.x, clearing.z)
  const lumiBase = clearing
    .clone()
    .addScaledVector(focusFrame.right, 1.25)
    .addScaledVector(focusFrame.tangent, 0.1)
  lumiBase.y = terrainHeight(lumiBase.x, lumiBase.z) + 1.0

  // Posición de cámara inicial para orientar el semáforo hacia ella
  const initialCam = focusFrame.point
    .clone()
    .addScaledVector(focusFrame.tangent, -5.5)
    .addScaledVector(focusFrame.right, 2.05)
  initialCam.y = focusFrame.point.y + 2.95
  const faceYaw = Math.atan2(initialCam.x - clearing.x, initialCam.z - clearing.z)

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
    'Claro del jardín en 3D con un semáforo mágico de luces roja y verde, Lumi y luciérnagas.',
  )
  const { scene, camera, textures, fx, scenery } = stage

  // Semáforo y Lumi
  const rig = createSemaforoRig(textures)
  rig.group.position.copy(clearing)
  rig.group.rotation.y = faceYaw
  enableShadows(rig.group)
  scene.add(rig.group)

  const lumi = createLumi(textures)
  enableShadows(lumi.group)
  lumi.group.position.copy(lumiBase)
  scene.add(lumi.group)
  const lumiShadow = createBlobShadow(textures, 0.8)
  lumiShadow.position.set(lumiBase.x, lumiBase.y - 0.92, lumiBase.z)
  scene.add(lumiShadow)

  // Luciérnagas ganadas orbitando la linterna
  const fireflies: Array<{ glow: THREE.Sprite; core: THREE.Mesh; phase: number; appear: number }> = []
  const fireflyCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, toneMapped: false })
  for (let i = 0; i < 3; i++) {
    const glowMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color: 0xffd966,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const glow = new THREE.Sprite(glowMat)
    glow.scale.set(0.85, 0.85, 1)
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), fireflyCoreMat)
    glow.visible = false
    core.visible = false
    scene.add(glow, core)
    fireflies.push({
      glow,
      core,
      phase: i * 2.1 + 0.4,
      appear: 0,
    })
  }

  // Estado
  let reducedMotion = options.reducedMotion ?? false
  let currentPhase: Semaforo3DPhase = 'intro'
  let collected = 0
  let redAmount = 0
  let greenAmount = 0
  let redFlash = 0
  let greenFlash = 0
  let uiShift = 0
  let snapCamera = true
  let mood: LumiMood = 'happy'
  let appearedCount = 0

  const lanternWorld = clearing.clone()
  lanternWorld.y += 2.1

  const triggerBurst = (colors: number[], count: number, speed: number) => {
    _tmp.copy(lanternWorld)
    fx.burst(_tmp, {
      count,
      colors,
      speed,
      size: 0.29,
      life: 0.95,
      upBias: 0.7,
      gravity: 0.8,
      spread: 0.24,
    })
  }

  const update = (state: Semaforo3DState) => {
    const previousPhase = currentPhase
    currentPhase = state.phase
    collected = state.collected

    if (state.phase !== previousPhase) {
      if (state.phase === 'green') {
        greenFlash = 1
        lumi.react()
        triggerBurst([0x8fe3c0, 0x7cf0b8, 0xfff0b8, 0xc7b6ff], 26, 1.6)
        _tmp.copy(lanternWorld)
        fx.ring(_tmp, { color: C.mint, startScale: 0.4, endScale: 1.5, duration: 0.6, opacity: 0.8, camera })
      } else if (state.phase === 'success') {
        lumi.react()
        triggerBurst([0xffd966, 0x8fe3c0, 0xfff0b8, 0xc7b6ff, 0xffb19a], 40, 1.9)
        _tmp.copy(lanternWorld)
        fx.ring(_tmp, { color: C.mint, startScale: 0.4, endScale: 1.7, duration: 0.65, opacity: 0.85, camera })
        _tmp.copy(clearing)
        _tmp.y += 0.18
        fx.ring(_tmp, { color: C.mint, startScale: 0.7, endScale: 2.9, duration: 0.85, opacity: 0.85 })
        options.onSfx?.('chime')
      } else if (state.phase === 'early') {
        redFlash = 1
        lumi.react()
      } else if (state.phase === 'done') {
        lumi.react()
        triggerBurst([0xffd966, 0x8fe3c0, 0xfff0b8, 0xc7b6ff, 0xffb19a], 42, 2.0)
        _tmp.copy(lumiBase)
        fx.burst(_tmp, {
          count: 38,
          colors: [0xffd966, 0x8fe3c0, 0xff8370, 0xc7b6ff, 0xfff0b8],
          speed: 1.9,
          size: 0.3,
          life: 1.1,
          upBias: 0.9,
          gravity: 0.8,
          spread: 0.2,
        })
        _tmp.copy(clearing)
        _tmp.y += 0.18
        fx.ring(_tmp, { color: C.sun, startScale: 0.6, endScale: 3.2, duration: 0.95, opacity: 0.9 })
        options.onSfx?.('chime')
      }
    }

    // Luciérnagas nuevas
    if (state.collected > appearedCount) {
      for (let i = appearedCount; i < state.collected && i < fireflies.length; i++) {
        fireflies[i].appear = 0.001
        fireflies[i].glow.visible = true
        fireflies[i].core.visible = true
      }
      _tmp.copy(lanternWorld)
      fx.burst(_tmp, {
        count: 14,
        colors: [0xffd966, 0xfff0b8, 0x8fe3c0],
        speed: 1.1,
        size: 0.24,
        life: 0.8,
        upBias: 0.6,
        gravity: 0.5,
      })
      appearedCount = state.collected
    } else if (state.collected < appearedCount) {
      appearedCount = state.collected
      fireflies.forEach((fly, index) => {
        const visible = index < state.collected
        fly.glow.visible = visible
        fly.core.visible = visible
        fly.appear = visible ? 1 : 0
      })
    }

    // Ánimo de Lumi
    if (state.phase === 'green' || state.phase === 'success' || state.phase === 'done') mood = 'cheer'
    else if (state.phase === 'intro') mood = 'happy'
    else mood = 'calm'
    lumi.setMood(mood)
  }

  // Cámara / punteros
  const camPos = new THREE.Vector3()
  const camTarget = new THREE.Vector3()
  const desiredPos = new THREE.Vector3()
  const desiredTarget = new THREE.Vector3()
  const _tmp = new THREE.Vector3()
  const _v1 = new THREE.Vector3()
  const _ndc = new THREE.Vector3()
  const _colorA = new THREE.Color()
  const _colorB = new THREE.Color()
  const UP = new THREE.Vector3(0, 1, 0)
  const redColor = new THREE.Color(0xff5f4e)
  const redDim = new THREE.Color(0x5a2a25)
  const redBright = new THREE.Color(0xff7563)
  const greenColor = new THREE.Color(0x52eba4)
  const greenDim = new THREE.Color(0x1f5142)
  const greenBright = new THREE.Color(0x8ff6c8)
  const raycaster = new THREE.Raycaster()
  const pointerNdc = new THREE.Vector2()
  const pointerTarget = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0 }
  let orbitYaw = 0
  let orbitYawTarget = 0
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

  const hitSemaforo = (clientX: number, clientY: number): boolean => {
    const rect = host.getBoundingClientRect()
    pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointerNdc, camera)
    return raycaster.intersectObjects(rig.targets, false).length > 0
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
    const canTapSem = currentPhase === 'waiting' || currentPhase === 'green'
    let over = canTapSem && hitSemaforo(event.clientX, event.clientY)
    const hitL = projectHit(lumi.group.position, 0.7)
    if (Math.hypot(px - hitL.x, py - hitL.y) <= hitL.r && currentPhase !== 'done' && currentPhase !== 'intro') {
      over = true
    }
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

    if (
      (currentPhase === 'waiting' || currentPhase === 'green') &&
      hitSemaforo(event.clientX, event.clientY)
    ) {
      // Pulso visual al tocar el semáforo
      if (currentPhase === 'green') greenFlash = Math.max(greenFlash, 0.7)
      else redFlash = Math.max(redFlash, 0.7)
      options.onTap?.()
      return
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

  camPos.copy(initialCam)
  camTarget.copy(clearing).addScaledVector(focusFrame.tangent, 0.28)
  camTarget.y = clearing.y + 0.95

  const frame = (dt: number, time: number) => {
    const t = reducedMotion ? 0 : time

    // Luces del semáforo
    const wantRed =
      currentPhase === 'waiting' || currentPhase === 'early' || currentPhase === 'counting' || currentPhase === 'retry' || currentPhase === 'missed'
        ? 1
        : 0
    const wantGreen = currentPhase === 'green' || currentPhase === 'success' ? 1 : 0
    const lightSpeed = snapCamera ? 1 : 7
    redAmount += (wantRed - redAmount) * Math.min(1, dt * lightSpeed)
    greenAmount += (wantGreen - greenAmount) * Math.min(1, dt * lightSpeed)
    redFlash = Math.max(0, redFlash - dt * 1.8)
    greenFlash = Math.max(0, greenFlash - dt * 1.4)

    const redPulse = 1 + 0.07 * Math.sin(t * 2.6)
    const greenPulse = 1 + 0.07 * Math.sin(t * 5.0)
    rig.redMat.color.copy(redDim).lerp(redBright, Math.min(1, redAmount + redFlash * 0.5))
    rig.redMat.emissiveIntensity = 0.06 + redAmount * 0.95 * redPulse + redFlash * 1.0
    rig.greenMat.color.copy(greenDim).lerp(greenBright, Math.min(1, greenAmount + greenFlash * 0.5))
    rig.greenMat.emissiveIntensity = 0.06 + greenAmount * 1.0 * greenPulse + greenFlash * 1.0

    rig.redGlowMat.opacity = Math.min(1, redAmount * (0.72 + 0.08 * Math.sin(t * 2.6)) + redFlash * 0.35)
    const redScale = 1.65 + 0.14 * Math.sin(t * 2.6) + redFlash * 0.35
    rig.redGlow.scale.set(redScale, redScale, 1)
    rig.greenGlowMat.opacity = Math.min(1, greenAmount * (0.76 + 0.1 * Math.sin(t * 5)) + greenFlash * 0.35)
    const greenScale = 1.8 + greenFlash * 0.55 + 0.08 * Math.sin(t * 5)
    rig.greenGlow.scale.set(greenScale, greenScale, 1)

    _colorA.copy(redColor).multiplyScalar(redAmount)
    _colorB.copy(greenColor).multiplyScalar(greenAmount)
    _colorA.add(_colorB)
    if (_colorA.r + _colorA.g + _colorA.b > 0.002) {
      rig.light.color.copy(_colorA)
    }
    rig.light.intensity = 11 * redAmount + 13 * greenAmount + redFlash * 6 + greenFlash * 7
    rig.groundMat.color.copy(redColor).lerp(greenColor, greenAmount > 0.01 ? greenAmount / Math.max(0.01, redAmount + greenAmount) : 0)
    rig.groundMat.opacity = 0.26 * redAmount + 0.34 * greenAmount + 0.1 * greenFlash

    // Aro de respiración: se expande y contrae despacio durante la luz roja
    const breath = 0.5 - 0.5 * Math.cos(t * 1.25)
    const ringVisible = redAmount * (0.45 + 0.55 * (1 - breath)) + greenAmount * 0.5
    rig.breathMat.opacity = Math.max(0, ringVisible * 0.42 + greenFlash * 0.25)
    if (redAmount > greenAmount) rig.breathMat.color.copy(redBright)
    else rig.breathMat.color.set(C.mint)
    const ringScale = 0.9 + breath * 0.55 + redFlash * 0.18
    rig.breathRing.scale.set(ringScale, 1, ringScale)
    rig.breathRing.rotation.y = t * 0.15

    // Luciérnagas ganadas
    const orbitCx = clearing.x
    const orbitCy = clearing.y + 2.86
    const orbitCz = clearing.z
    fireflies.forEach((fly, index) => {
      const visible = index < collected
      fly.glow.visible = visible
      fly.core.visible = visible
      if (!visible) return
      if (fly.appear < 1) fly.appear = Math.min(1, fly.appear + dt / 0.55)
      const grow = 1 - Math.pow(1 - fly.appear, 3)
      const angle = t * 0.95 + fly.phase + index * 0.4
      const radius = (0.82 + index * 0.12) * (0.6 + 0.4 * grow)
      const fx1 = orbitCx + Math.cos(angle) * radius
      const fz1 = orbitCz + Math.sin(angle) * radius
      const fy1 = orbitCy + Math.sin(t * 2.1 + index * 1.4) * 0.16
      fly.glow.position.set(fx1, fy1, fz1)
      fly.core.position.set(fx1, fy1, fz1)
      const size = (0.78 + 0.12 * Math.sin(t * 3 + index)) * grow
      fly.glow.scale.set(size, size, 1)
      fly.core.scale.setScalar(grow)
    })

    // Cámara
    const uiShiftTarget =
      currentPhase === 'intro' ? 0.55 : currentPhase === 'done' ? 1 : currentPhase === 'early' ? 0.55 : 0
    uiShift += (uiShiftTarget - uiShift) * (snapCamera ? 1 : 1 - Math.exp(-dt * 4))
    const aspect = camera.aspect
    const fit = aspect < 1.15 ? Math.min(1.15 / Math.max(aspect, 0.45), 1.75) : 1
    const zoom = (1 + 0.055 * uiShift) * fit
    desiredPos
      .copy(focusFrame.point)
      .addScaledVector(focusFrame.tangent, -5.5 * zoom)
      .addScaledVector(focusFrame.right, 2.05 * zoom)
    desiredPos.y = focusFrame.point.y + 2.95 * zoom
    if (!reducedMotion) {
      pointer.x += (pointerTarget.x - pointer.x) * (1 - Math.exp(-dt * 3.5))
      pointer.y += (pointerTarget.y - pointer.y) * (1 - Math.exp(-dt * 3.5))
      desiredPos.addScaledVector(focusFrame.right, pointer.x * 0.32 + Math.sin(t * 0.19) * 0.1)
      desiredPos.y += pointer.y * 0.18
    }
    desiredTarget.copy(clearing).addScaledVector(focusFrame.tangent, 0.28)
    desiredTarget.y = clearing.y + 0.95 - uiShift * 0.34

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

    // Lumi
    lumi.group.rotation.y = Math.atan2(
      camera.position.x - lumi.group.position.x,
      camera.position.z - lumi.group.position.z,
    )
    lumi.animate(time, dt, {
      flying: false,
      active: currentPhase === 'green' || currentPhase === 'waiting',
      cheer: currentPhase === 'success' || currentPhase === 'done' || currentPhase === 'green',
      reducedMotion,
    })
    lumiShadow.position.y = lumiBase.y - 0.92
  }

  if (import.meta.env.DEV) {
    ;(window as unknown as Record<string, unknown>).__semaforo3d = {
      project: () => {
        const v = clearing.clone()
        v.y += 2.0
        v.project(camera)
        const rect = host.getBoundingClientRect()
        return {
          x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
          y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
        }
      },
    }
  }

  const dispose = () => {
    if (import.meta.env.DEV) {
      delete (window as unknown as Record<string, unknown>).__semaforo3d
    }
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
    setReducedMotion: (value: boolean) => {
      reducedMotion = value
      stage.setReducedMotion(value)
    },
    dispose,
  }
}
