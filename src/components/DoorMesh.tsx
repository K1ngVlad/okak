import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { registerInteractable, unregisterInteractable } from '../game/systems/useInteraction'
import { useSetAtom, useAtomValue } from 'jotai'
import { hasKeyAtom, flashMessageAtom } from '../atoms/gameAtoms'
import type { LockType } from '../types'

type Props = {
  position: [number, number, number]
  rotationY?: number
  lockType: LockType
  exitUnlocked: boolean
  roomNumber: number
  onUnlock: () => void
}

const DOOR_W = 1.6
const DOOR_H = 2.4
const DOOR_D = 0.1

export default function DoorMesh({ position, rotationY = 0, lockType, exitUnlocked, roomNumber, onUnlock }: Props) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const slideRef = useRef<THREE.Group>(null!)
  const [isOpen, setIsOpen] = useState(false)
  const hasKey = useAtomValue(hasKeyAtom)
  const setFlash = useSetAtom(flashMessageAtom)
  const setHasKey = useSetAtom(hasKeyAtom)
  const id = `door-${roomNumber}`
  const initiallyUnlocked = useRef(exitUnlocked)

  // Only auto-open when transitioning from locked → unlocked, not on initial mount
  useEffect(() => {
    if (exitUnlocked && !initiallyUnlocked.current && !isOpen) setIsOpen(true)
  }, [exitUnlocked])

  useEffect(() => {
    if (!meshRef.current) return

    const label = lockType === 'none' ? 'Открыть дверь'
      : lockType === 'key' ? 'Использовать ключ'
      : 'Дверь заблокирована рычагом'

    registerInteractable({
      id,
      object: meshRef.current,
      label,
      onInteract: () => {
        if (lockType === 'none' || exitUnlocked) {
          setIsOpen(true)
          return
        }
        if (lockType === 'key') {
          if (hasKey) {
            setHasKey(false)
            onUnlock()
            setIsOpen(true)
          } else {
            setFlash('Нужен ключ')
          }
          return
        }
        if (lockType === 'lever') {
          setFlash('Нужно активировать рычаг')
        }
      }
    })
    return () => unregisterInteractable(id)
  }, [id, lockType, exitUnlocked, hasKey])

  // Slide the door panel upward into the ceiling when opened
  useFrame((_, delta) => {
    if (!slideRef.current) return
    const targetY = isOpen ? DOOR_H + 0.1 : 0
    slideRef.current.position.y = THREE.MathUtils.lerp(
      slideRef.current.position.y, targetY, Math.min(delta * 5, 1)
    )
  })

  const color = lockType === 'none' || exitUnlocked ? '#5a4030' : lockType === 'key' ? '#8b6914' : '#8b3030'
  const FW = 0.1

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Door frame — three thin strips that stay fixed */}
      <mesh position={[-(DOOR_W / 2 + FW / 2), DOOR_H / 2, 0]} receiveShadow>
        <boxGeometry args={[FW, DOOR_H + FW * 2, DOOR_D + 0.05]} />
        <meshStandardMaterial color="#2a2020" roughness={0.9} />
      </mesh>
      <mesh position={[DOOR_W / 2 + FW / 2, DOOR_H / 2, 0]} receiveShadow>
        <boxGeometry args={[FW, DOOR_H + FW * 2, DOOR_D + 0.05]} />
        <meshStandardMaterial color="#2a2020" roughness={0.9} />
      </mesh>
      <mesh position={[0, DOOR_H + FW / 2, 0]} receiveShadow>
        <boxGeometry args={[DOOR_W + FW * 2, FW, DOOR_D + 0.05]} />
        <meshStandardMaterial color="#2a2020" roughness={0.9} />
      </mesh>

      {/* Door panel — slides upward into ceiling on open */}
      <group ref={slideRef}>
        <mesh ref={meshRef} position={[0, DOOR_H / 2, 0]} castShadow>
          <boxGeometry args={[DOOR_W, DOOR_H, DOOR_D]} />
          <meshStandardMaterial color={color} roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh position={[DOOR_W / 2 - 0.15, DOOR_H / 2, DOOR_D / 2 + 0.05]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#b8860b" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}
