import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Detailed } from '@react-three/drei'
import { assetCache } from './cache'
import { StaticMergeGroup } from './atrium/geometry/StaticMergeGroup'
import { MaterialLibrary } from '../graphics'

interface FurnitureProps {
  position: [number, number, number]
  rotationY?: number
}

const BOOK_SPINE_HEXES = ['#59161a', '#0d2744', '#1a3d24', '#4a3319', '#2a1e36'] as const

/**
 * 3D Museum Bookshelf filled with leather-bound legal & academic volumes.
 * Phase 06: Instanced book spines & gold trims (112 -> 2 draw calls per unit)
 * + Drei <Detailed> LOD switching to simplified shelf blocks beyond 20m.
 */
export function Bookshelf({ position, rotationY = 0 }: FurnitureProps) {
  const materials = useMemo(() => {
    return {
      woodFrame: MaterialLibrary.polishedTeakwood(),
      woodBack: assetCache.getMaterial(
        'furn-wood-back',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#26160b',
            roughness: 0.6,
          }),
      ),
      goldTrim: assetCache.getPBRMaterial('furn-gold-metal', 'metal-gold', {
        color: '#ffffff',
        roughness: 0.25,
        metalness: 0.9,
      }),
      bookInstanced: assetCache.getMaterial(
        'furn-book-instanced',
        () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }),
      ),
      bookLodBlock: assetCache.getMaterial(
        'furn-book-lod-block',
        () => new THREE.MeshStandardMaterial({ color: '#3b241c', roughness: 0.72 }),
      ),
      goldGilt: assetCache.getPBRMaterial('furn-gold-gilt-metal', 'metal-gold', {
        color: '#ffffff',
        roughness: 0.22,
        metalness: 0.92,
      }),
    }
  }, [])

  const unitBoxGeom = useMemo(
    () => assetCache.getGeometry('furn-unit-box', () => new THREE.BoxGeometry(1, 1, 1)),
    [],
  )

  const bw = 1.9 // width
  const bh = 3.6 // height
  const bd = 0.5 // depth
  const shelves = 5

  const bookData = useMemo(() => {
    const dummy = new THREE.Object3D()
    const bookMatrices: THREE.Matrix4[] = []
    const bookColors: THREE.Color[] = []
    const giltMatrices: THREE.Matrix4[] = []
    const palette = BOOK_SPINE_HEXES.map((hex) => new THREE.Color(hex))

    for (let i = 0; i < shelves - 1; i++) {
      const shelfY = 0.35 + i * ((bh - 0.6) / (shelves - 1))
      for (let bIdx = 0; bIdx < 14; bIdx++) {
        const bWidth = 0.045 + (bIdx % 3) * 0.015
        const bHeight = 0.32 + ((bIdx * 7) % 5) * 0.025
        const bDepth = 0.34
        const bx = -bw / 2 + 0.22 + bIdx * 0.09
        const by = shelfY + 0.025 + bHeight / 2

        dummy.position.set(bx, by, 0)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(bWidth, bHeight, bDepth)
        dummy.updateMatrix()
        bookMatrices.push(dummy.matrix.clone())
        bookColors.push(palette[(bIdx + i * 2) % palette.length])

        dummy.position.set(bx, by, bDepth / 2 + 0.002)
        dummy.scale.set(bWidth * 0.7, 0.01, 0.002)
        dummy.updateMatrix()
        giltMatrices.push(dummy.matrix.clone())
      }
    }

    return { bookMatrices, bookColors, giltMatrices }
  }, [])

  const booksRef = useRef<THREE.InstancedMesh>(null)
  const giltRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (booksRef.current) {
      bookData.bookMatrices.forEach((m, i) => {
        booksRef.current!.setMatrixAt(i, m)
        booksRef.current!.setColorAt(i, bookData.bookColors[i])
      })
      booksRef.current.instanceMatrix.needsUpdate = true
      if (booksRef.current.instanceColor) booksRef.current.instanceColor.needsUpdate = true
      booksRef.current.computeBoundingSphere()
    }
    if (giltRef.current) {
      bookData.giltMatrices.forEach((m, i) => giltRef.current!.setMatrixAt(i, m))
      giltRef.current.instanceMatrix.needsUpdate = true
      giltRef.current.computeBoundingSphere()
    }
  }, [bookData])

  const cabinetShell = (
    <>
      <mesh position={[-bw / 2 + 0.04, bh / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, bh, bd]} />
        <primitive object={materials.woodFrame} attach="material" />
      </mesh>
      <mesh position={[bw / 2 - 0.04, bh / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, bh, bd]} />
        <primitive object={materials.woodFrame} attach="material" />
      </mesh>
      <mesh position={[0, bh + 0.05, 0]} castShadow>
        <boxGeometry args={[bw + 0.12, 0.12, bd + 0.1]} />
        <primitive object={materials.woodFrame} attach="material" />
      </mesh>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[bw + 0.08, 0.2, bd + 0.06]} />
        <primitive object={materials.woodFrame} attach="material" />
      </mesh>
      <mesh position={[0, bh / 2, -bd / 2 + 0.02]}>
        <boxGeometry args={[bw - 0.08, bh, 0.04]} />
        <primitive object={materials.woodBack} attach="material" />
      </mesh>
      {Array.from({ length: shelves }).map((_, i) => {
        const shelfY = 0.35 + i * ((bh - 0.6) / (shelves - 1))
        return (
          <mesh key={i} position={[0, shelfY, 0]} receiveShadow>
            <boxGeometry args={[bw - 0.08, 0.05, bd - 0.04]} />
            <primitive object={materials.woodFrame} attach="material" />
          </mesh>
        )
      })}
    </>
  )

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {cabinetShell}
      <Detailed distances={[0, 20]}>
        {/* LOD 0 (0-20m): Full instanced books, gilt spine lines, and gold shelf edges */}
        <group>
          <mesh position={[0, bh + 0.11, bd / 2 + 0.05]}>
            <boxGeometry args={[bw + 0.14, 0.02, 0.02]} />
            <primitive object={materials.goldTrim} attach="material" />
          </mesh>
          {Array.from({ length: shelves }).map((_, i) => {
            const shelfY = 0.35 + i * ((bh - 0.6) / (shelves - 1))
            return (
              <mesh key={`edge-${i}`} position={[0, shelfY, bd / 2 - 0.02]}>
                <boxGeometry args={[bw - 0.08, 0.012, 0.01]} />
                <primitive object={materials.goldTrim} attach="material" />
              </mesh>
            )
          })}
          <instancedMesh
            ref={booksRef}
            args={[unitBoxGeom, materials.bookInstanced, bookData.bookMatrices.length]}
          />
          <instancedMesh
            ref={giltRef}
            args={[unitBoxGeom, materials.goldGilt, bookData.giltMatrices.length]}
          />
        </group>

        {/* LOD 1 (>20m): Simplified book-block rows */}
        <group>
          {Array.from({ length: shelves - 1 }).map((_, i) => {
            const shelfY = 0.35 + i * ((bh - 0.6) / (shelves - 1))
            return (
              <mesh key={`lod-row-${i}`} position={[0, shelfY + 0.21, 0]} material={materials.bookLodBlock}>
                <boxGeometry args={[bw - 0.32, 0.36, 0.32]} />
              </mesh>
            )
          })}
        </group>
      </Detailed>
    </group>
  )
}

/**
 * 3D Glass Coffee Table with Gold/Brass Frame & Archival Book
 */
export function GlassTable({ position, rotationY = 0 }: FurnitureProps) {
  const materials = useMemo(() => {
    return {
      glass: MaterialLibrary.museumVitrineGlass(),
      goldLegs: assetCache.getPBRMaterial('furn-table-gold-legs-pbr', 'metal-gold', {
        color: '#ffffff',
        roughness: 0.25,
        metalness: 0.9,
      }),
      woodUnderShelf: MaterialLibrary.polishedTeakwood(),
      bookCover: assetCache.getMaterial(
        'furn-table-book-cover',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#0d2744',
            roughness: 0.6,
          }),
      ),
      bookGold: assetCache.getMaterial(
        'furn-table-book-gold',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#d4af37',
            roughness: 0.3,
            metalness: 0.8,
          }),
      ),
    }
  }, [])

  const tw = 1.6
  const tl = 1.0
  const th = 0.52

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 1. Tempered Glass Top Plate */}
      <mesh position={[0, th, 0]} receiveShadow>
        <boxGeometry args={[tw, 0.02, tl]} />
        <primitive object={materials.glass} attach="material" />
      </mesh>

      {/* Gold Rim around Glass Top */}
      <mesh position={[0, th, 0]}>
        <boxGeometry args={[tw + 0.02, 0.022, tl + 0.02]} />
        <primitive object={materials.goldLegs} attach="material" />
      </mesh>

      {/* 2. Lower Wooden Magazine / Journal Shelf */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[tw - 0.2, 0.025, tl - 0.2]} />
        <primitive object={materials.woodUnderShelf} attach="material" />
      </mesh>

      {/* 3. Gold Legs (4 corners) */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`leg-${sx}-${sz}`}
            position={[sx * (tw / 2 - 0.08), th / 2, sz * (tl / 2 - 0.08)]}
          >
            <cylinderGeometry args={[0.022, 0.018, th, 16]} />
            <primitive object={materials.goldLegs} attach="material" />
          </mesh>
        )),
      )}

      {/* 4. Cross Stretcher Rails at bottom */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[tw - 0.16, 0.015, 0.015]} />
        <primitive object={materials.goldLegs} attach="material" />
      </mesh>

      {/* 5. University Memorial Volume on top of table */}
      <group position={[0, th + 0.03, 0]} rotation={[0, 0.1, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.04, 0.32]} />
          <primitive object={materials.bookCover} attach="material" />
        </mesh>
        <mesh position={[0, 0.022, 0]}>
          <planeGeometry args={[0.26, 0.18]} />
          <primitive object={materials.bookGold} attach="material" />
        </mesh>
      </group>
    </group>
  )
}

/**
 * 3D Classic Museum Armchair in Deep Navy Velvet with Polished Wood Legs
 */
export function Armchair({ position, rotationY = 0 }: FurnitureProps) {
  const materials = useMemo(() => {
    return {
      navyVelvet: MaterialLibrary.royalVelvet('#2b5285'),
      woodFrame: MaterialLibrary.polishedTeakwood(),
      goldStuds: assetCache.getPBRMaterial('furn-armchair-gold-pbr', 'metal-gold', {
        color: '#ffffff',
        roughness: 0.22,
        metalness: 0.92,
      }),
    }
  }, [])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 1. Plush Seat Cushion */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.14, 0.72]} />
        <primitive object={materials.navyVelvet} attach="material" />
      </mesh>

      {/* 2. Seat Base Frame */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[0.76, 0.06, 0.74]} />
        <primitive object={materials.woodFrame} attach="material" />
      </mesh>

      {/* 3. Curved Backrest */}
      <mesh position={[0, 0.78, -0.32]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.72, 0.65, 0.14]} />
        <primitive object={materials.navyVelvet} attach="material" />
      </mesh>

      {/* 4. Left & Right Armrests */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.4, 0.58, 0.02]}>
          <mesh>
            <boxGeometry args={[0.1, 0.32, 0.68]} />
            <primitive object={materials.navyVelvet} attach="material" />
          </mesh>
          {/* Wood Armrest Cap */}
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.12, 0.025, 0.7]} />
            <primitive object={materials.woodFrame} attach="material" />
          </mesh>
        </group>
      ))}

      {/* 5. Four Wood Legs */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`aleg-${sx}-${sz}`}
            position={[sx * 0.32, 0.15, sz * 0.3]}
            rotation={[sz * 0.08, 0, sx * 0.08]}
          >
            <cylinderGeometry args={[0.025, 0.016, 0.32, 12]} />
            <primitive object={materials.woodFrame} attach="material" />
          </mesh>
        )),
      )}

      {/* Gold Trim Studs on Front Lower Skirt */}
      {[-0.26, -0.13, 0, 0.13, 0.26].map((x, i) => (
        <mesh key={i} position={[x, 0.33, 0.375]}>
          <sphereGeometry args={[0.008, 8, 8]} />
          <primitive object={materials.goldStuds} attach="material" />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Museum Visitor Lounge & Study Alcove
 * Pairs of armchairs, glass table with lamp, and tall bookcases.
 */
export function VisitorLounge({ position, rotationY = 0 }: FurnitureProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <StaticMergeGroup name="VisitorLoungeMerged" chunkSize={16}>
        {/* Central Glass Table */}
        <GlassTable position={[0, 0, 0]} />

        {/* Two Comfortable Armchairs Facing the Table */}
        <Armchair position={[-0.95, 0, 0]} rotationY={Math.PI / 2} />
        <Armchair position={[0.95, 0, 0]} rotationY={-Math.PI / 2} />
      </StaticMergeGroup>
    </group>
  )
}
