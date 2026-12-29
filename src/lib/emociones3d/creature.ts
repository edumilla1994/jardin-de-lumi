import * as THREE from 'three'
import type { EmotionId } from '../../types'
import { EMOTIONS } from '../../data/emotions'
import type { TextureSet } from '../jardin3d/textures'

type MotionKind = 'bounce' | 'sag' | 'shake' | 'shiver' | 'pop' | 'breathe'

interface EmotionLook {
  eyeScale: number
  closedEyes: boolean
  brows: { visible: boolean; y: number; leftZ: number; rightZ: number }
  mouth: 'laugh' | 'smile' | 'smileSmall' | 'frown' | 'oBig' | 'oSmall'
  wingSpeed: number
  wingBase: number
  hover: number
  motion: MotionKind
  extras: {
    tear?: boolean
    steam?: boolean
    sweat?: boolean
    aura?: boolean
    petals?: boolean
    halo?: boolean
  }
}

const LOOKS: Record<EmotionId, EmotionLook> = {
  alegria: {
    eyeScale: 1,
    closedEyes: false,
    brows: { visible: false, y: 0.255, leftZ: -0.1, rightZ: 0.1 },
    mouth: 'laugh',
    wingSpeed: 24,
    wingBase: 0.42,
    hover: 0.92,
    motion: 'bounce',
    extras: { aura: true },
  },
  tristeza: {
    eyeScale: 0.94,
    closedEyes: false,
    brows: { visible: true, y: 0.22, leftZ: 0.34, rightZ: -0.34 },
    mouth: 'frown',
    wingSpeed: 4,
    wingBase: -0.22,
    hover: 0.66,
    motion: 'sag',
    extras: { tear: true },
  },
  enojo: {
    eyeScale: 0.95,
    closedEyes: false,
    brows: { visible: true, y: 0.19, leftZ: -0.42, rightZ: 0.42 },
    mouth: 'frown',
    wingSpeed: 30,
    wingBase: 0.3,
    hover: 0.88,
    motion: 'shake',
    extras: { steam: true },
  },
  miedo: {
    eyeScale: 1.28,
    closedEyes: false,
    brows: { visible: true, y: 0.285, leftZ: 0.26, rightZ: -0.26 },
    mouth: 'oSmall',
    wingSpeed: 16,
    wingBase: -0.08,
    hover: 0.84,
    motion: 'shiver',
    extras: { sweat: true },
  },
  sorpresa: {
    eyeScale: 1.38,
    closedEyes: false,
    brows: { visible: true, y: 0.3, leftZ: 0.12, rightZ: -0.12 },
    mouth: 'oBig',
    wingSpeed: 20,
    wingBase: 0.46,
    hover: 0.98,
    motion: 'pop',
    extras: { aura: true },
  },
  calma: {
    eyeScale: 0,
    closedEyes: true,
    brows: { visible: false, y: 0.25, leftZ: 0, rightZ: 0 },
    mouth: 'smileSmall',
    wingSpeed: 5,
    wingBase: 0.2,
    hover: 0.86,
    motion: 'breathe',
    extras: { petals: true, halo: true },
  },
}

export interface EmotionCreature {
  group: THREE.Group
  setEmotion: (emotion: EmotionId) => void
  react: (kind: 'cheer' | 'wrong') => void
  animate: (time: number, dt: number, opts: { reducedMotion: boolean }) => void
}

/** Amigo-burbuja del jardín que expresa una emoción con cara, cuerpo y movimiento propios. */
export function createEmotionCreature(textures: TextureSet): EmotionCreature {
  const group = new THREE.Group()
  group.visible = false

  const body = new THREE.Group()
  group.add(body)

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffc857,
    emissive: new THREE.Color(0xffc857),
    emissiveIntensity: 0.28,
    roughness: 0.46,
    metalness: 0.02,
  })
  const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 48, 32), bodyMat)
  bodyMesh.scale.set(1.02, 0.95, 0.96)
  bodyMesh.castShadow = true
  body.add(bodyMesh)

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 32, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff3d4, toneMapped: false }),
  )
  belly.scale.set(1.16, 0.7, 0.32)
  belly.position.set(0, -0.175, 0.39)
  body.add(belly)

  const bodyGlowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: 0xffc857,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const bodyGlow = new THREE.Sprite(bodyGlowMat)
  bodyGlow.scale.set(2.25, 2.25, 1)
  bodyGlow.position.set(0, -0.02, -0.06)
  body.add(bodyGlow)

  const basicDark = new THREE.MeshBasicMaterial({ color: 0x1b2f2b, toneMapped: false })
  const basicWhite = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2f2b, roughness: 0.32 })

  // Antena con lucecita
  const antenna = new THREE.Group()
  antenna.position.set(0.02, 0.44, 0.02)
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.03, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0x2c7c59, roughness: 0.7 }),
  )
  stem.position.y = 0.11
  stem.rotation.z = -0.15
  antenna.add(stem)
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8, toneMapped: false })
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), bulbMat)
  bulb.position.set(0.04, 0.25, 0)
  antenna.add(bulb)
  const bulbGlowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: 0xffe58f,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const bulbGlow = new THREE.Sprite(bulbGlowMat)
  bulbGlow.position.copy(bulb.position)
  bulbGlow.scale.set(0.62, 0.62, 1)
  antenna.add(bulbGlow)
  body.add(antenna)

  // Alas
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xd9fff1,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  })
  const wingGeo = new THREE.SphereGeometry(1, 22, 12)
  const wingL = new THREE.Group()
  wingL.position.set(-0.18, 0.26, -0.16)
  wingL.rotation.y = -0.2
  body.add(wingL)
  const wingLOuter = new THREE.Mesh(wingGeo, wingMat)
  wingLOuter.scale.set(0.34, 0.026, 0.2)
  wingLOuter.position.set(-0.28, 0, -0.02)
  wingL.add(wingLOuter)
  const wingLInner = new THREE.Mesh(wingGeo, wingMat)
  wingLInner.scale.set(0.22, 0.02, 0.13)
  wingLInner.position.set(-0.23, 0.01, -0.19)
  wingL.add(wingLInner)

  const wingR = new THREE.Group()
  wingR.position.set(0.18, 0.26, -0.16)
  wingR.rotation.y = 0.2
  body.add(wingR)
  const wingROuter = new THREE.Mesh(wingGeo, wingMat)
  wingROuter.scale.set(0.34, 0.026, 0.2)
  wingROuter.position.set(0.28, 0, -0.02)
  wingR.add(wingROuter)
  const wingRInner = new THREE.Mesh(wingGeo, wingMat)
  wingRInner.scale.set(0.22, 0.02, 0.13)
  wingRInner.position.set(0.23, 0.01, -0.19)
  wingR.add(wingRInner)

  // Ojos abiertos
  const eyes = new THREE.Group()
  const eyeGeo = new THREE.SphereGeometry(0.084, 22, 16)
  const glintGeo = new THREE.SphereGeometry(0.03, 12, 10)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat)
    eye.position.set(side * 0.185, 0.07, 0.44)
    eyes.add(eye)
    const glint = new THREE.Mesh(glintGeo, basicWhite)
    glint.position.set(side * 0.158, 0.103, 0.512)
    eyes.add(glint)
  }
  body.add(eyes)

  // Ojos cerrados (calma)
  const closedEyes = new THREE.Group()
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 8, 18, Math.PI), basicDark)
    arc.position.set(side * 0.185, 0.045, 0.485)
    closedEyes.add(arc)
  }
  body.add(closedEyes)

  // Cejas
  const browGeo = new THREE.CapsuleGeometry(0.024, 0.13, 4, 8)
  const browL = new THREE.Mesh(browGeo, basicDark)
  browL.rotation.z = Math.PI / 2
  const browR = new THREE.Mesh(browGeo, basicDark)
  browR.rotation.z = Math.PI / 2
  body.add(browL, browR)

  // Mejillas
  const cheekMat = new THREE.MeshBasicMaterial({
    color: 0xff8a70,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    toneMapped: false,
  })
  const cheekGeo = new THREE.SphereGeometry(0.078, 14, 10)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat)
    cheek.scale.set(1, 0.62, 0.32)
    cheek.position.set(side * 0.33, -0.06, 0.365)
    body.add(cheek)
  }

  // Bocas
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 8, 24, Math.PI), basicDark)
  smile.rotation.z = Math.PI
  smile.position.set(0, -0.03, 0.47)
  body.add(smile)

  const laugh = new THREE.Group()
  const laughMouth = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), basicDark)
  laughMouth.scale.set(1, 0.78, 0.42)
  laugh.add(laughMouth)
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8370, toneMapped: false }),
  )
  tongue.scale.set(1.1, 0.5, 0.4)
  tongue.position.set(0, -0.045, 0.035)
  laugh.add(tongue)
  laugh.position.set(0, -0.065, 0.475)
  body.add(laugh)

  const frown = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.024, 8, 24, Math.PI), basicDark)
  frown.position.set(0, -0.12, 0.468)
  body.add(frown)

  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), basicDark)
  mouthO.scale.set(1, 1.15, 0.52)
  mouthO.position.set(0, -0.07, 0.47)
  body.add(mouthO)

  // Lágrima (tristeza)
  const tearMat = new THREE.MeshBasicMaterial({
    color: 0x9fe0ff,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  })
  const tear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), tearMat)
  tear.scale.set(0.8, 1.25, 0.55)
  body.add(tear)

  // Vapor (enojo)
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xfff1e0,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    toneMapped: false,
  })
  const steamPuffs: THREE.Mesh[] = []
  const puffGeo = new THREE.SphereGeometry(0.075, 12, 10)
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(puffGeo, steamMat.clone())
    steamPuffs.push(puff)
    body.add(puff)
  }

  // Gotita de sudor (miedo)
  const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), tearMat)
  sweat.scale.set(0.8, 1.2, 0.55)
  body.add(sweat)

  // Chispas orbitando (alegría / sorpresa)
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xffe58f, toneMapped: false })
  const auraGlowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: 0xffe58f,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const aura: THREE.Group[] = []
  const sparkGeo = new THREE.OctahedronGeometry(0.075, 0)
  for (let i = 0; i < 3; i++) {
    const item = new THREE.Group()
    const mesh = new THREE.Mesh(sparkGeo, auraMat)
    item.add(mesh)
    const glow = new THREE.Sprite(auraGlowMat)
    glow.scale.set(0.55, 0.55, 1)
    item.add(glow)
    aura.push(item)
    body.add(item)
  }

  // Pétalos orbitando (calma)
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: new THREE.Color(0xffe58f),
    emissiveIntensity: 0.35,
    roughness: 0.5,
  })
  const petalGeo = new THREE.SphereGeometry(1, 12, 8)
  const petals: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const petal = new THREE.Mesh(petalGeo, petalMat)
    petal.scale.set(0.09, 0.022, 0.055)
    petals.push(petal)
    body.add(petal)
  }

  // Halo de calma
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xbdf5e0,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.028, 8, 56), haloMat)
  halo.rotation.x = Math.PI / 2
  halo.position.y = -0.05
  body.add(halo)

  let look: EmotionLook = LOOKS.alegria
  let current: EmotionId = 'alegria'
  let reactionKind: 'cheer' | 'wrong' | null = null
  let reactionT = 0
  let phase = 0

  const setEmotion = (emotion: EmotionId) => {
    current = emotion
    look = LOOKS[emotion]
    phase = Math.random() * Math.PI * 2

    const color = new THREE.Color(EMOTIONS[emotion].color)
    bodyMat.color.copy(color)
    bodyMat.emissive.copy(color)
    bodyGlowMat.color.copy(color)
    bulbMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.55)
    bulbGlowMat.color.copy(color)
    wingMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.55)
    wingMat.opacity = emotion === 'calma' ? 0.42 : 0.32
    auraMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.5)
    auraGlowMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.35)
    haloMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.35)

    // Ojos y cejas
    eyes.visible = !look.closedEyes
    eyes.scale.setScalar(look.eyeScale || 1)
    closedEyes.visible = look.closedEyes
    browL.visible = look.brows.visible
    browR.visible = look.brows.visible
    browL.position.set(-0.185, look.brows.y, 0.475)
    browR.position.set(0.185, look.brows.y, 0.475)
    browL.rotation.z = Math.PI / 2 + look.brows.leftZ
    browR.rotation.z = Math.PI / 2 + look.brows.rightZ

    // Boca
    smile.visible = look.mouth === 'smile' || look.mouth === 'smileSmall'
    smile.scale.setScalar(look.mouth === 'smileSmall' ? 0.82 : 1)
    laugh.visible = look.mouth === 'laugh'
    frown.visible = look.mouth === 'frown'
    frown.scale.setScalar(emotion === 'enojo' ? 1.12 : 1)
    mouthO.visible = look.mouth === 'oBig' || look.mouth === 'oSmall'
    mouthO.scale.set(look.mouth === 'oBig' ? 1.15 : 0.72, look.mouth === 'oBig' ? 1.3 : 0.95, 0.52)

    // Extras
    tear.visible = Boolean(look.extras.tear)
    steamPuffs.forEach((puff) => {
      puff.visible = Boolean(look.extras.steam)
    })
    sweat.visible = Boolean(look.extras.sweat)
    aura.forEach((item) => {
      item.visible = Boolean(look.extras.aura)
    })
    petals.forEach((petal) => {
      petal.visible = Boolean(look.extras.petals)
    })
    halo.visible = Boolean(look.extras.halo)
  }

  const react = (kind: 'cheer' | 'wrong') => {
    reactionKind = kind
    reactionT = kind === 'cheer' ? 0.95 : 0.65
  }

  const animate: EmotionCreature['animate'] = (time, dt, opts) => {
    const t = opts.reducedMotion ? 0 : time
    let y = 0
    let x = 0
    let rx = 0
    let rz = 0
    let spinY = 0
    let scaleX = 1
    let scaleY = 1

    switch (look.motion) {
      case 'bounce':
        y = Math.abs(Math.sin(t * 3.1 + phase)) * 0.2
        rz = Math.sin(t * 3.1 + phase) * 0.08
        scaleX = 1 + Math.sin(t * 6.2 + phase) * 0.025
        scaleY = 1 - Math.sin(t * 6.2 + phase) * 0.02
        break
      case 'sag':
        y = -0.07 + Math.sin(t * 1.15 + phase) * 0.025
        rx = 0.09
        rz = Math.sin(t * 0.85 + phase) * 0.03
        break
      case 'shake':
        y = Math.sin(t * 1.6 + phase) * 0.03
        x = opts.reducedMotion ? 0 : Math.sin(t * 24 + phase) * 0.016
        scaleX = 1 + Math.sin(t * 5.2) * 0.035
        scaleY = 1 - Math.sin(t * 5.2) * 0.025
        rz = Math.sin(t * 2.1 + phase) * 0.035
        break
      case 'shiver':
        y = Math.sin(t * 1.5 + phase) * 0.03
        x = opts.reducedMotion ? 0 : Math.sin(t * 32 + phase) * 0.02
        rz = Math.sin(t * 19 + phase) * 0.022
        scaleX = 0.97
        scaleY = 0.97
        break
      case 'pop': {
        const cycle = ((t * 0.72 + phase * 0.16) % 1 + 1) % 1
        y = (cycle < 0.26 ? Math.sin((cycle / 0.26) * Math.PI) * 0.3 : 0) + Math.sin(t * 1.6 + phase) * 0.03
        scaleX = 1 + (cycle < 0.26 ? Math.sin((cycle / 0.26) * Math.PI) * 0.04 : 0)
        scaleY = 1 - (cycle < 0.26 ? Math.sin((cycle / 0.26) * Math.PI) * 0.03 : 0)
        break
      }
      case 'breathe': {
        const breath = Math.sin(t * 1.25 + phase)
        scaleX = 1 - breath * 0.022
        scaleY = 1 + breath * 0.048
        y = breath * 0.035
        break
      }
    }

    // Reacción a respuesta (acierto / error)
    if (reactionT > 0 && reactionKind) {
      reactionT = Math.max(0, reactionT - dt)
      const total = reactionKind === 'cheer' ? 0.95 : 0.65
      const k = 1 - reactionT / total
      if (reactionKind === 'cheer') {
        spinY = k * Math.PI * 2
        y += Math.sin(k * Math.PI) * 0.28
        scaleX *= 1 + Math.sin(k * Math.PI) * 0.06
      } else {
        spinY = Math.sin(k * Math.PI * 3) * 0.26 * (1 - k)
      }
      if (reactionT === 0) reactionKind = null
    }

    body.position.set(x, look.hover + y, 0)
    body.rotation.set(rx, spinY, rz)
    body.scale.set(scaleX, scaleY, scaleX)

    // Alas
    const wave = opts.reducedMotion ? 0 : Math.sin(t * look.wingSpeed + phase)
    const wingAmp = look.motion === 'sag' ? 0.12 : look.motion === 'breathe' ? 0.18 : 0.34
    wingL.rotation.z = -(look.wingBase + wingAmp * wave)
    wingR.rotation.z = look.wingBase + wingAmp * wave

    // Antena y brillos
    antenna.rotation.z = Math.sin(t * 1.8 + phase) * 0.1
    bodyGlowMat.opacity = 0.32 + 0.08 * Math.sin(t * 2.2 + phase)
    bulbGlowMat.opacity = 0.5 + 0.16 * Math.sin(t * 3 + phase)

    if (look.extras.tear) {
      const cycle = ((t * 0.34 + phase) % 1 + 1) % 1
      tear.position.set(0.245, 0.0 - cycle * 0.34, 0.43)
      tearMat.opacity = 0.9 * (1 - cycle)
    }
    if (look.extras.steam) {
      steamPuffs.forEach((puff, index) => {
        const cycle = ((t * 0.55 + index / 3 + phase) % 1 + 1) % 1
        const material = puff.material as THREE.MeshBasicMaterial
        puff.position.set(
          (index - 1) * 0.42 + Math.sin(t * 2 + index) * 0.04,
          0.48 + cycle * 0.75,
          0.05,
        )
        const size = 0.6 + cycle * 1.1
        puff.scale.setScalar(size)
        material.opacity = (1 - cycle) * 0.42
      })
    }
    if (look.extras.sweat) {
      sweat.position.set(0.46, 0.24 + Math.sin(t * 3 + phase) * 0.03, 0.26)
    }
    if (look.extras.aura) {
      aura.forEach((item, index) => {
        const angle = t * (current === 'sorpresa' ? 1.3 : 1.9) + phase + (index / 3) * Math.PI * 2
        const radius = 0.86 + Math.sin(t * 2.4 + index) * 0.06
        item.position.set(Math.cos(angle) * radius, 0.1 + Math.sin(t * 2.2 + index * 2.1) * 0.22, Math.sin(angle) * radius)
        item.rotation.y = t * 2.2 + index
        const pulse = current === 'sorpresa' ? 0.75 + 0.35 * Math.abs(Math.sin(t * 3 + index)) : 0.9 + 0.1 * Math.sin(t * 4 + index)
        item.scale.setScalar(pulse)
      })
    }
    if (look.extras.petals) {
      petals.forEach((petal, index) => {
        const angle = t * 0.45 + phase + (index / 3) * Math.PI * 2
        petal.position.set(Math.cos(angle) * 0.86, -0.12 + Math.sin(t * 1.1 + index) * 0.16, Math.sin(angle) * 0.56)
        petal.rotation.set(t * 0.5 + index, angle, 0.4)
      })
    }
    if (look.extras.halo) {
      const breath = Math.sin(t * 1.25 + phase)
      halo.scale.setScalar(1 + breath * 0.06)
      haloMat.opacity = 0.3 + 0.14 * (0.5 + 0.5 * breath)
    }
  }

  setEmotion('alegria')

  return { group, setEmotion, react, animate }
}
