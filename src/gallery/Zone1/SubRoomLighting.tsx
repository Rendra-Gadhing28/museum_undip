interface SubRoomLightingProps {
  variant?: 'bright-ivory' | 'slate-gallery'
  ceilingY?: number
  roomWidth?: number
  roomLength?: number
  isMobile?: boolean
  isPreviewMode?: boolean
}

/**
 * SubRoomLighting — Sistem pencahayaan arsitektural berlapis untuk sub-ruangan Zone 1.
 * Menggantikan ambientLight tunggal yang datar dengan kombinasi ambient, hemisphere,
 * directional key light, dan warm corridor accent point lights yang skalabel mengikuti panjang ruangan.
 */
export function SubRoomLighting({
  variant = 'slate-gallery',
  ceilingY = 5.3,
  roomWidth = 15,
  roomLength = 18,
  isMobile = false,
  isPreviewMode = false,
}: SubRoomLightingProps) {
  const isBrightIvory = variant === 'bright-ivory'

  const ambientIntensity = isBrightIvory ? 3.55 : 3.35
  const hemiSky = '#fffcf5'
  const hemiGround = isBrightIvory ? '#e8dfd0' : '#525866'
  const hemiIntensity = isBrightIvory ? 1.15 : 1.0
  const dirIntensity = isBrightIvory ? 1.2 : 1.08
  const pointIntensity = isBrightIvory ? 3.6 : 3.4
  const isExpanded = roomLength > 22 || roomWidth > 19
  const lightDistance = isExpanded ? 24 : 18
  const zOffsets = isExpanded ? [-roomLength * 0.28, 0, roomLength * 0.28] : [-4.0, 4.0]

  return (
    <group>
      {!isPreviewMode && (
        <>
          <ambientLight color="#fff9f0" intensity={ambientIntensity} />
          <hemisphereLight args={[hemiSky, hemiGround, hemiIntensity]} />
          <directionalLight position={[5, 11, 6]} color="#fff3dc" intensity={dirIntensity} />
        </>
      )}

      {!isMobile &&
        zOffsets.map((lz, idx) => (
          <pointLight
            key={`srl-pt-${idx}`}
            position={[0, ceilingY, lz]}
            color="#ffeccf"
            intensity={pointIntensity}
            distance={lightDistance}
            decay={1.7}
          />
        ))}
    </group>
  )
}
