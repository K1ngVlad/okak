import { useEffect, useRef } from 'react'
import { useAtomValue, useAtom } from 'jotai'
import {
  hpAtom, coinsAtom, currentRoomAtom,
  hasKeyAtom, interactPromptAtom, flashMessageAtom
} from '../atoms/gameAtoms'
import Inventory from './Inventory'

export default function HUD() {
  const hp = useAtomValue(hpAtom)
  const coins = useAtomValue(coinsAtom)
  const currentRoom = useAtomValue(currentRoomAtom)
  const hasKey = useAtomValue(hasKeyAtom)
  const interactPrompt = useAtomValue(interactPromptAtom)
  const [flashMessage, setFlash] = useAtom(flashMessageAtom)
  const flashKey = useRef(0)

  useEffect(() => {
    if (flashMessage) {
      flashKey.current += 1
      const t = setTimeout(() => setFlash(null), 2000)
      return () => clearTimeout(t)
    }
  }, [flashMessage])

  const hpPct = Math.max(0, Math.min(100, hp))
  const hpColor = hpPct > 60 ? '#4ade80' : hpPct > 30 ? '#facc15' : '#ef4444'

  return (
    <>
      <div className="hud-overlay">
        <div className="hud-top">
          <span className="hud-room-number">Комната {currentRoom}</span>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            {hasKey && <span className="key-indicator">Ключ</span>}
            <span className="hud-coins">◈ {coins}</span>
          </div>
        </div>
        <div className="hud-bottom">
          <div className="hp-bar-container">
            <span className="hp-label">HP</span>
            <div className="hp-bar-outer">
              <div
                className="hp-bar-inner"
                style={{ width: `${hpPct}%`, background: hpColor }}
              />
            </div>
            <span style={{ fontSize: 11, color: '#888', marginLeft: 4 }}>{Math.round(hp)}</span>
          </div>
          <Inventory />
        </div>
      </div>

      {/* Crosshair */}
      <div className="crosshair" />

      {/* Interact prompt */}
      {interactPrompt && (
        <div className="interact-prompt">{interactPrompt}</div>
      )}

      {/* Flash message */}
      {flashMessage && (
        <div key={flashKey.current} className="flash-message">{flashMessage}</div>
      )}

      {/* Heartbeat overlay */}
      {hp < 30 && (
        <div className="heartbeat-overlay" />
      )}
    </>
  )
}
