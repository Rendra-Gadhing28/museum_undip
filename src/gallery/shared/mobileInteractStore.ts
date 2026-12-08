import { create } from 'zustand'

interface MobileInteractState {
  hasTarget: boolean
  triggerHandler: (() => void) | null
  setHasTarget: (hasTarget: boolean) => void
  setTriggerHandler: (handler: (() => void) | null) => void
}

export const useMobileInteractStore = create<MobileInteractState>((set) => ({
  hasTarget: false,
  triggerHandler: null,
  setHasTarget: (hasTarget) =>
    set((state) => (state.hasTarget === hasTarget ? state : { hasTarget })),
  setTriggerHandler: (triggerHandler) => set({ triggerHandler }),
}))
