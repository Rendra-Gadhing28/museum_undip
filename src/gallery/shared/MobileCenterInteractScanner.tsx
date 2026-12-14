import { useCallback, useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useMobileInteractStore } from './mobileInteractStore'

const CENTER_NDC = new THREE.Vector2(0, 0)
const INTERACT_RADIUS_M = 5.0
const SCAN_INTERVAL_SEC = 0.08

interface R3FHandlers {
  onClick?: (e: unknown) => void
  onPointerOver?: (e: unknown) => void
  onPointerOut?: (e: unknown) => void
}

interface R3FObject extends THREE.Object3D {
  __r3f?: {
    handlers?: R3FHandlers
  }
}

function isAvatarObject(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj
  while (curr) {
    if (curr.name === 'roblox-avatar') return true
    curr = curr.parent
  }
  return false
}

function findClickableAncestor(obj: THREE.Object3D): R3FObject | null {
  let curr: THREE.Object3D | null = obj
  while (curr) {
    const handlers = (curr as R3FObject).__r3f?.handlers
    if (handlers && typeof handlers.onClick === 'function') {
      return curr as R3FObject
    }
    curr = curr.parent
  }
  return null
}

function isTransparentMesh(obj: THREE.Object3D): boolean {
  if (!(obj instanceof THREE.Mesh)) return false
  const mat = obj.material
  if (Array.isArray(mat)) {
    return mat.every((m) => m.transparent && m.opacity < 0.5)
  }
  return Boolean(mat && mat.transparent && mat.opacity < 0.5)
}

interface MobileCenterInteractScannerProps {
  playerPosRef?: RefObject<[number, number, number]>
  avatarYawRef?: RefObject<number>
  panelOpenRef?: RefObject<boolean>
  draggedRef?: RefObject<boolean>
  disabled?: boolean
}

export function MobileCenterInteractScanner({
  playerPosRef,
  panelOpenRef,
  draggedRef,
  disabled = false,
}: MobileCenterInteractScannerProps) {
  const raycasterRef = useRef(new THREE.Raycaster())
  const playerOriginRef = useRef(new THREE.Vector3())
  const hoveredObjRef = useRef<R3FObject | null>(null)
  const lastHitRef = useRef<THREE.Intersection | null>(null)
  const elapsedRef = useRef(0)
  const lastHasTargetRef = useRef(false)
  const setHasTarget = useMobileInteractStore((s) => s.setHasTarget)
  const updateHasTarget = useCallback(
    (next: boolean) => {
      if (lastHasTargetRef.current === next) return
      lastHasTargetRef.current = next
      setHasTarget(next)
    },
    [setHasTarget],
  )
  const setTriggerHandler = useMobileInteractStore((s) => s.setTriggerHandler)

  const clearHovered = () => {
    const prev = hoveredObjRef.current
    if (prev) {
      hoveredObjRef.current = null
      lastHitRef.current = null
      try {
        prev.__r3f?.handlers?.onPointerOut?.({
          object: prev,
          eventObject: prev,
          stopPropagation: () => {},
        })
      } catch {
        // ignore hover cleanup errors
      }
    }
  }

  useEffect(() => {
    const triggerTargetClick = () => {
      if (disabled || panelOpenRef?.current) return
      const clickable = hoveredObjRef.current
      const hit = lastHitRef.current
      if (!clickable || !hit) return

      if (draggedRef && 'current' in draggedRef) {
        ;(draggedRef as { current: boolean }).current = false
      }

      const syntheticEvent = {
        ...hit,
        object: hit.object,
        eventObject: clickable,
        point: hit.point,
        distance: hit.distance,
        nativeEvent: new MouseEvent('click', { bubbles: true, cancelable: true }),
        stopPropagation: () => {},
      }
      clickable.__r3f?.handlers?.onClick?.(syntheticEvent)
    }

    setTriggerHandler(triggerTargetClick)

    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled || panelOpenRef?.current) return
      if (e.code === 'KeyE' && !e.repeat && hoveredObjRef.current) {
        e.preventDefault()
        triggerTargetClick()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      setTriggerHandler(null)
      clearHovered()
      updateHasTarget(false)
    }
  }, [disabled, panelOpenRef, draggedRef, setTriggerHandler, updateHasTarget])

  useFrame(({ camera, scene }, delta) => {
    if (disabled || panelOpenRef?.current) {
      clearHovered()
      updateHasTarget(false)
      return
    }

    elapsedRef.current += delta
    if (elapsedRef.current < SCAN_INTERVAL_SEC) return
    elapsedRef.current = 0

    const raycaster = raycasterRef.current
    raycaster.far = 14
    raycaster.setFromCamera(CENTER_NDC, camera)

    const hits = raycaster.intersectObjects(scene.children, true)
    const origin = playerOriginRef.current
    if (playerPosRef?.current) {
      origin.set(
        playerPosRef.current[0],
        playerPosRef.current[1] + 1.2,
        playerPosRef.current[2],
      )
    } else {
      origin.copy(camera.position)
    }

    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i]
      if (!hit.object.visible) continue
      if (isAvatarObject(hit.object)) continue

      const clickable = findClickableAncestor(hit.object)
      if (clickable) {
        const dist = hit.point.distanceTo(origin)
        if (dist <= INTERACT_RADIUS_M) {
          lastHitRef.current = hit
          if (hoveredObjRef.current !== clickable) {
            clearHovered()
            hoveredObjRef.current = clickable
            lastHitRef.current = hit
            try {
              clickable.__r3f?.handlers?.onPointerOver?.({
                object: hit.object,
                eventObject: clickable,
                point: hit.point,
                distance: hit.distance,
                stopPropagation: () => {},
              })
            } catch {
              // ignore hover errors
            }
          }
          updateHasTarget(true)
          return
        }
        clearHovered()
        updateHasTarget(false)
        return
      }

      if (hit.object instanceof THREE.Mesh && !isTransparentMesh(hit.object)) {
        clearHovered()
        updateHasTarget(false)
        return
      }
    }

    clearHovered()
    updateHasTarget(false)
  })

  return null
}
