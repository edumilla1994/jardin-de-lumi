import * as THREE from 'three'
import { PALETTE_NUM as C } from './palette'
import type { TextureSet } from './textures'

export type LumiMood = 'happy' | 'wow' | 'cheer' | 'calm'

export interface LumiRig {
  group: THREE.Group
  label: THREE.Sprite
  labelMat: THREE.SpriteMaterial
  light: THREE.PointLight
  glowMat: THREE.SpriteMaterial
  setMood: (mood: LumiMood) => void
  react: () => void
  animate: (
    time: number,
    dt: number,
    opts: { flying: boolean; active: boolean; cheer: boolean; reducedMotion: boolean },
  ) => void
}

export interface SunRig {
  group: THREE.Group
  label: THREE.Sprite
  labelMat: THREE.SpriteMaterial
  glowMat: THREE.SpriteMaterial
  react: () => void
  animate: (
    time: number,
    dt: number,
    opts: { moving: boolean; active: boolean; cheer: boolean; reducedMotion: boolean },
  ) => void
}

interface GlowHandle {
  sprite: THREE.Sprite
  mat: THREE.SpriteMaterial
}

function glowSprite(texture: THREE.Texture, color: number, size: number, opacity: number): GlowHandle {
  const mat = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(size, size, 1)
  return { sprite, mat }
}

function makeLabel(
  texture: THREE.Texture,
  width: number,
  height: number,
  order = 8,
): {
  label: THREE.Sprite
  mat: THREE.SpriteMaterial
} {
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    fog: false,
  })
  const label = new THREE.Sprite(mat)
  label.scale.set(width, height, 1)
  label.renderOrder = order
  return { label, mat }
}

/** Lumi en 3D: luciérnaga dorada con brote verde, alas translúcidas y cola luminosa. */
export function createLumi(textures: TextureSet): LumiRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const skinMat = new THREE.MeshStandardMaterial({
    color: C.sun,
    emissive: 0xf09a2a,
    emissiveIntensity: 0.26,
    roughness: 0.5,
    metalness: 0.02,
  })
  const darkMat = new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.32, metalness: 0.04 })
  const basicDark = new THREE.MeshBasicMaterial({ color: C.ink, toneMapped: false })
  const basicWhite = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })

  const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), skinMat)
  bodyMesh.scale.set(1.04, 0.94, 0.96)
  body.add(bodyMesh)

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 32, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false }),
  )
  belly.scale.set(1.16, 0.72, 0.32)
  belly.position.set(0, -0.165, 0.352)
  body.add(belly)

  const bodyGlow = glowSprite(textures.glow, C.sun, 2.0, 0.34)
  bodyGlow.sprite.position.set(0, -0.02, -0.06)
  body.add(bodyGlow.sprite)

  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff2a8, toneMapped: false }),
  )
  tail.position.set(0, -0.27, -0.33)
  tail.scale.set(1, 0.95, 0.9)
  body.add(tail)

  const tailGlow = glowSprite(textures.glow, 0xffd866, 1.55, 0.82)
  tailGlow.sprite.position.copy(tail.position)
  body.add(tailGlow.sprite)

  // Ojos abiertos
  const eyes = new THREE.Group()
  const eyeGeo = new THREE.SphereGeometry(0.075, 18, 14)
  const glintGeo = new THREE.SphereGeometry(0.026, 10, 8)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat)
    eye.position.set(side * 0.17, 0.085, 0.405)
    eyes.add(eye)
    const glint = new THREE.Mesh(glintGeo, basicWhite)
    glint.position.set(side * 0.145, 0.117, 0.473)
    eyes.add(glint)
  }
  body.add(eyes)

  // Ojos cerrados de alegría (^ ^)
  const closedEyes = new THREE.Group()
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 8, 16, Math.PI), basicDark)
    arc.position.set(side * 0.17, 0.065, 0.447)
    arc.scale.set(1.05, 1.1, 1)
    closedEyes.add(arc)
  }
  closedEyes.visible = false
  body.add(closedEyes)

  // Mejillas
  const cheekMat = new THREE.MeshBasicMaterial({
    color: 0xff8a70,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    toneMapped: false,
  })
  const cheekGeo = new THREE.SphereGeometry(0.075, 14, 10)
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat)
    cheek.scale.set(1, 0.62, 0.32)
    cheek.position.set(side * 0.3, -0.055, 0.335)
    body.add(cheek)
  }

  // Sonrisa
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 24, Math.PI), basicDark)
  smile.rotation.z = Math.PI
  smile.position.set(0, -0.02, 0.432)
  body.add(smile)

  // Boquita en forma de "o" (sorpresa)
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), basicDark)
  mouthO.scale.set(1, 1.25, 0.55)
  mouthO.position.set(0, -0.065, 0.428)
  mouthO.visible = false
  body.add(mouthO)

  // Brote verde en la cabeza
  const sprout = new THREE.Group()
  sprout.position.set(0, 0.415, 0.02)
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.028, 0.2, 6),
    new THREE.MeshStandardMaterial({ color: C.stem, roughness: 0.7 }),
  )
  stem.position.y = 0.09
  stem.rotation.z = -0.1
  sprout.add(stem)

  const leafGeo = new THREE.SphereGeometry(1, 14, 10)
  const leafL = new THREE.Mesh(
    leafGeo,
    new THREE.MeshStandardMaterial({
      color: 0x72cf9f,
      emissive: 0x2e7d59,
      emissiveIntensity: 0.2,
      roughness: 0.6,
    }),
  )
  leafL.scale.set(0.17, 0.045, 0.075)
  leafL.position.set(-0.13, 0.2, 0)
  leafL.rotation.z = 0.4
  sprout.add(leafL)

  const leafR = new THREE.Mesh(
    leafGeo,
    new THREE.MeshStandardMaterial({
      color: 0x3fa97e,
      emissive: 0x1f6f58,
      emissiveIntensity: 0.2,
      roughness: 0.6,
    }),
  )
  leafR.scale.set(0.15, 0.04, 0.07)
  leafR.position.set(0.12, 0.165, 0)
  leafR.rotation.z = -0.5
  sprout.add(leafR)
  body.add(sprout)

  // Alas translúcidas
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xd9fff1,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  })
  const wingGeo = new THREE.SphereGeometry(1, 22, 12)

  const wingL = new THREE.Group()
  wingL.position.set(-0.16, 0.28, -0.14)
  wingL.rotation.y = -0.2
  body.add(wingL)
  const wingLOuter = new THREE.Mesh(wingGeo, wingMat)
  wingLOuter.scale.set(0.36, 0.028, 0.2)
  wingLOuter.position.set(-0.3, 0, -0.02)
  wingL.add(wingLOuter)
  const wingLInner = new THREE.Mesh(wingGeo, wingMat)
  wingLInner.scale.set(0.24, 0.022, 0.13)
  wingLInner.position.set(-0.25, 0.01, -0.2)
  wingL.add(wingLInner)

  const wingR = new THREE.Group()
  wingR.position.set(0.16, 0.28, -0.14)
  wingR.rotation.y = 0.2
  body.add(wingR)
  const wingROuter = new THREE.Mesh(wingGeo, wingMat)
  wingROuter.scale.set(0.36, 0.028, 0.2)
  wingROuter.position.set(0.3, 0, -0.02)
  wingR.add(wingROuter)
  const wingRInner = new THREE.Mesh(wingGeo, wingMat)
  wingRInner.scale.set(0.24, 0.022, 0.13)
  wingRInner.position.set(0.25, 0.01, -0.2)
  wingR.add(wingRInner)

  // Etiqueta "Lumi"
  const { label, mat: labelMat } = makeLabel(textures.lumiLabel, 1.0, 0.375, 9)
  label.position.set(0, 0.97, 0.02)
  group.add(label)

  // Luz cálida que acompaña a Lumi
  const light = new THREE.PointLight(0xffc857, 5.5, 7, 2)
  light.position.set(0, -0.16, 0.25)
  group.add(light)

  let reaction = 0
  const react = () => {
    reaction = 0.85
  }

  const setMood = (mood: LumiMood) => {
    const wow = mood === 'wow'
    const cheer = mood === 'cheer'
    const calm = mood === 'calm'
    eyes.visible = !cheer && !calm
    closedEyes.visible = cheer || calm
    smile.visible = !wow
    mouthO.visible = wow
    eyes.scale.setScalar(wow ? 1.22 : 1)
    smile.scale.setScalar(cheer ? 1.22 : calm ? 0.95 : 1)
  }

  const animate: LumiRig['animate'] = (time, dt, opts) => {
    const { flying, active, cheer, reducedMotion } = opts
    const calm = reducedMotion
    const bobAmp = calm ? 0.015 : flying ? 0.025 : 0.065 + (active ? 0.025 : 0)
    const bob =
      Math.sin(time * (flying ? 5.0 : 2.1) + 0.4) * bobAmp +
      (cheer && !calm ? Math.abs(Math.sin(time * 4.4)) * 0.12 : 0)

    // Reacción al tocar a Lumi: giro alegre con salto
    let spin = 0
    let reactBounce = 0
    if (reaction > 0) {
      reaction = Math.max(0, reaction - dt)
      const k = 1 - reaction / 0.85
      spin = k * Math.PI * 2
      reactBounce = Math.sin(k * Math.PI) * 0.16
    }
    body.rotation.y = spin
    body.position.y = bob + reactBounce

    const targetLean = flying ? 0.2 : 0
    body.rotation.x += (targetLean - body.rotation.x) * Math.min(1, dt * 6)
    body.rotation.z = calm ? 0 : Math.sin(time * 1.6) * 0.035

    const wingSpeed = calm ? 0 : flying ? 26 : 17
    const wave = calm ? 0 : Math.sin(time * wingSpeed)
    const base = 0.4
    const amp = flying ? 0.5 : 0.32
    wingL.rotation.z = -(base + amp * wave)
    wingR.rotation.z = base + amp * wave

    sprout.rotation.z = calm ? 0 : Math.sin(time * 1.7) * 0.08
    sprout.rotation.x = calm ? 0 : Math.sin(time * 1.3 + 1) * 0.04

    bodyGlow.mat.opacity = 0.3 + 0.08 * Math.sin(time * 2.2) + (active ? 0.08 : 0)
    tailGlow.mat.opacity = 0.76 + 0.14 * Math.sin(time * 3.1 + 1)
    light.intensity = 5.5 + 1.3 * Math.sin(time * 2.4) + (active ? 1.8 : 0)
  }

  return {
    group,
    label,
    labelMat,
    light,
    glowMat: bodyGlow.mat,
    setMood,
    react,
    animate,
  }
}

/** Ficha "Tú": un pequeño sol sonriente que salta de piedra en piedra. */
export function createSunBuddy(textures: TextureSet): SunRig {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const coreMat = new THREE.MeshStandardMaterial({
    color: C.sun,
    emissive: 0xe8891e,
    emissiveIntensity: 0.32,
    roughness: 0.45,
    metalness: 0.02,
  })
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), coreMat)
  core.scale.set(1, 0.96, 0.96)
  body.add(core)

  const glow = glowSprite(textures.glow, C.sun, 1.65, 0.42)
  body.add(glow.sprite)

  const rays = new THREE.Group()
  body.add(rays)
  const rayGeo = new THREE.SphereGeometry(1, 12, 8)
  const rayMat = new THREE.MeshStandardMaterial({
    color: 0xffd96a,
    emissive: 0xe89322,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  })
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.2
    const ray = new THREE.Mesh(rayGeo, rayMat)
    ray.scale.set(0.085, 0.13, 0.06)
    ray.position.set(Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, -0.03)
    ray.rotation.z = angle - Math.PI / 2
    rays.add(ray)
  }

  const darkMat = new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.32, metalness: 0.04 })
  const basicDark = new THREE.MeshBasicMaterial({ color: C.ink, toneMapped: false })
  const basicWhite = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })

  const eyeGeo = new THREE.SphereGeometry(0.06, 16, 12)
  const glintGeo = new THREE.SphereGeometry(0.021, 10, 8)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat)
    eye.position.set(side * 0.12, 0.05, 0.295)
    body.add(eye)
    const glint = new THREE.Mesh(glintGeo, basicWhite)
    glint.position.set(side * 0.1, 0.07, 0.338)
    body.add(glint)

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff8a70,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    cheek.scale.set(1, 0.6, 0.28)
    cheek.position.set(side * 0.2, -0.05, 0.262)
    body.add(cheek)
  }

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 20, Math.PI), basicDark)
  smile.rotation.z = Math.PI
  smile.position.set(0, -0.03, 0.322)
  body.add(smile)

  const { label, mat: labelMat } = makeLabel(textures.childLabel, 0.84, 0.315, 8)
  label.position.set(0, 0.72, 0.02)
  group.add(label)

  let reaction = 0
  const react = () => {
    reaction = 0.8
  }

  const animate: SunRig['animate'] = (time, dt, opts) => {
    const { active, cheer, reducedMotion } = opts
    const calm = reducedMotion
    const bobAmp = calm ? 0.012 : active ? 0.07 : 0.04
    let reactBounce = 0
    let reactSpin = 0
    if (reaction > 0) {
      reaction = Math.max(0, reaction - dt)
      const k = 1 - reaction / 0.8
      reactBounce = Math.abs(Math.sin(k * Math.PI * 2)) * 0.14
      reactSpin = k * Math.PI * 2
    }
    body.position.y =
      Math.sin(time * (active ? 4.2 : 2.6)) * bobAmp +
      (cheer && !calm ? Math.abs(Math.sin(time * 4.6)) * 0.14 : 0) +
      reactBounce
    rays.rotation.z = (calm ? 0 : Math.sin(time * 0.85) * 0.16) + reactSpin
    const pulse = 1 + (calm ? 0 : Math.sin(time * 3.1) * (active ? 0.05 : 0.026))
    rays.scale.setScalar(pulse)
    glow.mat.opacity = 0.36 + 0.07 * Math.sin(time * 3.1) + (active ? 0.1 : 0)
  }

  return { group, label, labelMat, glowMat: glow.mat, react, animate }
}

/** Sombra suave (mancha oscura) bajo cada personaje. */
export function createBlobShadow(textures: TextureSet, size: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(1, 1)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshBasicMaterial({
    map: textures.shadow,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    toneMapped: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.scale.set(size, 1, size)
  mesh.renderOrder = 1
  return mesh
}
