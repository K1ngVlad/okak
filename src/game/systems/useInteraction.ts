import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useSetAtom, useAtomValue } from 'jotai'
import * as THREE from 'three'
import { interactPromptAtom, gameStateAtom } from '../../atoms/gameAtoms'

const INTERACT_DISTANCE = 2.5

export type InteractCallback = (id: string) => void

type InteractableRef = {
  object: THREE.Object3D
  label: string
  id: string
  onInteract: InteractCallback
}

export const interactableRegistry: InteractableRef[] = []

export function registerInteractable(ref: InteractableRef) {
  interactableRegistry.push(ref)
}

export function unregisterInteractable(id: string) {
  const idx = interactableRegistry.findIndex(r => r.id === id)
  if (idx !== -1) interactableRegistry.splice(idx, 1)
}

export function useInteraction() {
  const { camera } = useThree()
  const raycaster = useRef(new THREE.Raycaster())
  const setPrompt = useSetAtom(interactPromptAtom)
  const gameState = useAtomValue(gameStateAtom)
  const currentTarget = useRef<InteractableRef | null>(null)

  useFrame(() => {
    if (gameState !== 'playing') {
      setPrompt(null)
      return
    }

    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    raycaster.current.set(camera.position, dir)
    raycaster.current.far = INTERACT_DISTANCE

    const objects = interactableRegistry.map(r => r.object).filter(Boolean)
    const hits = raycaster.current.intersectObjects(objects, true)

    if (hits.length > 0) {
      const hitObj = hits[0].object
      const found = interactableRegistry.find(r =>
        r.object === hitObj || r.object.getObjectById(hitObj.id) !== undefined
      )
      if (found) {
        currentTarget.current = found
        setPrompt(`[E] ${found.label}`)
        return
      }
    }

    currentTarget.current = null
    setPrompt(null)
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE' || gameState !== 'playing') return
      if (!currentTarget.current) return
      currentTarget.current.onInteract(currentTarget.current.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gameState])
}
