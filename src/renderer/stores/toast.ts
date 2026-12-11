import { create } from 'zustand'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: string
  message: string
  tone: ToastTone
}

interface ToastState {
  toasts: ToastMessage[]
  addToast: (message: string, tone?: ToastTone) => string
  removeToast: (id: string) => void
}

let nextToastId = 0

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (message, tone = 'success') => {
    nextToastId += 1
    const id = `toast-${Date.now()}-${nextToastId}`
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, message, tone }] }))
    return id
  },
  removeToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }))
  }
}))
