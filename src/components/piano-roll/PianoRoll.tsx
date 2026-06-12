import { useCallback, useMemo, useState } from 'react'
import { useCanvas } from '@/hooks/useCanvas'
import { useProjectStore } from '@/store/projectStore'
import { useUIStore } from '@/store/uiStore'
import type { Note } from '@/types'

const KEY_WIDTH = 60
const NOTE_HEIGHT = 16
const VELOCITY_HEIGHT = 80
const MIN_PITCH = 21
const MAX_PITCH = 108
const RESIZE_HANDLE_WIDTH = 6

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const isBlackKey = (pitch: number) => {
  const note = pitch % 12
  return note === 1 || note === 3 || note === 6 || note === 8 || note === 10
}

const getNoteName = (pitch: number) => {
  const octave = Math.floor(pitch / 12) - 1
  const name = NOTE_NAMES[pitch % 12]
  return `${name}${octave}`
}

interface DragState {
  mode: 'move' | 'resize' | 'velocity' | 'none'
  noteId: string | null
  startX: number
  startY: number
  startBeat: number
  startPitch: number
  startLength: number
  startVelocity: number
}

export default function PianoRoll() {
  const project = useProjectStore((s) => s.project)
  const selectedClipId = useProjectStore((s) => s.selectedClipId)
  const addNote = useProjectStore((s) => s.addNote)
  const updateNote = useProjectStore((s) => s.updateNote)
  const removeNote = useProjectStore((s) => s.removeNote)
  const zoomX = useUIStore((s) => s.zoomX)
  const horizontalScroll = useUIStore((s) => s.horizontalScroll)
  const verticalScroll = useUIStore((s) => s.verticalScroll)
  const selectedTool = useUIStore((s) => s.selectedTool)

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const [dragState, setDragState] = useState<DragState>({
    mode: 'none',
    noteId: null,
    startX: 0,
    startY: 0,
    startBeat: 0,
    startPitch: 0,
    startLength: 0,
    startVelocity: 0,
  })

  const selectedClip = useMemo(() => {
    for (const track of project.tracks) {
      const clip = track.clips.find((c) => c.id === selectedClipId)
      if (clip) return clip
    }
    return null
  }, [project.tracks, selectedClipId])

  const trackColor = useMemo(() => {
    for (const track of project.tracks) {
      if (track.clips.some((c) => c.id === selectedClipId)) {
        return track.color
      }
    }
    return '#6366f1'
  }, [project.tracks, selectedClipId])

  const beatToPixel = useCallback(
    (beat: number) => beat * zoomX - horizontalScroll,
    [zoomX, horizontalScroll]
  )

  const pixelToBeat = useCallback(
    (pixel: number) => (pixel + horizontalScroll) / zoomX,
    [zoomX, horizontalScroll]
  )

  const pitchToPixel = useCallback(
    (pitch: number) => {
      const reversedPitch = MAX_PITCH - pitch
      return reversedPitch * NOTE_HEIGHT - verticalScroll
    },
    [verticalScroll]
  )

  const pixelToPitch = useCallback(
    (pixel: number) => {
      const reversedPitch = (pixel + verticalScroll) / NOTE_HEIGHT
      return Math.round(MAX_PITCH - reversedPitch)
    },
    [verticalScroll]
  )

  const findNoteAt = useCallback(
    (x: number, y: number): { note: Note; hit: 'body' | 'right' } | null => {
      if (!selectedClip) return null
      for (const note of selectedClip.notes) {
        const noteX = beatToPixel(note.startBeat)
        const noteW = note.lengthBeats * zoomX
        const noteY = pitchToPixel(note.pitch)
        const noteH = NOTE_HEIGHT - 1

        if (y >= noteY && y <= noteY + noteH && x >= noteX && x <= noteX + noteW) {
          if (x >= noteX + noteW - RESIZE_HANDLE_WIDTH) {
            return { note, hit: 'right' }
          }
          return { note, hit: 'body' }
        }
      }
      return null
    },
    [selectedClip, beatToPixel, pitchToPixel, zoomX]
  )

  const findVelocityNoteAt = useCallback(
    (x: number, y: number, gridHeight: number): Note | null => {
      if (!selectedClip) return null
      for (const note of selectedClip.notes) {
        const noteX = beatToPixel(note.startBeat)
        const noteW = note.lengthBeats * zoomX
        if (x >= noteX && x <= noteX + noteW && y >= gridHeight) {
          return note
        }
      }
      return null
    },
    [selectedClip, beatToPixel, zoomX]
  )

  const playNotePreview = useCallback((pitch: number) => {
    // Audio preview would go here
    void pitch
  }, [])

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.clearRect(0, 0, width, height)

      const gridHeight = height - VELOCITY_HEIGHT
      const gridWidth = width - KEY_WIDTH

      ctx.fillStyle = '#0f0f12'
      ctx.fillRect(0, 0, KEY_WIDTH, gridHeight)

      for (let pitch = MAX_PITCH; pitch >= MIN_PITCH; pitch--) {
        const y = pitchToPixel(pitch)
        if (y < -NOTE_HEIGHT || y > gridHeight) continue

        const isBlack = isBlackKey(pitch)
        const isC = pitch % 12 === 0

        ctx.fillStyle = isBlack ? '#2a2a30' : '#3a3a40'
        ctx.fillRect(0, y, KEY_WIDTH, NOTE_HEIGHT - 1)

        if (isC) {
          ctx.fillStyle = '#4a4a50'
          ctx.fillRect(0, y, KEY_WIDTH, NOTE_HEIGHT - 1)
        }

        ctx.strokeStyle = '#1a1a1e'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, y + NOTE_HEIGHT - 0.5)
        ctx.lineTo(KEY_WIDTH, y + NOTE_HEIGHT - 0.5)
        ctx.stroke()

        if (isC || (!isBlack && pitch % 12 === 4)) {
          ctx.fillStyle = '#888'
          ctx.font = '10px Inter, system-ui, sans-serif'
          ctx.fillText(getNoteName(pitch), 4, y + NOTE_HEIGHT / 2 + 3)
        }

        if (isBlack) {
          ctx.fillStyle = '#1a1a1e'
          ctx.fillRect(KEY_WIDTH * 0.55, y + 1, KEY_WIDTH * 0.45, NOTE_HEIGHT - 3)
        }
      }

      ctx.fillStyle = '#1a1a1e'
      ctx.fillRect(KEY_WIDTH, 0, gridWidth, gridHeight)

      const startBeat = Math.max(0, Math.floor(horizontalScroll / zoomX))
      const endBeat = Math.ceil((horizontalScroll + gridWidth) / zoomX) + 1

      for (let pitch = MAX_PITCH; pitch >= MIN_PITCH; pitch--) {
        const y = pitchToPixel(pitch)
        if (y < -NOTE_HEIGHT || y > gridHeight) continue

        const isC = pitch % 12 === 0
        ctx.fillStyle = isC ? '#222228' : '#1a1a1e'
        ctx.fillRect(KEY_WIDTH, y, gridWidth, NOTE_HEIGHT - 1)

        ctx.strokeStyle = isC ? '#2e2e36' : '#25252a'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(KEY_WIDTH, y + NOTE_HEIGHT - 0.5)
        ctx.lineTo(width, y + NOTE_HEIGHT - 0.5)
        ctx.stroke()
      }

      for (let beat = startBeat; beat <= endBeat; beat++) {
        const x = KEY_WIDTH + beatToPixel(beat)
        if (x < KEY_WIDTH || x > width) continue

        const isBar = beat % 4 === 0
        const isBeat = beat % 1 === 0
        const isSixteenth = beat % 0.25 === 0

        if (isBar) {
          ctx.strokeStyle = '#4a4a50'
          ctx.lineWidth = 2
        } else if (isBeat) {
          ctx.strokeStyle = '#2e2e36'
          ctx.lineWidth = 1
        } else if (isSixteenth) {
          ctx.strokeStyle = '#242428'
          ctx.lineWidth = 1
        } else {
          continue
        }

        ctx.beginPath()
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, gridHeight)
        ctx.stroke()
      }

      if (selectedClip) {
        for (const note of selectedClip.notes) {
          const noteX = KEY_WIDTH + beatToPixel(note.startBeat)
          const noteW = note.lengthBeats * zoomX
          const noteY = pitchToPixel(note.pitch)
          const noteH = NOTE_HEIGHT - 2
          const radius = 3

          if (noteX + noteW < KEY_WIDTH || noteX > width) continue
          if (noteY + noteH < 0 || noteY > gridHeight) continue

          const isSelected = note.id === selectedNoteId

          ctx.fillStyle = isSelected ? '#ffaa00' : trackColor + 'dd'
          ctx.strokeStyle = isSelected ? '#ffcc44' : trackColor
          ctx.lineWidth = isSelected ? 2 : 1

          ctx.beginPath()
          ctx.roundRect(noteX, noteY + 1, noteW, noteH, radius)
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = isSelected ? '#ffdd77' : trackColor + '44'
          ctx.fillRect(noteX, noteY + 1, 3, noteH)

          if (noteW > 24) {
            ctx.fillStyle = isSelected ? '#1a1a1e' : '#ffffffdd'
            ctx.font = '10px Inter, system-ui, sans-serif'
            ctx.fillText(getNoteName(note.pitch), noteX + 6, noteY + noteH / 2 + 3)
          }

          if (noteW > RESIZE_HANDLE_WIDTH * 2) {
            ctx.fillStyle = isSelected ? '#ffffff88' : '#ffffff33'
            ctx.fillRect(noteX + noteW - RESIZE_HANDLE_WIDTH, noteY + 3, 2, noteH - 6)
          }
        }
      }

      ctx.fillStyle = '#141418'
      ctx.fillRect(0, gridHeight, width, VELOCITY_HEIGHT)

      ctx.strokeStyle = '#2a2a30'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, gridHeight + 0.5)
      ctx.lineTo(width, gridHeight + 0.5)
      ctx.stroke()

      ctx.fillStyle = '#666'
      ctx.font = '10px Inter, system-ui, sans-serif'
      ctx.fillText('VELOCITY', 8, gridHeight + 16)

      const vMax = gridHeight + VELOCITY_HEIGHT - 10
      const vMin = gridHeight + 24

      ctx.strokeStyle = '#25252a'
      ctx.setLineDash([4, 4])
      for (let i = 0; i <= 4; i++) {
        const y = vMin + ((vMax - vMin) * i) / 4
        ctx.beginPath()
        ctx.moveTo(KEY_WIDTH, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }
      ctx.setLineDash([])

      if (selectedClip) {
        for (const note of selectedClip.notes) {
          const noteX = KEY_WIDTH + beatToPixel(note.startBeat)
          const noteW = note.lengthBeats * zoomX
          if (noteX + noteW < KEY_WIDTH || noteX > width) continue

          const barHeight = (vMax - vMin) * note.velocity
          const barY = vMax - barHeight
          const barW = Math.max(4, noteW - 4)

          const isSelected = note.id === selectedNoteId
          ctx.fillStyle = isSelected ? '#ffaa00' : trackColor + 'aa'

          ctx.beginPath()
          ctx.roundRect(noteX + 2, barY, barW, barHeight, 2)
          ctx.fill()
        }
      }

      ctx.strokeStyle = '#2a2a30'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(KEY_WIDTH + 0.5, 0)
      ctx.lineTo(KEY_WIDTH + 0.5, height)
      ctx.stroke()
    },
    [
      selectedClip,
      selectedNoteId,
      trackColor,
      beatToPixel,
      pitchToPixel,
      zoomX,
      horizontalScroll,
    ]
  )

  const { canvasRef, getMousePos } = useCanvas({ draw })

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!selectedClip) return
      const pos = getMousePos(e)
      const gridHeight = (canvasRef.current?.getBoundingClientRect().height || 400) - VELOCITY_HEIGHT

      if (pos.x < KEY_WIDTH && pos.y < gridHeight) {
        const pitch = pixelToPitch(pos.y)
        if (pitch >= MIN_PITCH && pitch <= MAX_PITCH) {
          playNotePreview(pitch)
        }
        return
      }

      if (pos.y >= gridHeight) {
        const note = findVelocityNoteAt(pos.x, pos.y, gridHeight)
        if (note) {
          setSelectedNoteId(note.id)
          const vMax = gridHeight + VELOCITY_HEIGHT - 10
          const vMin = gridHeight + 24
          const velocity = Math.max(0, Math.min(1, (vMax - pos.y) / (vMax - vMin)))
          updateNote(note.id, { velocity })
          setDragState({
            mode: 'velocity',
            noteId: note.id,
            startX: pos.x,
            startY: pos.y,
            startBeat: 0,
            startPitch: 0,
            startLength: 0,
            startVelocity: velocity,
          })
        }
        return
      }

      const gridX = pos.x - KEY_WIDTH
      const found = findNoteAt(gridX, pos.y)

      if (e.button === 2 || selectedTool === 'eraser') {
        if (found) {
          removeNote(found.note.id)
          if (selectedNoteId === found.note.id) setSelectedNoteId(null)
        }
        return
      }

      if (found) {
        setSelectedNoteId(found.note.id)
        if (found.hit === 'right') {
          setDragState({
            mode: 'resize',
            noteId: found.note.id,
            startX: pos.x,
            startY: pos.y,
            startBeat: found.note.startBeat,
            startPitch: found.note.pitch,
            startLength: found.note.lengthBeats,
            startVelocity: found.note.velocity,
          })
        } else {
          setDragState({
            mode: 'move',
            noteId: found.note.id,
            startX: pos.x,
            startY: pos.y,
            startBeat: found.note.startBeat,
            startPitch: found.note.pitch,
            startLength: found.note.lengthBeats,
            startVelocity: found.note.velocity,
          })
        }
      } else if (selectedTool === 'pencil' || selectedTool === 'select') {
        let beat = pixelToBeat(gridX)
        beat = Math.max(0, Math.floor(beat * 4) / 4)
        const pitch = pixelToPitch(pos.y)
        if (pitch >= MIN_PITCH && pitch <= MAX_PITCH) {
          addNote(selectedClip.id, {
            pitch,
            startBeat: beat,
            lengthBeats: 1,
            velocity: 0.8,
          })
        }
      }
    },
    [
      selectedClip,
      canvasRef,
      getMousePos,
      findNoteAt,
      findVelocityNoteAt,
      pixelToPitch,
      pixelToBeat,
      playNotePreview,
      selectedTool,
      selectedNoteId,
      addNote,
      updateNote,
      removeNote,
    ]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!selectedClip || dragState.mode === 'none') return
      const pos = getMousePos(e)
      const gridHeight = (canvasRef.current?.getBoundingClientRect().height || 400) - VELOCITY_HEIGHT

      if (dragState.mode === 'move' && dragState.noteId) {
        const gridX = pos.x - KEY_WIDTH
        const deltaBeats = (gridX - (dragState.startX - KEY_WIDTH)) / zoomX
        const deltaPitches = Math.round((dragState.startY - pos.y) / NOTE_HEIGHT)

        let newBeat = dragState.startBeat + deltaBeats
        newBeat = Math.max(0, Math.round(newBeat * 4) / 4)
        const newPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, dragState.startPitch + deltaPitches))

        updateNote(dragState.noteId, { startBeat: newBeat, pitch: newPitch })
      } else if (dragState.mode === 'resize' && dragState.noteId) {
        const gridX = pos.x - KEY_WIDTH
        const deltaBeats = (gridX - (dragState.startX - KEY_WIDTH)) / zoomX
        let newLength = dragState.startLength + deltaBeats
        newLength = Math.max(0.25, Math.round(newLength * 4) / 4)
        updateNote(dragState.noteId, { lengthBeats: newLength })
      } else if (dragState.mode === 'velocity' && dragState.noteId) {
        const vMax = gridHeight + VELOCITY_HEIGHT - 10
        const vMin = gridHeight + 24
        const velocity = Math.max(0, Math.min(1, (vMax - pos.y) / (vMax - vMin)))
        updateNote(dragState.noteId, { velocity })
      }
    },
    [selectedClip, dragState, canvasRef, getMousePos, zoomX, updateNote]
  )

  const handleMouseUp = useCallback(() => {
    setDragState({
      mode: 'none',
      noteId: null,
      startX: 0,
      startY: 0,
      startBeat: 0,
      startPitch: 0,
      startLength: 0,
      startVelocity: 0,
    })
  }, [])

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? 0.9 : 1.1
        useUIStore.getState().setZoomX(useUIStore.getState().zoomX * delta)
      } else if (e.shiftKey) {
        e.preventDefault()
        const state = useUIStore.getState()
        useUIStore.getState().setVerticalScroll(Math.max(0, state.verticalScroll + e.deltaY))
      } else {
        const state = useUIStore.getState()
        useUIStore.getState().setHorizontalScroll(Math.max(0, state.horizontalScroll + e.deltaY))
      }
    },
    []
  )

  return (
    <div className="w-full h-full flex flex-col bg-dark-bg min-h-[500px]">
      <canvas
        ref={canvasRef}
        className="w-full flex-1 block"
        style={{ minHeight: 500 }}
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
