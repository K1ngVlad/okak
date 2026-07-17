import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useAtom, useAtomValue } from 'jotai'
import * as THREE from 'three'
import { inventoryAtom, activeSlotAtom } from '../atoms/gameAtoms'

export default function PlayerLight() {
  const { camera } = useThree()
  const [inventory, setInventory] = useAtom(inventoryAtom)
  const activeSlot = useAtomValue(activeSlotAtom)
  const spotRef = useRef<THREE.SpotLight>(null!)
  const pointRef = useRef<THREE.PointLight>(null!)
  const drainTimer = useRef(0)

  const activeItem = inventory[activeSlot]
  const isFlashlight = activeItem?.type === 'flashlight'
  const isLantern = activeItem?.type === 'lantern'
  const hasLight = isFlashlight || isLantern

  useFrame((_, delta) => {
    if (!hasLight || !activeItem?.batteryRemaining) return

    drainTimer.current += delta
    if (drainTimer.current >= 1) {
      drainTimer.current = 0
      const newBattery = (activeItem.batteryRemaining ?? 0) - 1
      if (newBattery <= 0) {
        const inv = [...inventory] as typeof inventory
        inv[activeSlot] = null
        setInventory(inv as typeof inventory)
      } else {
        const inv = [...inventory] as typeof inventory
        inv[activeSlot] = { ...activeItem, batteryRemaining: newBattery }
        setInventory(inv as typeof inventory)
      }
    }

    // Позиция — перед камерой чуть ниже
    if (spotRef.current) {
      const fwd = new THREE.Vector3()
      camera.getWorldDirection(fwd)
      spotRef.current.position.copy(camera.position).add(fwd.multiplyScalar(0.3))
      spotRef.current.target.position.copy(camera.position).add(fwd.multiplyScalar(5))
      spotRef.current.target.updateMatrixWorld()
    }
    if (pointRef.current) {
      pointRef.current.position.copy(camera.position)
    }
  })

  if (!hasLight) return null

  if (isFlashlight) {
    return (
      <>
        <spotLight
          ref={spotRef}
          color="#ffe8cc"
          intensity={8}
          distance={20}
          angle={Math.PI / 7}
          penumbra={0.3}
          decay={2}
          castShadow
        />
      </>
    )
  }

  return (
    <pointLight
      ref={pointRef}
      color="#ffe0aa"
      intensity={3}
      distance={8}
      decay={2}
    />
  )
}
