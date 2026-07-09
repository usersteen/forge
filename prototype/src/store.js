// App store — UI state only. Everything durable lives in the VFS (the save);
// screens render from there. This store holds the ephemeral: which screen is
// up, streaming turns, the review queue, toasts.
import { create } from 'zustand'

let turnSeq = 0
let reviewSeq = 0

export const useStore = create((set, get) => ({
  screen: 'boot',
  setScreen: (screen) => set({ screen }),

  boot: { report: null, resolution: null }, // resolution: 'repaired' | 'flagged' | 'clean'
  setBoot: (boot) => set({ boot }),

  // ---- review queue (the one review grammar: skills, panels, revisions) ----
  reviewQueue: [],
  activeReview: null,
  pushReview: (item) => {
    const id = 'rv-' + ++reviewSeq
    set((s) => ({ reviewQueue: [...s.reviewQueue, { ...item, id }] }))
    return id
  },
  openReview: (id) => set({ activeReview: id }),
  closeReview: () => set({ activeReview: null }),
  resolveReview: (id) => set((s) => ({ reviewQueue: s.reviewQueue.filter((r) => r.id !== id), activeReview: null })),

  // ---- toasts ----
  toasts: [],
  toast: (text, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2, 8)
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 5200)
  },

  // ---- live session ----
  session: {
    id: 's-042',
    status: 'idle', // idle | working | claims | done
    turns: [],
    permission: null,
    unlockOffer: null,
    toolCount: 0,
    claims: null,
    queued: [],
    speed: 1,
  },
  patchSession: (patch) => set((s) => ({ session: { ...s.session, ...patch } })),
  addTurn: (turn) => {
    const id = 't-' + ++turnSeq
    set((s) => ({ session: { ...s.session, turns: [...s.session.turns, { ...turn, id }] } }))
    return id
  },
  updateTurn: (id, fn) =>
    set((s) => ({
      session: {
        ...s.session,
        turns: s.session.turns.map((t) => (t.id === id ? fn(t) : t)),
      },
    })),

  // ---- loom ----
  loom: { picker: null, composerBusy: false, requested: false },
  patchLoom: (patch) => set((s) => ({ loom: { ...s.loom, ...patch } })),

  checkpointPulse: 0,
  pulseCheckpoint: () => set((s) => ({ checkpointPulse: s.checkpointPulse + 1 })),
}))

export const store = {
  get: () => useStore.getState(),
}
