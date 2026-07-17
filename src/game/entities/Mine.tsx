import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom } from 'jotai'
import * as THREE from 'three'
import { hpAtom, roomChainAtom } from '../../atoms/gameAtoms'
import { playSound } from '../systems/useAudio'

type Props = {
  id: string
  position: [number, number, number]
  roomNumber: number
}

const TRIGGER_RADIUS = 0.8
const EXPLODE_RADIUS = 3.5
const DAMAGE = 40
const FUSE_TIME = 0.5

export default function Mine({ id, position, roomNumber }: Props) {
  const { camera } = useThree()
  const [state, setState] = useState<'idle' | 'fuse' | 'exploding' | 'done'>('idle')
  const fuseTimer = useRef(0)
  const explodeScale = useRef(0)
  const explodeMeshRef = useRef<THREE.Mesh>(null!)
  const mineMeshRef = useRef<THREE.Mesh>(null!)
  const setHp = useSetAtom(hpAtom)
  const setRoomChain = useSetAtom(roomChainAtom)

  useFrame((_, delta) => {
    if (state === 'done') return

    const minePos = new THREE.Vector3(...position)
    // XZ-only distance: camera y=1.7 vs mine y=0 would make 3D dist always > TRIGGER_RADIUS
    const dx = camera.position.x - minePos.x
    const dz = camera.position.z - minePos.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    if (state === 'idle') {
      if (dist < TRIGGER_RADIUS) setState('fuse')
    }

    if (state === 'fuse') {
      fuseTimer.current += delta
      // Мигание
      if (mineMeshRef.current) {
        mineMeshRef.current.material instanceof THREE.MeshStandardMaterial &&
          (mineMeshRef.current.material.emissiveIntensity = Math.sin(fuseTimer.current * 20) * 0.5 + 0.5)
      }
      if (fuseTimer.current >= FUSE_TIME) {
        setState('exploding')
        playSound('explosion')
        // Урон
        if (camera.position.distanceTo(minePos) < EXPLODE_RADIUS) {
          const dmgRatio = 1 - camera.position.distanceTo(minePos) / EXPLODE_RADIUS
          setHp(prev => Math.max(0, prev - Math.round(DAMAGE * dmgRatio)))
        }
        // Пометить как уничтоженную
        setRoomChain(prev => prev.map(r => {
          if (r.roomNumber !== roomNumber) return r
          return {
            ...r,
            entities: r.entities.map(e => e.id === id ? { ...e, defeated: true } : e)
          }
        }))
      }
    }

    if (state === 'exploding') {
      explodeScale.current = Math.min(explodeScale.current + delta * 10, 3)
      if (explodeMeshRef.current) {
        explodeMeshRef.current.scale.setScalar(explodeScale.current)
        const mat = explodeMeshRef.current.material as THREE.MeshBasicMaterial
        mat.opacity = Math.max(0, 1 - explodeScale.current / 3)
      }
      if (explodeScale.current >= 3) setState('done')
    }
  })

  if (state === 'done') return null

  return (
    <group position={position}>
      {/* Корпус мины */}
      {state !== 'exploding' && (
        <mesh ref={mineMeshRef} position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.18, 0.22, 0.12, 12]} />
          <meshStandardMaterial color="#2a2a2a" emissive="#cc0000" emissiveIntensity={0.3} metalness={0.7} roughness={0.4} />
        </mesh>
      )}
      {/* Взрыв */}
      {state === 'exploding' && (
        <mesh ref={explodeMeshRef}>
          <sphereGeometry args={[0.5, 16, 16]} />
          <meshBasicMaterial color="#ff6600" transparent opacity={0.9} />
        </mesh>
      )}
      {/* Точечный свет при взрыве */}
      {state === 'exploding' && (
        <pointLight color="#ff4400" intensity={8} distance={6} decay={2} />
      )}
    </group>
  )
}
