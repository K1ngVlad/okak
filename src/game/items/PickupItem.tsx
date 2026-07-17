import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSetAtom, useAtomValue } from 'jotai'
import * as THREE from 'three'
import { inventoryAtom, roomChainAtom, flashMessageAtom } from '../../atoms/gameAtoms'
import { registerInteractable, unregisterInteractable } from '../systems/useInteraction'
import { playSound } from '../systems/useAudio'
import { ITEM_DEFS } from './itemDefs'
import type { ItemType } from '../../types'

type Props = {
  id: string
  type: ItemType
  position: [number, number, number]
  roomNumber: number
}

const ITEM_COLORS: Record<ItemType, string> = {
  medkit: '#cc3333',
  stimulant: '#33aacc',
  flashlight: '#ccaa33',
  lantern: '#cc8833',
}

export default function PickupItem({ id, type, position, roomNumber }: Props) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const inventory = useAtomValue(inventoryAtom)
  const setInventory = useSetAtom(inventoryAtom)
  const setRoomChain = useSetAtom(roomChainAtom)
  const setFlash = useSetAtom(flashMessageAtom)
  const def = ITEM_DEFS[type]

  useFrame((state) => {
    if (!meshRef.current) return
    meshRef.current.rotation.y = state.clock.elapsedTime * 1.5
    meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2) * 0.08
  })

  useEffect(() => {
    if (!meshRef.current) return
    registerInteractable({
      id,
      object: meshRef.current,
      label: `Подобрать ${def.name}`,
      onInteract: () => {
        // Найти свободный слот
        const inv = [...inventory] as typeof inventory
        const freeSlot = inv.findIndex(s => s === null)
        if (freeSlot === -1) {
          setFlash('Инвентарь переполнен')
          return
        }
        inv[freeSlot] = { type, batteryRemaining: def.batteryMax }
        setInventory(inv as [typeof inv[0], typeof inv[0], typeof inv[0]])
        playSound('itemPickup')
        // Пометить как собранный
        setRoomChain(prev => prev.map(r => {
          if (r.roomNumber !== roomNumber) return r
          return { ...r, items: r.items.map(i => i.id === id ? { ...i, collected: true } : i) }
        }))
        unregisterInteractable(id)
      }
    })
    return () => unregisterInteractable(id)
  }, [id, inventory])

  return (
    <mesh ref={meshRef} position={position} castShadow>
      <boxGeometry args={[0.25, 0.25, 0.25]} />
      <meshStandardMaterial color={ITEM_COLORS[type]} emissive={ITEM_COLORS[type]} emissiveIntensity={0.3} />
      <pointLight color={ITEM_COLORS[type]} intensity={0.8} distance={2} decay={2} />
    </mesh>
  )
}
