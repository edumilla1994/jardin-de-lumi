import * as THREE from 'three'
import { COLORS, PALETTE_NUM as C } from './palette'
import type { TextureSet } from './textures'
import {
  STONE_POINTS,
  STONE_COUNT,
  POND,
  POND_LEVEL,
  pondDistance,
  terrainHeight,
  pathFrameAt,
  distanceToPath,
  distanceToStones,
  pointBesidePath,
  type PathFrame,
} from './path'
import { makeRng, randRange, pick } from './rng'

export interface Scenery {
  update: (time: number, dt: number, reducedMotion: boolean) => void
  setReached: (maxReached: number, poppedIndex?: number | null) => void
  setPixelRatio: (pixelRatio: number) => void
  interactive: {
    pond: THREE.Object3D
    mushrooms: THREE.Object3D[]
    ground: THREE.Object3D
  }
  rippleAt: (worldPoint: THREE.Vector3) => void
  bounceMushroom: (object: THREE.Object3D) => void
}

interface StoneVisual {
  group: THREE.Group
  baseMat: THREE.MeshStandardMaterial
  rimMat: THREE.MeshStandardMaterial
  decalMat: THREE.MeshBasicMaterial
  glowMat: THREE.SpriteMaterial
  glowSprite: THREE.Sprite
  wantedLit: boolean
  litAmount: number
  litTextureShown: boolean
  pop: number
}

const MOON_POSITION = new THREE.Vector3(-9.2, 7.7, -77)
const SKY_CENTER = new THREE.Vector3(0, 0, -14)

function createSky(): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(150, 32, 20)
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(COLORS.skyTop) },
      uMid: { value: new THREE.Color(COLORS.skyMid) },
      uHorizon: { value: new THREE.Color(COLORS.skyHorizon) },
      uWarm: { value: new THREE.Color(COLORS.skyWarm) },
      uMoonDir: { value: MOON_POSITION.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uWarm;
      uniform vec3 uMoonDir;
      varying vec3 vDir;

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.01, 0.18, h));
        col = mix(col, uTop, smoothstep(0.12, 0.6, h));

        // Resplandor cálido muy fino pegado al horizonte (atardecer que se va)
        float band = pow(1.0 - h, 14.0);
        col += uWarm * (0.035 * band);

        // Halo suave alrededor de la luna
        float moonGlow = pow(max(dot(normalize(dir), uMoonDir), 0.0), 34.0);
        col += uWarm * (0.16 * moonGlow * smoothstep(0.0, 0.1, dir.y));

        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        col += (n - 0.5) / 255.0;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.copy(SKY_CENTER)
  mesh.renderOrder = -10
  mesh.frustumCulled = false
  return mesh
}

interface StarField {
  material: THREE.ShaderMaterial
  points: THREE.Points
}

function createStars(rng: () => number): StarField {
  const count = 340
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  const sizes = new Float32Array(count)
  const palette = ['#fff3d6', '#ffe3a8', '#cfe9ff', '#fff8e8'].map((hex) => new THREE.Color(hex))
  const color = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const azimuth = rng() * Math.PI * 2
    const elevation = Math.asin(randRange(rng, 0.03, 1))
    const radius = 128
    const cosE = Math.cos(elevation)
    positions[i * 3] = SKY_CENTER.x + cosE * Math.sin(azimuth) * radius
    positions[i * 3 + 1] = SKY_CENTER.y + Math.sin(elevation) * radius
    positions[i * 3 + 2] = SKY_CENTER.z - cosE * Math.cos(azimuth) * radius

    color.copy(palette[i % palette.length]).multiplyScalar(randRange(rng, 0.62, 1.05))
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
    phases[i] = rng() * Math.PI * 2
    sizes[i] = randRange(rng, 1.6, 4.1)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute vec3 aColor;
      attribute float aPhase;
      attribute float aSize;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.72 + 0.28 * sin(uTime * (0.6 + aPhase * 0.3) + aPhase * 7.0);
        gl_PointSize = aSize * uPixelRatio * (0.85 + 0.25 * tw);
        vColor = aColor;
        vTwinkle = tw;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(1.0, 0.0, d);
        float alpha = pow(core, 1.8) * vTwinkle;
        gl_FragColor = vec4(vColor * (0.85 + 0.55 * alpha), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = -9
  return { material, points }
}

function createMoon(scene: THREE.Scene, textures: TextureSet): { flareMat: THREE.SpriteMaterial } {
  const moonMat = new THREE.MeshBasicMaterial({
    map: textures.moon,
    fog: false,
    toneMapped: false,
  })
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.2, 40, 28), moonMat)
  moon.position.copy(MOON_POSITION)
  moon.rotation.y = -0.6
  scene.add(moon)

  const halo = (size: number, opacity: number, color: number) => {
    const mat = new THREE.SpriteMaterial({
      map: textures.glow,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const sprite = new THREE.Sprite(mat)
    sprite.position.copy(MOON_POSITION)
    sprite.scale.set(size, size, 1)
    sprite.renderOrder = -8
    scene.add(sprite)
  }
  halo(42, 0.36, 0xffd08a)
  halo(16, 0.42, 0xffecc0)

  // Destello en cruz de la luna
  const flareMat = new THREE.SpriteMaterial({
    map: textures.flare,
    color: 0xfff1cc,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const flare = new THREE.Sprite(flareMat)
  flare.position.copy(MOON_POSITION)
  flare.scale.set(20, 20, 1)
  flare.material.rotation = 0.2
  flare.renderOrder = -7
  scene.add(flare)

  // Colinas lejanas en silueta
  const hills: Array<[number, number, number, number, number, number, string]> = [
    [-34, -8, -64, 30, 10, 14, '#103a35'],
    [22, -7, -74, 36, 11, 16, '#113d37'],
    [-4, -9, -88, 48, 12, 17, '#0e332f'],
    [54, -7, -66, 26, 8.5, 13, '#123f38'],
    [-62, -6, -60, 26, 8.5, 13, '#123f38'],
  ]
  for (const [x, y, z, sx, sy, sz, color] of hills) {
    const material = new THREE.MeshBasicMaterial({ color, fog: true })
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), material)
    hill.position.set(x, y, z)
    hill.scale.set(sx, sy, sz)
    scene.add(hill)
  }
  return { flareMat }
}

interface CloudHandle {
  material: THREE.ShaderMaterial
  points: THREE.Points
}

interface CloudOptions {
  count: number
  size: number
  drift: number
  twinkle: number
  colorFor: (rng: () => number) => number
  positionFor: (rng: () => number, index: number) => THREE.Vector3
}

function createGlowCloud(rng: () => number, options: CloudOptions): CloudHandle {
  const { count } = options
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  const speeds = new Float32Array(count)
  const sizes = new Float32Array(count)
  const color = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const p = options.positionFor(rng, i)
    positions[i * 3] = p.x
    positions[i * 3 + 1] = p.y
    positions[i * 3 + 2] = p.z
    color.set(options.colorFor(rng)).multiplyScalar(randRange(rng, 0.8, 1.1))
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
    phases[i] = rng() * Math.PI * 2
    speeds[i] = randRange(rng, 0.45, 1.05)
    sizes[i] = randRange(rng, 0.62, 1.08)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: options.size },
      uDrift: { value: options.drift },
      uTwinkle: { value: options.twinkle },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uSize;
      uniform float uDrift;
      uniform float uTwinkle;
      attribute vec3 aColor;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aSize;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * aSpeed;
        p.x += sin(t + aPhase) * 0.55 * uDrift;
        p.y += sin(t * 0.83 + aPhase * 1.7) * 0.32 * uDrift;
        p.z += cos(t * 0.71 + aPhase * 0.6) * 0.45 * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float pulse = mix(1.0, 0.62 + 0.38 * sin(uTime * (1.05 + aSpeed * 0.5) + aPhase * 2.3), uTwinkle);
        gl_PointSize = clamp(
          aSize * uSize * uPixelRatio * (120.0 / max(-mv.z, 2.2)) * (0.78 + 0.32 * pulse),
          1.0,
          90.0 * uPixelRatio
        );
        gl_Position = projectionMatrix * mv;
        vColor = aColor;
        vAlpha = pulse;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        float halo = smoothstep(1.0, 0.0, d);
        float core = smoothstep(0.3, 0.0, d);
        vec3 col = vColor * (halo * halo * 0.85 + core * 1.5);
        float alpha = (halo * halo * 0.6 + core * 0.55) * vAlpha;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 4
  return { material, points }
}

function createTerrain(): THREE.Mesh {
  const size = 112
  const segments = 120
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, 0, -16)
  const position = geometry.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(position.count * 3)

  const grassDark = new THREE.Color(COLORS.grassDark)
  const grass = new THREE.Color(COLORS.grass)
  const grassLight = new THREE.Color(COLORS.grassLight)
  const bank = new THREE.Color('#25423d')
  const tmp = new THREE.Color()

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const height = terrainHeight(x, z)
    position.setY(i, height)

    const n =
      0.5 +
      0.5 *
        Math.sin(x * 0.41 + Math.sin(z * 0.27) * 1.6) *
          Math.cos(z * 0.36 - x * 0.11)
    const hn = Math.min(1, Math.max(0, (height - 0.1) / 3.0))
    tmp.copy(grassDark).lerp(grass, 0.32 + 0.48 * n).lerp(grassLight, 0.14 + 0.3 * hn)

    const pd = pondDistance(x, z)
    if (pd < 1.18) {
      const k = 1 - Math.min(1, Math.max(0, (pd - 0.9) / 0.28))
      tmp.lerp(bank, k * 0.55)
    }

    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 0,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.matrixAutoUpdate = false
  mesh.receiveShadow = true
  return mesh
}

function createTrail(textures: TextureSet): THREE.Group {
  const group = new THREE.Group()
  const steps = 118
  const positions = new Float32Array((steps + 1) * 2 * 3)
  const uvs = new Float32Array((steps + 1) * 2 * 2)
  const indices: number[] = []
  const frame: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  const p = new THREE.Vector3()

  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    pathFrameAt(t, frame)
    const halfWidth = 0.95 + 0.12 * Math.sin(t * 21)
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const side = sideIndex === 0 ? -1 : 1
      p.copy(frame.point).addScaledVector(frame.right, halfWidth * side)
      p.y = terrainHeight(p.x, p.z) + 0.05
      const vi = (i * 2 + sideIndex) * 3
      positions[vi] = p.x
      positions[vi + 1] = p.y
      positions[vi + 2] = p.z
      const ui = (i * 2 + sideIndex) * 2
      uvs[ui] = sideIndex
      uvs[ui + 1] = t
    }
    if (i < steps) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, b, c, b, d, c)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    color: COLORS.trail,
    emissive: new THREE.Color('#1b4438'),
    emissiveIntensity: 0.45,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const ribbon = new THREE.Mesh(geometry, material)
  ribbon.receiveShadow = true
  group.add(ribbon)

  // Gotitas de luz menta a los costados del sendero
  const dotPositions: number[] = []
  const frame2: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  for (let i = 0; i < 64; i++) {
    const t = (i + 0.5) / 64
    pathFrameAt(t, frame2)
    const side = i % 2 === 0 ? -1 : 1
    const editor = 1.08 + 0.1 * Math.sin(i * 2.3)
    p.copy(frame2.point).addScaledVector(frame2.right, editor * side)
    dotPositions.push(p.x, terrainHeight(p.x, p.z) + 0.1, p.z)
  }
  const dotGeo = new THREE.BufferGeometry()
  dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3))
  const dotMat = new THREE.PointsMaterial({
    map: textures.glow,
    color: C.mint,
    size: 0.32,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  })
  const dots = new THREE.Points(dotGeo, dotMat)
  dots.frustumCulled = false
  group.add(dots)

  return group
}

function createStones(scene: THREE.Scene, textures: TextureSet): StoneVisual[] {
  const stones: StoneVisual[] = []
  const baseGeo = new THREE.CylinderGeometry(0.63, 0.73, 0.16, 36)
  baseGeo.translate(0, 0.06, 0)
  const rimGeo = new THREE.TorusGeometry(0.565, 0.052, 12, 48)
  rimGeo.rotateX(Math.PI / 2)
  rimGeo.translate(0, 0.142, 0)
  const decalGeo = new THREE.CircleGeometry(0.525, 48)
  decalGeo.rotateX(-Math.PI / 2)
  decalGeo.translate(0, 0.146, 0)

  for (let i = 0; i < STONE_COUNT; i++) {
    const group = new THREE.Group()
    group.position.copy(STONE_POINTS[i])
    group.scale.setScalar(i === 0 ? 1.08 : 1)

    const baseMat = new THREE.MeshStandardMaterial({
      color: C.stoneBase,
      roughness: 0.78,
      metalness: 0.03,
      emissive: new THREE.Color(C.stoneLit),
      emissiveIntensity: 0,
    })
    const rimMat = new THREE.MeshStandardMaterial({
      color: C.stoneRim,
      roughness: 0.55,
      metalness: 0.05,
      emissive: new THREE.Color(C.stoneRimLit),
      emissiveIntensity: 0,
    })
    const decalMat = new THREE.MeshBasicMaterial({
      map: textures.stoneUnlit[i],
      toneMapped: false,
    })
    const glowMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color: C.sun,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const glowSprite = new THREE.Sprite(glowMat)
    glowSprite.position.set(0, 0.22, 0)
    glowSprite.scale.set(2.1, 2.1, 1)

    const base = new THREE.Mesh(baseGeo, baseMat)
    const rim = new THREE.Mesh(rimGeo, rimMat)
    const decal = new THREE.Mesh(decalGeo, decalMat)
    base.castShadow = true
    base.receiveShadow = true
    rim.castShadow = true
    rim.receiveShadow = true

    group.add(base, rim, decal, glowSprite)
    scene.add(group)

    stones.push({
      group,
      baseMat,
      rimMat,
      decalMat,
      glowMat,
      glowSprite,
      wantedLit: false,
      litAmount: 0,
      litTextureShown: false,
      pop: 0,
    })
  }
  return stones
}

interface FlagHandle {
  group: THREE.Group
  flagMesh: THREE.Mesh
  glowMat: THREE.SpriteMaterial
  baseRotationY: number
}

function createFlag(scene: THREE.Scene, textures: TextureSet): FlagHandle {
  const endFrame = pathFrameAt(1)
  const x = endFrame.point.x + endFrame.right.x * 1.18 - endFrame.tangent.x * 0.15
  const z = endFrame.point.z + endFrame.right.z * 1.18 - endFrame.tangent.z * 0.15
  const group = new THREE.Group()
  group.position.set(x, terrainHeight(x, z), z)
  const baseRotationY = Math.atan2(-endFrame.right.z, endFrame.right.x)
  group.rotation.y = baseRotationY

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.06, 2.5, 8),
    new THREE.MeshStandardMaterial({
      color: 0x1e5c4c,
      emissive: 0x0f3a2f,
      emissiveIntensity: 0.3,
      roughness: 0.6,
    }),
  )
  pole.position.y = 1.25
  pole.castShadow = true
  group.add(pole)

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 12),
    new THREE.MeshStandardMaterial({
      color: C.sun,
      emissive: C.sun,
      emissiveIntensity: 0.6,
      roughness: 0.35,
    }),
  )
  knob.position.y = 2.53
  group.add(knob)

  const flagShape = new THREE.Shape()
  flagShape.moveTo(0, 0)
  flagShape.lineTo(0.98, 0.1)
  flagShape.lineTo(0.8, 0.3)
  flagShape.lineTo(1.02, 0.52)
  flagShape.lineTo(0, 0.64)
  flagShape.closePath()
  const flagGeo = new THREE.ShapeGeometry(flagShape, 8)
  const flagMat = new THREE.MeshStandardMaterial({
    color: C.coral,
    emissive: C.coral,
    emissiveIntensity: 0.22,
    roughness: 0.7,
    side: THREE.DoubleSide,
  })
  const flagMesh = new THREE.Mesh(flagGeo, flagMat)
  flagMesh.position.set(0.04, 1.8, 0)
  flagMesh.castShadow = true
  group.add(flagMesh)

  const glowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: C.sun,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const beacon = new THREE.Sprite(glowMat)
  beacon.position.set(0.35, 2.15, 0)
  beacon.scale.set(3.6, 3.6, 1)
  group.add(beacon)

  const light = new THREE.PointLight(0xffc857, 7, 9, 2)
  light.position.set(0.1, 2.2, 0.4)
  group.add(light)

  scene.add(group)
  return { group, flagMesh, glowMat, baseRotationY }
}

interface LeafSway {
  tilt: THREE.Group
  phase: number
  amp: number
}

function createLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.42, 0.14, 0.5, 0.72, 0, 1)
  shape.bezierCurveTo(-0.5, 0.72, -0.42, 0.14, 0, 0)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: false,
    curveSegments: 6,
    steps: 1,
  })
  geometry.translate(0, 0, -0.025)
  geometry.computeVertexNormals()
  return geometry
}

function createLeafClusters(
  scene: THREE.Scene,
  rng: () => number,
): LeafSway[] {
  const sway: LeafSway[] = []
  const leafGeo = createLeafGeometry()
  const materials = [COLORS.leafDeep, COLORS.leaf, COLORS.leafLight, COLORS.leafBright].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.07,
        roughness: 0.82,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
  )

  const clusters: Array<{ t: number; offset: number; side: 1 | -1; scale: number }> = [
    { t: 0.025, offset: 3.8, side: -1, scale: 1.35 },
    { t: 0.1, offset: 5.2, side: 1, scale: 1.2 },
    { t: 0.22, offset: 3.9, side: -1, scale: 1.05 },
    { t: 0.35, offset: 4.4, side: 1, scale: 1.0 },
    { t: 0.48, offset: 3.5, side: -1, scale: 1.15 },
    { t: 0.6, offset: 4.1, side: 1, scale: 1.0 },
    { t: 0.72, offset: 3.7, side: -1, scale: 1.1 },
    { t: 0.82, offset: 3.9, side: 1, scale: 0.98 },
    { t: 0.9, offset: 3.4, side: -1, scale: 1.15 },
    { t: 0.965, offset: 2.9, side: 1, scale: 1.05 },
    { t: 0.52, offset: 5.6, side: 1, scale: 1.25 },
  ]

  for (const cluster of clusters) {
    const base = pointBesidePath(cluster.t, cluster.offset, cluster.side)
    if (pondDistance(base.x, base.z) < 1.15 || distanceToStones(base.x, base.z) < 1.3) continue
    const root = new THREE.Group()
    root.position.set(base.x, terrainHeight(base.x, base.z) - 0.03, base.z)
    const count = 4 + Math.floor(rng() * 3)
    const baseYaw = rng() * Math.PI * 2
    for (let i = 0; i < count; i++) {
      const pivot = new THREE.Group()
      pivot.rotation.y = baseYaw + (i / count) * Math.PI * 2 + randRange(rng, -0.28, 0.28)
      const tilt = new THREE.Group()
      tilt.rotation.x = -(0.55 + rng() * 0.5)
      const leaf = new THREE.Mesh(leafGeo, pick(rng, materials))
      const length = cluster.scale * randRange(rng, 0.9, 1.35)
      leaf.scale.set(cluster.scale * randRange(rng, 0.62, 0.82), length, cluster.scale)
      leaf.position.y = 0.02
      leaf.castShadow = true
      tilt.add(leaf)
      pivot.add(tilt)
      root.add(pivot)
      sway.push({ tilt, phase: rng() * Math.PI * 2, amp: randRange(rng, 0.018, 0.032) })
    }
    scene.add(root)
  }
  return sway
}

interface MushroomVisual {
  group: THREE.Group
  capMesh: THREE.Mesh
  baseY: number
  baseScale: number
  bounce: number
}

function createMushrooms(
  scene: THREE.Scene,
  rng: () => number,
): { visuals: MushroomVisual[]; caps: THREE.Mesh[] } {
  const visuals: MushroomVisual[] = []
  const caps: THREE.Mesh[] = []
  const stemGeo = new THREE.CylinderGeometry(0.13, 0.2, 0.58, 10)
  stemGeo.translate(0, 0.29, 0)
  const capGeo = new THREE.SphereGeometry(0.44, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)
  capGeo.scale(1, 0.74, 1)
  capGeo.translate(0, 0.5, 0)
  const spotGeo = new THREE.SphereGeometry(1, 8, 6)

  const stemMat = new THREE.MeshStandardMaterial({
    color: COLORS.mushroomStem,
    emissive: new THREE.Color(COLORS.mushroomStem),
    emissiveIntensity: 0.08,
    roughness: 0.85,
  })
  const spotMat = new THREE.MeshStandardMaterial({
    color: COLORS.cream,
    emissive: new THREE.Color(COLORS.cream),
    emissiveIntensity: 0.15,
    roughness: 0.8,
  })
  const capMats = [COLORS.mushroomCoral, COLORS.mushroomSun, COLORS.mushroomLavender].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.13,
        roughness: 0.62,
      }),
  )
  const capOrder = [0, 1, 0, 2, 1, 0, 1, 0, 2, 0]

  const placements: Array<{ x: number; z: number; scale: number }> = []
  // Un par de hongos grandes cerca del inicio para enmarcar la primera vista
  const heroA = pointBesidePath(0.02, 2.1, -1)
  placements.push({ x: heroA.x, z: heroA.z, scale: 1.55 })
  const heroB = pointBesidePath(0.05, 1.9, 1)
  placements.push({ x: heroB.x, z: heroB.z, scale: 1.15 })

  let attempts = 0
  while (placements.length < 11 && attempts < 80) {
    attempts++
    const t = randRange(rng, 0.08, 0.96)
    const side: 1 | -1 = rng() < 0.5 ? 1 : -1
    const offset = randRange(rng, 1.55, 3.5)
    const p = pointBesidePath(t, offset, side)
    if (pondDistance(p.x, p.z) < 1.15) continue
    if (distanceToStones(p.x, p.z) < 1.28) continue
    if (placements.some((m) => Math.hypot(m.x - p.x, m.z - p.z) < 1.4)) continue
    placements.push({ x: p.x, z: p.z, scale: randRange(rng, 0.72, 1.35) })
  }

  const spotDirs: Array<[number, number, number]> = [
    [0.45, 0.45, 0.085],
    [0.85, 2.2, 0.062],
    [0.7, 4.0, 0.07],
  ]

  placements.forEach((placement, index) => {
    const group = new THREE.Group()
    const baseY = terrainHeight(placement.x, placement.z) - 0.02
    group.position.set(placement.x, baseY, placement.z)
    group.rotation.y = rng() * Math.PI * 2
    group.scale.setScalar(placement.scale)

    const stemMesh = new THREE.Mesh(stemGeo, stemMat)
    stemMesh.castShadow = true
    group.add(stemMesh)
    const capMesh = new THREE.Mesh(capGeo, capMats[capOrder[index % capOrder.length]])
    capMesh.castShadow = true
    group.add(capMesh)

    for (const [theta, phi, size] of spotDirs) {
      const spot = new THREE.Mesh(spotGeo, spotMat)
      const sx = 0.44 * Math.sin(theta) * Math.cos(phi)
      const sy = 0.5 + 0.44 * 0.74 * Math.cos(theta)
      const sz = 0.44 * Math.sin(theta) * Math.sin(phi)
      spot.position.set(sx, sy + 0.005, sz)
      spot.scale.set(size, size * 0.42, size)
      group.add(spot)
    }
    scene.add(group)
    visuals.push({
      group,
      capMesh,
      baseY,
      baseScale: placement.scale,
      bounce: 0,
    })
    caps.push(capMesh)
  })
  return { visuals, caps }
}

interface FlowerHandle {
  head: THREE.Mesh
  glowMat: THREE.SpriteMaterial
  baseY: number
  phase: number
}

function createFlowers(
  scene: THREE.Scene,
  textures: TextureSet,
  rng: () => number,
): FlowerHandle[] {
  const handles: FlowerHandle[] = []
  const flowerSpots: Array<{ x: number; z: number }> = []
  const stemGeo = new THREE.CylinderGeometry(0.022, 0.034, 0.42, 5)
  stemGeo.translate(0, 0.21, 0)
  const headGeo = new THREE.OctahedronGeometry(0.13, 0)
  const stemMat = new THREE.MeshStandardMaterial({
    color: COLORS.stem,
    emissive: new THREE.Color(COLORS.stem),
    emissiveIntensity: 0.12,
    roughness: 0.75,
  })
  const headColors = [C.mint, C.lavender, C.coral, C.sunPale, C.mint]
  const headMats = headColors.map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.85,
        roughness: 0.4,
      }),
  )

  let attempts = 0
  let created = 0
  while (created < 17 && attempts < 150) {
    attempts++
    const t = randRange(rng, 0.04, 0.97)
    const side: 1 | -1 = rng() < 0.5 ? 1 : -1
    const offset = randRange(rng, 1.35, 3.35)
    const p = pointBesidePath(t, offset, side)
    if (pondDistance(p.x, p.z) < 1.12) continue
    if (distanceToStones(p.x, p.z) < 1.18) continue
    if (flowerSpots.some((spot) => Math.hypot(spot.x - p.x, spot.z - p.z) < 1.3)) continue
    flowerSpots.push(p)

    const group = new THREE.Group()
    group.position.set(p.x, terrainHeight(p.x, p.z), p.z)
    group.scale.setScalar(randRange(rng, 0.85, 1.3))
    group.add(new THREE.Mesh(stemGeo, stemMat))

    const mat = headMats[created % headMats.length]
    const head = new THREE.Mesh(headGeo, mat)
    head.scale.set(1, 1.35, 1)
    head.position.y = 0.5
    group.add(head)

    const color = headColors[created % headColors.length]
    const glowMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const glow = new THREE.Sprite(glowMat)
    glow.position.y = 0.5
    glow.scale.set(0.95, 0.95, 1)
    group.add(glow)

    scene.add(group)
    handles.push({ head, glowMat, baseY: 0.5, phase: rng() * Math.PI * 2 })
    created++
  }
  return handles
}

function createGrass(scene: THREE.Scene, rng: () => number): void {
  const count = 900
  const geometry = new THREE.ConeGeometry(0.065, 0.52, 3, 1)
  geometry.translate(0, 0.26, 0)
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false

  const palette = ['#1f6f58', '#2a7f64', '#358a63', '#1a5f4e', '#3d9775', '#4fae86'].map(
    (hex) => new THREE.Color(hex),
  )
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const frame: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }

  let placed = 0
  let guard = 0
  while (placed < count && guard < count * 12) {
    guard++
    let x: number
    let z: number
    if (placed % 3 !== 0) {
      const t = rng()
      pathFrameAt(t, frame)
      const side = rng() < 0.5 ? -1 : 1
      let offset = randRange(rng, 1.18, 4.8)
      if (rng() < 0.2) offset *= 1.7
      x = frame.point.x + frame.right.x * offset * side + randRange(rng, -0.45, 0.45)
      z = frame.point.z + frame.right.z * offset * side + randRange(rng, -0.45, 0.45)
    } else {
      x = randRange(rng, -27, 27)
      z = randRange(rng, -48, 15)
    }
    if (pondDistance(x, z) < 1.1) continue
    if (distanceToStones(x, z) < 1.12) continue
    if (distanceToPath(x, z) < 1.0) continue

    const s = randRange(rng, 0.66, 1.14)
    dummy.position.set(x, terrainHeight(x, z) - 0.03, z)
    dummy.rotation.set(randRange(rng, -0.16, 0.16), rng() * Math.PI * 2, randRange(rng, -0.14, 0.14))
    dummy.scale.set(s * randRange(rng, 0.75, 1.1), s * randRange(rng, 0.85, 1.42), s * randRange(rng, 0.75, 1.1))
    dummy.updateMatrix()
    mesh.setMatrixAt(placed, dummy.matrix)
    color.copy(palette[Math.floor(rng() * palette.length)]).multiplyScalar(randRange(rng, 0.82, 1.08))
    mesh.setColorAt(placed, color)
    placed++
  }
  mesh.count = placed
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)
}

function createBushes(scene: THREE.Scene, rng: () => number): void {
  const count = 56
  const geometry = new THREE.IcosahedronGeometry(1, 1)
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  const palette = ['#1f5a4b', '#286856', '#317860', '#1a4d42', '#3b9073'].map(
    (hex) => new THREE.Color(hex),
  )
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()

  let placed = 0
  let guard = 0
  while (placed < count && guard < count * 20) {
    guard++
    const x = randRange(rng, -32, 32)
    const z = randRange(rng, -50, 16)
    if (pondDistance(x, z) < 1.28) continue
    if (distanceToPath(x, z) < 3.5) continue
    const s = randRange(rng, 0.45, 1.55)
    dummy.position.set(x, terrainHeight(x, z) + s * 0.32, z)
    dummy.rotation.set(randRange(rng, -0.12, 0.12), rng() * Math.PI * 2, randRange(rng, -0.1, 0.1))
    dummy.scale.set(s * randRange(rng, 0.9, 1.35), s * randRange(rng, 0.62, 0.9), s * randRange(rng, 0.9, 1.35))
    dummy.updateMatrix()
    mesh.setMatrixAt(placed, dummy.matrix)
    color.copy(palette[Math.floor(rng() * palette.length)]).multiplyScalar(randRange(rng, 0.82, 1.06))
    mesh.setColorAt(placed, color)
    placed++
  }
  mesh.count = placed
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)
}

function createRocks(scene: THREE.Scene, rng: () => number): void {
  const maxCount = 28
  const geometry = new THREE.DodecahedronGeometry(1, 0)
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: true,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, maxCount)
  mesh.frustumCulled = false
  const palette = ['#41635b', '#365750', '#4c6f64', '#3a5d55'].map((hex) => new THREE.Color(hex))
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const frame: PathFrame = {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }

  const placements: Array<{ x: number; z: number; s: number }> = []
  // Rocas junto al borde del estanque
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.4
    const edge = randRange(rng, 1.01, 1.12)
    placements.push({
      x: POND.x + Math.cos(angle) * POND.rx * edge,
      z: POND.z + Math.sin(angle) * POND.rz * edge,
      s: randRange(rng, 0.2, 0.42),
    })
  }
  let guard = 0
  while (placements.length < maxCount && guard < 120) {
    guard++
    const t = rng()
    pathFrameAt(t, frame)
    const side = rng() < 0.5 ? -1 : 1
    const offset = randRange(rng, 1.5, 4.0)
    const x = frame.point.x + frame.right.x * offset * side
    const z = frame.point.z + frame.right.z * offset * side
    if (pondDistance(x, z) < 1.05) continue
    if (distanceToStones(x, z) < 1.2) continue
    placements.push({ x, z, s: randRange(rng, 0.22, 0.5) })
  }

  placements.slice(0, maxCount).forEach((placement, index) => {
    const s = placement.s
    dummy.position.set(placement.x, terrainHeight(placement.x, placement.z) + s * 0.24, placement.z)
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
    dummy.scale.set(s * randRange(rng, 0.9, 1.25), s * randRange(rng, 0.55, 0.8), s * randRange(rng, 0.9, 1.25))
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
    color.copy(palette[Math.floor(rng() * palette.length)]).multiplyScalar(randRange(rng, 0.85, 1.05))
    mesh.setColorAt(index, color)
  })
  mesh.count = Math.min(placements.length, maxCount)
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)
}

function createReeds(scene: THREE.Scene, rng: () => number): void {
  const count = 22
  const geometry = new THREE.CylinderGeometry(0.026, 0.042, 1, 5, 1)
  geometry.translate(0, 0.5, 0)
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    flatShading: true,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  const palette = ['#2f6b52', '#3f7a56', '#2a614d'].map((hex) => new THREE.Color(hex))
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.35
    const edge = randRange(rng, 1.02, 1.14)
    const x = POND.x + Math.cos(angle) * POND.rx * edge
    const z = POND.z + Math.sin(angle) * POND.rz * edge
    const height = randRange(rng, 0.8, 1.55)
    dummy.position.set(x, terrainHeight(x, z) - 0.03, z)
    dummy.rotation.set(randRange(rng, -0.14, 0.14), rng() * Math.PI, randRange(rng, -0.14, 0.14))
    dummy.scale.set(randRange(rng, 0.85, 1.2), height, randRange(rng, 0.85, 1.2))
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    color.copy(palette[Math.floor(rng() * palette.length)]).multiplyScalar(randRange(rng, 0.85, 1.05))
    mesh.setColorAt(i, color)
  }
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)
}

interface PondHandle {
  material: THREE.ShaderMaterial
  water: THREE.Mesh
  triggerRipple: (worldPoint: THREE.Vector3) => void
  update: (time: number, dt: number, reducedMotion: boolean) => void
}

const RIPPLE_SLOTS = 5

function createPond(scene: THREE.Scene, textures: TextureSet, rng: () => number): PondHandle {
  const geo = new THREE.CircleGeometry(1, 56)
  geo.rotateX(-Math.PI / 2)
  const rippleSlots = Array.from(
    { length: RIPPLE_SLOTS },
    () => new THREE.Vector4(0.5, 0.5, -100, 0),
  )
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(COLORS.pondDeep) },
      uLight: { value: new THREE.Color(COLORS.pondLight) },
      uSpark: { value: new THREE.Color(COLORS.pondSpark) },
      uRipples: { value: rippleSlots },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uLight;
      uniform vec3 uSpark;
      uniform vec4 uRipples[5];
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        vec3 col = mix(uLight, uDeep, smoothstep(0.05, 0.95, r));
        float ripple = sin(r * 24.0 - uTime * 1.15 + sin(atan(p.y, p.x) * 3.0) * 1.2) * 0.5 + 0.5;
        float glint = smoothstep(0.78, 1.0, ripple);
        col += uSpark * glint * (0.15 * (1.0 - r * 0.6));
        float streak = smoothstep(0.22, 0.0, abs(p.x + p.y * 0.35)) * smoothstep(0.55, 0.05, abs(p.y + 0.18));
        col += uSpark * streak * 0.11 * (0.65 + 0.35 * sin(uTime * 1.7));

        // Ondas circulares al tocar el estanque
        for (int i = 0; i < 5; i++) {
          vec4 rp = uRipples[i];
          float age = uTime - rp.z;
          if (age > 0.0 && age < 2.8 && rp.w > 0.0) {
            vec2 d = (p - rp.xy) * vec2(1.35, 1.0);
            float dist = length(d);
            float radius = age * 0.14;
            float band = smoothstep(0.045, 0.0, abs(dist - radius));
            float fade = 1.0 - age / 2.8;
            col += uSpark * band * fade * 0.95 * rp.w;
            col += uSpark * smoothstep(0.02, 0.0, dist) * fade * fade * 0.25 * rp.w;
          }
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const water = new THREE.Mesh(geo, material)
  water.position.set(POND.x, POND_LEVEL + 0.035, POND.z)
  water.scale.set(POND.rx * 0.97, 1, POND.rz * 0.97)
  scene.add(water)

  // Nenúfares
  const padGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.03, 16)
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e6b52,
    emissive: new THREE.Color(0x1e6b52),
    emissiveIntensity: 0.12,
    roughness: 0.75,
  })
  const budMats = [C.lavender, C.cream, C.coral].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.7,
        roughness: 0.5,
      }),
  )
  const budGeo = new THREE.OctahedronGeometry(0.12, 0)
  const pads: Array<[number, number, number, number]> = [
    [-0.32, 0.2, 1.0, 0],
    [0.26, -0.24, 0.82, 1],
    [0.34, 0.3, 0.7, 2],
    [-0.18, -0.36, 0.9, -1],
    [-0.5, -0.08, 0.62, 1],
  ]
  for (const [u, v, scale, bud] of pads) {
    const pad = new THREE.Mesh(padGeo, padMat)
    const x = POND.x + u * POND.rx
    const z = POND.z + v * POND.rz
    pad.position.set(x, POND_LEVEL + 0.07, z)
    pad.scale.set(scale, 1, scale * 0.92)
    pad.rotation.y = rng() * Math.PI
    scene.add(pad)
    if (bud >= 0) {
      const budMesh = new THREE.Mesh(budGeo, budMats[bud % budMats.length])
      budMesh.position.set(x + 0.05, POND_LEVEL + 0.2, z + 0.03)
      budMesh.scale.set(0.9, 1.3, 0.9)
      scene.add(budMesh)
      const glowMat = new THREE.SpriteMaterial({
        map: textures.glow,
        color: budMats[bud % budMats.length].color.getHex(),
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      })
      const glow = new THREE.Sprite(glowMat)
      glow.position.copy(budMesh.position)
      glow.scale.set(0.9, 0.9, 1)
      scene.add(glow)
    }
  }

  // Farolitos de loto flotando en el agua
  interface Lotus {
    group: THREE.Group
    baseY: number
    phase: number
    glowMat: THREE.SpriteMaterial
  }
  const lotuses: Lotus[] = []
  const lotusPetalGeo = new THREE.SphereGeometry(1, 12, 8)
  const lotusCenterGeo = new THREE.SphereGeometry(0.075, 12, 10)
  const lotusMats = [C.cream, C.lavender, C.coral].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.62,
        roughness: 0.5,
      }),
  )
  const lotusCenterMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false })
  const lotusDefs: Array<[number, number, number]> = [
    [0.04, 0.2, 0],
    [0.4, -0.08, 1],
    [-0.28, -0.2, 2],
  ]
  for (const [u, v, matIndex] of lotusDefs) {
    const group = new THREE.Group()
    const baseY = POND_LEVEL + 0.1
    group.position.set(POND.x + u * POND.rx, baseY, POND.z + v * POND.rz)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      const petal = new THREE.Mesh(lotusPetalGeo, lotusMats[matIndex])
      petal.scale.set(0.15, 0.05, 0.085)
      petal.position.set(Math.cos(angle) * 0.13, 0.025, Math.sin(angle) * 0.13)
      petal.rotation.y = -angle
      group.add(petal)
    }
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + 0.3
      const petal = new THREE.Mesh(lotusPetalGeo, lotusMats[matIndex])
      petal.scale.set(0.085, 0.06, 0.05)
      petal.position.set(Math.cos(angle) * 0.065, 0.08, Math.sin(angle) * 0.065)
      petal.rotation.y = -angle
      group.add(petal)
    }
    const center = new THREE.Mesh(lotusCenterGeo, lotusCenterMat)
    center.position.y = 0.1
    group.add(center)
    const glowMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color: 0xffd98a,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const glow = new THREE.Sprite(glowMat)
    glow.position.y = 0.13
    glow.scale.set(1.0, 1.0, 1)
    group.add(glow)
    scene.add(group)
    lotuses.push({ group, baseY, phase: rng() * Math.PI * 2, glowMat })
  }

  let clock = 0
  let nextRipple = 0

  const triggerRipple = (worldPoint: THREE.Vector3) => {
    const u = ((worldPoint.x - POND.x) / (POND.rx * 0.97)) * 0.5 + 0.5
    const v = ((worldPoint.z - POND.z) / (POND.rz * 0.97)) * 0.5 + 0.5
    const cu = Math.min(0.92, Math.max(0.08, u)) - 0.5
    const cv = Math.min(0.92, Math.max(0.08, v)) - 0.5
    const slot = rippleSlots[nextRipple % RIPPLE_SLOTS]
    slot.set(cu, cv, clock, 1)
    nextRipple++
  }

  const update = (time: number, _dt: number, reducedMotion: boolean) => {
    clock = time
    material.uniforms.uTime.value = time
    const t = reducedMotion ? 0 : time
    for (const lotus of lotuses) {
      lotus.group.position.y = lotus.baseY + Math.sin(t * 1.3 + lotus.phase) * 0.022
      lotus.group.rotation.y = t * 0.18 + lotus.phase
      lotus.glowMat.opacity = 0.4 + 0.12 * Math.sin(t * 2.1 + lotus.phase)
    }
  }

  return { material, water, triggerRipple, update }
}

interface AuroraHandle {
  update: (time: number) => void
}

function createAurora(scene: THREE.Scene): AuroraHandle {
  const materials: THREE.ShaderMaterial[] = []
  const addRibbon = (
    width: number,
    height: number,
    position: [number, number, number],
    rotationY: number,
    colors: [string, string, string],
    strength: number,
  ) => {
    const geometry = new THREE.PlaneGeometry(width, height, 48, 6)
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(colors[0]) },
        uColorB: { value: new THREE.Color(colors[1]) },
        uColorC: { value: new THREE.Color(colors[2]) },
        uStrength: { value: strength },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(position.x * 0.11 + uTime * 0.32) * 1.15;
          p.z += sin(position.x * 0.07 + uTime * 0.22 + position.y * 0.25) * 1.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float curtain = 0.5 + 0.5 * sin(vUv.x * 46.0 + sin(uTime * 0.5 + vUv.x * 7.0) * 2.4 + uTime * 0.35);
          float rays = mix(0.35, 1.0, curtain * curtain);
          float vertical = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 1.5);
          vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 0.6, vUv.x));
          col = mix(col, uColorC, vUv.y);
          float alpha = edge * vertical * rays * uStrength;
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
    materials.push(material)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(position[0], position[1], position[2])
    mesh.rotation.y = rotationY
    mesh.renderOrder = -6
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  addRibbon(95, 18, [2, 12.6, -97], 0, ['#34d399', '#22d3ee', '#a78bfa'], 0.6)
  addRibbon(70, 13, [-22, 11, -91], 0.22, ['#22d3ee', '#60a5fa', '#c084fc'], 0.36)
  return {
    update: (time: number) => {
      for (const material of materials) material.uniforms.uTime.value = time
    },
  }
}

function createShootingStars(
  scene: THREE.Scene,
  textures: TextureSet,
): { update: (time: number) => void } {
  const geometry = new THREE.PlaneGeometry(6.5, 0.5)
  const defs: Array<{
    start: [number, number, number]
    end: [number, number, number]
    period: number
    offset: number
  }> = [
    { start: [26, 17.5, -92], end: [-16, 12.8, -92], period: 9.5, offset: 2.4 },
    { start: [-30, 16, -95], end: [10, 12.4, -95], period: 13, offset: 8 },
  ]
  const items = defs.map((def) => {
    const material = new THREE.MeshBasicMaterial({
      map: textures.glow,
      color: 0xfff4d6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const mesh = new THREE.Mesh(geometry, material)
    const start = new THREE.Vector3(def.start[0], def.start[1], def.start[2])
    const end = new THREE.Vector3(def.end[0], def.end[1], def.end[2])
    mesh.rotation.z = Math.atan2(end.y - start.y, end.x - start.x)
    mesh.visible = false
    mesh.renderOrder = -5
    mesh.frustumCulled = false
    scene.add(mesh)
    return { mesh, material, start, end, period: def.period, offset: def.offset }
  })
  return {
    update: (time: number) => {
      for (const star of items) {
        const cycle = (time + star.offset) % star.period
        if (cycle < 0.85) {
          const k = cycle / 0.85
          star.mesh.visible = true
          star.mesh.position.lerpVectors(star.start, star.end, k)
          star.material.opacity = Math.sin(Math.PI * k) * 0.95
        } else {
          star.mesh.visible = false
        }
      }
    },
  }
}

interface TreeHandle {
  update: (time: number) => void
}

function createHillTree(
  scene: THREE.Scene,
  textures: TextureSet,
  rng: () => number,
): TreeHandle {
  const end = pathFrameAt(1)
  const x = end.point.x + end.right.x * 2.35 + end.tangent.x * 1.05
  const z = end.point.z + end.right.z * 2.35 + end.tangent.z * 1.05
  const group = new THREE.Group()
  group.position.set(x, terrainHeight(x, z) - 0.06, z)
  group.scale.setScalar(0.9)

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x1d4038,
    roughness: 0.92,
    emissive: new THREE.Color(0x0c2621),
    emissiveIntensity: 0.25,
  })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.56, 3.3, 9), trunkMat)
  trunk.position.y = 1.65
  trunk.castShadow = true
  group.add(trunk)

  const branches: Array<[number, number, number, number]> = [
    [0.55, 0.3, 2.5, 1.5],
    [-0.6, 2.2, 2.7, 1.4],
    [0.3, -1.4, 3.0, 1.2],
  ]
  for (const [tilt, yaw, y, length] of branches) {
    const pivot = new THREE.Group()
    pivot.position.y = y
    pivot.rotation.z = tilt
    pivot.rotation.y = yaw
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, length, 7), trunkMat)
    branch.position.y = length / 2
    branch.castShadow = true
    pivot.add(branch)
    group.add(pivot)
  }

  const blobGeo = new THREE.IcosahedronGeometry(1, 1)
  const blobMats = [0x16493f, 0x1d5a4a, 0x266b56, 0x1a5145].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.1,
        roughness: 1,
        flatShading: true,
      }),
  )
  const blobs: Array<[number, number, number, number]> = [
    [0, 4.3, 0, 1.85],
    [-1.4, 3.7, 0.25, 1.18],
    [1.32, 3.85, -0.2, 1.22],
    [0.36, 5.4, 0.1, 1.15],
    [-0.55, 5.0, -0.45, 1.05],
  ]
  for (const [bx, by, bz, radius] of blobs) {
    const blob = new THREE.Mesh(blobGeo, blobMats[Math.floor(rng() * blobMats.length)])
    blob.position.set(bx, by, bz)
    blob.scale.set(radius, radius * 0.86, radius)
    blob.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
    blob.castShadow = true
    group.add(blob)
  }

  // Flores-luciérnaga colgando de la copa
  const glowMats: THREE.SpriteMaterial[] = []
  const blossomGeo = new THREE.SphereGeometry(0.105, 12, 10)
  const blossomPalette = [C.sun, C.mint, C.coral, C.lavender, C.sunPale]
  for (let i = 0; i < 14; i++) {
    const blob = blobs[i % blobs.length]
    const theta = rng() * Math.PI * 2
    const v = rng() * 1.3 - 0.35
    const h = Math.sqrt(Math.max(0.05, 1 - v * v))
    const radius = blob[3] * 0.86
    const px = blob[0] + Math.cos(theta) * h * radius
    const py = blob[1] + v * radius * 0.86
    const pz = blob[2] + Math.sin(theta) * h * radius
    const color = blossomPalette[i % blossomPalette.length]
    const blossom = new THREE.Mesh(
      blossomGeo,
      new THREE.MeshBasicMaterial({ color, toneMapped: false }),
    )
    blossom.position.set(px, py, pz)
    group.add(blossom)
    const glowMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const glow = new THREE.Sprite(glowMat)
    glow.position.set(px, py, pz)
    glow.scale.set(0.95, 0.95, 1)
    group.add(glow)
    glowMats.push(glowMat)
  }

  scene.add(group)
  return {
    update: (time: number) => {
      for (let i = 0; i < glowMats.length; i++) {
        glowMats[i].opacity = 0.42 + 0.16 * Math.sin(time * 1.7 + i * 1.3)
      }
    },
  }
}

function createStoneLanterns(
  scene: THREE.Scene,
  textures: TextureSet,
  rng: () => number,
): { update: (time: number) => void } {
  const defs: Array<[number, 1 | -1]> = [
    [0.15, 1],
    [0.33, -1],
    [0.52, 1],
    [0.7, -1],
    [0.88, 1],
  ]
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x22453c,
    roughness: 0.85,
    emissive: new THREE.Color(0x0e2a24),
    emissiveIntensity: 0.3,
  })
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0, toneMapped: false })
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x1a3a33,
    roughness: 0.8,
    flatShading: true,
  })
  const postGeo = new THREE.CylinderGeometry(0.06, 0.085, 1.25, 7)
  postGeo.translate(0, 0.625, 0)
  const bulbGeo = new THREE.SphereGeometry(0.17, 16, 12)
  const capGeo = new THREE.ConeGeometry(0.25, 0.16, 6)
  const groundGeo = new THREE.CircleGeometry(1.15, 24)
  groundGeo.rotateX(-Math.PI / 2)
  const glows: Array<{ halo: THREE.SpriteMaterial; ground: THREE.MeshBasicMaterial; phase: number }> = []

  for (const [t, side] of defs) {
    const p = pointBesidePath(t, 1.55, side)
    if (pondDistance(p.x, p.z) < 1.2 || distanceToStones(p.x, p.z) < 1.35) continue
    const group = new THREE.Group()
    group.position.set(p.x, terrainHeight(p.x, p.z), p.z)
    const post = new THREE.Mesh(postGeo, woodMat)
    post.castShadow = true
    group.add(post)
    const bulb = new THREE.Mesh(bulbGeo, bulbMat)
    bulb.position.y = 1.28
    group.add(bulb)
    const cap = new THREE.Mesh(capGeo, capMat)
    cap.position.y = 1.47
    cap.castShadow = true
    group.add(cap)

    const haloMat = new THREE.SpriteMaterial({
      map: textures.glow,
      color: 0xffc857,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const halo = new THREE.Sprite(haloMat)
    halo.position.y = 1.3
    halo.scale.set(1.8, 1.8, 1)
    group.add(halo)

    const groundMat = new THREE.MeshBasicMaterial({
      map: textures.glow,
      color: 0xffc857,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.position.y = 0.06
    ground.renderOrder = 1
    group.add(ground)

    scene.add(group)
    glows.push({ halo: haloMat, ground: groundMat, phase: rng() * Math.PI * 2 })
  }
  return {
    update: (time: number) => {
      for (const glow of glows) {
        glow.halo.opacity = 0.44 + 0.09 * Math.sin(time * 1.8 + glow.phase)
        glow.ground.opacity = 0.17 + 0.05 * Math.sin(time * 1.4 + glow.phase)
      }
    },
  }
}

interface PetalHandle {
  update: (time: number, dt: number, reducedMotion: boolean) => void
}

function createPetals(
  scene: THREE.Scene,
  textures: TextureSet,
  rng: () => number,
): PetalHandle {
  const count = 72
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const baseX = new Float32Array(count)
  const baseZ = new Float32Array(count)
  const groundY = new Float32Array(count)
  const speeds = new Float32Array(count)
  const phases = new Float32Array(count)
  const palette = ['#ffc6d9', '#fff1c9', '#d7c4ff', '#bff0df', '#ffd9c2'].map(
    (hex) => new THREE.Color(hex),
  )
  const color = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const t = rng()
    const frame = pathFrameAt(t)
    const side = rng() < 0.5 ? -1 : 1
    const offset = randRange(rng, 0.6, 7.5)
    const x = frame.point.x + frame.right.x * offset * side
    const z = frame.point.z + frame.right.z * offset * side
    const gy = terrainHeight(x, z)
    baseX[i] = x
    baseZ[i] = z
    groundY[i] = gy
    speeds[i] = randRange(rng, 0.45, 0.95)
    phases[i] = rng() * Math.PI * 2
    positions[i * 3] = x
    positions[i * 3 + 1] = gy + randRange(rng, 0.8, 7.5)
    positions[i * 3 + 2] = z
    color.copy(palette[i % palette.length]).multiplyScalar(randRange(rng, 0.82, 1.05))
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    map: textures.petal,
    size: 0.36,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.92,
    alphaTest: 0.03,
    depthWrite: false,
    vertexColors: true,
    toneMapped: false,
    fog: false,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = 5
  scene.add(points)

  return {
    update: (time: number, dt: number, reducedMotion: boolean) => {
      if (reducedMotion) return
      for (let i = 0; i < count; i++) {
        const p3 = i * 3
        let y = positions[p3 + 1] - speeds[i] * dt
        if (y < groundY[i] + 0.12) {
          y = groundY[i] + 4.4 + (i % 5) * 0.7
        }
        positions[p3] = baseX[i] + Math.sin(time * 0.55 + phases[i]) * 0.55
        positions[p3 + 1] = y
        positions[p3 + 2] = baseZ[i] + Math.cos(time * 0.42 + phases[i] * 1.3) * 0.45
      }
      ;(geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
    },
  }
}

export function buildScenery(scene: THREE.Scene, textures: TextureSet): Scenery {
  const rng = makeRng(20261228)

  // Cielo, estrellas, luna, aurora, estrellas fugaces y montañas lejanas
  scene.add(createSky())
  const stars = createStars(rng)
  scene.add(stars.points)
  const moon = createMoon(scene, textures)
  const aurora = createAurora(scene)
  const shootingStars = createShootingStars(scene, textures)

  // Terreno y sendero
  const terrain = createTerrain()
  scene.add(terrain)
  scene.add(createTrail(textures))

  // Piedras del sendero y bandera de la colina
  const stones = createStones(scene, textures)
  const flag = createFlag(scene, textures)
  const hillTree = createHillTree(scene, textures, rng)
  const lanterns = createStoneLanterns(scene, textures, rng)

  // Vegetación
  const leafSway = createLeafClusters(scene, rng)
  const mushroomField = createMushrooms(scene, rng)
  const flowers = createFlowers(scene, textures, rng)
  createGrass(scene, rng)
  createBushes(scene, rng)
  createRocks(scene, rng)
  createReeds(scene, rng)
  const pond = createPond(scene, textures, rng)
  const petals = createPetals(scene, textures, rng)

  // Luciérnagas: la mayoría danzan cerca del sendero; algunas sobre el estanque
  const fireflies = createGlowCloud(rng, {
    count: 100,
    size: 1.0,
    drift: 1.0,
    twinkle: 1.0,
    colorFor: (r) => {
      const roll = r()
      if (roll < 0.68) return 0xffd966
      if (roll < 0.88) return 0x8fe3c0
      return 0xffb19a
    },
    positionFor: (r) => {
      if (r() < 0.28) {
        const angle = r() * Math.PI * 2
        const rad = randRange(r, 0.3, 1.35)
        const x = POND.x + Math.cos(angle) * POND.rx * rad
        const z = POND.z + Math.sin(angle) * POND.rz * rad
        return new THREE.Vector3(x, POND_LEVEL + randRange(r, 0.35, 1.9), z)
      }
      const t = randRange(r, 0.02, 0.98)
      const frame = pathFrameAt(t)
      const side = r() < 0.5 ? -1 : 1
      const offset = randRange(r, 1.15, 6.4)
      const x = frame.point.x + frame.right.x * offset * side + randRange(r, -0.6, 0.6)
      const z = frame.point.z + frame.right.z * offset * side + randRange(r, -0.6, 0.6)
      return new THREE.Vector3(x, terrainHeight(x, z) + randRange(r, 0.55, 3.1), z)
    },
  })
  scene.add(fireflies.points)

  // Polvillo de luz flotante (más pequeño y lento)
  const dust = createGlowCloud(rng, {
    count: 68,
    size: 0.8,
    drift: 0.55,
    twinkle: 0.35,
    colorFor: (r) => {
      const roll = r()
      if (roll < 0.5) return 0xfff0c2
      if (roll < 0.8) return 0x8fe3c0
      return 0xd9c6ff
    },
    positionFor: (r) => {
      const t = r()
      const frame = pathFrameAt(t)
      const side = r() < 0.5 ? -1 : 1
      const offset = randRange(r, 0.7, 3.8)
      const x = frame.point.x + frame.right.x * offset * side
      const z = frame.point.z + frame.right.z * offset * side
      return new THREE.Vector3(x, terrainHeight(x, z) + randRange(r, 0.35, 2.6), z)
    },
  })
  scene.add(dust.points)

  const setReached = (maxReached: number, poppedIndex?: number | null) => {
    stones.forEach((stone, index) => {
      const shouldBeLit = index <= maxReached
      if (shouldBeLit !== stone.wantedLit) {
        stone.wantedLit = shouldBeLit
        if (shouldBeLit && poppedIndex === index) stone.pop = 1
      }
    })
  }

  const setPixelRatio = (pixelRatio: number) => {
    stars.material.uniforms.uPixelRatio.value = pixelRatio
    fireflies.material.uniforms.uPixelRatio.value = pixelRatio
    dust.material.uniforms.uPixelRatio.value = pixelRatio
  }

  const stoneBaseColor = new THREE.Color(C.stoneBase)
  const stoneLitColor = new THREE.Color(C.stoneLit)
  const stoneRimColor = new THREE.Color(C.stoneRim)
  const stoneRimLitColor = new THREE.Color(C.stoneRimLit)

  const update = (time: number, dt: number, reducedMotion: boolean) => {
    const t = reducedMotion ? 0 : time

    stars.material.uniforms.uTime.value = t
    fireflies.material.uniforms.uTime.value = t
    dust.material.uniforms.uTime.value = t
    pond.update(t, dt, reducedMotion)
    aurora.update(t)
    shootingStars.update(t)
    hillTree.update(t)
    lanterns.update(t)
    petals.update(time, dt, reducedMotion)
    moon.flareMat.rotation = 0.2 + Math.sin(t * 0.17) * 0.12
    moon.flareMat.opacity = 0.26 + 0.06 * Math.sin(t * 1.3)

    // Hongos que rebotan al tocarlos
    for (const mushroom of mushroomField.visuals) {
      if (mushroom.bounce > 0) {
        mushroom.bounce = Math.max(0, mushroom.bounce - dt * 2.6)
        const k = Math.sin((1 - mushroom.bounce) * Math.PI)
        mushroom.group.position.y = mushroom.baseY + k * 0.16
        const squash = 1 + k * 0.08
        mushroom.group.scale.set(
          mushroom.baseScale * (1 - k * 0.04),
          mushroom.baseScale * squash,
          mushroom.baseScale * (1 - k * 0.04),
        )
        mushroom.group.rotation.z = Math.sin((1 - mushroom.bounce) * Math.PI * 2) * 0.08 * mushroom.bounce
      } else if (mushroom.group.position.y !== mushroom.baseY) {
        mushroom.group.position.y = mushroom.baseY
        mushroom.group.scale.setScalar(mushroom.baseScale)
        mushroom.group.rotation.z = 0
      }
    }

    // Piedras: luz, textura y pequeño salto al encenderse
    for (let i = 0; i < stones.length; i++) {
      const stone = stones[i]
      const target = stone.wantedLit ? 1 : 0
      const speed = stone.litAmount < target ? 5.5 : 3.2
      stone.litAmount += (target - stone.litAmount) * (1 - Math.exp(-dt * speed))
      const amount = stone.litAmount

      stone.baseMat.color.copy(stoneBaseColor).lerp(stoneLitColor, amount * 0.95)
      stone.baseMat.emissiveIntensity = 0.35 * amount
      stone.rimMat.color.copy(stoneRimColor).lerp(stoneRimLitColor, amount)
      stone.rimMat.emissiveIntensity = 0.2 * amount

      const wantTexture = amount > 0.5
      if (wantTexture !== stone.litTextureShown) {
        stone.litTextureShown = wantTexture
        stone.decalMat.map = wantTexture ? textures.stoneLit[i] : textures.stoneUnlit[i]
        stone.decalMat.needsUpdate = true
      }

      stone.glowMat.opacity = amount * (0.4 + 0.08 * Math.sin(t * 2.1 + i * 0.9))
      const baseScale = (i === 0 ? 1.08 : 1) * (1 + Math.sin((1 - stone.pop) * Math.PI) * 0.09 * stone.pop)
      stone.pop = Math.max(0, stone.pop - dt * 2.2)
      stone.group.scale.setScalar(baseScale)
    }

    // Bandera de la colina ondeando suavecito
    flag.flagMesh.rotation.y = Math.sin(t * 2.2) * 0.14
    flag.flagMesh.rotation.z = Math.sin(t * 1.8) * 0.05
    flag.flagMesh.scale.x = 1 + Math.sin(t * 2.9) * 0.055
    flag.glowMat.opacity = 0.28 + 0.08 * Math.sin(t * 1.5)

    // Hojas que se mecen
    for (const leaf of leafSway) {
      leaf.tilt.rotation.z = Math.sin(t * 0.62 + leaf.phase) * leaf.amp
    }

    // Flores luminosas
    for (const flower of flowers) {
      flower.head.position.y = flower.baseY + Math.sin(t * 1.6 + flower.phase) * 0.015
      flower.head.rotation.y = Math.sin(t * 0.8 + flower.phase) * 0.28
      flower.glowMat.opacity = 0.34 + 0.14 * Math.sin(t * 2.0 + flower.phase * 2.1)
    }
  }

  const rippleAt = (worldPoint: THREE.Vector3) => {
    pond.triggerRipple(worldPoint)
  }

  const bounceMushroom = (object: THREE.Object3D) => {
    const found = mushroomField.visuals.find((mushroom) => mushroom.capMesh === object)
    if (found) found.bounce = 1
  }

  return {
    update,
    setReached,
    setPixelRatio,
    interactive: {
      pond: pond.water,
      mushrooms: mushroomField.caps,
      ground: terrain,
    },
    rippleAt,
    bounceMushroom,
  }
}
