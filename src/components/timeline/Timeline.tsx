import { useCallback, useState } from 'react'
import { useCanvas } from '@/hooks/useCanvas'
import { useProjectStore } from '@/store/projectStore'
import { usePlaybackStore } from '@/store/playbackStore'
import { useUIStore } from '@/store/uiStore'
import type { Clip, Track } from '@/types'

const RULER_HEIGHT = 32
const TRACK_HEIGHT = 60
const CLIP_PADDING = 4

interface DragState {
  isDragging: boolean
  clipId: string
  trackId: string
  startBeat: number
  mouseStartX: number
}

export default function Timeline() {
  const tracks = useProjectStore((s) => s.project.tracks)
  const selectedClipId = useProjectStore((s) => s.selectedClipId)
  const selectClip = useProjectStore((s) => s.selectClip)
  const addClip = useProjectStore((s) => s.addClip)
  const updateTrack = useProjectStore((s) => s.updateTrack)
  const currentBeat = usePlaybackStore((s) => s.currentBeat)
  const setCurrentBeat = usePlaybackStore((s) => s.setCurrentBeat)
  const zoomX = useUIStore((s) => s.zoomX)
  const horizontalScroll = useUIStore((s) => s.horizontalScroll)
  const setHorizontalScroll = useUIStore((s) => s.setHorizontalScroll)

  const [dragState, setDragState] = useState<DragState | null>(null)
  const [hoveredClip, setHoveredClip] = useState<string | null>(null)

  const beatToPixel = useCallback(
    (beat: number) => beat * zoomX - horizontalScroll,
    [zoomX, horizontalScroll]
  )

  const pixelToBeat = useCallback(
    (pixel: number) => (pixel + horizontalScroll) / zoomX,
    [zoomX, horizontalScroll]
  )

  const findClipAt = useCallback(
    (x: number, y: number): { clip: Clip; track: Track } | null => {
      if (y < RULER_HEIGHT) return null
      const trackIndex = Math.floor((y - RULER_HEIGHT) / TRACK_HEIGHT)
      if (trackIndex < 0 || trackIndex >= tracks.length) return null
      const track = tracks[trackIndex]
      const beat = pixelToBeat(x)
      for (const clip of track.clips) {
        if (beat >= clip.startBeat && beat <= clip.startBeat + clip.lengthBeats) {
          return { clip, track }
        }
      }
      return null
    },
    [tracks, pixelToBeat]
  )

  const findTrackAt = useCallback(
    (y: number): Track | null => {
      if (y < RULER_HEIGHT) return null
      const trackIndex = Math.floor((y - RULER_HEIGHT) / TRACK_HEIGHT)
      if (trackIndex < 0 || trackIndex >= tracks.length) return null
      return tracks[trackIndex]
    },
    [tracks]
  )

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.clearRect(0, 0, width, height)

      ctx.fillStyle = '#1a1a1e'
      ctx.fillRect(0, 0, width, height)

      const totalHeight = RULER_HEIGHT + tracks.length * TRACK_HEIGHT
      ctx.fillStyle = '#222228'
      ctx.fillRect(0, 0, width, RULER_HEIGHT)

      const startBeat = Math.max(0, Math.floor(horizontalScroll / zoomX))
      const endBeat = Math.ceil((horizontalScroll + width) / zoomX) + 1

      ctx.strokeStyle = '#3a3a40'
      ctx.lineWidth = 1
      ctx.font = '11px Inter, system-ui, sans-serif'
      ctx.fillStyle = '#888'

      for (let beat = startBeat; beat <= endBeat; beat++) {
        const x = beatToPixel(beat)
        if (x < 0 || x > width) continue

        const isBar = beat % 4 === 0
        ctx.strokeStyle = isBar ? '#5a5a60' : '#3a3a40'
        ctx.lineWidth = isBar ? 2 : 1

        ctx.beginPath()
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, RULER_HEIGHT)
        ctx.stroke()

        if (isBar) {
          const barNum = Math.floor(beat / 4) + 1
          ctx.fillStyle = '#aaa'
          ctx.fillText(`${barNum}.1`, x + 4, 20)
        }
      }

      for (let i = 0; i < tracks.length; i++) {
        const y = RULER_HEIGHT + i * TRACK_HEIGHT
        ctx.fillStyle = i % 2 === 0 ? '#1e1e24' : '#1a1a1e'
        ctx.fillRect(0, y, width, TRACK_HEIGHT)

        ctx.strokeStyle = '#2a2a30'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(width, y + 0.5)
        ctx.stroke()

        const track = tracks[i]
        for (let beat = startBeat; beat <= endBeat; beat++) {
          const x = beatToPixel(beat)
          if (x < 0 || x > width) continue
          ctx.strokeStyle = beat % 4 === 0 ? '#3a3a40' : '#2a2a30'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(x + 0.5, y)
          ctx.lineTo(x + 0.5, y + TRACK_HEIGHT)
          ctx.stroke()
        }

        for (const clip of track.clips) {
          const clipX = beatToPixel(clip.startBeat)
          const clipW = clip.lengthBeats * zoomX
          const clipY = y + CLIP_PADDING
          const clipH = TRACK_HEIGHT - CLIP_PADDING * 2
          const radius = 4

          ctx.fillStyle = track.color + 'cc'
          ctx.strokeStyle =
            clip.id === selectedClipId
              ? '#ffaa00'
              : clip.id === hoveredClip
                ? '#ffffff66'
                : track.color
          ctx.lineWidth = clip.id === selectedClipId ? 2 : 1

          ctx.beginPath()
          ctx.roundRect(clipX, clipY, clipW, clipH, radius)
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = track.color
          ctx.fillRect(clipX, clipY, clipW, 4)

          if (clipW > 40) {
            ctx.fillStyle = '#ffffffdd'
            ctx.font = '12px Inter, system-ui, sans-serif'
            ctx.fillText(`${track.name}`, clipX + 8, clipY + clipH / 2 + 4)
          }
        }
      }

      const playheadX = beatToPixel(currentBeat)
      if (playheadX >= 0 && playheadX <= width) {
        ctx.strokeStyle = '#00e5ff'
        ctx.lineWidth = 2
        ctx.shadowColor = '#00e5ff'
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.moveTo(playheadX + 0.5, 0)
        ctx.lineTo(playheadX + 0.5, Math.max(height, totalHeight))
        ctx.stroke()
        ctx.shadowBlur = 0

        ctx.fillStyle = '#00e5ff'
        ctx.beginPath()
        ctx.moveTo(playheadX - 6, 0)
        ctx.lineTo(playheadX + 6, 0)
        ctx.lineTo(playheadX, 10)
        ctx.closePath()
        ctx.fill()
      }
    },
    [tracks, selectedClipId, hoveredClip, currentBeat, beatToPixel, zoomX, horizontalScroll]
  )

  const { canvasRef, getMousePos } = useCanvas({ draw })

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getMousePos(e)
      const found = findClipAt(pos.x, pos.y)

      if (found) {
        selectClip(found.clip.id)
        setDragState({
          isDragging: true,
          clipId: found.clip.id,
          trackId: found.track.id,
          startBeat: found.clip.startBeat,
          mouseStartX: pos.x,
        })
      } else if (pos.y < RULER_HEIGHT) {
        const beat = Math.max(0, pixelToBeat(pos.x))
        setCurrentBeat(beat)
      } else {
        selectClip(null)
      }
    },
    [findClipAt, getMousePos, pixelToBeat, selectClip, setCurrentBeat]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getMousePos(e)

      const found = findClipAt(pos.x, pos.y)
      setHoveredClip(found ? found.clip.id : null)

      if (dragState?.isDragging) {
        const deltaBeats = (pos.x - dragState.mouseStartX) / zoomX
        let newStartBeat = dragState.startBeat + deltaBeats
        newStartBeat = Math.max(0, Math.round(newStartBeat * 4) / 4)

        const state = useProjectStore.getState()
        const track = state.project.tracks.find((t) => t.id === dragState.trackId)
        if (!track) return

        const clip = track.clips.find((c) => c.id === dragState.clipId)
        if (!clip) return

        const updatedClips = track.clips.map((c) =>
          c.id === dragState.clipId ? { ...c, startBeat: newStartBeat } : c
        )
        updateTrack(dragState.trackId, { clips: updatedClips })
      }
    },
    [dragState, findClipAt, getMousePos, updateTrack, zoomX]
  )

  const handleMouseUp = useCallback(() => {
    setDragState(null)
  }, [])

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getMousePos(e)
      const track = findTrackAt(pos.y)
      if (!track) return

      const found = findClipAt(pos.x, pos.y)
      if (found) return

      let beat = pixelToBeat(pos.x)
      beat = Math.max(0, Math.floor(beat * 4) / 4)
      addClip(track.id, beat, 4)
    },
    [findClipAt, findTrackAt, getMousePos, pixelToBeat, addClip]
  )

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? 0.9 : 1.1
        useUIStore.getState().setZoomX(useUIStore.getState().zoomX * delta)
      } else {
        setHorizontalScroll(Math.max(0, horizontalScroll + e.deltaY))
      }
    },
    [horizontalScroll, setHorizontalScroll]
  )

  return (
    <div className="w-full h-full flex flex-col bg-dark-bg">
      <div className="flex-1 min-h-0 overflow-auto">
        <canvas
          ref={canvasRef}
          className="w-full block"
          style={{ height: RULER_HEIGHT + tracks.length * TRACK_HEIGHT, minHeight: '100%' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
    </div>
  )
}
