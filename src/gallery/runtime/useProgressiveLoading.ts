import { useEffect, useState } from 'react'
import { progressiveLoader, type RoomLoadProgress } from './ProgressiveLoader'
import type { MuseumRoomSceneId } from './SceneResidencyManager'

export function useProgressiveLoading(sceneId: MuseumRoomSceneId): RoomLoadProgress {
  const [progress, setProgress] = useState<RoomLoadProgress>(() =>
    progressiveLoader.getProgress(sceneId),
  )

  useEffect(() => {
    return progressiveLoader.subscribe((all) => {
      setProgress(all[sceneId])
    })
  }, [sceneId])

  return progress
}
