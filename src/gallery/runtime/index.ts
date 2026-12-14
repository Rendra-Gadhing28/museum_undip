export { SceneLifecycleProvider } from './SceneLifecycleProvider'
export {
  useSceneLifecycle,
  type MoveInputState,
  type RendererStats,
  type SceneLifecycleContextValue,
} from './SceneLifecycleContext'
export { MuseumCanvas } from './MuseumCanvas'
export {
  sceneResidencyManager,
  RESIDENCY_POLICIES,
  type MuseumRoomSceneId,
  type ResidencyBudgetPolicy,
  type ResidencySnapshot,
  type SceneEntry,
  type SceneLifecycleState,
} from './SceneResidencyManager'
export { ResidencySceneGroup } from './ResidencySceneGroup'
export { useSceneResidency } from './useSceneResidency'
export {
  progressiveLoader,
  type ParseState,
  type RoomLoadProgress,
} from './ProgressiveLoader'
export { useProgressiveLoading } from './useProgressiveLoading'
export { PredictivePrefetcher } from './PredictivePrefetcher'
export {
  ASSET_MANIFEST_VERSION,
  ASSET_RESOLUTION_POLICY,
  PILOT_ASSET_CATALOG,
  getVersionedAssetUrl,
  resolveAssetUrl,
  getCatalogAssetUrl,
  type AssetCatalogEntry,
  type AssetCategory,
  type AssetCompression,
  type ResolutionPolicyRule,
  type ResolutionTier,
} from './AssetCatalog'
export { assetLoaderPipeline } from './AssetLoaderPipeline'
export {
  environmentCache,
  ATRIUM_HDRI_URL,
  ZONE2_HDRI_URL,
  ZONE3_HDRI_URL,
} from './EnvironmentCache'
export {
  gpuResourceRegistry,
  estimateTextureBytes,
  type DisposableResource,
  type GPUDiagnosticsSnapshot,
  type GPUResourceType,
  type ResourceOwnershipCategory,
  type TrackedResourceEntry,
  type TransitionCycleSnapshot,
} from './GPUResourceRegistry'
