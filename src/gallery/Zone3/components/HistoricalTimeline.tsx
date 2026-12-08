import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import { ZONE3_HALL, ZONE3_PALETTE } from '../layout'
import { getZone3Materials } from '../zone3Materials'
import { createTimelineWallTexture } from '../textures'
import { HERITAGE_TIMELINE_ENTRIES, type TimelinePeriodEntry } from '../data/heritageTimeline'

interface HistoricalTimelineProps {
  hoveredId: string | null
  onSelectTimelineEntry: (entry: TimelinePeriodEntry) => void
  onHover: (id: string | null) => void
}

/**
 * Side Wall Historical Timeline Exhibitions:
 * - West Wall (Left): "A Journey Through Time" (1956–1961)
 * - East Wall (Right): "The Legacy Lives On" (1968–1992)
 */
export function HistoricalTimeline({
  hoveredId,
  onSelectTimelineEntry,
  onHover,
}: HistoricalTimelineProps) {
  const mats = useMemo(() => getZone3Materials(), [])
  const halfW = ZONE3_HALL.halfWidth

  const westEntries = useMemo(() => HERITAGE_TIMELINE_ENTRIES.slice(0, 5), [])
  const eastEntries = useMemo(() => HERITAGE_TIMELINE_ENTRIES.slice(5, 10), [])

  const westWallTex = useMemo(
    () =>
      createTimelineWallTexture(
        'A JOURNEY THROUGH TIME',
        'Era Pendirian & Penegerian Universitas Diponegoro (1956–1961)',
        westEntries,
      ),
    [westEntries],
  )

  const eastWallTex = useMemo(
    () =>
      createTimelineWallTexture(
        'THE LEGACY LIVES ON',
        'Riset Kelautan, Pengabdian & Kampus Tembalang (1968–1992)',
        eastEntries,
      ),
    [eastEntries],
  )

  return (
    <group>
      {/* WEST WALL TIMELINE PANEL */}
      <group
        position={[-(halfW - 0.14), 3.4, -2.2]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onSelectTimelineEntry(westEntries[0])
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover('z3-timeline-west')
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover(null)
        }}
      >
        <mesh>
          <boxGeometry args={[4.8, 3.4, 0.08]} />
          <primitive
            object={hoveredId === 'z3-timeline-west' ? mats.antiqueBrass : mats.screenFrame}
            attach="material"
          />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[4.56, 3.18]} />
          <meshStandardMaterial map={westWallTex} roughness={0.55} envMapIntensity={0.05} />
        </mesh>
      </group>

      {/* WEST WALL CLICKABLE YEAR NODES */}
      {westEntries.map((entry, idx) => {
        const nz = 1.6 + idx * 0.9
        const isHov = hoveredId === entry.id
        return (
          <group
            key={entry.id}
            position={[-(halfW - 0.14), 2.35, nz]}
            rotation={[0, Math.PI / 2, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onSelectTimelineEntry(entry)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(entry.id)
            }}
            onPointerOut={(e) => {
              e.stopPropagation()
              onHover(null)
            }}
          >
            <mesh>
              <boxGeometry args={[0.76, 0.42, 0.06]} />
              <meshStandardMaterial
                color={isHov ? ZONE3_PALETTE.antiqueGold : ZONE3_PALETTE.deepNavy}
                roughness={0.45}
              />
            </mesh>
            <Text position={[0, 0, 0.04]} fontSize={0.11} color="#F5EFE0" anchorX="center" anchorY="middle">
              {entry.year}
            </Text>
          </group>
        )
      })}

      {/* EAST WALL TIMELINE PANEL */}
      <group
        position={[halfW - 0.14, 3.4, -2.2]}
        rotation={[0, -Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onSelectTimelineEntry(eastEntries[0])
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover('z3-timeline-east')
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover(null)
        }}
      >
        <mesh>
          <boxGeometry args={[4.8, 3.4, 0.08]} />
          <primitive
            object={hoveredId === 'z3-timeline-east' ? mats.antiqueBrass : mats.screenFrame}
            attach="material"
          />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[4.56, 3.18]} />
          <meshStandardMaterial map={eastWallTex} roughness={0.55} envMapIntensity={0.05} />
        </mesh>
      </group>

      {/* EAST WALL CLICKABLE YEAR NODES */}
      {eastEntries.map((entry, idx) => {
        const nz = 1.6 + idx * 0.9
        const isHov = hoveredId === entry.id
        return (
          <group
            key={entry.id}
            position={[halfW - 0.14, 2.35, nz]}
            rotation={[0, -Math.PI / 2, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onSelectTimelineEntry(entry)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(entry.id)
            }}
            onPointerOut={(e) => {
              e.stopPropagation()
              onHover(null)
            }}
          >
            <mesh>
              <boxGeometry args={[0.76, 0.42, 0.06]} />
              <meshStandardMaterial
                color={isHov ? ZONE3_PALETTE.antiqueGold : ZONE3_PALETTE.deepNavy}
                roughness={0.45}
              />
            </mesh>
            <Text position={[0, 0, 0.04]} fontSize={0.11} color="#F5EFE0" anchorX="center" anchorY="middle">
              {entry.year}
            </Text>
          </group>
        )
      })}
    </group>
  )
}
