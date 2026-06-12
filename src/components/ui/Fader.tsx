import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface FaderProps {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  orientation?: 'vertical' | 'horizontal'
  size?: number
  label?: string
  className?: string
}

export function Fader({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  orientation = 'vertical',
  label,
  className,
}: FaderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const startRef = useRef(0)
  const startValueRef = useRef(0)

  const normalized = (value - min) / (max - min)

  const clamp = useCallback(
    (v: number) => {
      const stepped = Math.round((v - min) / step) * step + min
      return Math.max(min, Math.min(max, stepped))
    },
    [min, max, step]
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      setIsDragging(true)
      startRef.current = orientation === 'vertical' ? e.clientY : e.clientX
      startValueRef.current = value
    },
    [value, orientation]
  )

  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const sensitivity = e.shiftKey ? 400 : 150
      if (orientation === 'vertical') {
        const delta = (startRef.current - e.clientY) / sensitivity
        onChange(clamp(startValueRef.current + delta * (max - min)))
      } else {
        const delta = (e.clientX - startRef.current) / sensitivity
        onChange(clamp(startValueRef.current + delta * (max - min)))
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, orientation, min, max, onChange, clamp])

  const handleTrackClick = (e: React.MouseEvent) => {
    if (!trackRef.current || isDragging) return
    const rect = trackRef.current.getBoundingClientRect()
    let newValue: number
    if (orientation === 'vertical') {
      const y = e.clientY - rect.top
      newValue = min + (1 - y / rect.height) * (max - min)
    } else {
      const x = e.clientX - rect.left
      newValue = min + (x / rect.width) * (max - min)
    }
    onChange(clamp(newValue))
  }

  const tickCount = 11
  const ticks = Array.from({ length: tickCount }, (_, i) => i / (tickCount - 1))

  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : 1
  const displayValue = Number(value.toFixed(decimals))

  if (orientation === 'horizontal') {
    return (
      <div className={cn('flex flex-col items-center gap-2 select-none', className)}>
        {label && (
          <span className="text-[10px] text-gray-400 uppercase tracking-wider font-medium h-3">
            {label}
          </span>
        )}
        <div
          ref={trackRef}
          className="relative h-6 w-48 bg-dark-panel rounded-sm cursor-pointer border border-dark-border"
          onMouseDown={handleTrackClick}
        >
          {ticks.map((t, i) => (
            <div
              key={i}
              className={cn(
                'absolute top-1/2 -translate-y-1/2 bg-dark-border',
                i % 5 === 0 ? 'h-4 w-px' : 'h-2 w-px'
              )}
              style={{ left: `${t * 100}%` }}
            />
          ))}

          <div
            className="absolute top-1/2 -translate-y-1/2 h-1 bg-accent-cyan opacity-60 rounded-full"
            style={{
              left: 0,
              width: `${normalized * 100}%`,
              boxShadow: '0 0 8px rgba(0, 229, 255, 0.5)',
            }}
          />

          <div
            className={cn(
              'absolute top-1/2 -translate-y-1/2 h-8 w-4 rounded-sm cursor-grab transition-shadow',
              isDragging ? 'cursor-grabbing' : ''
            )}
            style={{
              left: `calc(${normalized * 100}% - 8px)`,
              background: 'linear-gradient(90deg, #4a4a50 0%, #2a2a30 100%)',
              border: '1px solid #5a5a60',
              boxShadow: isDragging
                ? '0 0 12px rgba(0, 229, 255, 0.6), inset 0 1px 0 rgba(255,255,255,0.1)'
                : '0 2px 4px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
            }}
            onMouseDown={handleMouseDown}
          >
            <div className="absolute inset-y-1 left-1/2 -translate-x-1/2 w-px bg-dark-border" />
          </div>
        </div>
        <span className="text-[10px] text-accent-cyan font-mono h-3">{displayValue}</span>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col items-center gap-2 select-none', className)}>
      {label && (
        <span className="text-[10px] text-gray-400 uppercase tracking-wider font-medium h-3">
          {label}
        </span>
      )}
      <div
        ref={trackRef}
        className="relative w-6 h-48 bg-dark-panel rounded-sm cursor-pointer border border-dark-border"
        onMouseDown={handleTrackClick}
      >
        {ticks.map((t, i) => (
          <div
            key={i}
            className={cn(
              'absolute left-1/2 -translate-x-1/2 bg-dark-border',
              i % 5 === 0 ? 'w-4 h-px' : 'w-2 h-px'
            )}
            style={{ bottom: `${t * 100}%` }}
          />
        ))}

        <div
          className="absolute left-1/2 -translate-x-1/2 w-1 bg-accent-cyan opacity-60 rounded-full"
          style={{
            bottom: 0,
            height: `${normalized * 100}%`,
            boxShadow: '0 0 8px rgba(0, 229, 255, 0.5)',
          }}
        />

        <div
          className={cn(
            'absolute left-1/2 -translate-x-1/2 w-8 h-4 rounded-sm cursor-grab transition-shadow',
            isDragging ? 'cursor-grabbing' : ''
          )}
          style={{
            bottom: `calc(${normalized * 100}% - 8px)`,
            background: 'linear-gradient(180deg, #4a4a50 0%, #2a2a30 100%)',
            border: '1px solid #5a5a60',
            boxShadow: isDragging
              ? '0 0 12px rgba(0, 229, 255, 0.6), inset 0 1px 0 rgba(255,255,255,0.1)'
              : '0 2px 4px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
          onMouseDown={handleMouseDown}
        >
          <div className="absolute inset-x-1 top-1/2 -translate-y-1/2 h-px bg-dark-border" />
        </div>
      </div>
      <span className="text-[10px] text-accent-cyan font-mono h-3">{displayValue}</span>
    </div>
  )
}
