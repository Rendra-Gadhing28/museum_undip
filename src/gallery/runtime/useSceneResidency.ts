import { useEffect, useState } from 'react'
import { sceneResidencyManager, type ResidencySnapshot } from './SceneResidencyManager'

export function useSceneResidency(): ResidencySnapshot {
  const [snapshot, setSnapshot] = useState<ResidencySnapshot>(() =>
    sceneResidencyManager.getSnapshot(),
  )

  useEffect(() => {
    return sceneResidencyManager.subscribe(setSnapshot)
  }, [])

  return snapshot
}
