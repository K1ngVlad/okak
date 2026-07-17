import { useSetAtom } from 'jotai'
import { gameStateAtom, hpAtom, coinsAtom, currentRoomAtom, inventoryAtom, hasKeyAtom, roomChainAtom, speedMultAtom, activeSlotAtom } from '../atoms/gameAtoms'
import { initRoomChain } from '../game/rooms/RoomGenerator'

export default function MainMenu() {
  const setGameState = useSetAtom(gameStateAtom)
  const setHp = useSetAtom(hpAtom)
  const setCoins = useSetAtom(coinsAtom)
  const setCurrentRoom = useSetAtom(currentRoomAtom)
  const setInventory = useSetAtom(inventoryAtom)
  const setHasKey = useSetAtom(hasKeyAtom)
  const setRoomChain = useSetAtom(roomChainAtom)
  const setSpeedMult = useSetAtom(speedMultAtom)
  const setActiveSlot = useSetAtom(activeSlotAtom)

  const startGame = () => {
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

  return (
    <div className="screen-overlay main-menu">
      <h1>GIGA</h1>
      <p>Дойди как можно дальше</p>
      <button className="menu-btn" onClick={startGame}>
        Начать игру
      </button>
      <div style={{ marginTop: 32, fontSize: 11, color: '#333', letterSpacing: 2, lineHeight: 2 }}>
        <div>WASD — движение &nbsp;|&nbsp; SHIFT — спринт</div>
        <div>МЫШЬ — взгляд &nbsp;|&nbsp; E — взаимодействие</div>
        <div>1/2/3 — слоты инвентаря &nbsp;|&nbsp; F — использовать</div>
        <div>ESC — пауза</div>
      </div>
    </div>
  )
}
