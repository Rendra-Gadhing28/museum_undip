import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { assetCache } from './cache'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import { createArchBarrelSoffitGeometry } from './atrium/geometry/archwayGeometry'
import { getAtriumPBRMaterials } from './atrium/materials'
import { useDoorAnimation, type DoorOpenDirection } from '../shared/doorAnimation'
import { museumAudio } from '../audio'
import { DoorThresholdParticles } from './DoorThresholdParticles'
import { GlassSlidingDoor } from './GlassSlidingDoor'
import { useZone1Store } from './useZone1Store'

interface PortalDoorProps {
  id: string
  doorNumber: string
  title: string
  position: [number, number, number]
  rotationY: number
  isHovered: boolean
  onSelect: () => void
  onHover: (id: string | null) => void
  variant?: 'portal' | 'exit' | 'atrium'
  isOpen?: boolean
  disableVistaBay?: boolean
  hideDoorLeaves?: boolean
  openDirection?: DoorOpenDirection
  onHandleEngage?: () => void
  onOpenStart?: () => void
  onOpenComplete?: () => void
  onCloseComplete?: () => void
}

/**
 * Pintu Portal Klasik Museum Virtual Undip:
 * Menggunakan palet Dark Walnut (#392D25), Biru Kobalt (#0047AB), dan Antique Gold (#B2935D)
 * dengan papan judul di atas kusen.
 */
export function PortalDoor({
  id,
  doorNumber,
  title,
  position,
  rotationY,
  isHovered,
  onSelect,
  onHover,
  variant = 'portal',
  isOpen = false,
  disableVistaBay = false,
  hideDoorLeaves = false,
  openDirection,
  onHandleEngage,
  onOpenStart,
  onOpenComplete,
  onCloseComplete,
}: PortalDoorProps) {
  const leftHingeRef = useRef<THREE.Group>(null)
  const rightHingeRef = useRef<THREE.Group>(null)
  const leftHandleRef = useRef<THREE.Group>(null)
  const rightHandleRef = useRef<THREE.Group>(null)
  const portalGlowMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const statusLightMatRef = useRef<THREE.MeshStandardMaterial>(null)

  const resolvedDirection: DoorOpenDirection =
    openDirection ?? (variant === 'exit' ? 'outward' : 'inward')

  const storeExitOpen = useZone1Store(
    (s) =>
      variant === 'exit' &&
      s.targetRoomId === 'main-atrium' &&
      (s.transitionPhase === 'DOOR_OPENING' || s.transitionPhase === 'TRAVERSING'),
  )
  const effectiveIsOpen = isOpen || storeExitOpen

  const handleLatchEngage = useCallback(() => {
    museumAudio.unlock()
    museumAudio.playDoorLatch()
    onHandleEngage?.()
  }, [onHandleEngage])

  const handleDoorOpenStart = useCallback(() => {
    museumAudio.playDoorTransition()
    onOpenStart?.()
  }, [onOpenStart])

  const handleDoorOpenComplete = useCallback(() => {
    museumAudio.playDoorStopThud()
    if (onOpenComplete) {
      onOpenComplete()
      return
    }
    if (variant === 'exit') {
      const state = useZone1Store.getState()
      if (state.targetRoomId === 'main-atrium' && state.transitionPhase === 'DOOR_OPENING') {
        state.setTransitionPhase('TRAVERSING')
      }
    }
  }, [onOpenComplete, variant])

  const handleDoorCloseComplete = useCallback(() => {
    museumAudio.playDoorStopThud()
    onCloseComplete?.()
  }, [onCloseComplete])

  // Keyboard 'E' interaction when desktop pointer hovers this door (non-intrusive to WASD/camera)
  useEffect(() => {
    if (!isHovered) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' || e.key.toLowerCase() === 'e') {
        e.preventDefault()
        onSelect()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isHovered, onSelect])

  useDoorAnimation({
    isOpen: effectiveIsOpen,
    config: {
      mechanism: 'slide',
      slideDistanceMeters: 1.36,
      openDirection: resolvedDirection,
    },
    leftHingeRef,
    rightHingeRef,
    leftHandleRef,
    rightHandleRef,
    portalGlowMatRef,
    statusLightMatRef,
    onHandleEngage: handleLatchEngage,
    onOpenStart: handleDoorOpenStart,
    onOpenComplete: handleDoorOpenComplete,
    onCloseComplete: handleDoorCloseComplete,
  })

  const isAtrium = variant === 'atrium'
  const headerBg = isAtrium ? '#3b342d' : variant === 'exit' ? '#4a3a2f' : '#315078'
  const trimColor = isHovered ? '#C6A870' : isAtrium ? '#9e8455' : '#B2935D'
  const openW = ARCHWAY_DIMENSIONS.clearWidth
  const springY = ARCHWAY_DIMENSIONS.springingY
  const archR = ARCHWAY_DIMENSIONS.archRadius
  const revealD = ARCHWAY_DIMENSIONS.revealDepth

  const archSoffitGeom = useMemo(
    () =>
      assetCache.getGeometry(`portal-arch-soffit-${archR}-${revealD}`, () =>
        createArchBarrelSoffitGeometry(archR, revealD, 24),
      ),
    [archR, revealD],
  )

  const atriumStone = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      wall: pbr.limestoneTrim,
      wallVista: pbr.limestoneWall,
      marbleFloor: assetCache.getPBRMaterial('portal-vista-polished-marble', 'atrium-marble-emperador', {
        color: '#2b2520',
        repeat: [3, 3],
        roughness: 0.22,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.65,
      }),
      wainscot: pbr.marbleAccent,
      plasterCeiling: pbr.plasterCeiling,
      vistaLight: assetCache.getMaterial('portal-vista-warm-strip', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e4',
          emissive: '#ffdfaa',
          emissiveIntensity: 1.25,
          roughness: 0.3,
        }),
      ),
      trimNormal: assetCache.getMaterial('portal-trim-gold-normal', () =>
        new THREE.MeshStandardMaterial({
          color: isAtrium ? '#9e8455' : '#B2935D',
          roughness: 0.36,
          metalness: 0.78,
        }),
      ),
      trimHover: assetCache.getMaterial('portal-trim-gold-hover', () =>
        new THREE.MeshStandardMaterial({
          color: '#C6A870',
          roughness: 0.32,
          metalness: 0.82,
          emissive: '#B2935D',
          emissiveIntensity: 0.22,
        }),
      ),
    }
  }, [isAtrium])

  const vistaDepth = 5.6
  const vistaWidth = 5.4
  const vistaHeight = 5.8

  const vistaGeoms = useMemo(() => {
    return {
      hitbox: assetCache.getGeometry('portal-open-hitbox', () => new THREE.PlaneGeometry(openW, springY + archR)),
      revealFloor: assetCache.getGeometry('portal-reveal-floor', () => new THREE.PlaneGeometry(openW, revealD)),
      revealJamb: assetCache.getGeometry('portal-reveal-jamb', () => new THREE.PlaneGeometry(revealD, springY)),
      soffitRib: assetCache.getGeometry('portal-soffit-rib', () => new THREE.TorusGeometry(archR - 0.015, 0.025, 8, 24, Math.PI)),
      vistaFloor: assetCache.getGeometry('portal-vista-floor', () => new THREE.PlaneGeometry(vistaWidth, vistaDepth)),
      vistaBack: assetCache.getGeometry('portal-vista-back', () => new THREE.PlaneGeometry(vistaWidth, vistaHeight)),
      vistaSide: assetCache.getGeometry('portal-vista-side', () => new THREE.PlaneGeometry(vistaDepth, vistaHeight)),
      vistaCeil: assetCache.getGeometry('portal-vista-ceil', () => new THREE.PlaneGeometry(vistaWidth, vistaDepth)),
      vistaStrip: assetCache.getGeometry('portal-vista-strip', () => new THREE.PlaneGeometry(1.6, 2.8)),
    }
  }, [openW, springY, archR, revealD, vistaWidth, vistaDepth, vistaHeight])

  const doorMats = useMemo(() => {
    return {
      frameWood: assetCache.getPBRMaterial('portal-frame-wood-dark', 'wood-dark', {
        color: '#ffffff', // Asli kayu gelap elegan Wood027
        repeat: [1, 2],
        roughness: 0.42,
        metalness: 0.06,
        normalScale: 0.5,
      }),
      doorLeafWood: assetCache.getPBRMaterial('portal-leaf-wood-light', 'wood-light', {
        color: '#ffffff', // Asli kayu cerah Wood095
        repeat: [1, 2],
        roughness: 0.4,
        metalness: 0.05,
        normalScale: 0.5,
      }),
      panelNavy: assetCache.getPBRMaterial('portal-cobalt-insert', 'fabric-velvet', {
        color: '#3f76c7', // Biru kobalt velvet insert lebih cerah
        repeat: [1, 2],
        roughness: 0.85,
      }),
      atriumPlaqueBronze: assetCache.getPBRMaterial('portal-atrium-bronze', 'atrium-bronze-dark', {
        color: '#4f463e',
        repeat: [2, 1],
        roughness: 0.44,
        metalness: 0.86,
        normalScale: 0.22,
        metalnessMap: true,
      }),
      atriumPlaqueBrass: assetCache.getPBRMaterial('portal-atrium-brass', 'atrium-brass-aged', {
        color: '#c9ae79',
        repeat: [2, 1],
        roughness: 0.34,
        metalness: 0.92,
        normalScale: 0.2,
        metalnessMap: true,
      }),
      clearGlass: assetCache.getMaterial('portal-door-clear-glass', () =>
        new THREE.MeshStandardMaterial({
          color: '#dcecf8',
          transparent: true,
          opacity: 0.22,
          roughness: 0.08,
          metalness: 0.15,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
      blackAluminum: assetCache.getMaterial('portal-black-aluminum-frame', () =>
        new THREE.MeshStandardMaterial({
          color: '#17191c',
          roughness: 0.3,
          metalness: 0.78,
        }),
      ),
      whitePvcReveal: assetCache.getMaterial('portal-white-pvc-reveal', () =>
        new THREE.MeshStandardMaterial({
          color: '#f4f4f0',
          roughness: 0.42,
          metalness: 0.04,
        }),
      ),
      frostedGlass: assetCache.getMaterial('portal-frosted-glass-panel', () =>
        new THREE.MeshStandardMaterial({
          color: '#eaf1f5',
          transparent: true,
          opacity: 0.34,
          roughness: 0.32,
          metalness: 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
      naturalOak: assetCache.getPBRMaterial('portal-natural-oak', 'wood-light', {
        color: '#cfa476',
        repeat: [1, 2],
        roughness: 0.46,
        metalness: 0.02,
        normalScale: 0.42,
      }),
      decorativeFilm: assetCache.getMaterial('portal-decorative-vertical-stripes', () => {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 512
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, 256, 512)
          const stripeCount = 14
          const spacing = 256 / stripeCount
          for (let i = 0; i < stripeCount; i++) {
            const x = i * spacing + spacing * 0.28
            const w = spacing * 0.38
            const distFromCenter = Math.abs(i - (stripeCount - 1) / 2) / ((stripeCount - 1) / 2)
            const edgeAlpha = 0.22 + 0.48 * (1 - distFromCenter * 0.55)
            const grad = ctx.createLinearGradient(0, 0, 0, 512)
            grad.addColorStop(0, 'rgba(248, 250, 252, 0.04)')
            grad.addColorStop(0.18, `rgba(248, 250, 252, ${edgeAlpha.toFixed(2)})`)
            grad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(0.82, edgeAlpha + 0.14).toFixed(2)})`)
            grad.addColorStop(0.82, `rgba(248, 250, 252, ${edgeAlpha.toFixed(2)})`)
            grad.addColorStop(1, 'rgba(248, 250, 252, 0.04)')
            ctx.fillStyle = grad
            ctx.fillRect(x, 0, w, 512)
          }
        }
        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.SRGBColorSpace
        tex.needsUpdate = true
        return new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: 0.72,
          roughness: 0.45,
          metalness: 0.02,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      }),
    }
  }, [])

  const roomPreviewTheme = useMemo(() => {
    if (id.includes('yayasan-pendiri')) {
      return {
        key: 'room01' as const,
        wallColor: '#3d4147',
        floorMat: assetCache.getPBRMaterial('portal-prev-r1-marble', 'subroom-marble-black', {
          color: '#ffffff',
          repeat: [2, 2],
          roughness: 0.24,
          normalScale: 0.2,
        }),
        accentColor: '#d4af37',
        stripColor: '#fff1d6',
      }
    }
    if (id.includes('penegerian-soekarno')) {
      return {
        key: 'room02' as const,
        wallColor: '#2a333f',
        floorMat: assetCache.getPBRMaterial('portal-prev-r2-slate', 'subroom-slate-floor', {
          color: '#c4c8ce',
          repeat: [2, 2],
          roughness: 0.34,
        }),
        accentColor: '#c94a38',
        stripColor: '#ffe0b5',
      }
    }
    if (id.includes('rektorat-pimpinan')) {
      return {
        key: 'room03' as const,
        wallColor: '#e4ddd0',
        floorMat: assetCache.getPBRMaterial('portal-prev-r3-wood', 'atrium-walnut', {
          color: '#ffffff',
          repeat: [2, 2],
          roughness: 0.35,
        }),
        accentColor: '#b2935d',
        stripColor: '#fff6e0',
      }
    }
    if (id.includes('pembangunan-kampus')) {
      return {
        key: 'room04' as const,
        wallColor: '#ece7dd',
        floorMat: assetCache.getPBRMaterial('portal-prev-r4-marble', 'atrium-marble-floor', {
          color: '#ffffff',
          repeat: [2, 2],
          roughness: 0.28,
        }),
        accentColor: '#315078',
        stripColor: '#ffffff',
      }
    }
    return {
      key: 'room05' as const,
      wallColor: '#1f3654',
      floorMat: assetCache.getPBRMaterial('portal-prev-r5-marble', 'atrium-marble-floor', {
        color: '#e8eef5',
        repeat: [2, 2],
        roughness: 0.26,
      }),
      accentColor: '#ffd166',
      stripColor: '#ffe6b8',
    }
  }, [id])

  const renderGlassPartitionAssembly = (zOffset: number, _keyPrefix: string) => {
    return (
      <group position={[0, 0, zOffset]}>
        <GlassSlidingDoor
          leftPanelRef={leftHingeRef}
          rightPanelRef={rightHingeRef}
          leftHandleRef={leftHandleRef}
          rightHandleRef={rightHandleRef}
        />
        <DoorThresholdParticles active={effectiveIsOpen} />
      </group>
    )
  }

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {variant === 'exit' ? (
        /* Pintu Keluar Ruangan 1–5 (Menempel di depan dinding solid +Z agar tidak tertutup dinding) */
        <group>
          {/* Hitbox interaktif tak terlihat */}
          <mesh position={[0, (springY + archR) / 2, 0.24]} geometry={vistaGeoms.hitbox}>
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          {/* Unified Glass Partition Sliding Door (Sama dengan pintu masuk Atrium) */}
          {renderGlassPartitionAssembly(0.14, 'exit')}
        </group>
      ) : (
        /* Bukaan Gerbang Lengkung Terbuka Tanpa Penutup (True Semicircular Archway Reveal) */
        <group>
          {/* Hitbox interaktif tak terlihat agar klik/hover gerbang tetap berfungsi tanpa menutup pandangan */}
          <mesh position={[0, (springY + archR) / 2, 0.02]} geometry={vistaGeoms.hitbox}>
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          {/* Lantai Ambang Marmer Gelap Terbuka */}
          <mesh
            position={[0, 0.004, -revealD / 2 + 0.04]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={vistaGeoms.revealFloor}
            material={atriumStone.marbleFloor}
            receiveShadow
          />

          {/* Dinding Pipi Kiri & Kanan Ceruk (Vertical Reveal Jambs) */}
          {[-openW / 2, openW / 2].map((jx, ji) => (
            <mesh
              key={`open-reveal-jamb-${ji}`}
              position={[jx, springY / 2, -revealD / 2 + 0.04]}
              rotation={[0, ji === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
              geometry={vistaGeoms.revealJamb}
              material={atriumStone.wall}
              receiveShadow
            />
          ))}

          {/* Plafon Lengkung Setengah Lingkaran (Barrel-Arch Intrados Soffit) + Coffer Ribs */}
          <mesh
            position={[0, springY, 0.04]}
            geometry={archSoffitGeom}
            material={atriumStone.wall}
            receiveShadow
          />
          {[-0.14, -0.36, -0.58].map((rz, ri) => (
            <mesh
              key={`soffit-rib-${ri}`}
              position={[0, springY, rz]}
              geometry={vistaGeoms.soffitRib}
              material={atriumStone.wainscot}
            />
          ))}

          {/* Interior Room Vista Bay di balik pintu kaca agar isi ruangan terlihat nyata */}
          {!disableVistaBay && (
          <group position={[0, 0, -revealD + 0.04]}>
            {/* Lantai Ruang Interior sesuai tema ruangan */}
            <mesh
              position={[0, 0.002, -vistaDepth / 2]}
              rotation={[-Math.PI / 2, 0, 0]}
              geometry={vistaGeoms.vistaFloor}
              material={roomPreviewTheme.floorMat}
              receiveShadow
            />
            {/* Dinding Belakang Ruang Interior */}
            <mesh
              position={[0, vistaHeight / 2, -vistaDepth]}
              geometry={vistaGeoms.vistaBack}
              receiveShadow
            >
              <meshStandardMaterial color={roomPreviewTheme.wallColor} roughness={0.78} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0.14, -vistaDepth + 0.03]}>
              <boxGeometry args={[vistaWidth, 0.28, 0.06]} />
              <primitive object={atriumStone.marbleFloor} attach="material" />
            </mesh>
            <mesh position={[0, vistaHeight - 0.18, -vistaDepth + 0.08]}>
              <boxGeometry args={[vistaWidth, 0.28, 0.16]} />
              <primitive object={atriumStone.wall} attach="material" />
            </mesh>
            {/* Dinding Samping Kiri & Kanan Ruang Interior */}
            {[-vistaWidth / 2, vistaWidth / 2].map((vx, vi) => (
              <group key={`vista-side-${vi}`}>
                <mesh
                  position={[vx, vistaHeight / 2, -vistaDepth / 2]}
                  rotation={[0, vi === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
                  geometry={vistaGeoms.vistaSide}
                  receiveShadow
                >
                  <meshStandardMaterial color={roomPreviewTheme.wallColor} roughness={0.78} metalness={0.05} />
                </mesh>
                <mesh position={[vx + (vi === 0 ? 0.08 : -0.08), vistaHeight - 0.18, -vistaDepth / 2]}>
                  <boxGeometry args={[0.16, 0.28, vistaDepth]} />
                  <primitive object={atriumStone.wall} attach="material" />
                </mesh>
              </group>
            ))}
            {/* Plafon Ruang Interior dengan Strip Cahaya */}
            <mesh
              position={[0, vistaHeight, -vistaDepth / 2]}
              rotation={[Math.PI / 2, 0, 0]}
              geometry={vistaGeoms.vistaCeil}
              material={atriumStone.plasterCeiling}
            />
            <mesh
              position={[0, vistaHeight - 0.03, -vistaDepth / 2]}
              rotation={[Math.PI / 2, 0, 0]}
              geometry={vistaGeoms.vistaStrip}
            >
              <meshStandardMaterial
                ref={portalGlowMatRef}
                color={roomPreviewTheme.stripColor}
                emissive={roomPreviewTheme.stripColor}
                emissiveIntensity={1.6}
                roughness={0.25}
              />
            </mesh>

            {/* Miniatur Preview Tematik di Dalam Ruangan (terlihat lewat kaca pintu) */}
            {roomPreviewTheme.key === 'room01' && (
              <group position={[0, 0, -vistaDepth * 0.58]}>
                {/* Prasasti & Podium Tengah */}
                <mesh position={[0, 0.55, 0]}>
                  <boxGeometry args={[1.3, 1.1, 0.7]} />
                  <primitive object={doorMats.frameWood} attach="material" />
                </mesh>
                <mesh position={[0, 1.38, 0]}>
                  <boxGeometry args={[1.1, 0.52, 0.08]} />
                  <meshStandardMaterial color="#d4af37" emissive="#b28932" emissiveIntensity={0.35} roughness={0.3} metalness={0.8} />
                </mesh>
                {/* Bingkai Arsip Sejarah di Dinding Belakang */}
                <mesh position={[0, 2.75, -vistaDepth * 0.40]}>
                  <boxGeometry args={[2.2, 1.5, 0.08]} />
                  <meshStandardMaterial color="#b2935d" roughness={0.35} metalness={0.75} />
                </mesh>
                <mesh position={[0, 2.75, -vistaDepth * 0.39]}>
                  <planeGeometry args={[1.95, 1.25]} />
                  <meshStandardMaterial color="#e8dec8" emissive="#fff2d6" emissiveIntensity={0.25} />
                </mesh>
              </group>
            )}

            {roomPreviewTheme.key === 'room02' && (
              <group position={[0, 0, -vistaDepth * 0.62]}>
                {/* Monumen Bingkai Diponegoro di Dinding Belakang */}
                <mesh position={[0, 2.35, -vistaDepth * 0.34]}>
                  <boxGeometry args={[2.4, 2.8, 0.14]} />
                  <meshStandardMaterial color="#b2935d" roughness={0.35} metalness={0.75} />
                </mesh>
                <mesh position={[0, 2.35, -vistaDepth * 0.32]}>
                  <planeGeometry args={[2.0, 2.4]} />
                  <meshStandardMaterial color="#7d251e" emissive="#521610" emissiveIntensity={0.35} />
                </mesh>
                <mesh position={[0, 0.45, -vistaDepth * 0.25]}>
                  <boxGeometry args={[2.6, 0.9, 0.9]} />
                  <primitive object={doorMats.frameWood} attach="material" />
                </mesh>
              </group>
            )}

            {roomPreviewTheme.key === 'room03' && (
              <group position={[0, 0, -vistaDepth * 0.5]}>
                {/* Galeri Potret Rektor di Kiri & Kanan */}
                {[-vistaWidth * 0.44, vistaWidth * 0.44].map((px, pi) =>
                  [-0.9, 0.9].map((pz, pzi) => (
                    <group key={`r3-prev-${pi}-${pzi}`} position={[px, 2.1, pz]} rotation={[0, pi === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
                      <mesh>
                        <boxGeometry args={[1.1, 1.4, 0.06]} />
                        <meshStandardMaterial color="#b2935d" roughness={0.35} metalness={0.78} />
                      </mesh>
                      <mesh position={[0, 0, 0.04]}>
                        <planeGeometry args={[0.9, 1.2]} />
                        <meshStandardMaterial color="#3c4c63" emissive="#253347" emissiveIntensity={0.3} />
                      </mesh>
                    </group>
                  )),
                )}
              </group>
            )}

            {roomPreviewTheme.key === 'room04' && (
              <group position={[0, 0, -vistaDepth * 0.55]}>
                {/* Meja Maket Kampus Tembalang */}
                <mesh position={[0, 0.48, 0]}>
                  <boxGeometry args={[2.6, 0.96, 1.8]} />
                  <primitive object={doorMats.frameWood} attach="material" />
                </mesh>
                <mesh position={[0, 1.0, 0]}>
                  <boxGeometry args={[2.4, 0.08, 1.6]} />
                  <meshStandardMaterial color="#2f6b4f" roughness={0.7} />
                </mesh>
                {/* Siluet Gedung Widya Puraya */}
                <mesh position={[0, 1.32, 0]}>
                  <boxGeometry args={[0.9, 0.55, 0.6]} />
                  <meshStandardMaterial color="#f5f0e4" emissive="#fff3db" emissiveIntensity={0.25} />
                </mesh>
              </group>
            )}

            {roomPreviewTheme.key === 'room05' && (
              <group position={[0, 0, -vistaDepth * 0.55]}>
                {/* Vitrine Kaca & Siluet Muladi Dome */}
                <mesh position={[0, 0.45, 0]}>
                  <boxGeometry args={[2.4, 0.9, 1.6]} />
                  <primitive object={doorMats.frameWood} attach="material" />
                </mesh>
                <mesh position={[0, 1.15, 0]}>
                  <cylinderGeometry args={[0.85, 0.95, 0.48, 16]} />
                  <meshStandardMaterial color="#f2ece0" emissive="#ffd98a" emissiveIntensity={0.22} roughness={0.35} />
                </mesh>
                <mesh position={[0, 1.35, 0]}>
                  <boxGeometry args={[2.1, 0.85, 1.35]} />
                  <primitive object={doorMats.clearGlass} attach="material" />
                </mesh>
              </group>
            )}
          </group>
          )}

          {/* Unified Glass Partition Sliding Door (disembunyikan saat dilihat dari dalam ruangan aktif agar tidak double-glass) */}
          {!hideDoorLeaves && (
            <group position={[0, 0, 0]}>
              {renderGlassPartitionAssembly(0.02, 'portal')}
            </group>
          )}
        </group>
      )}

      {/* Papan Judul / Architrave pada Frieze di Atas Lengkungan */}
      <group position={[0, 5.78, 0.44]}>
        {/* Bingkai Antique Gold (#B2935D) Papan Judul */}
        <mesh castShadow>
          <boxGeometry args={[3.4, 0.64, 0.10]} />
          {isAtrium && !isHovered ? (
            <primitive object={doorMats.atriumPlaqueBrass} attach="material" />
          ) : (
            <meshStandardMaterial
              color={trimColor}
              roughness={0.36}
              metalness={0.78}
              emissive={isHovered ? '#B2935D' : '#000000'}
              emissiveIntensity={isHovered ? 0.22 : 0}
            />
          )}
        </mesh>

        {/* Bidang Latar Muted Navy (#23364F) / Dark Bronze (Atrium) Papan Judul */}
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[3.24, 0.52, 0.04]} />
          {isAtrium ? (
            <primitive object={doorMats.atriumPlaqueBronze} attach="material" />
          ) : (
            <meshStandardMaterial color={headerBg} roughness={0.44} metalness={0.16} />
          )}
        </mesh>

        {/* Nomor / Label Ruang (hanya untuk pintu keluar; pintu ruang sudah diawali kata Ruang) */}
        {variant === 'exit' && (
          <Text
            position={[0, 0.16, 0.08]}
            fontSize={0.12}
            letterSpacing={0.14}
            color="#B2935D"
            anchorX="center"
            anchorY="middle"
            maxWidth={3.2}
          >
            {doorNumber}
          </Text>
        )}

        {/* Judul Utama Pintu (Dipusatkan bersih tanpa sub-heading) */}
        <Text
          position={[0, variant === 'exit' ? -0.09 : 0, 0.08]}
          fontSize={0.22}
          lineHeight={1.18}
          fontWeight={700}
          color="#E9E1D3"
          anchorX="center"
          anchorY="middle"
          maxWidth={3.25}
          textAlign="center"
        >
          {title}
        </Text>
      </group>

      {/* Garis Lis Antique Gold Pemisah Puncak Lengkung & Papan Judul */}
      <mesh position={[0, 5.40, 0.44]} material={isHovered ? atriumStone.trimHover : atriumStone.trimNormal}>
        <boxGeometry args={[3.4, 0.05, 0.14]} />
      </mesh>
    </group>
  )
}
