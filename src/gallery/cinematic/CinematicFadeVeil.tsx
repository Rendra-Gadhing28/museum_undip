/**
 * CinematicFadeVeil — Fullscreen Obsidian Black Fade Overlay
 *
 * Covers the 3D viewport completely (`opacity: 1`) during RELOCATION and
 * VALIDATION so room switches and camera relocations never flash or pop-in.
 */

import type { FadeVeilState } from './CinematicTransitionMachine'
import './cinematic.css'

interface CinematicFadeVeilProps {
  veil: FadeVeilState
}

export function CinematicFadeVeil({ veil }: CinematicFadeVeilProps) {
  if (veil === 'hidden') return null

  return (
    <div
      className={`cinematic-fade-veil is-${veil}`}
      aria-hidden="true"
      data-veil-state={veil}
    />
  )
}
