import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { z } from 'zod'

export type AiRole = 'user' | 'assistant' | 'tool'

export interface AiMessage {
  id: string
  role: AiRole
  content: string
  toolName?: string
}

export interface AiSettings {
  apiKey: string
  model: string
}

interface AiStore {
  apiKey: string
  model: string
  messages: AiMessage[]
  setApiKey: (value: string) => void
  setModel: (value: string) => void
  addMessage: (message: AiMessage) => void
  clearMessages: () => void
}

const modelSchema = z.enum(['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'])

export const AI_MODELS = [
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
  { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' }
] as const

export const useAiStore = create<AiStore>()(
  persist(
    (set) => ({
      apiKey: '',
      model: 'gemini-2.0-flash',
      messages: [],
      setApiKey: (value) => set({ apiKey: value.trim() }),
      setModel: (value) => set({ model: modelSchema.catch('gemini-2.0-flash').parse(value) }),
      addMessage: (message) => set((state) => ({ messages: [...state.messages, message].slice(-60) })),
      clearMessages: () => set({ messages: [] })
    }),
    {
      name: 'devpocket-ai',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ apiKey: state.apiKey, model: state.model })
    }
  )
)