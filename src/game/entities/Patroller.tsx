import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom } from 'jotai'
import * as THREE from 'three'
import { Howl } from 'howler'
import { hpAtom } from '../../atoms/gameAtoms'
import { AUDIO_PATHS } from '../systems/useAudio'

type Props = {
  id?: string
  position: [number, number, number]
  waypoints: [number, number, number][]
}

const PATROL_SPEED = 2.0
const CHASE_SPEED = 3.2
const DETECT_RADIUS = 10
const ATTACK_RADIUS = 1.0
const DAMAGE_PER_SEC = 12
const LOOK_DOT_THRESHOLD = 0.45  // ~63° half-angle

export default function Patroller({ position, waypoints }: Props) {
  const { camera } = useThree()
  const groupRef = useRef<THREE.Group>(null!)
  const pos = useRef(new THREE.Vector3(...position))
  const waypointIndex = useRef(0)
  const chasing = useRef(false)
  const frozen = useRef(false)
  const setHp = useSetAtom(hpAtom)
  const scrapeRef = useRef<Howl | null>(null)

  // Stop scraping sound on unmount
  useEffect(() => {
    return () => {
      scrapeRef.current?.stop()
      scrapeRef.current = null
    }
  }, [])

  const wpVectors = waypoints.map(w => new THREE.Vector3(...w))
  if (wpVectors.length === 0) wpVectors.push(new THREE.Vector3(...position))

  const camDir = new THREE.Vector3()

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const playerPos = camera.position.clone()
    playerPos.y = pos.current.y

    const dx = camera.position.x - pos.current.x
    const dz = camera.position.z - pos.current.z
    const distToPlayer = Math.sqrt(dx * dx + dz * dz)

    // SCP-173: freeze when player is looking at this entity
    camera.getWorldDirection(camDir)
    const toEntity = pos.current.clone().sub(camera.position)
    toEntity.y = 0
    toEntity.normalize()
    const lookDot = camDir.dot(toEntity)
    frozen.current = lookDot > LOOK_DOT_THRESHOLD && distToPlayer < DETECT_RADIUS

    if (frozen.current) {
      // Stop movement sound immediately when frozen
      if (scrapeRef.current) {
        scrapeRef.current.stop()
        scrapeRef.current = null
      }
      const dir2d = playerPos.clone().sub(pos.current)
      if (dir2d.length() > 0.01) groupRef.current.rotation.y = Math.atan2(dir2d.x, dir2d.z)
      groupRef.current.position.copy(pos.current)
      return
    }

    // Start looping scrape sound when moving (patrolling or chasing)
    if (!scrapeRef.current) {
      scrapeRef.current = new Howl({ src: [AUDIO_PATHS.patrollerChase], loop: true, volume: 0.55, onloaderror: () => {} })
      scrapeRef.current.play()
    }

    chasing.current = distToPlayer < DETECT_RADIUS

    let target: THREE.Vector3
    let speed: number
    if (chasing.current) {
      target = playerPos
      speed = CHASE_SPEED
    } else {
      target = wpVectors[waypointIndex.current % wpVectors.length]
      speed = PATROL_SPEED
      if (pos.current.distanceTo(target) < 0.5) {
        waypointIndex.current = (waypointIndex.current + 1) % wpVectors.length
      }
    }

    const dir = target.clone().sub(pos.current)
    if (dir.length() > 0.01) {
      dir.normalize()
      pos.current.addScaledVector(dir, speed * delta)
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z)
    }

    groupRef.current.position.copy(pos.current)

    if (distToPlayer < ATTACK_RADIUS) {
      setHp(prev => Math.max(0, prev - DAMAGE_PER_SEC * delta))
    }
  })

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.28, 1.2, 6, 8]} />
        <meshStandardMaterial color="#1a0a0a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <sphereGeometry args={[0.25, 10, 10]} />
        <meshStandardMaterial color="#0d0505" roughness={0.7} />
      </mesh>
      {/* Eyes glow brighter when frozen (player is looking at it) */}
      <pointLight position={[0, 1.75, 0]} color="#ff2200" intensity={frozen.current ? 3 : 0.8} distance={4} decay={2} />
    </group>
  )
}
