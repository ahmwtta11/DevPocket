import { create } from 'zustand'

interface UiState {
  commandOpen: boolean
  openCommand: () => void
  closeCommand: () => void
  toggleCommand: () => void
}

export const useUiStore = create<UiState>((set) => ({
  commandOpen: false,
  openCommand: () => set({ commandOpen: true }),
  closeCommand: () => set({ commandOpen: false }),
  toggleCommand: () => set((state) => ({ commandOpen: !state.commandOpen }))
}))
