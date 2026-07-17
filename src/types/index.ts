import * as THREE from 'three'

export type GameState = 'menu' | 'playing' | 'dead' | 'paused'

export type ExitDirection = 'north' | 'east' | 'south' | 'west'
export type AmbientType = 'normal' | 'dim' | 'dark' | 'flickering'

export type SpawnPoint = {
  localPosition: [number, number, number]
  types: Array<'item' | 'coin' | 'mine' | 'static_entity' | 'patroller' | 'furniture'>
  probability: number
}

export type LightConfig = {
  type: 'point' | 'spot' | 'ambient'
  position: [number, number, number]
  color: string
  intensity: number
  distance?: number
}

export type WaypointConfig = {
  localPosition: [number, number, number]
}

export type RoomTemplate = {
  id: string
  size: THREE.Vector3
  entryOffset: THREE.Vector3
  exitOffset: THREE.Vector3
  exitDirection: ExitDirection
  spawnPoints: SpawnPoint[]
  lightSetup: LightConfig[]
  ambientType: AmbientType
  waypoints?: WaypointConfig[]
}

export type ItemType = 'medkit' | 'stimulant' | 'flashlight' | 'lantern'
export type EntityType = 'mine' | 'static_entity' | 'patroller' | 'sprinter'

export type ItemInstance = {
  id: string
  type: ItemType
  worldPosition: THREE.Vector3
  collected: boolean
}

export type EntityInstance = {
  id: string
  type: EntityType
  worldPosition: THREE.Vector3
  defeated: boolean
  waypoints?: THREE.Vector3[]
}

export type CoinInstance = {
  id: string
  worldPosition: THREE.Vector3
  collected: boolean
}

export type LockType = 'none' | 'key' | 'lever' | 'multi_lever'

export type RoomInstance = {
  template: RoomTemplate
  worldPosition: THREE.Vector3
  worldRotationY: number
  roomNumber: number
  entities: EntityInstance[]
  items: ItemInstance[]
  coins: CoinInstance[]
  lockType: LockType
  leverStates: boolean[]
  exitUnlocked: boolean
  keyCollected: boolean
}

export type InventoryItem = {
  type: ItemType
  batteryRemaining?: number
}
