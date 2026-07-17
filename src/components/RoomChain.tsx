import { useRef, useEffect } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import * as THREE from 'three'
import { roomChainAtom, currentRoomAtom } from '../atoms/gameAtoms'
import { advanceRoomChain } from '../game/rooms/RoomGenerator'
import RoomMesh from './RoomMesh'
import Mine from '../game/entities/Mine'
import StaticEntity from '../game/entities/StaticEntity'
import Patroller from '../game/entities/Patroller'
import Sprinter from '../game/entities/Sprinter'
import PickupItem from '../game/items/PickupItem'
import CoinPickup from '../game/items/CoinPickup'

type Props = {
  collidables: React.MutableRefObject<THREE.Object3D[]>
}

export default function RoomChain({ collidables }: Props) {
  const [roomChain, setRoomChain] = useAtom(roomChainAtom)
  const currentRoom = useAtomValue(currentRoomAtom)
  const lastAdvancedRoom = useRef(0)

  useEffect(() => {
    if (currentRoom > lastAdvancedRoom.current && roomChain.length > 0) {
      const currentIndex = roomChain.findIndex(r => r.roomNumber === currentRoom)
      // Если игрок уже в 3-й комнате от конца окна — сдвигаем
      if (currentIndex >= roomChain.length - 2) {
        lastAdvancedRoom.current = currentRoom
        setRoomChain(prev => advanceRoomChain(prev))
      }
    }
  }, [currentRoom, roomChain.length])

  const handleRoomAdvance = () => {
    setRoomChain(prev => advanceRoomChain(prev))
  }

  return (
    <>
      {roomChain.map(room => (
        <group key={room.roomNumber}>
          <RoomMesh
            room={room}
            collidables={collidables}
            onRoomAdvance={handleRoomAdvance}
          />

          {/* Сущности */}
          {room.entities.filter(e => !e.defeated).map(entity => {
            const pos: [number, number, number] = [
              entity.worldPosition.x,
              entity.worldPosition.y,
              entity.worldPosition.z,
            ]
            if (entity.type === 'mine') return <Mine key={entity.id} id={entity.id} position={[pos[0], pos[1] + 0.15, pos[2]]} roomNumber={room.roomNumber} />
            if (entity.type === 'static_entity') return <StaticEntity key={entity.id} id={entity.id} position={pos} />
            if (entity.type === 'patroller') return (
              <Patroller
                key={entity.id}
                id={entity.id}
                position={pos}
                waypoints={entity.waypoints?.map(w => [w.x, w.y, w.z] as [number, number, number]) ?? [pos]}
              />
            )
            if (entity.type === 'sprinter') return (
              <Sprinter key={entity.id} id={entity.id} startPosition={pos} />
            )
            return null
          })}

          {/* Предметы */}
          {room.items.filter(i => !i.collected).map(item => (
            <PickupItem
              key={item.id}
              id={item.id}
              type={item.type}
              position={[item.worldPosition.x, item.worldPosition.y + 0.4, item.worldPosition.z]}
              roomNumber={room.roomNumber}
            />
          ))}

          {/* Монеты */}
          {room.coins.filter(c => !c.collected).map(coin => (
            <CoinPickup
              key={coin.id}
              id={coin.id}
              position={[coin.worldPosition.x, coin.worldPosition.y + 0.25, coin.worldPosition.z]}
              roomNumber={room.roomNumber}
            />
          ))}
        </group>
      ))}
    </>
  )
}
