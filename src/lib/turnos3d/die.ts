import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { TextureSet } from '../jardin3d/textures'
import { PALETTE_NUM as C } from '../jardin3d/palette'

export type DieWho = 'child' | 'lumi'

export interface DieScreenInfo {
  x: number
  y: number
  radius: number
  visible: boolean
  ready: boolean
}

export interface DieHandle {
  group: THREE.Group
  setAccent: (who: DieWho) => void
  setVisibleTarget: (visible: boolean) => void
  setInteractable: (value: boolean) => void
  press: () => void
  startRoll: (value: number, who: DieWho, reducedMotion: boolean) => void
  isRolling: () => boolean
  update: (args: {
    time: number
    dt: number
    camera: THREE.Camera
    anchor: THREE.Vector3
    reducedMotion: boolean
    hint: boolean
  }) => void
  getScreenInfo: (camera: THREE.Camera, rect: DOMRect) => DieScreenInfo
}

interface FaceDef {
  value: number
  normal: [number, number, number]
  u: [number, number, number]
  v: [number, number, number]
  rot: [number, number, number]
  pips: Array<[number, number]>
}

const SIZE = 0.68
const HALF = SIZE / 2
const PIP_OFFSET = 0.14

const FACES: FaceDef[] = [
  {
    value: 1,
    normal: [0, 1, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
    rot: [-Math.PI / 2, 0, 0],
    pips: [[0, 0]],
  },
  {
    value: 2,
    normal: [0, 0, 1],
    u: [1, 0, 0],
    v: [0, 1, 0],
    rot: [0, 0, 0],
    pips: [
      [-PIP_OFFSET, -PIP_OFFSET],
      [PIP_OFFSET, PIP_OFFSET],
    ],
  },
  {
    value: 3,
    normal: [1, 0, 0],
    u: [0, 0, -1],
    v: [0, 1, 0],
    rot: [0, Math.PI / 2, 0],
    pips: [
      [-PIP_OFFSET, -PIP_OFFSET],
      [0, 0],
      [PIP_OFFSET, PIP_OFFSET],
    ],
  },
  {
    value: 4,
    normal: [-1, 0, 0],
    u: [0, 0, 1],
    v: [0, 1, 0],
    rot: [0, -Math.PI / 2, 0],
    pips: [
      [-PIP_OFFSET, -PIP_OFFSET],
      [-PIP_OFFSET, PIP_OFFSET],
      [PIP_OFFSET, -PIP_OFFSET],
      [PIP_OFFSET, PIP_OFFSET],
    ],
  },
  {
    value: 5,
    normal: [0, 0, -1],
    u: [-1, 0, 0],
    v: [0, 1, 0],
    rot: [0, Math.PI, 0],
    pips: [
      [-PIP_OFFSET, -PIP_OFFSET],
      [-PIP_OFFSET, PIP_OFFSET],
      [0, 0],
      [PIP_OFFSET, -PIP_OFFSET],
      [PIP_OFFSET, PIP_OFFSET],
    ],
  },
  {
    value: 6,
    normal: [0, -1, 0],
    u: [1, 0, 0],
    v: [0, 0, -1],
    rot: [Math.PI / 2, 0, 0],
    pips: [
      [-PIP_OFFSET, -PIP_OFFSET],
      [-PIP_OFFSET, 0],
      [-PIP_OFFSET, PIP_OFFSET],
      [PIP_OFFSET, -PIP_OFFSET],
      [PIP_OFFSET, 0],
      [PIP_OFFSET, PIP_OFFSET],
    ],
  },
]

const FACE_BY_VALUE = new Map(FACES.map((face) => [face.value, face]))

const _normal = new THREE.Vector3()
const _toCamera = new THREE.Vector3()
const _worldPos = new THREE.Vector3()
const _ndc = new THREE.Vector3()
const _spinQuat = new THREE.Quaternion()
const _targetQuat = new THREE.Quaternion()
const _tiltQuat = new THREE.Quaternion()
const _tiltEuler = new THREE.Euler()
const _rollAxis = new THREE.Vector3()

/** Dado de 6 caras con pips, flotando frente a la cámara. */
export function createDie(textures: TextureSet): DieHandle {
  const group = new THREE.Group()
  group.visible = false
  const cube = new THREE.Group()
  group.add(cube)

  const bodyGeometry = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 6, 0.095)
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xf8e9d0,
    roughness: 0.5,
    metalness: 0.02,
    emissive: new THREE.Color(0xffdfae),
    emissiveIntensity: 0.06,
  })
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
  cube.add(body)

  const pipGeometry = new THREE.SphereGeometry(0.052, 20, 14)
  const pipMaterial = new THREE.MeshBasicMaterial({ color: 0x1d4a43, toneMapped: false })

  for (const face of FACES) {
    for (const [u, v] of face.pips) {
      const pip = new THREE.Mesh(pipGeometry, pipMaterial)
      pip.position.set(
        face.normal[0] * (HALF - 0.004) + face.u[0] * u + face.v[0] * v,
        face.normal[1] * (HALF - 0.004) + face.u[1] * u + face.v[1] * v,
        face.normal[2] * (HALF - 0.004) + face.u[2] * u + face.v[2] * v,
      )
      pip.rotation.set(face.rot[0], face.rot[1], face.rot[2])
      pip.scale.set(1, 1, 0.42)
      cube.add(pip)
    }
  }

  const glowMat = new THREE.SpriteMaterial({
    map: textures.glow,
    color: C.sun,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  })
  const glow = new THREE.Sprite(glowMat)
  glow.scale.set(1.18, 1.18, 1)
  glow.renderOrder = 3
  group.add(glow)

  const labelMat = new THREE.SpriteMaterial({
    map: textures.dieHint,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    fog: false,
  })
  const label = new THREE.Sprite(labelMat)
  label.scale.set(1.06, 0.331, 1)
  label.position.set(0, 0.59, 0)
  label.renderOrder = 12
  group.add(label)
  label.visible = false

  const dieLight = new THREE.PointLight(0xffe2a8, 0.9, 2.6, 2)
  dieLight.position.set(0.15, 0.25, 0.7)
  group.add(dieLight)

  let accent: DieWho = 'child'
  let visibleTarget = false
  let visibility = 0
  let interactable = false

  let mode: 'idle' | 'rolling' = 'idle'
  let displayValue = 3
  let spinAngle = 0.3
  let rollValue = 1
  let rollT = 0
  let rollDur = 0.95
  let landed = false
  let landingPulse = 0
  let pressT = 0
  const settledQuat = new THREE.Quaternion()
  const landedFrom = new THREE.Quaternion()

  const faceQuaternion = (
    value: number,
    diePosition: THREE.Vector3,
    camera: THREE.Camera,
    spin: number,
    out: THREE.Quaternion,
  ) => {
    const face = FACE_BY_VALUE.get(value) ?? FACES[0]
    _normal.set(face.normal[0], face.normal[1], face.normal[2]).normalize()
    _toCamera.copy(camera.position).sub(diePosition).normalize()
    out.setFromUnitVectors(_normal, _toCamera)
    _spinQuat.setFromAxisAngle(_toCamera, spin)
    out.premultiply(_spinQuat)
  }

  const setAccent = (who: DieWho) => {
    accent = who
  }

  const setVisibleTarget = (visible: boolean) => {
    visibleTarget = visible
    if (!visible) interactable = false
  }

  const setInteractable = (value: boolean) => {
    interactable = value
  }

  const press = () => {
    if (mode !== 'idle') return
    pressT = 1
  }

  const startRoll = (value: number, who: DieWho, reducedMotion: boolean) => {
    if (mode === 'rolling') return
    mode = 'rolling'
    rollValue = value
    accent = who
    rollT = 0
    rollDur = reducedMotion ? 0.42 : 0.94
    landed = false
    landingPulse = 0
    const sign = Math.random() > 0.5 ? 1 : -1
    _rollAxis.set(0.35 * sign, 0.55, 0.75 * sign).normalize()
    spinAngle = Math.random() * Math.PI * 2
  }

  const update: DieHandle['update'] = ({ time, dt, camera, anchor, reducedMotion, hint }) => {
    visibility += ((visibleTarget ? 1 : 0) - visibility) * (1 - Math.exp(-dt * 9))
    const shown = visibility > 0.02
    group.visible = shown

    // Posición: ancla suavizada + flotación / salto del dado
    const follow = 1 - Math.exp(-dt * 9)
    group.position.lerp(anchor, follow)

    let hop = 0
    if (mode === 'rolling') {
      rollT = Math.min(1, rollT + dt / rollDur)
      const landAt = 0.7
      if (rollT < landAt) {
        const k = rollT / landAt
        hop = Math.sin(Math.PI * k) * (reducedMotion ? 0.18 : 0.78)
        if (!reducedMotion) {
          _spinQuat.setFromAxisAngle(_rollAxis, dt * 14 * (0.6 + 0.4 * Math.sin(Math.PI * k)))
          cube.quaternion.premultiply(_spinQuat)
        } else {
          faceQuaternion(rollValue, group.position, camera, spinAngle, _targetQuat)
          cube.quaternion.slerp(_targetQuat, 1 - Math.exp(-dt * 14))
        }
      } else {
        if (!landed) {
          landed = true
          landedFrom.copy(cube.quaternion)
          landingPulse = 1
        }
        const k = (rollT - landAt) / (1 - landAt)
        hop = reducedMotion ? 0 : Math.sin(Math.PI * k) * 0.07
        faceQuaternion(rollValue, group.position, camera, spinAngle, _targetQuat)
        if (reducedMotion) {
          cube.quaternion.slerp(_targetQuat, 1 - Math.exp(-dt * 16))
        } else {
          _spinQuat.copy(landedFrom).slerp(_targetQuat, k * k * (3 - 2 * k))
          cube.quaternion.copy(_spinQuat)
        }
      }
      if (rollT >= 1) {
        mode = 'idle'
        displayValue = rollValue
        faceQuaternion(displayValue, group.position, camera, spinAngle, _targetQuat)
        cube.quaternion.copy(_targetQuat)
        settledQuat.copy(_targetQuat)
      }
    } else {
      // Reposo: la cara que salió mira hacia la cámara con una leve oscilación
      faceQuaternion(displayValue, group.position, camera, spinAngle, _targetQuat)
      settledQuat.slerp(_targetQuat, 1 - Math.exp(-dt * 6))
      cube.quaternion.copy(settledQuat)
      if (!reducedMotion) {
        _tiltEuler.set(
          Math.sin(time * 1.3) * 0.045,
          Math.sin(time * 0.72) * 0.07,
          Math.sin(time * 0.95) * 0.035,
        )
        _tiltQuat.setFromEuler(_tiltEuler)
        cube.quaternion.multiply(_tiltQuat)
        hop = Math.sin(time * 1.9) * 0.035
      }
    }

    cube.position.y = hop

    // Escala: entrada/salida, pulsación al pulsar y al aterrizar
    pressT = Math.max(0, pressT - dt * 4.2)
    landingPulse = Math.max(0, landingPulse - dt * 2.4)
    let scale = visibility
    if (landingPulse > 0) scale *= 1 + Math.sin((1 - landingPulse) * Math.PI) * 0.16
    if (pressT > 0) scale *= 1 - Math.sin((1 - pressT) * Math.PI) * 0.06
    if (scale < 0.02) scale = 0.02
    group.scale.setScalar(scale)

    // Halo
    const accentColor = accent === 'lumi' ? C.mint : C.sun
    glowMat.color.set(accentColor)
    const baseGlow = mode === 'rolling' ? 0.48 : interactable ? 0.34 + 0.08 * Math.sin(time * 2.6) : 0.2
    glowMat.opacity = baseGlow + landingPulse * 0.4
    dieLight.color.set(accentColor)

    // Etiqueta "Toca el dado" (se oculta en pantallas muy estrechas)
    const showLabel = hint && shown && interactable && mode === 'idle'
    const labelTarget = showLabel ? 1 : 0
    labelMat.opacity += (labelTarget - labelMat.opacity) * (1 - Math.exp(-dt * 9))
    label.visible = labelMat.opacity > 0.02
    if (label.visible) {
      label.position.y = 0.59 + Math.sin(time * 2.2) * 0.02
    }
  }

  const getScreenInfo: DieHandle['getScreenInfo'] = (camera, rect) => {
    _worldPos.copy(group.position)
    _worldPos.y += cube.position.y
    _ndc.copy(_worldPos).project(camera)
    const x = (_ndc.x * 0.5 + 0.5) * rect.width
    const y = (-_ndc.y * 0.5 + 0.5) * rect.height
    const perspective = camera as THREE.PerspectiveCamera
    const dist = Math.max(0.5, camera.position.distanceTo(_worldPos))
    const halfFov = ((perspective.fov ?? 44) * Math.PI) / 360
    const worldRadius = 0.5 * group.scale.x
    const radius = (worldRadius / (dist * Math.tan(halfFov))) * (rect.height / 2)
    return {
      x,
      y,
      radius: Math.max(radius, 36),
      visible: group.visible && visibility > 0.5,
      ready: group.visible && visibility > 0.5 && interactable && mode === 'idle',
    }
  }

  return {
    group,
    setAccent,
    setVisibleTarget,
    setInteractable,
    press,
    startRoll,
    isRolling: () => mode === 'rolling',
    update,
    getScreenInfo,
  }
}
