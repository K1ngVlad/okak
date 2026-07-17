import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom } from 'jotai'
import * as THREE from 'three'
import { coinsAtom, roomChainAtom } from '../../atoms/gameAtoms'
import { playSound } from '../systems/useAudio'

type Props = {
  id: string
  position: [number, number, number]
  roomNumber: number
}

const AUTO_PICKUP_RADIUS = 1.5

export default function CoinPickup({ id, position, roomNumber }: Props) {
  const { camera } = useThree()
  const meshRef = useRef<THREE.Mesh>(null!)
  const collected = useRef(false)
  const setCoins = useSetAtom(coinsAtom)
  const setRoomChain = useSetAtom(roomChainAtom)

  useFrame((state) => {
    if (collected.current || !meshRef.current) return

    meshRef.current.rotation.y = state.clock.elapsedTime * 3
    meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 4) * 0.06

    // XZ-only distance so high camera Y doesn't inflate the gap
    const dx = camera.position.x - position[0]
    const dz = camera.position.z - position[2]
    const dist = Math.sqrt(dx * dx + dz * dz)
    if (dist < AUTO_PICKUP_RADIUS) {
      collected.current = true
      meshRef.current.visible = false
      playSound('coinPickup')
      setCoins(prev => prev + 1)
      setRoomChain(prev => prev.map(r => {
        if (r.roomNumber !== roomNumber) return r
        return { ...r, coins: r.coins.map(c => c.id === id ? { ...c, collected: true } : c) }
      }))
    }
  })

  return (
    <mesh ref={meshRef} position={position}>
      <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
      <meshStandardMaterial color="#f0c020" emissive="#f0c020" emissiveIntensity={0.5} metalness={0.9} roughness={0.1} />
    </mesh>
  )
}
