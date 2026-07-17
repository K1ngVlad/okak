import * as THREE from 'three'
import type { RoomTemplate, SpawnPoint, LightConfig } from '../../types'

const dim = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const pt = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

function pointLight(x: number, y: number, z: number, color = '#ffddaa', intensity = 2.5, distance = 20): LightConfig {
  return { type: 'point', position: [x, y, z], color, intensity, distance }
}

function spawnPoint(
  x: number, y: number, z: number,
  types: SpawnPoint['types'],
  probability: number
): SpawnPoint {
  return { localPosition: [x, y, z], types, probability }
}

const ROOM_HEIGHT = 3

// All rooms use width=8 so connections are seamless (no gaps at room transitions)
export const ROOM_TEMPLATES: RoomTemplate[] = [
  // ─── Прямой коридор ─────────────────────────────────────────────────────
  {
    id: 'corridor_straight',
    size: dim(8, ROOM_HEIGHT, 10),
    entryOffset: pt(0, 0, 5),
    exitOffset: pt(0, 0, -5),
    exitDirection: 'north',
    ambientType: 'dim',
    lightSetup: [pointLight(0, 2.5, 0, '#ffddaa', 2.5, 18)],
    spawnPoints: [
      spawnPoint(0, 0, 0, ['mine'], 0.55),
      spawnPoint(2, 0, -2, ['coin'], 0.45),
      spawnPoint(-2, 0, 2, ['item', 'coin'], 0.35),
    ],
  },

  // ─── Длинный коридор ────────────────────────────────────────────────────
  {
    id: 'corridor_long',
    size: dim(8, ROOM_HEIGHT, 16),
    entryOffset: pt(0, 0, 8),
    exitOffset: pt(0, 0, -8),
    exitDirection: 'north',
    ambientType: 'dim',
    lightSetup: [
      pointLight(0, 2.5, 3, '#ffddaa', 2.0, 14),
      pointLight(0, 2.5, -3, '#ffddaa', 2.0, 14),
    ],
    spawnPoints: [
      spawnPoint(0, 0, 4, ['mine'], 0.55),
      spawnPoint(2.5, 0, 0, ['coin'], 0.5),
      spawnPoint(-2.5, 0, -4, ['mine'], 0.4),
      spawnPoint(0, 0, -2, ['item'], 0.3),
    ],
  },

  // ─── Маленькая комната ───────────────────────────────────────────────────
  {
    id: 'room_small',
    size: dim(8, ROOM_HEIGHT, 8),
    entryOffset: pt(0, 0, 4),
    exitOffset: pt(0, 0, -4),
    exitDirection: 'north',
    ambientType: 'normal',
    lightSetup: [
      pointLight(0, 2.6, 0, '#ffe8cc', 3.0, 20),
    ],
    spawnPoints: [
      spawnPoint(-2.5, 0, 1, ['item'], 0.5),
      spawnPoint(2.5, 0, 1, ['coin'], 0.5),
      spawnPoint(-2.5, 0, -1, ['mine'], 0.3),
      spawnPoint(2.5, 0, -1, ['item', 'coin'], 0.4),
      spawnPoint(0, 0, 1.5, ['coin'], 0.5),
      spawnPoint(0, 0, -1.5, ['coin'], 0.3),
    ],
  },

  // ─── Большая комната ─────────────────────────────────────────────────────
  {
    id: 'room_large',
    size: dim(8, ROOM_HEIGHT, 14),
    entryOffset: pt(0, 0, 7),
    exitOffset: pt(0, 0, -7),
    exitDirection: 'north',
    ambientType: 'normal',
    lightSetup: [
      pointLight(-2, 2.6, 3, '#ffe8cc', 2.5, 20),
      pointLight(2, 2.6, -3, '#ffe8cc', 2.5, 20),
    ],
    spawnPoints: [
      spawnPoint(-3, 0, 3, ['patroller'], 0.7),
      spawnPoint(3, 0, 3, ['item'], 0.5),
      spawnPoint(-3, 0, -3, ['mine'], 0.5),
      spawnPoint(3, 0, -3, ['coin'], 0.6),
      spawnPoint(0, 0, 0, ['static_entity'], 0.5),
      spawnPoint(-2, 0, 0, ['coin'], 0.5),
      spawnPoint(2, 0, 0, ['coin'], 0.5),
    ],
    waypoints: [
      { localPosition: [-3, 0, 3] },
      { localPosition: [3, 0, 3] },
      { localPosition: [3, 0, -3] },
      { localPosition: [-3, 0, -3] },
    ],
  },

  // ─── Тёмная комната ──────────────────────────────────────────────────────
  {
    id: 'room_dark',
    size: dim(8, ROOM_HEIGHT, 8),
    entryOffset: pt(0, 0, 4),
    exitOffset: pt(0, 0, -4),
    exitDirection: 'north',
    ambientType: 'dark',
    lightSetup: [],
    spawnPoints: [
      spawnPoint(-2, 0, 1, ['static_entity'], 0.8),
      spawnPoint(2, 0, -1, ['static_entity'], 0.7),
      spawnPoint(0, 0, 0, ['mine'], 0.5),
      spawnPoint(-2.5, 0, -2, ['coin'], 0.4),
      spawnPoint(2.5, 0, 2, ['coin'], 0.4),
    ],
  },

  // ─── Поворот налево ──────────────────────────────────────────────────────
  {
    id: 'turn_left',
    size: dim(8, ROOM_HEIGHT, 8),
    entryOffset: pt(0, 0, 4),
    exitOffset: pt(-4, 0, 0),
    exitDirection: 'west',
    ambientType: 'dim',
    lightSetup: [pointLight(0, 2.5, 0, '#ffddaa', 2.5, 16)],
    spawnPoints: [
      spawnPoint(-1, 0, 1, ['coin'], 0.5),
      spawnPoint(1, 0, -1, ['mine'], 0.4),
      spawnPoint(-1, 0, -1, ['item', 'coin'], 0.35),
      spawnPoint(-2, 0, 2, ['static_entity'], 0.45),
    ],
  },

  // ─── Поворот направо ─────────────────────────────────────────────────────
  {
    id: 'turn_right',
    size: dim(8, ROOM_HEIGHT, 8),
    entryOffset: pt(0, 0, 4),
    exitOffset: pt(4, 0, 0),
    exitDirection: 'east',
    ambientType: 'dim',
    lightSetup: [pointLight(0, 2.5, 0, '#ffddaa', 2.5, 16)],
    spawnPoints: [
      spawnPoint(1, 0, 1, ['coin'], 0.5),
      spawnPoint(-1, 0, -1, ['mine'], 0.4),
      spawnPoint(1, 0, -1, ['item', 'coin'], 0.35),
      spawnPoint(2, 0, 2, ['static_entity'], 0.45),
    ],
  },

  // ─── Просторный зал ──────────────────────────────────────────────────────
  {
    id: 'room_wide',
    size: dim(12, ROOM_HEIGHT, 12),
    entryOffset: pt(0, 0, 6),
    exitOffset: pt(0, 0, -6),
    exitDirection: 'north',
    ambientType: 'normal',
    lightSetup: [
      pointLight(-3, 2.6, 3, '#ffe8cc', 2.5, 20),
      pointLight(3, 2.6, -3, '#ffe8cc', 2.5, 20),
    ],
    spawnPoints: [
      spawnPoint(-4, 0, 3, ['patroller'], 0.6),
      spawnPoint(4, 0, 3, ['item'], 0.5),
      spawnPoint(-4, 0, -3, ['mine'], 0.5),
      spawnPoint(4, 0, -3, ['coin'], 0.6),
      spawnPoint(0, 0, 0, ['static_entity'], 0.5),
      spawnPoint(-2, 0, 0, ['coin'], 0.5),
      spawnPoint(2, 0, 0, ['coin'], 0.5),
    ],
    waypoints: [
      { localPosition: [-4, 0, 3] },
      { localPosition: [4, 0, 3] },
      { localPosition: [4, 0, -3] },
      { localPosition: [-4, 0, -3] },
    ],
  },

  // ─── Хаб ─────────────────────────────────────────────────────────────────
  {
    id: 'room_hub',
    size: dim(8, ROOM_HEIGHT, 12),
    entryOffset: pt(0, 0, 6),
    exitOffset: pt(0, 0, -6),
    exitDirection: 'north',
    ambientType: 'flickering',
    lightSetup: [
      pointLight(0, 2.6, 0, '#ffcc88', 2.5, 20),
    ],
    spawnPoints: [
      spawnPoint(-3, 0, 0, ['item'], 0.5),
      spawnPoint(3, 0, 0, ['mine'], 0.55),
      spawnPoint(0, 0, 3, ['coin'], 0.5),
      spawnPoint(0, 0, -3, ['static_entity'], 0.65),
    ],
  },
]

// Коридор-заглушка, всегда доступный при коллизиях
export const FALLBACK_TEMPLATE = ROOM_TEMPLATES[0]
