import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import { assetCache } from './cache'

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
}: PortalDoorProps) {
  const isAtrium = variant === 'atrium'
  const headerBg = isAtrium ? '#3b342d' : variant === 'exit' ? '#4a3a2f' : '#315078'
  const trimColor = isHovered ? '#C6A870' : isAtrium ? '#9e8455' : '#B2935D'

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
    }
  }, [])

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
      {/* Kusen Utama Pintu (PBR Walnut Wood) */}
      <mesh position={[0, 2.05, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 4.1, 0.14]} />
        <primitive object={doorMats.frameWood} attach="material" />
      </mesh>

      {/* Papan Judul / Architrave di Atas Pintu */}
      <group position={[0, 4.78, 0.12]}>
        {/* Bingkai Antique Gold (#B2935D) Papan Judul */}
        <mesh castShadow>
          <boxGeometry args={[3.7, 1.08, 0.12]} />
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
        <mesh position={[0, 0, 0.045]}>
          <boxGeometry args={[3.52, 0.92, 0.05]} />
          {isAtrium ? (
            <primitive object={doorMats.atriumPlaqueBronze} attach="material" />
          ) : (
            <meshStandardMaterial color={headerBg} roughness={0.44} metalness={0.16} />
          )}
        </mesh>

        {/* Nomor / Label Ruang (hanya untuk pintu keluar; pintu ruang sudah diawali kata Ruang) */}
        {variant === 'exit' && (
          <Text
            position={[0, 0.28, 0.08]}
            fontSize={0.13}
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

      {/* Garis Lis Antique Gold Pemisah Kusen & Papan Judul */}
      <mesh position={[0, 4.12, 0.1]}>
        <boxGeometry args={[3.3, 0.06, 0.18]} />
        <meshStandardMaterial color={trimColor} roughness={0.36} metalness={0.78} />
      </mesh>

      {/* Dua Daun Pintu Simetris */}
      {[-0.72, 0.72].map((dx, di) => (
        <group key={di} position={[dx, 1.98, 0.08]}>
          {/* Badan Daun Pintu (PBR Walnut Wood) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.38, 3.82, 0.08]} />
            <primitive object={doorMats.doorLeafWood} attach="material" />
          </mesh>

          {/* Lis Antique Gold Sekeliling Daun Pintu */}
          <mesh position={[0, 0, 0.042]}>
            <boxGeometry args={[1.22, 3.62, 0.01]} />
            <meshStandardMaterial
              color={trimColor}
              roughness={0.36}
              metalness={0.78}
              emissive={isHovered ? '#B2935D' : '#000000'}
              emissiveIntensity={isHovered ? 0.2 : 0}
            />
          </mesh>

          {/* Panel Atas Muted Navy PBR Velvet */}
          <mesh position={[0, 0.65, 0.048]}>
            <boxGeometry args={[1.08, 1.85, 0.015]} />
            <primitive object={doorMats.panelNavy} attach="material" />
          </mesh>

          {/* Panel Bawah Muted Navy PBR Velvet */}
          <mesh position={[0, -0.88, 0.048]}>
            <boxGeometry args={[1.08, 1.3, 0.015]} />
            <primitive object={doorMats.panelNavy} attach="material" />
          </mesh>

          {/* Gagang Pintu Antique Gold (#B2935D) */}
          <group position={[di === 0 ? 0.52 : -0.52, 0, 0.08]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.6, 16]} />
              <meshStandardMaterial color="#B2935D" roughness={0.32} metalness={0.82} />
            </mesh>
            {[-0.24, 0.24].map((hy, hi) => (
              <mesh key={hi} position={[0, hy, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.06, 12]} />
                <meshStandardMaterial color={trimColor} roughness={0.36} metalness={0.78} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Lampu Sorot Warm Soft di Atas Pintu Saat Hover */}
      {isHovered && (
        <pointLight position={[0, 4.3, 1.25]} color="#ffe3b3" intensity={3.6} distance={6.2} decay={1.7} />
      )}
    </group>
  )
}
