import { create } from 'zustand'
import type {
  Project,
  Track,
  Clip,
  Note,
  Effect,
  EffectType,
  AutomationPoint,
} from '@/types'

const generateId = () => Math.random().toString(36).slice(2, 11)

const TRACK_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#3b82f6',
  '#8b5cf6',
  '#14b8a6',
]

const createDefaultSynthParams = () => ({
  osc1Type: 'sawtooth' as const,
  osc1Level: 0.5,
  osc1Detune: 0,
  osc2Type: 'square' as const,
  osc2Level: 0.3,
  osc2Detune: 7,
  filterType: 'lowpass' as const,
  filterCutoff: 2000,
  filterResonance: 1,
  envAttack: 0.05,
  envDecay: 0.1,
  envSustain: 0.7,
  envRelease: 0.3,
  lfoRate: 5,
  lfoDepth: 0,
  lfoTarget: 'cutoff' as const,
})

const createDefaultDrumParams = () => {
  const drumSounds = ['Kick', 'Snare', 'HatC', 'HatO', 'Tom1', 'Tom2', 'Clap', 'Ride'] as const;
  const pads = {} as Record<string, { volume: number; pitch: number }>;
  drumSounds.forEach((s) => {
    pads[s] = { volume: 0.7, pitch: 1 };
  });
  const pattern = drumSounds.map(() => Array(16).fill(false));
  return { pads, pattern };
}

const createDefaultSamplerParams = () => ({
  sampleStart: 0,
  sampleEnd: 1,
  pitchShift: 0,
  loop: false,
  samples: [],
})

const createDefaultEffectParams = (type: EffectType) => {
  switch (type) {
    case 'reverb':
      return { mix: 0.3, decay: 2, preDelay: 0.02 }
    case 'delay':
      return { mix: 0.3, time: 0.25, feedback: 0.4 }
    case 'distortion':
      return { mix: 0.5, amount: 0.5 }
    case 'filter':
      return { type: 'lowpass', cutoff: 1000, resonance: 0.3 }
    case 'compressor':
      return { threshold: -20, ratio: 4, attack: 0.003, release: 0.25 }
  }
}

const createInitialTracks = (): Track[] => [
  {
    id: generateId(),
    name: 'Synth Lead',
    color: TRACK_COLORS[0],
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: true,
    instrumentType: 'synth',
    instrumentParams: createDefaultSynthParams(),
    effects: [
      {
        id: generateId(),
        type: 'reverb',
        params: createDefaultEffectParams('reverb'),
        enabled: true,
      },
    ],
    clips: [
      {
        id: generateId(),
        startBeat: 0,
        lengthBeats: 8,
        notes: [
          { id: generateId(), pitch: 60, startBeat: 0, lengthBeats: 1, velocity: 0.9 },
          { id: generateId(), pitch: 64, startBeat: 1, lengthBeats: 1, velocity: 0.85 },
          { id: generateId(), pitch: 67, startBeat: 2, lengthBeats: 1, velocity: 0.9 },
          { id: generateId(), pitch: 72, startBeat: 3, lengthBeats: 2, velocity: 0.95 },
        ],
        automation: {
          volume: [
            { beat: 0, value: 0.7 },
            { beat: 4, value: 0.9 },
          ],
        },
      },
    ],
  },
  {
    id: generateId(),
    name: 'Drum Kit',
    color: TRACK_COLORS[1],
    volume: 0.75,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    instrumentType: 'drum',
    instrumentParams: createDefaultDrumParams(),
    effects: [],
    clips: [
      {
        id: generateId(),
        startBeat: 0,
        lengthBeats: 8,
        notes: [
          { id: generateId(), pitch: 36, startBeat: 0, lengthBeats: 0.25, velocity: 1 },
          { id: generateId(), pitch: 38, startBeat: 2, lengthBeats: 0.25, velocity: 0.9 },
          { id: generateId(), pitch: 36, startBeat: 4, lengthBeats: 0.25, velocity: 1 },
          { id: generateId(), pitch: 38, startBeat: 6, lengthBeats: 0.25, velocity: 0.9 },
          { id: generateId(), pitch: 42, startBeat: 0, lengthBeats: 0.125, velocity: 0.6 },
          { id: generateId(), pitch: 42, startBeat: 1, lengthBeats: 0.125, velocity: 0.5 },
          { id: generateId(), pitch: 42, startBeat: 2, lengthBeats: 0.125, velocity: 0.6 },
          { id: generateId(), pitch: 42, startBeat: 3, lengthBeats: 0.125, velocity: 0.5 },
        ],
        automation: {},
      },
    ],
  },
]

interface ProjectState {
  project: Project
  selectedTrackId: string | null
  selectedClipId: string | null
  setBPM: (bpm: number) => void
  addTrack: () => void
  removeTrack: (id: string) => void
  selectTrack: (id: string | null) => void
  updateTrack: (id: string, patch: Partial<Track>) => void
  addClip: (trackId: string, startBeat: number, lengthBeats: number) => void
  removeClip: (clipId: string) => void
  selectClip: (clipId: string | null) => void
  addNote: (clipId: string, note: Omit<Note, 'id'>) => void
  updateNote: (noteId: string, patch: Partial<Note>) => void
  removeNote: (noteId: string) => void
  addEffect: (trackId: string, type: EffectType) => void
  updateEffect: (effectId: string, patch: Partial<Effect>) => void
  removeEffect: (effectId: string) => void
  setAutomationPoint: (trackId: string, param: string, beat: number, value: number) => void
  saveProject: () => Project
  loadProject: (data: Project) => void
}

const initialTracks = createInitialTracks()

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: {
    name: 'Untitled Project',
    bpm: 120,
    sampleRate: 44100,
    tracks: initialTracks,
  },
  selectedTrackId: initialTracks[0]?.id ?? null,
  selectedClipId: null,

  setBPM: (bpm: number) =>
    set((state) => ({
      project: { ...state.project, bpm },
    })),

  addTrack: () => {
    const newTrack: Track = {
      id: generateId(),
      name: `Track ${get().project.tracks.length + 1}`,
      color: TRACK_COLORS[get().project.tracks.length % TRACK_COLORS.length],
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
      armed: false,
      instrumentType: 'synth',
      instrumentParams: createDefaultSynthParams(),
      effects: [],
      clips: [],
    }
    set((state) => ({
      project: {
        ...state.project,
        tracks: [...state.project.tracks, newTrack],
      },
      selectedTrackId: newTrack.id,
    }))
  },

  removeTrack: (id: string) =>
    set((state) => {
      const tracks = state.project.tracks.filter((t) => t.id !== id)
      const wasSelected = state.selectedTrackId === id
      return {
        project: { ...state.project, tracks },
        selectedTrackId: wasSelected ? tracks[0]?.id ?? null : state.selectedTrackId,
        selectedClipId: wasSelected ? null : state.selectedClipId,
      }
    }),

  selectTrack: (id: string | null) =>
    set({
      selectedTrackId: id,
      selectedClipId: id === null ? null : undefined,
    } as Partial<ProjectState>),

  updateTrack: (id: string, patch: Partial<Track>) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      },
    })),

  addClip: (trackId: string, startBeat: number, lengthBeats: number) => {
    const newClip: Clip = {
      id: generateId(),
      startBeat,
      lengthBeats,
      notes: [],
      automation: {},
    }
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) =>
          t.id === trackId ? { ...t, clips: [...t.clips, newClip] } : t
        ),
      },
      selectedClipId: newClip.id,
    }))
  },

  removeClip: (clipId: string) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          clips: t.clips.filter((c) => c.id !== clipId),
        })),
      },
      selectedClipId: state.selectedClipId === clipId ? null : state.selectedClipId,
    })),

  selectClip: (clipId: string | null) =>
    set({ selectedClipId: clipId }),

  addNote: (clipId: string, note: Omit<Note, 'id'>) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) =>
            c.id === clipId
              ? { ...c, notes: [...c.notes, { ...note, id: generateId() }] }
              : c
          ),
        })),
      },
    })),

  updateNote: (noteId: string, patch: Partial<Note>) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) => ({
            ...c,
            notes: c.notes.map((n) =>
              n.id === noteId ? { ...n, ...patch } : n
            ),
          })),
        })),
      },
    })),

  removeNote: (noteId: string) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) => ({
            ...c,
            notes: c.notes.filter((n) => n.id !== noteId),
          })),
        })),
      },
    })),

  addEffect: (trackId: string, type: EffectType) => {
    const newEffect: Effect = {
      id: generateId(),
      type,
      params: createDefaultEffectParams(type),
      enabled: true,
    }
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) =>
          t.id === trackId ? { ...t, effects: [...t.effects, newEffect] } : t
        ),
      },
    }))
  },

  updateEffect: (effectId: string, patch: Partial<Effect>) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          effects: t.effects.map((e) =>
            e.id === effectId ? { ...e, ...patch } : e
          ),
        })),
      },
    })),

  removeEffect: (effectId: string) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => ({
          ...t,
          effects: t.effects.filter((e) => e.id !== effectId),
        })),
      },
    })),

  setAutomationPoint: (trackId: string, param: string, beat: number, value: number) =>
    set((state) => ({
      project: {
        ...state.project,
        tracks: state.project.tracks.map((t) => {
          if (t.id !== trackId) return t
          return {
            ...t,
            clips: t.clips.map((c) => {
              const existing = c.automation[param] ?? []
              const withoutBeat = existing.filter((p) => p.beat !== beat)
              const updated: AutomationPoint[] = [
                ...withoutBeat,
                { beat, value },
              ].sort((a, b) => a.beat - b.beat)
              return {
                ...c,
                automation: { ...c.automation, [param]: updated },
              }
            }),
          }
        }),
      },
    })),

  saveProject: () => get().project,

  loadProject: (data: Project) =>
    set({
      project: { ...data },
      selectedTrackId: data.tracks[0]?.id ?? null,
      selectedClipId: null,
    }),
}))
