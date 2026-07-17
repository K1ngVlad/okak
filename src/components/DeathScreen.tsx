import { useAtomValue, useSetAtom } from 'jotai'
import { gameStateAtom, currentRoomAtom, hpAtom, coinsAtom, inventoryAtom, hasKeyAtom, roomChainAtom, speedMultAtom, activeSlotAtom } from '../atoms/gameAtoms'
import { initRoomChain } from '../game/rooms/RoomGenerator'

export default function DeathScreen() {
  const currentRoom = useAtomValue(currentRoomAtom)
  const coins = useAtomValue(coinsAtom)
  const setGameState = useSetAtom(gameStateAtom)
  const setHp = useSetAtom(hpAtom)
  const setCoins = useSetAtom(coinsAtom)
  const setCurrentRoom = useSetAtom(currentRoomAtom)
  const setInventory = useSetAtom(inventoryAtom)
  const setHasKey = useSetAtom(hasKeyAtom)
  const setRoomChain = useSetAtom(roomChainAtom)
  const setSpeedMult = useSetAtom(speedMultAtom)
  const setActiveSlot = useSetAtom(activeSlotAtom)

  const restart = () => {
    setHp(100)
    setCoins(0)
    setCurrentRoom(1)
    setInventory([null, null, null])
    setHasKey(false)
    setSpeedMult(1.0)
    setActiveSlot(0)
    setRoomChain(initRoomChain())
    setGameState('playing')
  }

  const toMenu = () => setGameState('menu')

  return (
    <div className="screen-overlay death-screen">
      <h2>ВЫ ПОГИБЛИ</h2>
      <p className="death-room">Комната {currentRoom} &nbsp;·&nbsp; Монеты: {coins}</p>
      <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
        <button className="menu-btn" onClick={restart}>
          Попробовать снова
        </button>
        <button className="menu-btn" onClick={toMenu} style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
          Главное меню
        </button>
      </div>
    </div>
  )
}
