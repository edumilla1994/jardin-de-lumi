import * as THREE from 'three'
import type { TextureSet } from './textures'

export interface BurstOptions {
  count?: number
  colors?: number[]
  speed?: number
  size?: number
  life?: number
  gravity?: number
  upBias?: number
  spread?: number
}

export interface RingOptions {
  color: number
  endScale: number
  startScale?: number
  duration?: number
  opacity?: number
  camera?: THREE.Camera
}

export interface FxHandle {
  group: THREE.Group
  burst: (position: THREE.Vector3, options?: BurstOptions) => void
  ring: (position: THREE.Vector3, options: RingOptions) => void
  update: (dt: number) => void
  setPixelRatio: (pixelRatio: number) => void
}

interface RingSlot {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  active: boolean
  time: number
  duration: number
  startScale: number
  endScale: number
  baseOpacity: number
}

const MAX_PARTICLES = 320
const MAX_RINGS = 6

/** Chispas y ondas expansivas reutilizables (sin geometrías nuevas por efecto). */
export function createFx(textures: TextureSet, initialPixelRatio = 1): FxHandle {
  const group = new THREE.Group()

  // --- Chispas (Points con tamaño y opacidad por partícula) ---
  const positions = new Float32Array(MAX_PARTICLES * 3)
  const colors = new Float32Array(MAX_PARTICLES * 3)
  const sizes = new Float32Array(MAX_PARTICLES)
  const alphas = new Float32Array(MAX_PARTICLES)
  const velocities = new Float32Array(MAX_PARTICLES * 3)
  const life = new Float32Array(MAX_PARTICLES)
  const maxLife = new Float32Array(MAX_PARTICLES)
  const gravities = new Float32Array(MAX_PARTICLES)

  const burstGeo = new THREE.BufferGeometry()
  burstGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  burstGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1))

  const burstMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uPixelRatio: { value: initialPixelRatio },
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (300.0 / max(-mv.z, 1.0));
        gl_Position = projectionMatrix * mv;
        vColor = aColor;
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float halo = smoothstep(1.0, 0.0, d);
        float core = smoothstep(0.28, 0.0, d);
        vec3 col = vColor * (halo * halo * 0.92 + core * 1.55);
        float alpha = (halo * halo * 0.62 + core * 0.55) * vAlpha;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  const burstPoints = new THREE.Points(burstGeo, burstMat)
  burstPoints.frustumCulled = false
  burstPoints.renderOrder = 7
  group.add(burstPoints)

  let cursor = 0
  let activeParticles = 0
  const tmpColor = new THREE.Color()

  const burst: FxHandle['burst'] = (position, options = {}) => {
    const count = options.count ?? 14
    const palette = options.colors ?? [0xffd966, 0x8fe3c0, 0xfff0b8]
    const speed = options.speed ?? 1.4
    const size = options.size ?? 0.27
    const particleLife = options.life ?? 0.85
    const gravity = options.gravity ?? 1.4
    const upBias = options.upBias ?? 0.55
    const spread = options.spread ?? 0.08

    for (let i = 0; i < count; i++) {
      const index = cursor
      cursor = (cursor + 1) % MAX_PARTICLES
      const p3 = index * 3
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const dx = Math.sin(phi) * Math.cos(theta)
      const dy = Math.cos(phi)
      const dz = Math.sin(phi) * Math.sin(theta)
      const v = speed * (0.35 + Math.random() * 0.65)
      positions[p3] = position.x + dx * spread
      positions[p3 + 1] = position.y + dy * spread
      positions[p3 + 2] = position.z + dz * spread
      velocities[p3] = dx * v
      velocities[p3 + 1] = dy * v + upBias + Math.random() * 0.3
      velocities[p3 + 2] = dz * v
      tmpColor.set(palette[Math.floor(Math.random() * palette.length)])
      colors[p3] = tmpColor.r
      colors[p3 + 1] = tmpColor.g
      colors[p3 + 2] = tmpColor.b
      sizes[index] = size * (0.6 + Math.random() * 0.65)
      alphas[index] = 1
      const l = particleLife * (0.7 + Math.random() * 0.5)
      life[index] = l
      maxLife[index] = l
      gravities[index] = gravity
    }
    activeParticles = Math.min(MAX_PARTICLES, activeParticles + count)
  }

  // --- Ondas expansivas ---
  const rings: RingSlot[] = []
  const ringGeo = new THREE.PlaneGeometry(1, 1)
  for (let i = 0; i < MAX_RINGS; i++) {
    const material = new THREE.MeshBasicMaterial({
      map: textures.ring,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
      side: THREE.DoubleSide,
    })
    const mesh = new THREE.Mesh(ringGeo, material)
    mesh.visible = false
    mesh.renderOrder = 6
    mesh.frustumCulled = false
    group.add(mesh)
    rings.push({
      mesh,
      active: false,
      time: 0,
      duration: 0.8,
      startScale: 0.5,
      endScale: 2,
      baseOpacity: 0.8,
    })
  }

  const ring: FxHandle['ring'] = (position, options) => {
    const slot = rings.find((entry) => !entry.active) ?? rings[0]
    slot.active = true
    slot.time = 0
    slot.duration = options.duration ?? 0.8
    slot.startScale = options.startScale ?? 0.5
    slot.endScale = options.endScale
    slot.baseOpacity = options.opacity ?? 0.8
    slot.mesh.position.copy(position)
    slot.mesh.material.color.set(options.color)
    slot.mesh.material.opacity = slot.baseOpacity
    if (options.camera) {
      slot.mesh.quaternion.copy(options.camera.quaternion)
    } else {
      slot.mesh.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
    }
    slot.mesh.scale.setScalar(slot.startScale)
    slot.mesh.visible = true
  }

  const update = (dt: number) => {
    // Partículas
    if (activeParticles > 0) {
      let alive = 0
      const drag = Math.max(0, 1 - 1.1 * dt)
      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (life[i] <= 0) continue
        life[i] -= dt
        const p3 = i * 3
        if (life[i] <= 0) {
          alphas[i] = 0
          continue
        }
        alive++
        velocities[p3] *= drag
        velocities[p3 + 1] = velocities[p3 + 1] * drag - gravities[i] * dt
        velocities[p3 + 2] *= drag
        positions[p3] += velocities[p3] * dt
        positions[p3 + 1] += velocities[p3 + 1] * dt
        positions[p3 + 2] += velocities[p3 + 2] * dt
        const ratio = life[i] / maxLife[i]
        alphas[i] = Math.min(1, ratio * 1.7) * Math.min(1, (1 - ratio) * 9 + 0.25)
      }
      activeParticles = alive
      burstGeo.attributes.position.needsUpdate = true
      burstGeo.attributes.aColor.needsUpdate = true
      burstGeo.attributes.aSize.needsUpdate = true
      burstGeo.attributes.aAlpha.needsUpdate = true
    }

    // Ondas
    for (const slot of rings) {
      if (!slot.active) continue
      slot.time += dt / slot.duration
      if (slot.time >= 1) {
        slot.active = false
        slot.mesh.visible = false
        continue
      }
      const t = slot.time
      const eased = 1 - Math.pow(1 - t, 3)
      const scale = slot.startScale + (slot.endScale - slot.startScale) * eased
      slot.mesh.scale.setScalar(scale)
      slot.mesh.material.opacity = slot.baseOpacity * (1 - t) * (1 - t * 0.3)
    }
  }

  return {
    group,
    burst,
    ring,
    update,
    setPixelRatio: (value: number) => {
      burstMat.uniforms.uPixelRatio.value = value
    },
  }
}
