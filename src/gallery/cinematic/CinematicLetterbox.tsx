/**
 * CinematicLetterbox — True 2.39:1 Anamorphic-Style Matte Overlay
 *
 * Activates strictly during cinematic playback (`active === true`).
 * Computes exact bar height from the live viewport aspect ratio so the
 * museum viewport is never permanently altered.
 */

import './cinematic.css'

interface CinematicLetterboxProps {
  active: boolean
  isFadingOut?: boolean
}

export function CinematicLetterbox({ active, isFadingOut = false }: CinematicLetterboxProps) {
  if (!active && !isFadingOut) return null

  return (
    <div
      className={`cinematic-239-root ${isFadingOut ? 'is-fading-out' : ''}`}
      aria-hidden="true"
    >
      <div className="cinematic-239-bar cinematic-239-bar-top" />
      <div className="cinematic-239-bar cinematic-239-bar-bottom" />
    </div>
  )
}
