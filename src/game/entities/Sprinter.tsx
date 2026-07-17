import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom } from 'jotai'
import * as THREE from 'three'
import { hpAtom } from '../../atoms/gameAtoms'

type Props = {
  id?: string
  startPosition: [number, number, number]
}

const SPRINT_SPEED = 14
const DAMAGE = 50
const SPAWN_DELAY_MIN = 3
const SPAWN_DELAY_MAX = 8

export default function Sprinter({ startPosition }: Props) {
  const { camera, scene } = useThree()
  const [phase, setPhase] = useState<'waiting' | 'running' | 'done'>('waiting')
  const timer = useRef(SPAWN_DELAY_MIN + Math.random() * (SPAWN_DELAY_MAX - SPAWN_DELAY_MIN))
  const pos = useRef(new THREE.Vector3(...startPosition))
  const dir = useRef(new THREE.Vector3())
  const groupRef = useRef<THREE.Group>(null!)
  const damageDealt = useRef(false)
  const raycaster = useRef(new THREE.Raycaster())
  const setHp = useSetAtom(hpAtom)

  useFrame((_, delta) => {
    if (phase === 'done') return

    if (phase === 'waiting') {
      timer.current -= delta
      if (timer.current <= 0) {
        // Вычислить направление к игроку по горизонтали
        const playerPos = camera.position.clone()
        playerPos.y = pos.current.y
        dir.current.copy(playerPos).sub(pos.current).normalize()
        setPhase('running')
      }
      return
    }

    if (phase === 'running') {
      pos.current.addScaledVector(dir.current, SPRINT_SPEED * delta)
      if (groupRef.current) {
        groupRef.current.position.copy(pos.current)
        groupRef.current.rotation.y = Math.atan2(dir.current.x, dir.current.z)
      }

      const playerPos = camera.position.clone()
      playerPos.y = pos.current.y
      const dist = pos.current.distanceTo(playerPos)

      if (dist < 1.0 && !damageDealt.current) {
        // Проверка LoS — если нет укрытия, урон
        raycaster.current.set(pos.current.clone().add(new THREE.Vector3(0, 1, 0)), dir.current)
        raycaster.current.far = 1.5
        const hits = raycaster.current.intersectObjects(scene.children, true)
        const blocked = hits.length > 0 && hits[0].distance < 1.0
        if (!blocked) {
          setHp(prev => Math.max(0, prev - DAMAGE))
        }
        damageDealt.current = true
        setPhase('done')
      }

      // Ушёл слишком далеко — исчезает
      if (pos.current.distanceTo(new THREE.Vector3(...startPosition)) > 30) {
        setPhase('done')
      }
    }
  })

  if (phase === 'done') return null

  return (
    <group ref={groupRef} position={startPosition}>
      <mesh position={[0, 0.9, 0]}>
        <capsuleGeometry args={[0.25, 1.1, 6, 8]} />
        <meshStandardMaterial color="#0a0505" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial color="#050202" roughness={0.8} />
      </mesh>
      <pointLight position={[0, 1.7, 0.3]} color="#ff0000" intensity={3} distance={4} decay={2} />
    </group>
  )
}
