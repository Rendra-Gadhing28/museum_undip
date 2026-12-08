import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import { ZONE3_PALETTE } from '../layout'
import { getZone3Materials } from '../zone3Materials'
import { THEATER_ARTIFACTS } from '../data/theaterExhibits'
import { MuladiDomeVitrine } from '../MuladiDomeVitrine'

interface ArtifactDisplayProps {
  selectedId: string | null
  hoveredId: string | null
  isHighQuality?: boolean
  onSelectArtifact: (item: any) => void
  onHover: (id: string | null) => void
}

const VITRINE_SLOTS: Array<{
  position: [number, number, number]
  rotationY: number
  artifactIndex: number
}> = [
  { position: [-12.4, 0, -7.3], rotationY: Math.PI / 2, artifactIndex: 0 },
  { position: [-12.4, 0, 3.1], rotationY: Math.PI / 2, artifactIndex: 2 },
  { position: [12.4, 0, -7.3], rotationY: -Math.PI / 2, artifactIndex: 3 },
]

/**
 * Glass Artifact Display Vitrines with Soft White Interior Illumination
 * Uses verified zone3.json artifacts + existing Draco MuladiDomeVitrine in East Wing.
 */
export function ArtifactDisplay({
  selectedId,
  hoveredId,
  isHighQuality = true,
  onSelectArtifact,
  onHover,
}: ArtifactDisplayProps) {
  const mats = useMemo(() => getZone3Materials(), [])

  return (
    <group>
      {VITRINE_SLOTS.map((slot) => {
        const artifact = THEATER_ARTIFACTS[slot.artifactIndex]
        if (!artifact) return null
        const isSelected = selectedId === artifact.id
        const isHovered = hoveredId === artifact.id

        return (
          <group
            key={artifact.id}
            position={slot.position}
            rotation={[0, slot.rotationY, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onSelectArtifact({ type: 'artifact', data: artifact })
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(artifact.id)
            }}
            onPointerOut={(e) => {
              e.stopPropagation()
              onHover(null)
            }}
          >
            {/* Dark Walnut Cabinet Base */}
            <mesh position={[0, 0.45, 0]} receiveShadow>
              <boxGeometry args={[1.6, 0.9, 0.95]} />
              <primitive object={mats.screenFrame} attach="material" />
            </mesh>
            {/* Antique Brass Rim */}
            <mesh position={[0, 0.91, 0]}>
              <boxGeometry args={[1.64, 0.03, 0.99]} />
              <primitive object={mats.antiqueBrass} attach="material" />
            </mesh>
            {/* Deep Navy Velvet Display Deck */}
            <mesh position={[0, 0.935, 0]}>
              <boxGeometry args={[1.46, 0.02, 0.82]} />
              <primitive object={mats.auditoriumSeats} attach="material" />
            </mesh>

            {/* Glass Display Case */}
            <mesh position={[0, 1.38, 0]}>
              <boxGeometry args={[1.48, 0.9, 0.84]} />
              <meshStandardMaterial
                color="#e8f3f7"
                transparent
                opacity={0.24}
                roughness={0.08}
                metalness={0.1}
              />
            </mesh>

            {/* Top Cap & Soft White Interior Illumination Strip */}
            <mesh position={[0, 1.85, 0]}>
              <boxGeometry args={[1.56, 0.06, 0.9]} />
              <primitive object={mats.screenFrame} attach="material" />
            </mesh>
            <mesh position={[0, 1.81, 0]}>
              <boxGeometry args={[1.2, 0.02, 0.5]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#fff9f0"
                emissiveIntensity={2.2}
                envMapIntensity={0}
              />
            </mesh>

            {/* Abstract Historical Artifact Relic Placeholder inside Case */}
            <mesh position={[0, 1.24, 0]} rotation={[0.1, 0.45, 0]}>
              <cylinderGeometry args={[0.16, 0.22, 0.48, 16]} />
              <primitive
                object={isSelected || isHovered ? mats.aisleGoldGlow : mats.antiqueBrass}
                attach="material"
              />
            </mesh>

            {/* Soft White Showcase Light (HIGH quality) */}
            {isHighQuality && (
              <pointLight position={[0, 1.68, 0]} color="#fffaf2" intensity={1.4} distance={3.2} decay={2} />
            )}

            {/* Front Plaque */}
            <mesh position={[0, 0.55, 0.49]}>
              <boxGeometry args={[1.15, 0.28, 0.02]} />
              <meshStandardMaterial color={ZONE3_PALETTE.deepNavy} roughness={0.5} />
            </mesh>
            <Text position={[0, 0.58, 0.51]} fontSize={0.062} color={ZONE3_PALETTE.antiqueGold} anchorX="center" anchorY="middle" maxWidth={1.06}>
              {artifact.year} • {artifact.category}
            </Text>
            <Text position={[0, 0.49, 0.51]} fontSize={0.065} color="#F5EFE0" anchorX="center" anchorY="middle" maxWidth={1.08} textAlign="center">
              {artifact.title}
            </Text>
          </group>
        )
      })}

      {/* East Wing Front Vitrine: Reused Draco-compressed Muladi Dome Architectural Scale Model */}
      <MuladiDomeVitrine
        position={[12.4, 0, 3.1]}
        rotationY={-Math.PI / 2}
        scale={0.078}
        isSelected={selectedId === 'muladi-dome-vitrine'}
        isHovered={hoveredId === 'muladi-dome-vitrine'}
        onSelect={() =>
          onSelectArtifact({
            type: 'muladi-dome',
            data: {
              id: 'muladi-dome-vitrine',
              title: 'Maket Arsitektural Muladi Dome',
              subtitle: 'Convention Center & Warisan Kepemimpinan Universitas Diponegoro',
              year: 'Era Modern UNDIP',
              description:
                'Miniatur skala arsitektural Gedung Muladi Dome dengan atap anyaman besek khas Jawa Tengah, dipamerkan dalam vitrine kaca Zone 3.',
            },
          })
        }
        onHover={onHover}
      />
    </group>
  )
}
