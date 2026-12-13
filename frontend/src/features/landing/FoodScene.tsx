import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'

/** Índice continuo (0 = trufa, 1 = espárragos, 2 = solomillo) que escribe el scroll. */
export interface FoodState {
  i: number
}

const smooth = (t: number) => t * t * (3 - 2 * t)

function noiseBump(size = 256, dots = 900, seed0 = 3) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.fillStyle = '#808080'
  g.fillRect(0, 0, size, size)
  let seed = seed0
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < dots; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const r = 2 + rnd() * 7
    const v = rnd() > 0.5 ? 255 : 0
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, `rgba(${v},${v},${v},0.55)`)
    grad.addColorStop(1, `rgba(${v},${v},${v},0)`)
    g.fillStyle = grad
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function lumpy(geo: THREE.BufferGeometry, amp: number, freq: number) {
  const p = geo.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n =
      Math.sin(v.x * freq * 1.7 + v.y * 2.1) * Math.cos(v.y * freq * 1.3 - v.z * 1.9) +
      Math.sin(v.z * freq * 2.3 + v.x * 1.1) * 0.6
    v.multiplyScalar(1 + n * amp)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

function Truffle() {
  const bump = useMemo(() => noiseBump(256, 1400, 5), [])
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.78, 5)
    g.scale(1, 0.86, 0.94)
    return lumpy(g, 0.11, 3.2)
  }, [])
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#241a15" roughness={0.78} metalness={0.05} bumpMap={bump} bumpScale={3} />
    </mesh>
  )
}

function Asparagus() {
  const stalks = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.4
        const r = i === 0 ? 0 : 0.17
        return {
          x: Math.cos(a) * r,
          z: Math.sin(a) * r,
          tilt: i === 0 ? 0 : 0.035,
          a,
          h: 2.0 + (i % 3) * 0.12,
        }
      }),
    [],
  )
  return (
    <group rotation={[0, 0, 0.3]}>
      {stalks.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[Math.sin(s.a) * s.tilt * 6, 0, -Math.cos(s.a) * s.tilt * 6]}>
          <mesh position={[0, s.h / 2 - 1, 0]}>
            <cylinderGeometry args={[0.075, 0.09, s.h, 20]} />
            <meshStandardMaterial color="#f4ecd6" roughness={0.45} />
          </mesh>
          <mesh position={[0, s.h - 1 + 0.12, 0]} scale={[1, 1.9, 1]}>
            <sphereGeometry args={[0.078, 20, 16]} />
            <meshStandardMaterial color="#e3c4c8" roughness={0.5} />
          </mesh>
          <mesh position={[0, -1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.09, 20]} />
            <meshStandardMaterial color="#ecdcb8" roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {[-0.35, 0.3].map((y, k) => (
        <mesh key={k} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.285, 0.022, 10, 40]} />
          <meshStandardMaterial color="#b58a55" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function Tenderloin() {
  const bump = useMemo(() => noiseBump(256, 700, 9), [])
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.92, 0.98, 0.78, 72, 10)
    // bordes redondeados: suaviza la arista superior e inferior
    const p = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const edge = Math.abs(v.y) / 0.39
      const r = Math.hypot(v.x, v.z)
      const k = 1 - Math.pow(Math.max(0, edge - 0.55) / 0.45, 2) * 0.16
      v.x *= k
      v.z *= k
      v.y *= 1 + (r > 0.8 ? 0.0 : 0.06)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.scale(1, 1, 0.9)
    return lumpy(g, 0.05, 2.4)
  }, [])
  return (
    <group rotation={[0.25, 0, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#8a2230" roughness={0.45} bumpMap={bump} bumpScale={2} />
      </mesh>
      {/* sellado dorado arriba y abajo */}
      {[0.425, -0.425].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.9, 1]}>
          <circleGeometry args={[0.84, 48]} />
          <meshStandardMaterial color="#7a4125" roughness={0.75} bumpMap={bump} bumpScale={3} />
        </mesh>
      ))}
      {/* cuerda */}
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.9, 1]} position={[0, 0.02, 0]}>
        <torusGeometry args={[0.975, 0.03, 10, 72]} />
        <meshStandardMaterial color="#d3b27a" roughness={0.85} />
      </mesh>
    </group>
  )
}

function Item({ k, state, children }: { k: number; state: FoodState; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    const w = smooth(Math.max(0, 1 - Math.abs(state.i - k) * 1.5))
    const g = ref.current
    if (!g) return
    g.visible = w > 0.002
    const sc = 0.001 + w * 1.2
    g.scale.setScalar(sc)
    g.position.y = Math.sin(s.clock.elapsedTime * 0.9 + k) * 0.07 + (1 - w) * -0.6
    if (spin.current) spin.current.rotation.y += dt * 0.45
  })
  return (
    <group ref={ref}>
      <group ref={spin} rotation={[0.35, 0, 0]}>
        {children}
      </group>
    </group>
  )
}

export default function FoodScene({ state, active }: { state: FoodState; active: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 30, position: [0, 0.4, 6.6], near: 0.1, far: 30 }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#2a2f2a']} />
        <Lightformer form="rect" intensity={5} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} color="#fff4e4" />
        <Lightformer form="rect" intensity={3} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[5, 2, 1]} color="#ffcf9f" />
        <Lightformer form="rect" intensity={2.5} position={[5, 1, -1]} rotation-y={-Math.PI / 2} scale={[6, 1.5, 1]} color="#cfe8d4" />
      </Environment>
      <directionalLight position={[3, 4, 4]} intensity={0.9} color="#fff1dd" />
      <Item k={0} state={state}>
        <Truffle />
      </Item>
      <Item k={1} state={state}>
        <Asparagus />
      </Item>
      <Item k={2} state={state}>
        <Tenderloin />
      </Item>
      <ContactShadows position={[0, -1.35, 0]} opacity={0.5} scale={5} blur={2.6} far={2} resolution={256} color="#000" />
    </Canvas>
  )
}
