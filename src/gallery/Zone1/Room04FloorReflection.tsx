import { MeshReflectorMaterial } from '@react-three/drei'
import { ROOM_LENGTH, ROOM_WIDTH } from './room04Dimensions'
import { ROOM04_PALETTE } from './room04Materials'

const noopRaycast = () => {}

export function Room04FloorReflection() {
  return (
    <mesh
      name="r4-floor-reflector"
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.01, 0]}
      raycast={noopRaycast}
    >
      <planeGeometry args={[ROOM_WIDTH, ROOM_LENGTH]} />
      <MeshReflectorMaterial
        blur={[180, 60]}
        resolution={256}
        mixBlur={0.75}
        mixStrength={0.65}
        mirror={0.35}
        depthScale={0.2}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color={ROOM04_PALETTE.floorBlack}
        roughness={0.08}
        metalness={0}
      />
    </mesh>
  )
}
