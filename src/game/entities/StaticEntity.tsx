import { useRef, useState, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom } from 'jotai'
import * as THREE from 'three'
import { Howl } from 'howler'
import { hpAtom } from '../../atoms/gameAtoms'
import { AUDIO_PATHS } from '../systems/useAudio'

type Props = {
  id?: string
  position: [number, number, number]
}

const VISIBLE_DIST = 5
const DANGER_DIST = 1.8
const DAMAGE_DELAY = 2.0
const DAMAGE_AMOUNT = 25

export default function StaticEntity({ position }: Props) {
  const { camera } = useThree()
  const meshRef = useRef<THREE.Mesh>(null!)
  const [opacity, setOpacity] = useState(0)
  const dangerTimer = useRef(0)
  const setHp = useSetAtom(hpAtom)
  const knockbackVec = useRef(new THREE.Vector3())
  const humRef = useRef<Howl | null>(null)

  // Stop hum on unmount
  useEffect(() => {
    return () => {
      humRef.current?.stop()
      humRef.current = null
    }
  }, [])

  useFrame((_, delta) => {
    if (!meshRef.current) return
    const entityPos = new THREE.Vector3(...position)

    // XZ distance so camera height doesn't inflate the gap
    const dx = camera.position.x - entityPos.x
    const dz = camera.position.z - entityPos.z
    const dist = Math.sqrt(dx * dx + dz * dz)

    const targetOpacity = dist < VISIBLE_DIST ? THREE.MathUtils.clamp(1 - dist / VISIBLE_DIST, 0, 0.85) : 0
    const newOpacity = THREE.MathUtils.lerp(opacity, targetOpacity, delta * 3)
    setOpacity(newOpacity)

    // Looping hum: start when player enters zone, stop when they leave
    if (newOpacity > 0.05) {
      if (!humRef.current) {
        humRef.current = new Howl({ src: [AUDIO_PATHS.entityHum], loop: true, volume: 0.5, onloaderror: () => {} })
        humRef.current.play()
      }
    } else {
      if (humRef.current) {
        humRef.current.stop()
        humRef.current = null
      }
    }

    const mat = meshRef.current.material as THREE.MeshStandardMaterial
    mat.opacity = newOpacity
    mat.needsUpdate = true

    if (dist < DANGER_DIST) {
      dangerTimer.current += delta
      if (dangerTimer.current >= DAMAGE_DELAY) {
        dangerTimer.current = 0
        setHp(prev => Math.max(0, prev - DAMAGE_AMOUNT))
        knockbackVec.current.copy(camera.position).sub(entityPos)
        knockbackVec.current.y = 0
        knockbackVec.current.normalize().multiplyScalar(3)
        camera.position.add(knockbackVec.current)
      }
    } else {
      dangerTimer.current = Math.max(0, dangerTimer.current - delta * 0.5)
    }
  })

  return (
    <group position={position}>
      {/* Силуэт — вытянутый гуманоид */}
      <mesh ref={meshRef} position={[0, 1.0, 0]}>
        <capsuleGeometry args={[0.3, 1.4, 6, 8]} />
        <meshStandardMaterial
          color="#cccccc"
          emissive="#ffffff"
          emissiveIntensity={0.1}
          transparent
          opacity={0}
          roughness={0.5}
        />
      </mesh>
      {/* Глаза */}
      <mesh position={[-0.1, 1.75, 0.28]}>
        <sphereGeometry args={[0.04, 6, 6]} />
        <meshBasicMaterial color="#ff0000" transparent opacity={opacity * 1.2} />
      </mesh>
      <mesh position={[0.1, 1.75, 0.28]}>
        <sphereGeometry args={[0.04, 6, 6]} />
        <meshBasicMaterial color="#ff0000" transparent opacity={opacity * 1.2} />
      </mesh>
    </group>
  )
}
