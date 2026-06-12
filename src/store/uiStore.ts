import { create } from 'zustand'
import type { ToolType, PanelType } from '@/types'

interface UIState {
  selectedTool: ToolType
  pianoRollVisible: boolean
  automationVisible: boolean
  zoomX: number
  zoomY: number
  horizontalScroll: number
  verticalScroll: number
  activePanel: PanelType
  setSelectedTool: (tool: ToolType) => void
  setPianoRollVisible: (visible: boolean) => void
  setAutomationVisible: (visible: boolean) => void
  setZoomX: (zoom: number) => void
  setZoomY: (zoom: number) => void
  setHorizontalScroll: (scroll: number) => void
  setVerticalScroll: (scroll: number) => void
  setActivePanel: (panel: PanelType) => void
}

export const useUIStore = create<UIState>((set) => ({
  selectedTool: 'select',
  pianoRollVisible: true,
  automationVisible: false,
  zoomX: 32,
  zoomY: 16,
  horizontalScroll: 0,
  verticalScroll: 0,
  activePanel: 'synth',

  setSelectedTool: (tool: ToolType) =>
    set({ selectedTool: tool }),

  setPianoRollVisible: (visible: boolean) =>
    set({ pianoRollVisible: visible }),

  setAutomationVisible: (visible: boolean) =>
    set({ automationVisible: visible }),

  setZoomX: (zoom: number) =>
    set({ zoomX: Math.max(8, Math.min(256, zoom)) }),

  setZoomY: (zoom: number) =>
    set({ zoomY: Math.max(4, Math.min(64, zoom)) }),

  setHorizontalScroll: (scroll: number) =>
    set({ horizontalScroll: Math.max(0, scroll) }),

  setVerticalScroll: (scroll: number) =>
    set({ verticalScroll: Math.max(0, scroll) }),

  setActivePanel: (panel: PanelType) =>
    set({ activePanel: panel }),
}))
