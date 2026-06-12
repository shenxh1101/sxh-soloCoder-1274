import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type LEDColor = 'cyan' | 'red' | 'amber' | 'green' | 'default'

interface LEDButtonProps {
  active: boolean
  onClick: (e?: React.MouseEvent) => void
  color?: LEDColor
  label?: string
  icon?: ReactNode
  children?: ReactNode
  className?: string
  title?: string
  pulse?: boolean
}

const colorMap: Record<LEDColor, { active: string; glow: string; dim: string }> = {
  cyan: {
    active: '#00e5ff',
    glow: 'rgba(0, 229, 255, 0.6)',
    dim: 'rgba(0, 229, 255, 0.2)',
  },
  red: {
    active: '#ff4444',
    glow: 'rgba(255, 68, 68, 0.6)',
    dim: 'rgba(255, 68, 68, 0.2)',
  },
  amber: {
    active: '#ffaa00',
    glow: 'rgba(255, 170, 0, 0.6)',
    dim: 'rgba(255, 170, 0, 0.2)',
  },
  green: {
    active: '#10b981',
    glow: 'rgba(16, 185, 129, 0.6)',
    dim: 'rgba(16, 185, 129, 0.2)',
  },
  default: {
    active: '#888888',
    glow: 'rgba(136, 136, 136, 0.4)',
    dim: 'rgba(136, 136, 136, 0.15)',
  },
}

export function LEDButton({
  active,
  onClick,
  color = 'default',
  label,
  icon,
  children,
  className,
  title,
  pulse = false,
}: LEDButtonProps) {
  const colors = colorMap[color]
  const displayContent = children ?? label

  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'relative flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-md',
        'bg-dark-panel border border-dark-border transition-all duration-150',
        'hover:border-gray-500 active:scale-95',
        'select-none min-w-[44px]',
        className
      )}
      style={{
        boxShadow: active
          ? `0 0 12px ${colors.glow}, inset 0 0 8px ${colors.dim}`
          : 'inset 0 1px 0 rgba(255,255,255,0.05)',
      }}
    >
      <div
        className={cn(
          'w-2 h-2 rounded-full mb-1 transition-all duration-150',
          pulse && active && 'animate-pulse'
        )}
        style={{
          backgroundColor: active ? colors.active : 'rgba(255,255,255,0.1)',
          boxShadow: active
            ? `0 0 8px ${colors.glow}, 0 0 16px ${colors.dim}`
            : 'inset 0 1px 2px rgba(0,0,0,0.5)',
        }}
      />
      {icon && (
        <div
          className="flex items-center justify-center transition-colors duration-150"
          style={{ color: active ? colors.active : 'rgba(255,255,255,0.6)' }}
        >
          {icon}
        </div>
      )}
      {displayContent && (
        <span
          className="text-xs font-bold uppercase tracking-wider transition-colors duration-150"
          style={{ color: active ? colors.active : 'rgba(255,255,255,0.5)' }}
        >
          {displayContent}
        </span>
      )}
    </button>
  )
}
