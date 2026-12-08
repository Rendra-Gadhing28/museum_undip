import { useEffect, useRef, useState } from 'react'
import type { MobileControlsProps } from './types'
import { useMobileInteractStore } from '../shared/mobileInteractStore'

const JOYSTICK_RADIUS = 48

/**
 * Enhanced Touch Controls for Mobile:
 * - 2D Virtual joystick for walking & strafing
 * - Section navigation shortcuts
 * - Reset view button
 */
export function MobileControls({
  moveInputRef,
  visible,
  onReset,
  onTeleport: _onTeleport,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement>(null)
  const activePointerIdRef = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isSprinting, setIsSprinting] = useState(false)
  const hasInteractTarget = useMobileInteractStore((s) => s.hasTarget)

  useEffect(() => {
    if (!visible) {
      activePointerIdRef.current = null
      setIsDragging(false)
      if (moveInputRef.current) {
        moveInputRef.current.forward = 0
        moveInputRef.current.strafe = 0
      }
      setKnob({ x: 0, y: 0 })
    }
  }, [visible, moveInputRef])

  const toggleSprint = () => {
    setIsSprinting((prev) => {
      const next = !prev
      if (moveInputRef.current) {
        moveInputRef.current.sprint = next
      }
      return next
    })
  }

  const triggerJump = () => {
    if (moveInputRef.current) {
      moveInputRef.current.jump = true
    }
  }

  const triggerInteract = () => {
    useMobileInteractStore.getState().triggerHandler?.()
  }

  const update = (clientX: number, clientY: number) => {
    const pad = padRef.current
    if (!pad) return
    const rect = pad.getBoundingClientRect()
    const radius = rect.width > 0 ? rect.width * 0.375 : JOYSTICK_RADIUS
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    let dx = clientX - centerX
    let dy = clientY - centerY
    const length = Math.hypot(dx, dy)
    if (length > radius) {
      dx = (dx / length) * radius
      dy = (dy / length) * radius
    }
    setKnob({ x: dx, y: dy })
    if (moveInputRef.current) {
      const rawForward = Math.max(-1, Math.min(1, -dy / radius))
      const rawStrafe = Math.max(-1, Math.min(1, dx / radius))
      const mag = Math.hypot(rawForward, rawStrafe)
      const deadzone = 0.08
      if (mag < deadzone) {
        moveInputRef.current.forward = 0
        moveInputRef.current.strafe = 0
      } else {
        const scaled = (mag - deadzone) / (1 - deadzone)
        moveInputRef.current.forward = (rawForward / mag) * scaled
        moveInputRef.current.strafe = (rawStrafe / mag) * scaled
      }
    }
  }

  const end = (pointerId?: number) => {
    if (pointerId !== undefined && activePointerIdRef.current !== pointerId) return
    activePointerIdRef.current = null
    setIsDragging(false)
    if (moveInputRef.current) {
      moveInputRef.current.forward = 0
      moveInputRef.current.strafe = 0
    }
    setKnob({ x: 0, y: 0 })
  }

  return (
    <div className="gr-mobile">
      {/* Top Mobile Bar */}
      <div className="gr-mobile-top">
        <div className="gr-mobile-header">
          <strong>Museum Undip</strong>
        </div>
        <button type="button" className="gr-reset" onClick={onReset}>
          Reset Sudut
        </button>
      </div>

      {/* Touch Movement Joystick */}
      <div
        ref={padRef}
        className={`gr-joystick${visible ? '' : ' gr-hidden'}`}
        aria-label="Joystick Pergerakan"
        onPointerDown={(event) => {
          if (activePointerIdRef.current !== null) return
          event.preventDefault()
          event.stopPropagation()
          activePointerIdRef.current = event.pointerId
          setIsDragging(true)
          try {
            event.currentTarget.setPointerCapture(event.pointerId)
          } catch {
            // ignore if capture fails
          }
          update(event.clientX, event.clientY)
        }}
        onPointerMove={(event) => {
          if (activePointerIdRef.current === event.pointerId) {
            update(event.clientX, event.clientY)
          }
        }}
        onPointerUp={(event) => end(event.pointerId)}
        onPointerCancel={(event) => end(event.pointerId)}
      >
        <div
          className="gr-knob"
          style={{
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
            transition: isDragging ? 'none' : 'transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        <span className="gr-joy-label">Gerak</span>
      </div>

      {/* Center Screen White Dot Reticle */}
      <div
        className={`gr-mobile-reticle${visible ? '' : ' gr-hidden'}${hasInteractTarget ? ' is-active' : ''}`}
        aria-hidden="true"
      />

      {/* Touch Action Buttons: Lari, Interaksi (hanya saat target <= 5m), Lompat */}
      <div className={`gr-mobile-actions${visible ? '' : ' gr-hidden'}`}>
        <button
          type="button"
          className={`gr-mobile-action-btn gr-mobile-sprint-btn${isSprinting ? ' is-active' : ''}`}
          aria-pressed={isSprinting}
          aria-label="Tombol Lari"
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleSprint()
          }}
        >
          <span className="gr-action-label">Lari</span>
        </button>
        {hasInteractTarget && (
          <button
            type="button"
            className="gr-mobile-action-btn gr-mobile-interact-btn"
            aria-label="Tombol Interaksi"
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              triggerInteract()
            }}
          >
            <span className="gr-action-icon" aria-hidden="true">👆</span>
            <span className="gr-action-label">Interaksi</span>
          </button>
        )}
        <button
          type="button"
          className="gr-mobile-action-btn gr-mobile-jump-btn"
          aria-label="Tombol Lompat"
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            triggerJump()
          }}
        >
          <span className="gr-action-icon" aria-hidden="true">⬆</span>
          <span className="gr-action-label">Lompat</span>
        </button>
      </div>
    </div>
  )
}
