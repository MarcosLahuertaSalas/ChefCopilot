import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { THEMES, type SceneTheme } from './themes'

/** Progreso compartido (0..1) que escribe el scroll y lee la escena. */
export interface StageState {
  p: number
}

/* ───────────── utilidades ───────────── */

const smooth = (t: number) => t * t * (3 - 2 * t)

interface Key {
  at: number
  lift: number // tapa levantada 0..1
  rotY: number
  x: number // desplazamiento lateral (unidades de "ancho")
  camY: number
  camZ: number
  lookY: number
  steam: number
  glow: number
}

const KEYS: Key[] = [
  { at: 0.0, lift: 0, rotY: 0.55, x: 0, camY: 1.5, camZ: 6.0, lookY: 0.5, steam: 0, glow: 0.25 },
  { at: 0.14, lift: 0, rotY: 0.9, x: 0, camY: 1.7, camZ: 6.0, lookY: 0.5, steam: 0, glow: 0.3 },
  { at: 0.3, lift: 1, rotY: 0.35, x: 1, camY: 3.1, camZ: 6.6, lookY: 1.0, steam: 1, glow: 1 },
  { at: 0.48, lift: 1, rotY: 1.4, x: 1, camY: 2.7, camZ: 6.6, lookY: 1.0, steam: 0.9, glow: 0.9 },
  { at: 0.6, lift: 0.15, rotY: 2.5, x: -1, camY: 1.2, camZ: 6.2, lookY: 0.7, steam: 0.3, glow: 0.5 },
  { at: 0.74, lift: 0, rotY: 3.3, x: -1, camY: 1.4, camZ: 6.0, lookY: 0.6, steam: 0, glow: 0.55 },
  { at: 0.88, lift: 0, rotY: 4.0, x: 1, camY: 1.6, camZ: 6.2, lookY: 0.55, steam: 0, glow: 1 },
  { at: 1.0, lift: 0, rotY: 4.5, x: 1, camY: 1.65, camZ: 6.3, lookY: 0.55, steam: 0, glow: 1 },
]

function sample(p: number): Key {
  let i = 0
  while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const t = smooth(Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))))
  const l = (x: number, y: number) => x + (y - x) * t
  return {
    at: p,
    lift: l(a.lift, b.lift),
    rotY: l(a.rotY, b.rotY),
    x: l(a.x, b.x),
    camY: l(a.camY, b.camY),
    camZ: l(a.camZ, b.camZ),
    lookY: l(a.lookY, b.lookY),
    steam: l(a.steam, b.steam),
    glow: l(a.glow, b.glow),
  }
}

/* ───────────── texturas procedurales ───────────── */

function makeHammeredBump() {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.fillStyle = '#808080'
  g.fillRect(0, 0, size, size)
  let seed = 7
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 900; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const r = 9 + rnd() * 16
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const grad = g.createRadialGradient(x + ox - r * 0.25, y + oy - r * 0.25, 0, x + ox, y + oy, r)
        grad.addColorStop(0, 'rgba(255,255,255,0.55)')
        grad.addColorStop(0.55, 'rgba(128,128,128,0.0)')
        grad.addColorStop(1, 'rgba(0,0,0,0.5)')
        g.fillStyle = grad
        g.beginPath()
        g.arc(x + ox, y + oy, r, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(5, 1.5)
  tex.anisotropy = 4
  return tex
}

function makeBrushedRough() {
  const w = 256
  const h = 512
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  let seed = 11
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let y = 0; y < h; y++) {
    const v = 120 + rnd() * 90
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(0, y, w, 1)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

function makeSoftSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.4, 'rgba(255,255,255,0.35)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function lathe(points: [number, number][], segments = 96, samples = 80) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)))
  return new THREE.LatheGeometry(curve.getPoints(samples), segments)
}

/* ───────────── la cocotte ───────────── */

const STEAM_COUNT = 16

function Cocotte({ state, reduced, centered, follow, theme }: { state: StageState; reduced: boolean; centered: boolean; follow: boolean; theme: SceneTheme }) {
  const root = useRef<THREE.Group>(null)
  const pot = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const glow = useRef<THREE.Mesh>(null)
  const steam = useRef<THREE.Group>(null)
  const { size, pointer } = useThree()

  const cur = useRef({ lift: 0, rotY: 0.55, x: 0, camY: 1.35, camZ: 7.2, lookY: 0.55, steam: 0, glow: 0.25 })

  const bump = useMemo(() => makeHammeredBump(), [])
  const sprite = useMemo(() => makeSoftSprite(), [])

  const bodyGeo = useMemo(
    () =>
      lathe([
        [0.0, 0.0], [0.66, 0.0], [0.77, 0.03], [0.88, 0.14], [0.96, 0.3],
        [1.0, 0.5], [0.99, 0.7], [0.96, 0.88], [0.955, 1.0],
      ]),
    [],
  )
  const innerGeo = useMemo(
    () => lathe([[0.0, 0.1], [0.82, 0.12], [0.9, 0.35], [0.93, 0.7], [0.925, 1.0]], 96, 40),
    [],
  )
  const lidGeo = useMemo(
    () =>
      lathe([
        [1.0, 0.0], [1.0, 0.045], [0.96, 0.11], [0.82, 0.21], [0.58, 0.3], [0.28, 0.35], [0.0, 0.365],
      ]),
    [],
  )

  const brushed = useMemo(() => (theme.brushed ? makeBrushedRough() : null), [theme])
  const copper = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: theme.body,
        metalness: 1,
        roughness: brushed ? 1 : theme.bodyRough,
        roughnessMap: brushed ?? null,
        clearcoat: brushed ? 0.15 : 0.5,
        clearcoatRoughness: 0.22,
        bumpMap: brushed ? null : bump,
        bumpScale: 0.45,
        envMapIntensity: 1.35,
        side: THREE.DoubleSide,
      }),
    [bump, theme, brushed],
  )
  const lidMat = useMemo(() => {
    const m = copper.clone()
    m.color = new THREE.Color(theme.lid)
    m.roughnessMap = null
    m.roughness = 0.24
    m.bumpMap = bump
    return m
  }, [copper, theme])
  const tin = useMemo(
    () => new THREE.MeshStandardMaterial({ color: theme.inner, metalness: 1, roughness: 0.38, side: THREE.DoubleSide }),
    [theme],
  )
  const trim = useMemo(
    () => new THREE.MeshStandardMaterial({ color: theme.trim, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }),
    [theme],
  )
  const knob = useMemo(
    () => new THREE.MeshStandardMaterial({ color: theme.knob, metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }),
    [theme],
  )
  const iron = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1b1917', metalness: 0.7, roughness: 0.42 }),
    [],
  )

  const steamParams = useMemo(
    () =>
      Array.from({ length: STEAM_COUNT }, (_, i) => ({
        phase: i / STEAM_COUNT,
        dx: Math.sin(i * 2.3) * 0.35,
        dz: Math.cos(i * 1.7) * 0.3,
        speed: 0.12 + (i % 5) * 0.018,
        scale: 0.8 + (i % 4) * 0.22,
      })),
    [],
  )

  useFrame(({ camera, clock }, dt) => {
    const k = sample(state.p)
    const c = cur.current
    const lam = 3.2
    c.lift = THREE.MathUtils.damp(c.lift, k.lift, lam, dt)
    c.rotY = THREE.MathUtils.damp(c.rotY, k.rotY, lam, dt)
    c.x = THREE.MathUtils.damp(c.x, centered ? 0 : k.x, lam, dt)
    c.camY = THREE.MathUtils.damp(c.camY, k.camY, lam, dt)
    c.camZ = THREE.MathUtils.damp(c.camZ, k.camZ, lam, dt)
    c.lookY = THREE.MathUtils.damp(c.lookY, k.lookY, lam, dt)
    c.steam = THREE.MathUtils.damp(c.steam, k.steam, lam, dt)
    c.glow = THREE.MathUtils.damp(c.glow, k.glow, lam, dt)

    const t = clock.elapsedTime
    const aspect = size.width / size.height
    const portrait = aspect < 1
    const spread = portrait ? 0 : Math.min(1.5, aspect * 0.72)

    if (root.current) {
      root.current.position.x = c.x * spread
      root.current.position.y = (reduced ? 0 : Math.sin(t * 0.8) * 0.04) + (portrait ? 0.8 : 0)
      root.current.scale.setScalar(portrait ? 0.44 : 1)
    }
    if (pot.current) {
      pot.current.rotation.y = c.rotY + (follow ? pointer.x * 0.28 : 0)
      pot.current.rotation.x = follow ? -pointer.y * 0.06 : 0
    }
    if (lid.current) {
      lid.current.position.y = 1.0 + c.lift * 1.05
      lid.current.position.x = c.lift * -0.35
      lid.current.rotation.z = c.lift * 0.42
      lid.current.rotation.x = c.lift * 0.08
    }
    if (light.current) light.current.intensity = c.glow * 9 * (0.35 + c.lift * 0.65)
    if (glow.current) {
      ;(glow.current.material as THREE.MeshBasicMaterial).opacity = (0.12 + c.glow * 0.3) * theme.backGlow[1]
    }

    camera.position.set(0, c.camY, c.camZ)
    camera.lookAt(0, c.lookY, 0)

    if (steam.current) {
      steam.current.children.forEach((s, i) => {
        const p = steamParams[i]
        const life = (t * p.speed + p.phase) % 1
        const sp = s as THREE.Sprite
        const m = sp.material as THREE.SpriteMaterial
        const rise = life * 2.1
        sp.position.set(
          p.dx * (0.4 + life) + Math.sin(t * 0.6 + i) * 0.12 * life,
          1.1 + c.lift * 0.9 + rise,
          p.dz * (0.4 + life),
        )
        const sc = (0.55 + life * 1.5) * p.scale
        sp.scale.set(sc, sc, 1)
        m.opacity = c.steam * Math.sin(life * Math.PI) * 0.17
      })
    }
  })

  return (
    <group ref={root}>
      {/* resplandor cálido detrás */}
      <mesh ref={glow} position={[0, 0.7, -1.8]}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial
          color={theme.backGlow[0]}
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          map={sprite}
        />
      </mesh>

      {/* halo de brasa sobre la superficie */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[5.5, 5.5]} />
        <meshBasicMaterial color={theme.halo[0]} transparent opacity={theme.halo[1]} depthWrite={false} blending={THREE.AdditiveBlending} map={sprite} />
      </mesh>

      <group ref={pot}>
        {/* cuerpo */}
        <mesh geometry={bodyGeo} material={copper} />
        <mesh geometry={innerGeo} material={tin} />
        {/* aro de latón */}
        <mesh position={[0, 0.985, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.94, 0.03, 16, 96]} />
          <primitive object={trim} attach="material" />
        </mesh>
        {/* asas */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.99, 0.76, 0]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.14, 0, 0]} scale={[1, 1, 0.85]}>
              <torusGeometry args={[0.15, 0.04, 16, 40, Math.PI]} />
              <primitive object={trim} attach="material" />
            </mesh>
            <mesh position={[0.03, 0.15, 0]}>
              <sphereGeometry args={[0.055, 24, 16]} />
              <primitive object={trim} attach="material" />
            </mesh>
            <mesh position={[0.03, -0.15, 0]}>
              <sphereGeometry args={[0.055, 24, 16]} />
              <primitive object={trim} attach="material" />
            </mesh>
          </group>
        ))}

        {/* tapa */}
        <group ref={lid} position={[0, 1.0, 0]}>
          <mesh geometry={lidGeo} material={lidMat} />
          <mesh position={[0, 0.39, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 0.1, 24]} />
            <primitive object={iron} attach="material" />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.13, 32, 24]} />
            <primitive object={knob} attach="material" />
          </mesh>
        </group>

        {/* luz del interior */}
        <pointLight ref={light} position={[0, 0.55, 0]} color="#ff8a3d" distance={5} decay={1.6} intensity={0} />
      </group>

      {/* vapor */}
      <group ref={steam}>
        {steamParams.map((_, i) => (
          <sprite key={i}>
            <spriteMaterial map={sprite} color={theme.steam} transparent opacity={0} depthWrite={false} />
          </sprite>
        ))}
      </group>

      <ContactShadows position={[0, -0.002, 0]} opacity={theme.shadow} scale={5} blur={2.8} far={1.6} resolution={512} color="#000000" />
    </group>
  )
}

/* ───────────── entorno de estudio (sin descargas) ───────────── */

function Studio({ theme }: { theme: SceneTheme }) {
  const L = theme.lights
  return (
    <Environment key={theme.envBg + L.top[0]} resolution={256} frames={1}>
      <color attach="background" args={[theme.envBg]} />
      {/* softbox superior */}
      <Lightformer form="rect" intensity={L.top[1]} position={[0, 5, 1]} rotation-x={Math.PI / 2} scale={[9, 3, 1]} color={L.top[0]} />
      {/* tira cálida izquierda */}
      <Lightformer form="rect" intensity={L.warm[1]} position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 1.6, 1]} color={L.warm[0]} />
      {/* contraluz derecha */}
      <Lightformer form="rect" intensity={L.cool[1]} position={[5, 1, -1]} rotation-y={-Math.PI / 2} scale={[7, 1.2, 1]} color={L.cool[0]} />
      {/* relleno frontal suave */}
      <Lightformer form="circle" intensity={L.fill[1]} position={[0, 1, 6]} scale={4} color={L.fill[0]} />
    </Environment>
  )
}

export default function CocotteScene({
  state,
  active,
  reduced,
  centered = false,
  follow = true,
  theme = 'brasa',
}: {
  state: StageState
  active: boolean
  reduced: boolean
  centered?: boolean
  follow?: boolean
  theme?: string
}) {
  const t = (THEMES[theme] ?? THEMES.brasa).scene
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 30, position: [0, 1.35, 7.2], near: 0.1, far: 40 }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Studio theme={t} />
      <directionalLight position={[3, 5, 4]} intensity={0.6} color="#fff3e3" />
      <Cocotte state={state} reduced={reduced} centered={centered} follow={follow} theme={t} />
    </Canvas>
  )
}
