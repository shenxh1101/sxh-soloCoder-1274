import { create } from 'zustand'

interface PlaybackState {
  isPlaying: boolean
  isRecording: boolean
  isLooping: boolean
  currentBeat: number
  loopStart: number
  loopEnd: number
  play: () => void
  stop: () => void
  togglePlay: () => void
  toggleRecord: () => void
  toggleLoop: () => void
  setCurrentBeat: (beat: number) => void
  setLoop: (start: number, end: number) => void
}

export const usePlaybackStore = create<PlaybackState>((set) => ({
  isPlaying: false,
  isRecording: false,
  isLooping: false,
  currentBeat: 0,
  loopStart: 0,
  loopEnd: 8,

  play: () =>
    set(() => ({
      isPlaying: true,
    })),

  stop: () =>
    set(() => ({
      isPlaying: false,
      isRecording: false,
      currentBeat: 0,
    })),

  togglePlay: () =>
    set((state) => ({
      isPlaying: !state.isPlaying,
      isRecording: state.isPlaying ? false : state.isRecording,
    })),

  toggleRecord: () =>
    set((state) => ({
      isRecording: !state.isRecording,
      isPlaying: !state.isRecording ? true : state.isPlaying,
    })),

  toggleLoop: () =>
    set((state) => ({
      isLooping: !state.isLooping,
    })),

  setCurrentBeat: (beat: number) =>
    set(() => ({
      currentBeat: beat,
    })),

  setLoop: (start: number, end: number) =>
    set(() => ({
      loopStart: Math.min(start, end),
      loopEnd: Math.max(start, end),
    })),
}))
