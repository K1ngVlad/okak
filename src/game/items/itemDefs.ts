import type { ItemType } from '../../types'

export type ItemDef = {
  type: ItemType
  icon: string
  name: string
  description: string
  batteryMax?: number
}

export const ITEM_DEFS: Record<ItemType, ItemDef> = {
  medkit: {
    type: 'medkit',
    icon: '🩹',
    name: 'Аптечка',
    description: '+40 HP',
  },
  stimulant: {
    type: 'stimulant',
    icon: '💉',
    name: 'Стимулятор',
    description: 'Скорость ×1.5 / 10с',
  },
  flashlight: {
    type: 'flashlight',
    icon: '🔦',
    name: 'Фонарик',
    description: 'Освещает вперёд',
    batteryMax: 60,
  },
  lantern: {
    type: 'lantern',
    icon: '🏮',
    name: 'Фонарь',
    description: 'Освещает вокруг',
    batteryMax: 45,
  },
}
