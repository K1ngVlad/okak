import { useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { useAtomValue, useSetAtom, useAtom } from 'jotai'
import * as THREE from 'three'
import {
  gameStateAtom, hpAtom, roomChainAtom, currentRoomAtom, inventoryAtom,
  activeSlotAtom, speedMultAtom, flashMessageAtom
} from '../atoms/gameAtoms'
import { usePlayerMovement } from '../game/systems/usePlayerMovement'
import { useInteraction } from '../game/systems/useInteraction'
import { useAudio, tickAmbient, playSound } from '../game/systems/useAudio'
import RoomChain from './RoomChain'
import PlayerLight from './PlayerLight'

function Scene({ collidables }: { collidables: React.MutableRefObject<THREE.Object3D[]> }) {
  const gameState = useAtomValue(gameStateAtom)
  const setGameState = useSetAtom(gameStateAtom)
  const hp = useAtomValue(hpAtom)
  const setHp = useSetAtom(hpAtom)
  const roomChain = useAtomValue(roomChainAtom)

  usePlayerMovement(collidables)
  useInteraction()
  useAudio()

  // Смерть при HP=0
  useEffect(() => {
    if (hp <= 0 && gameState === 'playing') {
      setGameState('dead')
    }
  }, [hp, gameState])

  // Ambient tick
  useFrame((_, delta) => {
    if (gameState === 'playing') tickAmbient(delta)
  })

  // Inventory shortcuts
  const [inventory, setInventory] = useAtom(inventoryAtom)
  const [activeSlot, setActiveSlot] = useAtom(activeSlotAtom)
  const setSpeedMult = useSetAtom(speedMultAtom)
  const setFlash = useSetAtom(flashMessageAtom)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState !== 'playing') return
      if (e.code === 'Digit1') setActiveSlot(0)
      if (e.code === 'Digit2') setActiveSlot(1)
      if (e.code === 'Digit3') setActiveSlot(2)
      if (e.code === 'KeyF') {
        const item = inventory[activeSlot]
        if (!item) return
        if (item.type === 'medkit') {
          const inv = [...inventory] as typeof inventory
          inv[activeSlot] = null
          setInventory(inv as typeof inventory)
          setHp(prev => Math.min(100, prev + 40))
          playSound('pickup')
          setFlash('+40 HP')
        } else if (item.type === 'stimulant') {
          const inv = [...inventory] as typeof inventory
          inv[activeSlot] = null
          setInventory(inv as typeof inventory)
          setSpeedMult(1.5)
          playSound('pickup')
          setFlash('Стимулятор активирован!')
          setTimeout(() => setSpeedMult(1.0), 10_000)
        }
        // flashlight/lantern — не используются через F, PlayerLight читает activeSlot
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gameState, inventory, activeSlot])

  const setCurrentRoom = useSetAtom(currentRoomAtom)
  const { camera } = useThree()
  const scene = useThree(s => s.scene)

  useFrame((_, delta) => {
    if (!roomChain.length) return
    const currentRoom = roomChain.find(r => {
      const cos = Math.abs(Math.cos(r.worldRotationY))
      const sin = Math.abs(Math.sin(r.worldRotationY))
      const hwx = (cos * r.template.size.x + sin * r.template.size.z) / 2
      const hwz = (sin * r.template.size.x + cos * r.template.size.z) / 2
      return (
        camera.position.x > r.worldPosition.x - hwx &&
        camera.position.x < r.worldPosition.x + hwx &&
        camera.position.z > r.worldPosition.z - hwz &&
        camera.position.z < r.worldPosition.z + hwz
      )
    })
    if (!currentRoom) return
    setCurrentRoom(prev => prev !== currentRoom.roomNumber ? currentRoom.roomNumber : prev)

    // Smoothly lerp fog density toward the target for the current room type
    const fog = scene.fog as THREE.FogExp2
    if (!fog) return
    let targetDensity: number
    switch (currentRoom.template.ambientType) {
      case 'dark':       targetDensity = 0.32; break
      case 'dim':        targetDensity = 0.08; break
      case 'flickering': targetDensity = 0.06; break
      default:           targetDensity = 0.05; break
    }
    fog.density = THREE.MathUtils.lerp(fog.density, targetDensity, delta * 1.5)
  })

  if (gameState !== 'playing') return null

  return (
    <>
      <ambientLight intensity={0.12} />
      <RoomChain collidables={collidables} />
      <PlayerLight />
    </>
  )
}

type Props = {
  onHpChange: (hp: number) => void
}

export default function GameCanvas({ onHpChange }: Props) {
  const collidables = useRef<THREE.Object3D[]>([])
  const hp = useAtomValue(hpAtom)

  useEffect(() => { onHpChange(hp) }, [hp])

  return (
    <div className="game-canvas-wrapper">
      <Canvas
        camera={{ fov: 75, near: 0.1, far: 100 }}
        shadows
        gl={{ antialias: true, physicallyCorrectLights: false } as any}
        onCreated={({ scene }) => {
          scene.background = new THREE.Color('#050303')
          scene.fog = new THREE.FogExp2('#080808', 0.08)
        }}
      >
        <PointerLockControls />
        <Scene collidables={collidables} />
      </Canvas>
    </div>
  )
}
