import * as THREE from 'three'

export const GOAL = 10
export const STONE_COUNT = GOAL + 1

/** Puntos de control del sendero (x, z). El sendero sube hacia la colina final. */
const PATH_XZ: ReadonlyArray<readonly [number, number]> = [
  [0.0, 3.6],
  [-0.2, 0.4],
  [0.8, -2.8],
  [3.0, -5.9],
  [1.6, -9.4],
  [-1.6, -12.0],
  [-4.2, -15.2],
  [-3.0, -18.8],
  [0.6, -21.4],
  [4.0, -24.2],
  [6.2, -27.6],
]

export const POND = { x: 7.2, z: -7.6, rx: 2.9, rz: 2.1 }

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function baseHeight(x: number, z: number): number {
  const rolling =
    0.55 * Math.sin(x * 0.17 + 0.6) * Math.cos(z * 0.13 - 0.4) +
    0.3 * Math.sin((x + z) * 0.11 + 1.1) +
    0.18 * Math.cos(z * 0.32 - x * 0.08)

  // Colina del final del sendero: se ve desde el inicio como meta del viaje
  const hx = x - 6.2
  const hz = z + 28.5
  const hill = 4.0 * Math.exp(-(hx * hx + hz * hz) / 62)

  // Montículo secundario para equilibrar el paisaje
  const mx = x + 9.0
  const mz = z + 20.0
  const mound = 1.0 * Math.exp(-(mx * mx + mz * mz) / 40)

  return rolling + hill + mound
}

export const POND_LEVEL = baseHeight(POND.x, POND.z) - 0.2

export function pondDistance(x: number, z: number): number {
  const dx = (x - POND.x) / POND.rx
  const dz = (z - POND.z) / POND.rz
  return Math.sqrt(dx * dx + dz * dz)
}

export function terrainHeight(x: number, z: number): number {
  const base = baseHeight(x, z)
  const d = pondDistance(x, z)
  const flat = 1 - smoothstep(0.86, 1.32, d)
  return flat > 0 ? base * (1 - flat) + POND_LEVEL * flat : base
}

export const pathCurve = new THREE.CatmullRomCurve3(
  PATH_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  'centripetal',
)

/** Posición sobre el sendero (t en 0..1) ya apoyada en el terreno. */
export function pathPointAt(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const clamped = clamp01(t)
  pathCurve.getPointAt(clamped, out)
  out.y = terrainHeight(out.x, out.z)
  return out
}

export interface PathFrame {
  point: THREE.Vector3
  tangent: THREE.Vector3
  right: THREE.Vector3
}

const _ahead = new THREE.Vector3()
const _behind = new THREE.Vector3()

export function pathFrameAt(t: number, out?: PathFrame): PathFrame {
  const result = out ?? {
    point: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }
  const clamped = clamp01(t)
  const eps = 0.015
  pathPointAt(clamped, result.point)
  pathPointAt(Math.min(1, clamped + eps), _ahead)
  pathPointAt(Math.max(0, clamped - eps), _behind)
  result.tangent.set(_ahead.x - _behind.x, 0, _ahead.z - _behind.z)
  if (result.tangent.lengthSq() < 1e-8) result.tangent.set(0, 0, -1)
  result.tangent.normalize()
  result.right.set(-result.tangent.z, 0, result.tangent.x)
  return result
}

/** Posición de cada piedra (0 = salida, 10 = colina). */
export const STONE_POINTS: THREE.Vector3[] = Array.from({ length: STONE_COUNT }, (_, i) =>
  pathPointAt(i / GOAL),
)

const _sample = new THREE.Vector3()
export const PATH_SAMPLES: THREE.Vector3[] = pathCurve.getSpacedPoints(72).map((p) => {
  _sample.copy(p)
  _sample.y = terrainHeight(p.x, p.z)
  return _sample.clone()
})

/** Distancia horizontal (x, z) al sendero. */
export function distanceToPath(x: number, z: number): number {
  let best = Infinity
  for (const sample of PATH_SAMPLES) {
    const dx = sample.x - x
    const dz = sample.z - z
    const d2 = dx * dx + dz * dz
    if (d2 < best) best = d2
  }
  return Math.sqrt(best)
}

/** Distancia horizontal a la piedra más cercana. */
export function distanceToStones(x: number, z: number): number {
  let best = Infinity
  for (const stone of STONE_POINTS) {
    const dx = stone.x - x
    const dz = stone.z - z
    const d2 = dx * dx + dz * dz
    if (d2 < best) best = d2
  }
  return Math.sqrt(best)
}

const _frameTmp: PathFrame = {
  point: new THREE.Vector3(),
  tangent: new THREE.Vector3(),
  right: new THREE.Vector3(),
}

/** Punto al costado del sendero: útil para repartir plantas y luciérnagas. */
export function pointBesidePath(
  t: number,
  offset: number,
  side: 1 | -1,
): { x: number; z: number } {
  const frame = pathFrameAt(t, _frameTmp)
  return {
    x: frame.point.x + frame.right.x * offset * side,
    z: frame.point.z + frame.right.z * offset * side,
  }
}
