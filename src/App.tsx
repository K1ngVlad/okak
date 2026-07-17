import { useAtomValue, useAtom } from 'jotai'
import { useEffect } from 'react'
import { gameStateAtom } from './atoms/gameAtoms'
import MainMenu from './components/MainMenu'
import GameCanvas from './components/GameCanvas'
import HUD from './components/HUD'
import DeathScreen from './components/DeathScreen'
import PauseMenu from './components/PauseMenu'

function PauseKeyListener() {
  const [gameState, setGameState] = useAtom(gameStateAtom)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      if (gameState === 'playing') setGameState('paused')
      else if (gameState === 'paused') setGameState('playing')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gameState, setGameState])

  return null
}

export default function App() {
  const gameState = useAtomValue(gameStateAtom)

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: '#000' }}>
      {/* 3D canvas: монтируем при первом старте игры и держим */}
      {gameState !== 'menu' && (
        <GameCanvas onHpChange={() => {}} />
      )}

      {gameState === 'menu' && <MainMenu />}

      {(gameState === 'playing' || gameState === 'paused') && (
        <>
          <HUD />
          <PauseKeyListener />
        </>
      )}

      {gameState === 'paused' && <PauseMenu />}

      {gameState === 'dead' && <DeathScreen />}
    </div>
  )
}
