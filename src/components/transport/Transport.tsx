import { Play, Square, Circle, Repeat, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePlaybackStore } from '@/store/playbackStore'
import { useProjectStore } from '@/store/projectStore'

export function Transport() {
  const { isPlaying, isRecording, isLooping, currentBeat, togglePlay, stop, toggleRecord, toggleLoop } =
    usePlaybackStore()
  const { project, setBPM } = useProjectStore()
  const bpm = project.bpm

  const beatsPerBar = 4
  const sixteenthsPerBeat = 4

  const totalSixteenths = Math.floor(currentBeat * sixteenthsPerBeat)
  const bar = Math.floor(totalSixteenths / (beatsPerBar * sixteenthsPerBeat)) + 1
  const beatInBar = Math.floor((totalSixteenths % (beatsPerBar * sixteenthsPerBeat)) / sixteenthsPerBeat) + 1
  const sixteenth = (totalSixteenths % sixteenthsPerBeat) + 1

  const formatTime = (n: number) => n.toString().padStart(2, '0')

  const clampBPM = (v: number) => Math.max(20, Math.min(300, v))

  const handleBPMUp = () => setBPM(clampBPM(bpm + 1))
  const handleBPMDown = () => setBPM(clampBPM(bpm - 1))

  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-dark-panel border-b border-dark-border">
      <div className="flex items-center gap-2">
        <button
          onClick={stop}
          className={cn(
            'relative flex items-center justify-center w-10 h-10 rounded-md',
            'bg-dark-bg border border-dark-border transition-all duration-150',
            'hover:border-gray-500 active:scale-95'
          )}
        >
          <Square size={16} className="text-gray-300" fill="currentColor" />
        </button>

        <button
          onClick={togglePlay}
          className={cn(
            'relative flex items-center justify-center w-10 h-10 rounded-md',
            'bg-dark-bg border border-dark-border transition-all duration-150',
            'hover:border-gray-500 active:scale-95'
          )}
          style={{
            boxShadow: isPlaying
              ? '0 0 16px rgba(0, 229, 255, 0.5), inset 0 0 10px rgba(0, 229, 255, 0.15)'
              : undefined,
            borderColor: isPlaying ? '#00e5ff' : undefined,
          }}
        >
          <Play
            size={16}
            className="transition-colors duration-150"
            fill={isPlaying ? '#00e5ff' : 'none'}
            color={isPlaying ? '#00e5ff' : 'rgba(255,255,255,0.7)'}
          />
        </button>

        <button
          onClick={toggleRecord}
          className={cn(
            'relative flex items-center justify-center w-10 h-10 rounded-md',
            'bg-dark-bg border border-dark-border transition-all duration-150',
            'hover:border-gray-500 active:scale-95'
          )}
          style={{
            boxShadow: isRecording
              ? '0 0 20px rgba(255, 68, 68, 0.7), inset 0 0 12px rgba(255, 68, 68, 0.2)'
              : undefined,
            borderColor: isRecording ? '#ff4444' : undefined,
          }}
        >
          <Circle
            size={14}
            className={cn('transition-colors duration-150', isRecording && 'animate-pulse')}
            fill={isRecording ? '#ff4444' : 'none'}
            color={isRecording ? '#ff4444' : 'rgba(255,255,255,0.7)'}
            strokeWidth={2}
          />
        </button>

        <button
          onClick={toggleLoop}
          className={cn(
            'relative flex items-center justify-center w-10 h-10 rounded-md',
            'bg-dark-bg border border-dark-border transition-all duration-150',
            'hover:border-gray-500 active:scale-95'
          )}
          style={{
            boxShadow: isLooping
              ? '0 0 12px rgba(255, 170, 0, 0.5), inset 0 0 8px rgba(255, 170, 0, 0.15)'
              : undefined,
            borderColor: isLooping ? '#ffaa00' : undefined,
          }}
        >
          <Repeat
            size={16}
            className="transition-colors duration-150"
            color={isLooping ? '#ffaa00' : 'rgba(255,255,255,0.7)'}
          />
        </button>
      </div>

      <div className="h-8 w-px bg-dark-border" />

      <div className="flex flex-col items-center">
        <span className="text-[9px] text-gray-500 uppercase tracking-wider mb-0.5">BPM</span>
        <div className="flex items-center gap-1">
          <div className="flex flex-col gap-0.5">
            <button
              onClick={handleBPMUp}
              className={cn(
                'flex items-center justify-center w-4 h-3 rounded-sm',
                'bg-dark-bg border border-dark-border transition-all duration-100',
                'hover:border-gray-500 active:scale-90'
              )}
            >
              <ChevronUp size={10} className="text-gray-400" />
            </button>
            <button
              onClick={handleBPMDown}
              className={cn(
                'flex items-center justify-center w-4 h-3 rounded-sm',
                'bg-dark-bg border border-dark-border transition-all duration-100',
                'hover:border-gray-500 active:scale-90'
              )}
            >
              <ChevronDown size={10} className="text-gray-400" />
            </button>
          </div>
          <div
            className="flex items-center justify-center px-2 py-1 min-w-[48px] rounded-sm bg-dark-bg border border-dark-border"
            style={{
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)',
            }}
          >
            <span className="text-lg font-mono font-bold text-accent-cyan" style={{ textShadow: '0 0 8px rgba(0, 229, 255, 0.5)' }}>
              {bpm}
            </span>
          </div>
        </div>
      </div>

      <div className="h-8 w-px bg-dark-border" />

      <div className="flex flex-col items-center">
        <span className="text-[9px] text-gray-500 uppercase tracking-wider mb-0.5">Time</span>
        <div
          className="flex items-center gap-1 px-3 py-1 rounded-sm bg-dark-bg border border-dark-border"
          style={{
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)',
          }}
        >
          <span
            className="text-lg font-mono font-bold text-accent-cyan"
            style={{ textShadow: '0 0 8px rgba(0, 229, 255, 0.5)' }}
          >
            {formatTime(bar)}
          </span>
          <span className="text-gray-600 text-sm">:</span>
          <span
            className="text-lg font-mono font-bold text-accent-cyan"
            style={{ textShadow: '0 0 8px rgba(0, 229, 255, 0.5)' }}
          >
            {formatTime(beatInBar)}
          </span>
          <span className="text-gray-600 text-sm">:</span>
          <span
            className="text-lg font-mono font-bold text-accent-cyan"
            style={{ textShadow: '0 0 8px rgba(0, 229, 255, 0.5)' }}
          >
            {formatTime(sixteenth)}
          </span>
        </div>
      </div>
    </div>
  )
}
