import { useCallback, useMemo, useState } from 'react'
import { useCanvas } from '@/hooks/useCanvas'
import { useProjectStore } from '@/store/projectStore'
import { useUIStore } from '@/store/uiStore'
import type { AutomationPoint } from '@/types'

const HEADER_HEIGHT = 32
const EDITOR_HEIGHT = 120
const POINT_SIZE = 8
const HIT_RADIUS = 12

const AUTOMATION_PARAMS = [
  { key: 'volume', label: 'Volume', min: 0, max: 1, default: 0.8 },
  { key: 'pan', label: 'Pan', min: -1, max: 1, default: 0 },
  { key: 'filterCutoff', label: 'Filter Cutoff', min: 0, max: 1, default: 0.5 },
  { key: 'filterResonance', label: 'Resonance', min: 0, max: 1, default: 0 },
  { key: 'attack', label: 'Attack', min: 0, max: 1, default: 0.05 },
  { key: 'release', label: 'Release', min: 0, max: 1, default: 0.3 },
]

interface DragState {
  isDragging: boolean
  pointIndex: number
  startX: number
  startY: number
  startBeat: number
  startValue: number
}

export default function AutomationEditor() {
  const project = useProjectStore((s) => s.project)
  const selectedClipId = useProjectStore((s) => s.selectedClipId)
  const setAutomationPoint = useProjectStore((s) => s.setAutomationPoint)
  const zoomX = useUIStore((s) => s.zoomX)
  const horizontalScroll = useUIStore((s) => s.horizontalScroll)

  const [selectedParam, setSelectedParam] = useState('volume')
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    pointIndex: -1,
    startX: 0,
    startY: 0,
    startBeat: 0,
    startValue: 0,
  })

  const paramConfig = useMemo(
    () => AUTOMATION_PARAMS.find((p) => p.key === selectedParam) ?? AUTOMATION_PARAMS[0],
    [selectedParam]
  )

  const { selectedClip, trackId } = useMemo(() => {
    for (const track of project.tracks) {
      const clip = track.clips.find((c) => c.id === selectedClipId)
      if (clip) return { selectedClip: clip, trackId: track.id }
    }
    return { selectedClip: null, trackId: null }
  }, [project.tracks, selectedClipId])

  const points = useMemo<AutomationPoint[]>(() => {
    if (!selectedClip) return []
    return selectedClip.automation[selectedParam] ?? []
  }, [selectedClip, selectedParam])

  const beatToPixel = useCallback(
    (beat: number) => beat * zoomX - horizontalScroll,
    [zoomX, horizontalScroll]
  )

  const pixelToBeat = useCallback(
    (pixel: number) => (pixel + horizontalScroll) / zoomX,
    [zoomX, horizontalScroll]
  )

  const valueToPixel = useCallback(
    (value: number, height: number) => {
      const { min, max } = paramConfig
      const normalized = (value - min) / (max - min)
      return HEADER_HEIGHT + height - normalized * height
    },
    [paramConfig]
  )

  const pixelToValue = useCallback(
    (pixel: number, height: number) => {
      const { min, max } = paramConfig
      const normalized = (HEADER_HEIGHT + height - pixel) / height
      return Math.max(min, Math.min(max, normalized * (max - min) + min))
    },
    [paramConfig]
  )

  const findPointAt = useCallback(
    (x: number, y: number, height: number): number => {
      for (let i = 0; i < points.length; i++) {
        const pt = points[i]
        const px = beatToPixel(pt.beat)
        const py = valueToPixel(pt.value, height)
        const dist = Math.sqrt((x - px) ** 2 + (y - py) ** 2)
        if (dist <= HIT_RADIUS) return i
      }
      return -1
    },
    [points, beatToPixel, valueToPixel]
  )

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number) => {
      const height = EDITOR_HEIGHT
      const totalHeight = HEADER_HEIGHT + height

      ctx.clearRect(0, 0, width, totalHeight)

      ctx.fillStyle = '#141418'
      ctx.fillRect(0, 0, width, totalHeight)

      ctx.fillStyle = '#1a1a1e'
      ctx.fillRect(0, 0, width, HEADER_HEIGHT)

      ctx.strokeStyle = '#2a2a30'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, HEADER_HEIGHT + 0.5)
      ctx.lineTo(width, HEADER_HEIGHT + 0.5)
      ctx.stroke()

      ctx.fillStyle = '#888'
      ctx.font = '11px Inter, system-ui, sans-serif'
      ctx.fillText(`Automation: ${paramConfig.label}`, 8, 20)

      ctx.fillStyle = '#0f0f12'
      ctx.fillRect(0, HEADER_HEIGHT, width, height)

      const percentLines = [0, 0.25, 0.5, 0.75, 1]
      for (const p of percentLines) {
        const y = HEADER_HEIGHT + p * height
        ctx.strokeStyle = p === 0.5 ? '#3a3a40' : '#222228'
        ctx.lineWidth = 1
        ctx.setLineDash(p === 0.5 ? [] : [4, 4])
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(width, y + 0.5)
        ctx.stroke()
        ctx.setLineDash([])

        ctx.fillStyle = '#555'
        ctx.font = '9px Inter, system-ui, sans-serif'
        const value = paramConfig.max - p * (paramConfig.max - paramConfig.min)
        ctx.fillText(value.toFixed(2), 4, y - 2)
      }

      const startBeat = Math.max(0, Math.floor(horizontalScroll / zoomX))
      const endBeat = Math.ceil((horizontalScroll + width) / zoomX) + 1

      for (let beat = startBeat; beat <= endBeat; beat++) {
        const x = beatToPixel(beat)
        if (x < 0 || x > width) continue

        const isBar = beat % 4 === 0
        ctx.strokeStyle = isBar ? '#2e2e36' : '#1e1e22'
        ctx.lineWidth = isBar ? 1 : 1
        ctx.beginPath()
        ctx.moveTo(x + 0.5, HEADER_HEIGHT)
        ctx.lineTo(x + 0.5, totalHeight)
        ctx.stroke()
      }

      if (points.length > 0) {
        ctx.strokeStyle = '#00e5ff'
        ctx.lineWidth = 2
        ctx.shadowColor = '#00e5ff'
        ctx.shadowBlur = 4
        ctx.beginPath()

        const firstPt = points[0]
        const firstX = beatToPixel(firstPt.beat)
        const firstY = valueToPixel(firstPt.value, height)
        ctx.moveTo(firstX, firstY)

        for (let i = 1; i < points.length; i++) {
          const pt = points[i]
          const px = beatToPixel(pt.beat)
          const py = valueToPixel(pt.value, height)
          ctx.lineTo(px, py)
        }
        ctx.stroke()
        ctx.shadowBlur = 0

        for (let i = 0; i < points.length; i++) {
          const pt = points[i]
          const px = beatToPixel(pt.beat)
          const py = valueToPixel(pt.value, height)

          if (px < -POINT_SIZE || px > width + POINT_SIZE) continue

          ctx.fillStyle = '#1a1a1e'
          ctx.fillRect(px - POINT_SIZE / 2 - 1, py - POINT_SIZE / 2 - 1, POINT_SIZE + 2, POINT_SIZE + 2)

          ctx.fillStyle = i === dragState.pointIndex && dragState.isDragging ? '#ffaa00' : '#ffffff'
          ctx.strokeStyle = '#00e5ff'
          ctx.lineWidth = 1
          ctx.fillRect(px - POINT_SIZE / 2, py - POINT_SIZE / 2, POINT_SIZE, POINT_SIZE)
          ctx.strokeRect(px - POINT_SIZE / 2, py - POINT_SIZE / 2, POINT_SIZE, POINT_SIZE)
        }
      }
    },
    [points, paramConfig, dragState, beatToPixel, valueToPixel, zoomX, horizontalScroll]
  )

  const { canvasRef, getMousePos } = useCanvas({ draw })

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!selectedClip || !trackId) return
      const pos = getMousePos(e)

      if (pos.y < HEADER_HEIGHT) return

      const height = EDITOR_HEIGHT
      const pointIdx = findPointAt(pos.x, pos.y, height)

      if (e.button === 2) {
        if (pointIdx >= 0) {
          const pt = points[pointIdx]
          const existing = selectedClip.automation[selectedParam] ?? []
          const updated = existing.filter((p) => p.beat !== pt.beat)
          const state = useProjectStore.getState()
          const track = state.project.tracks.find((t) => t.id === trackId)
          if (track) {
            const updatedClips = track.clips.map((c) =>
              c.id === selectedClip.id
                ? { ...c, automation: { ...c.automation, [selectedParam]: updated } }
                : c
            )
            useProjectStore.getState().updateTrack(trackId, { clips: updatedClips })
          }
        }
        return
      }

      if (pointIdx >= 0) {
        const pt = points[pointIdx]
        setDragState({
          isDragging: true,
          pointIndex: pointIdx,
          startX: pos.x,
          startY: pos.y,
          startBeat: pt.beat,
          startValue: pt.value,
        })
      } else {
        let beat = pixelToBeat(pos.x)
        beat = Math.max(0, Math.round(beat * 4) / 4)
        const value = pixelToValue(pos.y, height)
        setAutomationPoint(trackId, selectedParam, beat, value)
      }
    },
    [
      selectedClip,
      trackId,
      points,
      selectedParam,
      getMousePos,
      findPointAt,
      pixelToBeat,
      pixelToValue,
      setAutomationPoint,
    ]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!selectedClip || !trackId || !dragState.isDragging) return
      const pos = getMousePos(e)
      const height = EDITOR_HEIGHT

      const deltaBeats = (pos.x - dragState.startX) / zoomX
      let newBeat = dragState.startBeat + deltaBeats
      newBeat = Math.max(0, Math.round(newBeat * 4) / 4)

      const newValue = pixelToValue(pos.y, height)

      const state = useProjectStore.getState()
      const track = state.project.tracks.find((t) => t.id === trackId)
      if (!track) return

      const clip = track.clips.find((c) => c.id === selectedClip.id)
      if (!clip) return

      const existing = clip.automation[selectedParam] ?? []
      const oldBeat = dragState.startBeat
      let updated = existing.filter((p) => p.beat !== oldBeat)
      updated = [...updated, { beat: newBeat, value: newValue }].sort((a, b) => a.beat - b.beat)

      const updatedClips = track.clips.map((c) =>
        c.id === selectedClip.id
          ? { ...c, automation: { ...c.automation, [selectedParam]: updated } }
          : c
      )
      useProjectStore.getState().updateTrack(trackId, { clips: updatedClips })
    },
    [selectedClip, trackId, selectedParam, dragState, getMousePos, pixelToValue, zoomX]
  )

  const handleMouseUp = useCallback(() => {
    setDragState({
      isDragging: false,
      pointIndex: -1,
      startX: 0,
      startY: 0,
      startBeat: 0,
      startValue: 0,
    })
  }, [])

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? 0.9 : 1.1
        useUIStore.getState().setZoomX(useUIStore.getState().zoomX * delta)
      } else {
        const state = useUIStore.getState()
        useUIStore.getState().setHorizontalScroll(Math.max(0, state.horizontalScroll + e.deltaY))
      }
    },
    []
  )

  return (
    <div className="w-full flex flex-col bg-dark-bg border-t border-dark-border">
      <div className="flex items-center gap-2 px-3 py-2 bg-dark-panel border-b border-dark-border">
        <span className="text-xs text-gray-400 uppercase tracking-wider">Automation</span>
        <select
          value={selectedParam}
          onChange={(e) => setSelectedParam(e.target.value)}
          className="bg-dark-bg border border-dark-border rounded px-2 py-1 text-xs text-gray-300 focus:outline-none focus:border-accent-cyan"
        >
          {AUTOMATION_PARAMS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: HEADER_HEIGHT + EDITOR_HEIGHT }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  )
}
