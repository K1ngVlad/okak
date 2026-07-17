import { useEffect } from 'react'
import { useAtom } from 'jotai'
import { gameStateAtom } from '../atoms/gameAtoms'

export default function PauseMenu() {
  const [gameState, setGameState] = useAtom(gameStateAtom)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setGameState(prev => prev === 'paused' ? 'playing' : prev === 'playing' ? 'paused' : prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setGameState])

  if (gameState !== 'paused') return null

  return (
    <div className="screen-overlay pause-menu">
      <h2>ПАУЗА</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
        <button className="menu-btn" onClick={() => setGameState('playing')}>
          Продолжить
        </button>
        <button className="menu-btn" onClick={() => setGameState('menu')} style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
          Главное меню
        </button>
      </div>
      <div style={{ marginTop: 32, fontSize: 11, color: '#333', letterSpacing: 2, lineHeight: 2 }}>
        <div>WASD — движение &nbsp;|&nbsp; SHIFT — спринт</div>
        <div>E — взаимодействие &nbsp;|&nbsp; F — использовать предмет</div>
        <div>1/2/3 — выбор слота</div>
      </div>
    </div>
  )
}
