import { useCallback, useEffect, useRef, useState } from 'react'
import { useCanvas } from '@/hooks/useCanvas'
import { cn } from '@/lib/utils'

interface KnobProps {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  size?: number
  label?: string
  logarithmic?: boolean
  className?: string
}

export function Knob({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  size = 56,
  label,
  logarithmic = false,
  className,
}: KnobProps) {
  const getNormalized = useCallback(
    (v: number) => {
      if (logarithmic) {
        const logMin = Math.log(Math.max(min, 0.0001))
        const logMax = Math.log(Math.max(max, 0.0001))
        return (Math.log(Math.max(v, 0.0001)) - logMin) / (logMax - logMin)
      }
      return (v - min) / (max - min)
    },
    [min, max, logarithmic]
  )

  const normalized = getNormalized(value)
  const [isDragging, setIsDragging] = useState(false)
  const startYRef = useRef(0)
  const startValueRef = useRef(0)

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.clearRect(0, 0, width, height)

      const s = Math.min(width, height)
      const cx = width / 2
      const cy = height / 2
      const radius = s / 2 - 4

      const startAngle = (Math.PI * 3) / 4
      const endAngle = (Math.PI * 9) / 4
      const valueAngle = startAngle + (endAngle - startAngle) * normalized

      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius, startAngle, endAngle)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.shadowColor = '#00e5ff'
      ctx.shadowBlur = isDragging ? 16 : 8
      ctx.beginPath()
      ctx.arc(cx, cy, radius, startAngle, valueAngle)
      ctx.strokeStyle = '#00e5ff'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()

      const knobRadius = radius - 8
      const gradient = ctx.createRadialGradient(
        cx - knobRadius * 0.3,
        cy - knobRadius * 0.3,
        0,
        cx,
        cy,
        knobRadius
      )
      gradient.addColorStop(0, '#4a4a50')
      gradient.addColorStop(1, '#2a2a30')

      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, knobRadius, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.fill()
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()

      const indicatorLen = knobRadius - 6
      const indicatorAngle = startAngle + (endAngle - startAngle) * normalized - Math.PI / 2
      const ix = cx + Math.cos(indicatorAngle) * indicatorLen
      const iy = cy + Math.sin(indicatorAngle) * indicatorLen

      ctx.save()
      ctx.shadowColor = '#00e5ff'
      ctx.shadowBlur = isDragging ? 12 : 6
      ctx.beginPath()
      ctx.arc(ix, iy, 3, 0, Math.PI * 2)
      ctx.fillStyle = '#00e5ff'
      ctx.fill()
      ctx.restore()
    },
    [normalized, isDragging]
  )

  const { canvasRef } = useCanvas({ draw })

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
      startYRef.current = e.clientY
      startValueRef.current = value
    },
    [value]
  )

  const handleDoubleClick = useCallback(() => {
    onChange((min + max) / 2)
  }, [onChange, min, max])

  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = startYRef.current - e.clientY
      const sensitivity = e.shiftKey ? 500 : 150
      const delta = (deltaY / sensitivity) * (max - min)
      onChange(clamp(startValueRef.current + delta))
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
  }, [isDragging, min, max, onChange, clamp])

  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : 1
  const displayValue = Number(value.toFixed(decimals))

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-1 select-none',
        isDragging ? 'cursor-grabbing' : 'cursor-grab',
        className
      )}
    >
      {label && (
        <span className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">
          {label}
        </span>
      )}
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
      />
      <span className="text-[10px] text-accent-cyan font-mono">{displayValue}</span>
    </div>
  )
}
