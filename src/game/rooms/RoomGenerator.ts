import * as THREE from 'three'
import { v4 as uuidv4 } from 'uuid'
import type { RoomInstance, RoomTemplate, EntityInstance, ItemInstance, CoinInstance, LockType } from '../../types'
import { ROOM_TEMPLATES, FALLBACK_TEMPLATE } from './roomTemplates'

const DIRS = ['north', 'east', 'south', 'west'] as const
type Dir = typeof DIRS[number]
const OPPOSITE: Record<Dir, Dir> = { north: 'south', south: 'north', east: 'west', west: 'east' }

function getLocalDir(offset: THREE.Vector3): Dir {
  const ax = Math.abs(offset.x), az = Math.abs(offset.z)
  if (az >= ax) return offset.z > 0 ? 'south' : 'north'
  return offset.x > 0 ? 'east' : 'west'
}

// Rotation so that the template's local entry direction faces `prevWorldExitDir` in world space
function calcRoomRotation(prevWorldExitDir: Dir, tmpl: RoomTemplate): number {
  const neededEntryWorldDir = OPPOSITE[prevWorldExitDir]
  const localEntryDir = getLocalDir(tmpl.entryOffset)
  const fromIdx = DIRS.indexOf(localEntryDir)
  const toIdx = DIRS.indexOf(neededEntryWorldDir)
  const steps = (toIdx - fromIdx + 4) % 4
  return -steps * (Math.PI / 2)
}

// World exit direction of a placed room
function getWorldExitDir(tmpl: RoomTemplate, worldRotY: number): Dir {
  const localExitDir = getLocalDir(tmpl.exitOffset)
  const fromIdx = DIRS.indexOf(localExitDir)
  const steps = Math.round(-worldRotY / (Math.PI / 2))
  return DIRS[(fromIdx + steps + 40) % 4]
}

function rotateY(v: THREE.Vector3, angle: number): THREE.Vector3 {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return new THREE.Vector3(
    v.x * cos + v.z * sin,
    v.y,
    -v.x * sin + v.z * cos
  )
}

function aabbOverlap(
  posA: THREE.Vector3, sizeA: THREE.Vector3, rotYA: number,
  posB: THREE.Vector3, sizeB: THREE.Vector3, rotYB: number
): boolean {
  // Compute world-space AABB extents accounting for Y-axis rotation
  const eps = 0.01
  const cosA = Math.abs(Math.cos(rotYA)), sinA = Math.abs(Math.sin(rotYA))
  const wxA = cosA * sizeA.x + sinA * sizeA.z
  const wzA = sinA * sizeA.x + cosA * sizeA.z
  const cosB = Math.abs(Math.cos(rotYB)), sinB = Math.abs(Math.sin(rotYB))
  const wxB = cosB * sizeB.x + sinB * sizeB.z
  const wzB = sinB * sizeB.x + cosB * sizeB.z
  const ax1 = posA.x - wxA / 2 + eps, ax2 = posA.x + wxA / 2 - eps
  const az1 = posA.z - wzA / 2 + eps, az2 = posA.z + wzA / 2 - eps
  const bx1 = posB.x - wxB / 2,       bx2 = posB.x + wxB / 2
  const bz1 = posB.z - wzB / 2,       bz2 = posB.z + wzB / 2
  return ax1 < bx2 && ax2 > bx1 && az1 < bz2 && az2 > bz1
}

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function worldPosFromTemplate(
  template: RoomTemplate,
  rotY: number,
  targetEntryWorld: THREE.Vector3
): THREE.Vector3 {
  const rotatedEntry = rotateY(template.entryOffset.clone(), rotY)
  return new THREE.Vector3(
    targetEntryWorld.x - rotatedEntry.x,
    0,
    targetEntryWorld.z - rotatedEntry.z
  )
}

function spawnContent(
  template: RoomTemplate,
  worldPos: THREE.Vector3,
  rotY: number,
  _roomNumber: number
): { entities: EntityInstance[]; items: ItemInstance[]; coins: CoinInstance[] } {
  const entities: EntityInstance[] = []
  const items: ItemInstance[] = []
  const coins: CoinInstance[] = []

  for (const sp of template.spawnPoints) {
    if (Math.random() > sp.probability) continue

    const localP = new THREE.Vector3(...sp.localPosition)
    const worldP = worldPos.clone().add(rotateY(localP, rotY))

    const availableTypes = shuffled(sp.types)
    const chosen = availableTypes[0]

    switch (chosen) {
      case 'mine':
      case 'static_entity':
      case 'patroller': {
        const waypoints = template.waypoints?.map(wp => {
          const lp = new THREE.Vector3(...wp.localPosition)
          return worldPos.clone().add(rotateY(lp, rotY))
        })
        entities.push({ id: uuidv4(), type: chosen, worldPosition: worldP.clone(), defeated: false, waypoints })
        break
      }
      case 'item': {
        const itemTypes: ItemInstance['type'][] = ['medkit', 'stimulant', 'flashlight', 'lantern']
        const weights = [0.5, 0.25, 0.15, 0.1]
        const r = Math.random()
        let cum = 0
        let picked: ItemInstance['type'] = 'medkit'
        for (let i = 0; i < itemTypes.length; i++) {
          cum += weights[i]
          if (r < cum) { picked = itemTypes[i]; break }
        }
        items.push({ id: uuidv4(), type: picked, worldPosition: worldP.clone(), collected: false })
        break
      }
      case 'coin': {
        const count = Math.random() < 0.3 ? 3 : 1
        for (let i = 0; i < count; i++) {
          const offset = new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8)
          coins.push({ id: uuidv4(), worldPosition: worldP.clone().add(offset), collected: false })
        }
        break
      }
    }
  }

  return { entities, items, coins }
}

function decideLock(roomNumber: number): LockType {
  if (roomNumber < 3) return 'none'
  const r = Math.random()
  if (r < 0.15) return 'key'
  if (r < 0.25) return 'lever'
  return 'none'
}

export function generateNextRoom(existingRooms: RoomInstance[], roomNumber: number): RoomInstance {
  if (existingRooms.length === 0) {
    const template = ROOM_TEMPLATES.find(t => t.id === 'room_small') ?? FALLBACK_TEMPLATE
    const worldPos = new THREE.Vector3(0, 0, 0)
    const rotY = 0
    const { entities, items, coins } = spawnContent(template, worldPos, rotY, roomNumber)
    return {
      template, worldPosition: worldPos, worldRotationY: rotY,
      roomNumber, entities, items, coins,
      lockType: 'none', leverStates: [], exitUnlocked: true, keyCollected: false,
    }
  }

  const prev = existingRooms[existingRooms.length - 1]
  const prevExitLocal = prev.template.exitOffset.clone()
  const prevExitWorld = prev.worldPosition.clone().add(rotateY(prevExitLocal, prev.worldRotationY))
  const prevWorldExitDir = getWorldExitDir(prev.template, prev.worldRotationY)

  const candidates = shuffled(ROOM_TEMPLATES)
  let chosenTemplate: RoomTemplate | null = null
  let chosenPos: THREE.Vector3 | null = null
  let chosenRotY = 0

  for (const tmpl of candidates) {
    const rotY = calcRoomRotation(prevWorldExitDir, tmpl)
    const pos = worldPosFromTemplate(tmpl, rotY, prevExitWorld)
    let overlaps = false
    for (const room of existingRooms) {
      if (aabbOverlap(pos, tmpl.size, rotY, room.worldPosition, room.template.size, room.worldRotationY)) {
        overlaps = true
        break
      }
    }
    if (!overlaps) {
      chosenTemplate = tmpl
      chosenPos = pos
      chosenRotY = rotY
      break
    }
  }

  if (!chosenTemplate || !chosenPos) {
    chosenTemplate = FALLBACK_TEMPLATE
    chosenRotY = calcRoomRotation(prevWorldExitDir, FALLBACK_TEMPLATE)
    chosenPos = worldPosFromTemplate(FALLBACK_TEMPLATE, chosenRotY, prevExitWorld)
  }

  const { entities, items, coins } = spawnContent(chosenTemplate, chosenPos, chosenRotY, roomNumber)
  const lockType = decideLock(roomNumber)

  return {
    template: chosenTemplate,
    worldPosition: chosenPos,
    worldRotationY: chosenRotY,
    roomNumber,
    entities, items, coins,
    lockType,
    leverStates: lockType === 'lever' ? [false] : lockType === 'multi_lever' ? [false, false] : [],
    exitUnlocked: lockType === 'none',
    keyCollected: false,
  }
}

const WINDOW_SIZE = 6
const AHEAD = 4
const BEHIND = 2

export function initRoomChain(): RoomInstance[] {
  const chain: RoomInstance[] = []
  for (let i = 0; i < WINDOW_SIZE; i++) {
    chain.push(generateNextRoom(chain, i + 1))
  }
  return chain
}

export function advanceRoomChain(chain: RoomInstance[]): RoomInstance[] {
  const newChain = chain.slice(1)
  const nextNumber = newChain[newChain.length - 1].roomNumber + 1
  newChain.push(generateNextRoom(newChain, nextNumber))
  return newChain
}

export { WINDOW_SIZE, AHEAD, BEHIND }
