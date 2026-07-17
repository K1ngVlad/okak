import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useAtomValue, useSetAtom } from 'jotai'
import * as THREE from 'three'
import { hpAtom, gameStateAtom, speedMultAtom, currentRoomAtom, roomChainAtom } from '../../atoms/gameAtoms'
import { playSound } from './useAudio'

const PLAYER_HEIGHT = 1.7
const PLAYER_RADIUS = 0.35
const BASE_SPEED = 4.5
const GRAVITY = -15
const COLLISION_DISTANCE = PLAYER_RADIUS + 0.05

type Keys = {
  w: boolean; a: boolean; s: boolean; d: boolean; shift: boolean
}

export function usePlayerMovement(collidables: React.MutableRefObject<THREE.Object3D[]>) {
  const { camera } = useThree()
  const keys = useRef<Keys>({ w: false, a: false, s: false, d: false, shift: false })
  const velocity = useRef(new THREE.Vector3())
  const onGround = useRef(false)
  const raycaster = useRef(new THREE.Raycaster())
  const tempVec = useRef(new THREE.Vector3())
  const footstepTimer = useRef(0)
  const dirVecs = useRef([
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ])

  const hp = useAtomValue(hpAtom)
  const gameState = useAtomValue(gameStateAtom)
  const speedMult = useAtomValue(speedMultAtom)
  const roomChain = useAtomValue(roomChainAtom)
  const setCurrentRoom = useSetAtom(currentRoomAtom)

  useEffect(() => {
    camera.position.set(0, PLAYER_HEIGHT, 0)
  }, [camera])

  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      switch (e.code) {
        case 'KeyW': keys.current.w = down; break
        case 'KeyA': keys.current.a = down; break
        case 'KeyS': keys.current.s = down; break
        case 'KeyD': keys.current.d = down; break
        case 'ShiftLeft':
        case 'ShiftRight': keys.current.shift = down; break
      }
    }
    const kd = (e: KeyboardEvent) => onKey(e, true)
    const ku = (e: KeyboardEvent) => onKey(e, false)
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useFrame((_, delta) => {
    if (gameState !== 'playing' || hp <= 0) return

    const dt = Math.min(delta, 0.05)
    const speed = BASE_SPEED * speedMult * (keys.current.shift ? 1.6 : 1)

    // Horizontal movement direction
    tempVec.current.set(0, 0, 0)
    const fwd = new THREE.Vector3()
    camera.getWorldDirection(fwd)
    fwd.y = 0
    fwd.normalize()
    const right = new THREE.Vector3()
    right.crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize()

    if (keys.current.w) tempVec.current.addScaledVector(fwd, 1)
    if (keys.current.s) tempVec.current.addScaledVector(fwd, -1)
    if (keys.current.d) tempVec.current.addScaledVector(right, 1)
    if (keys.current.a) tempVec.current.addScaledVector(right, -1)
    const isMoving = tempVec.current.lengthSq() > 0
    if (isMoving) tempVec.current.normalize()

    // Footstep sounds: one step every ~400ms while moving on ground
    if (isMoving && onGround.current) {
      footstepTimer.current -= dt
      if (footstepTimer.current <= 0) {
        footstepTimer.current = keys.current.shift ? 0.28 : 0.4
        playSound('footstep')
      }
    } else {
      footstepTimer.current = 0
    }

    // Gravity
    if (!onGround.current) {
      velocity.current.y += GRAVITY * dt
    } else {
      velocity.current.y = Math.max(velocity.current.y, 0)
    }

    const meshes = collidables.current.filter(o => o.type === 'Mesh' || o.type === 'Group')

    // Horizontal collision per-axis
    const moveX = tempVec.current.x * speed * dt
    const moveZ = tempVec.current.z * speed * dt

    if (moveX !== 0) {
      camera.position.x += moveX
      if (checkHorizontalCollision(camera.position, dirVecs.current, raycaster.current, meshes, COLLISION_DISTANCE)) {
        camera.position.x -= moveX
      }
    }
    if (moveZ !== 0) {
      camera.position.z += moveZ
      if (checkHorizontalCollision(camera.position, dirVecs.current, raycaster.current, meshes, COLLISION_DISTANCE)) {
        camera.position.z -= moveZ
      }
    }

    // Vertical movement + floor
    camera.position.y += velocity.current.y * dt
    const floorY = getFloorY(camera.position, raycaster.current, meshes)
    const minY = floorY + PLAYER_HEIGHT
    if (camera.position.y <= minY) {
      camera.position.y = minY
      velocity.current.y = 0
      onGround.current = true
    } else {
      onGround.current = false
    }

    // Ceiling clamp
    const ceilY = getCeilingY(camera.position, raycaster.current, meshes)
    if (camera.position.y >= ceilY - 0.1) {
      camera.position.y = ceilY - 0.1
      velocity.current.y = Math.min(velocity.current.y, 0)
    }

    // Room tracking
    if (roomChain.length > 0) {
      for (const room of roomChain) {
        const rx = room.worldPosition.x
        const rz = room.worldPosition.z
        const hw = room.template.size.x / 2
        const hd = room.template.size.z / 2
        const px = camera.position.x
        const pz = camera.position.z
        if (px > rx - hw && px < rx + hw && pz > rz - hd && pz < rz + hd) {
          setCurrentRoom(room.roomNumber)
          break
        }
      }
    }
  })
}

function checkHorizontalCollision(
  pos: THREE.Vector3,
  dirs: THREE.Vector3[],
  raycaster: THREE.Raycaster,
  meshes: THREE.Object3D[],
  threshold: number
): boolean {
  for (const dir of dirs) {
    raycaster.set(pos, dir)
    raycaster.far = threshold
    const hits = raycaster.intersectObjects(meshes, true)
    if (hits.length > 0 && hits[0].distance < threshold) return true
  }
  return false
}

function getFloorY(pos: THREE.Vector3, raycaster: THREE.Raycaster, meshes: THREE.Object3D[]): number {
  const origin = new THREE.Vector3(pos.x, pos.y - PLAYER_HEIGHT / 2, pos.z)
  raycaster.set(origin, new THREE.Vector3(0, -1, 0))
  raycaster.far = 5
  const hits = raycaster.intersectObjects(meshes, true)
  if (hits.length > 0) return hits[0].point.y
  return -1000
}

function getCeilingY(pos: THREE.Vector3, raycaster: THREE.Raycaster, meshes: THREE.Object3D[]): number {
  raycaster.set(pos, new THREE.Vector3(0, 1, 0))
  raycaster.far = 5
  const hits = raycaster.intersectObjects(meshes, true)
  if (hits.length > 0) return hits[0].point.y
  return pos.y + 100
}
