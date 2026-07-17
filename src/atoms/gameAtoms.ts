import { atom } from 'jotai'
import type { GameState, InventoryItem, RoomInstance } from '../types'

export const gameStateAtom = atom<GameState>('menu')

export const hpAtom = atom<number>(100)

export const coinsAtom = atom<number>(0)

export const currentRoomAtom = atom<number>(1)

export const inventoryAtom = atom<[InventoryItem | null, InventoryItem | null, InventoryItem | null]>([null, null, null])

export const activeSlotAtom = atom<0 | 1 | 2>(0)

export const hasKeyAtom = atom<boolean>(false)

export const speedMultAtom = atom<number>(1.0)

export const roomChainAtom = atom<RoomInstance[]>([])

export const interactPromptAtom = atom<string | null>(null)

export const isLockedAtom = atom<boolean>(false)

export const flashMessageAtom = atom<string | null>(null)
