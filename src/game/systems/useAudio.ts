import { useEffect } from 'react'
import { Howl } from 'howler'
import { useAtomValue } from 'jotai'
import { gameStateAtom, hpAtom } from '../../atoms/gameAtoms'

export const AUDIO_PATHS = {
  bgm: '/audio/bgm.mp3',
  footstep: '/audio/footstep.mp3',
  doorCreak: '/audio/door_creak.mp3',
  explosion: '/audio/explosion.mp3',
  heartbeat: '/audio/heartbeat.mp3',
  entityHum: '/audio/entity_hum.mp3',
  pickup: '/audio/pickup.mp3',
  coinPickup: '/audio/coin.mp3',
  itemPickup: '/audio/item_pickup.mp3',
  keyPickup: '/audio/key_pickup.mp3',
  lever: '/audio/lever.mp3',
  patrollerChase: '/audio/patroller_chase.mp3',
  ambient: [
    '/audio/ambient_1.mp3',
    '/audio/ambient_2.mp3',
    '/audio/ambient_3.mp3',
  ],
}

let bgmInstance: Howl | null = null
let heartbeatInstance: Howl | null = null
let heartbeatActive = false

export function playSound(type: keyof Omit<typeof AUDIO_PATHS, 'ambient' | 'bgm' | 'heartbeat'>) {
  const path = AUDIO_PATHS[type]
  if (!path) return
  const h = new Howl({ src: [path as string], volume: 0.6, onloaderror: () => {} })
  h.play()
}

export function initAudio() {
  if (!bgmInstance) {
    bgmInstance = new Howl({ src: [AUDIO_PATHS.bgm], loop: true, volume: 0.25, onloaderror: () => {} })
    bgmInstance.play()
  }
}

export function stopAudio() {
  bgmInstance?.stop()
  bgmInstance = null
  heartbeatInstance?.stop()
  heartbeatInstance = null
  heartbeatActive = false
}

export function useAudio() {
  const gameState = useAtomValue(gameStateAtom)
  const hp = useAtomValue(hpAtom)

  useEffect(() => {
    if (gameState === 'playing') initAudio()
    if (gameState === 'dead' || gameState === 'menu') stopAudio()
  }, [gameState])

  useEffect(() => {
    if (hp < 30 && gameState === 'playing' && !heartbeatActive) {
      heartbeatActive = true
      heartbeatInstance = new Howl({ src: [AUDIO_PATHS.heartbeat], loop: true, volume: 0.5, onloaderror: () => {} })
      heartbeatInstance.play()
    } else if ((hp >= 30 || gameState !== 'playing') && heartbeatActive) {
      heartbeatActive = false
      heartbeatInstance?.stop()
      heartbeatInstance = null
    }
  }, [hp, gameState])
}

let ambientTimerGlobal = 15 + Math.random() * 30

export function tickAmbient(delta: number) {
  ambientTimerGlobal -= delta
  if (ambientTimerGlobal <= 0) {
    const randomPath = AUDIO_PATHS.ambient[Math.floor(Math.random() * AUDIO_PATHS.ambient.length)]
    const h = new Howl({ src: [randomPath], volume: 0.2 + Math.random() * 0.2, onloaderror: () => {} })
    h.play()
    ambientTimerGlobal = 15 + Math.random() * 30
  }
}
