import * as THREE from 'three'
import { COLORS } from './palette'
import { createTextureSet, type TextureSet } from './textures'
import { buildScenery, type Scenery } from './scenery'
import { createFx, type FxHandle } from './fx'

export interface GardenStageOptions {
  reducedMotion?: boolean
  onReady?: () => void
  onContextLost?: () => void
  cameraFov?: number
  exposure?: number
  /** Nivel de piedras iluminadas del sendero (decorativo en otros juegos). */
  lightPath?: number
}

export type GardenFrame = (dt: number, time: number) => void

export interface GardenStage {
  host: HTMLElement
  canvas: HTMLCanvasElement
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  textures: TextureSet
  scenery: Scenery
  fx: FxHandle
  time: number
  reducedMotion: boolean
  pixelRatio: number
  canRender: boolean
  setReducedMotion: (value: boolean) => void
  resize: () => void
  dispose: () => void
  flashShadows: (enabled: boolean) => void
}

/** Escenario base compartido por los juegos 3D: renderer, luces, jardín, FX y bucle. */
export function createGardenStage(
  host: HTMLElement,
  options: GardenStageOptions,
  frame: GardenFrame,
): GardenStage {
  const canvas = document.createElement('canvas')
  canvas.className = 't3d-canvas'
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', 'Jardín nocturno en 3D')
  host.appendChild(canvas)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = options.exposure ?? 1.22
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

  const camera = new THREE.PerspectiveCamera(options.cameraFov ?? 44, 1, 0.1, 330)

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

  const textures = createTextureSet(renderer.capabilities.getMaxAnisotropy())
  const scenery = buildScenery(scene, textures)
  if (options.lightPath !== undefined) scenery.setReached(options.lightPath, null)
  const fx = createFx(textures, pixelRatio)
  scene.add(fx.group)

  let disposed = false
  let readyNotified = false
  let time = 0
  let lastFrame = performance.now()
  let slowTime = 0

  const stage: GardenStage = {
    host,
    canvas,
    renderer,
    scene,
    camera,
    textures,
    scenery,
    fx,
    time: 0,
    reducedMotion: options.reducedMotion ?? false,
    pixelRatio,
    canRender: true,
    setReducedMotion: (value: boolean) => {
      stage.reducedMotion = value
    },
    resize: () => {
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
    },
    dispose: () => {
      if (disposed) return
      disposed = true
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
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
    },
    flashShadows: () => {
      // El mapa de sombras se actualiza solo cada fotograma; gancho por claridad.
    },
  }

  const onContextLost = (event: Event) => {
    event.preventDefault()
    stage.canRender = false
    options.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  const resizeObserver = new ResizeObserver(() => stage.resize())
  resizeObserver.observe(host)
  stage.resize()

  if (typeof document !== 'undefined' && 'fonts' in document) {
    document.fonts.ready
      .then(() => {
        if (!disposed) textures.refreshLabels()
      })
      .catch(() => undefined)
  }

  const loop = (nowMs: number) => {
    if (disposed) return
    const rawDt = Math.max(0.001, (nowMs - lastFrame) / 1000)
    const dt = Math.min(0.05, rawDt)
    lastFrame = nowMs
    time += dt
    stage.time = time

    // Calidad adaptativa: si el dispositivo va lento, baja la resolución de render
    if (!highQualityForced && pixelRatio > 1) {
      if (rawDt > 0.036) slowTime += rawDt
      else slowTime = Math.max(0, slowTime - rawDt * 0.6)
      if (slowTime > 2.2) {
        pixelRatio = pixelRatio > 1.6 ? 1.5 : 1
        stage.pixelRatio = pixelRatio
        slowTime = 0
        stage.resize()
      }
    }

    frame(dt, time)
    scenery.update(time, dt, stage.reducedMotion)
    fx.update(dt)
    renderer.render(scene, camera)

    if (!readyNotified) {
      readyNotified = true
      options.onReady?.()
    }
  }

  renderer.setAnimationLoop(loop)

  return stage
}
