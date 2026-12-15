import type { RefObject } from 'react'
import type { Founder, HistoryExhibit } from './data/exhibits'
import type { FrameCameraFocusTarget } from '../shared/frameCameraFocus'

export type ExhibitType =
  | 'founder'
  | 'history'
  | 'miniature-map'
  | 'podium'
  | 'prasasti'
  | 'faculty'
  | 'transformation'
  | 'research'
  | 'achievement'
  | 'monument'

export interface SelectedExhibit {
  type: ExhibitType
  data: any
}

export interface FounderFrameProps {
  founder: Founder
  index: number
  position: [number, number, number]
  rotationY: number
  isSelected: boolean
  isHovered: boolean
  onSelect: (founder: Founder) => void
  onHover: (id: string | null) => void
}

export interface HistoryExhibitPanelProps {
  exhibit: HistoryExhibit
  index: number
  position: [number, number, number]
  rotationY: number
  isSelected: boolean
  isHovered: boolean
  onSelect: (exhibit: HistoryExhibit) => void
  onHover: (id: string | null) => void
}

export interface MiniatureMapProps {
  position: [number, number, number]
  isSelected: boolean
  isHovered: boolean
  onSelect: () => void
  onHover: (id: string | null) => void
}

export interface CeremonialPodiumProps {
  position: [number, number, number]
  isSelected: boolean
  isHovered: boolean
  isMobile?: boolean
  showBoardVideo?: boolean
  onSelect: () => void
  onHover: (id: string | null) => void
  onSelectPrasasti?: () => void
}

export interface StatueProps {
  position: [number, number, number]
  rotationY?: number
  isSelected?: boolean
  isHovered?: boolean
  onSelect?: () => void
  onHover?: (id: string | null) => void
}

export interface ScriptedAvatarPose {
  active: boolean
  position: [number, number, number]
  yaw: number
  animState: 'idle' | 'walk' | 'run'
}

export interface ThirdPersonControlsProps {
  resetSignal: number
  targetPosition?: [number, number, number] | null
  spawnPosition?: [number, number, number]
  spawnYaw?: number
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number; maxY?: number }
  moveInputRef: RefObject<{ forward: number; strafe: number; sprint?: boolean; jump?: boolean }>
  hoveredRef: RefObject<string | null>
  panelOpenRef: RefObject<boolean>
  draggedRef: RefObject<boolean>
  onProximityChange?: (isNearDirectory: boolean) => void
  disabled?: boolean
  cinematicLocked?: boolean
  isSubRoom?: boolean
  subRoomObstacles?: Array<{
    minX: number
    maxX: number
    minZ: number
    maxZ: number
    minY?: number
    maxY?: number
  }>
  focusTarget?: FrameCameraFocusTarget | null
  onFocusArrived?: () => void
  onPositionChange?: (pos: [number, number, number], yaw: number) => void
  externalPosRef?: React.MutableRefObject<[number, number, number]>
  scriptedAvatarPoseRef?: RefObject<ScriptedAvatarPose | null>
  isScriptedAvatarVisible?: boolean
  avatarId?: 'male' | 'female'
}

export type FirstPersonControlsProps = ThirdPersonControlsProps

export type SectionType = 'entrance' | 'founders' | 'map' | 'podium' | 'history' | 'prasasti'

export interface MobileControlsProps {
  moveInputRef: RefObject<{ forward: number; strafe: number; sprint?: boolean; jump?: boolean }>
  visible: boolean
  onReset: () => void
  onTeleport: (section: SectionType) => void
}

/** Legacy Types for backward compatibility */
export interface Portrait {
  id: string
  name: string
  years: string
  imagePath?: string
}

export interface PortraitFrameProps {
  portrait: Portrait
  position: [number, number, number]
  rotationY: number
  isSelected: boolean
  isHovered: boolean
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

export interface PortraitLabelProps {
  portrait: Portrait
}

export interface GalleryWallsProps {
  portraits: Portrait[]
  selectedId: string | null
  hoveredId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

export interface PortraitInformationPanelProps {
  portrait: Portrait | null
  index: number
  total: number
  onClose: () => void
}
