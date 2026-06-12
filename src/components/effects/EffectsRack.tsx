import { useCallback, useMemo, useState } from 'react'
import { Knob } from '@/components/ui/Knob'
import { LEDButton } from '@/components/ui/LEDButton'
import { useProjectStore } from '@/store/projectStore'
import type { Effect, EffectType } from '@/types'
import { cn } from '@/lib/utils'

interface EffectParamConfig {
  key: string
  label: string
  min: number
  max: number
  step: number
  logarithmic?: boolean
}

interface EffectConfig {
  label: string
  params: EffectParamConfig[]
  toggles?: { key: string; label: string }[]
}

const EFFECT_CONFIGS: Record<EffectType, EffectConfig> = {
  reverb: {
    label: 'Reverb',
    params: [
      { key: 'mix', label: 'Wet', min: 0, max: 1, step: 0.01 },
      { key: 'decay', label: 'Decay', min: 0.1, max: 10, step: 0.1, logarithmic: true },
      { key: 'preDelay', label: 'Pre-Delay', min: 0, max: 0.5, step: 0.001 },
    ],
  },
  delay: {
    label: 'Delay',
    params: [
      { key: 'time', label: 'Time', min: 0.01, max: 2, step: 0.001, logarithmic: true },
      { key: 'feedback', label: 'Feedback', min: 0, max: 0.99, step: 0.01 },
      { key: 'mix', label: 'Wet', min: 0, max: 1, step: 0.01 },
    ],
  },
  distortion: {
    label: 'Distortion',
    params: [
      { key: 'amount', label: 'Amount', min: 0, max: 1, step: 0.01 },
      { key: 'mix', label: 'Wet', min: 0, max: 1, step: 0.01 },
    ],
  },
  compressor: {
    label: 'Compressor',
    params: [
      { key: 'threshold', label: 'Threshold', min: -60, max: 0, step: 0.5 },
      { key: 'ratio', label: 'Ratio', min: 1, max: 20, step: 0.1 },
      { key: 'attack', label: 'Attack', min: 0.001, max: 0.5, step: 0.001, logarithmic: true },
      { key: 'release', label: 'Release', min: 0.01, max: 2, step: 0.01, logarithmic: true },
      { key: 'mix', label: 'Wet', min: 0, max: 1, step: 0.01 },
    ],
    toggles: [{ key: 'sidechain', label: 'Sidechain' }],
  },
  eq: {
    label: 'EQ',
    params: [
      { key: 'lowFreq', label: 'Low Freq', min: 20, max: 500, step: 1, logarithmic: true },
      { key: 'lowGain', label: 'Low Gain', min: -12, max: 12, step: 0.5 },
      { key: 'lowQ', label: 'Low Q', min: 0.1, max: 10, step: 0.1, logarithmic: true },
      { key: 'midFreq', label: 'Mid Freq', min: 100, max: 5000, step: 1, logarithmic: true },
      { key: 'midGain', label: 'Mid Gain', min: -12, max: 12, step: 0.5 },
      { key: 'midQ', label: 'Mid Q', min: 0.1, max: 10, step: 0.1, logarithmic: true },
      { key: 'highFreq', label: 'High Freq', min: 500, max: 20000, step: 1, logarithmic: true },
      { key: 'highGain', label: 'High Gain', min: -12, max: 12, step: 0.5 },
      { key: 'highQ', label: 'High Q', min: 0.1, max: 10, step: 0.1, logarithmic: true },
    ],
  },
  filter: {
    label: 'Filter',
    params: [
      { key: 'cutoff', label: 'Cutoff', min: 20, max: 20000, step: 1, logarithmic: true },
      { key: 'resonance', label: 'Resonance', min: 0, max: 20, step: 0.1 },
    ],
  },
}

const ADDABLE_EFFECTS: { type: EffectType; label: string }[] = [
  { type: 'reverb', label: 'Reverb' },
  { type: 'delay', label: 'Delay' },
  { type: 'distortion', label: 'Distortion' },
  { type: 'compressor', label: 'Compressor' },
  { type: 'eq', label: 'EQ' },
  { type: 'filter', label: 'Filter' },
]

interface DragEffectState {
  isDragging: boolean
  effectId: string | null
}

export default function EffectsRack() {
  const project = useProjectStore((s) => s.project)
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId)
  const addEffect = useProjectStore((s) => s.addEffect)
  const updateEffect = useProjectStore((s) => s.updateEffect)
  const removeEffect = useProjectStore((s) => s.removeEffect)
  const updateTrack = useProjectStore((s) => s.updateTrack)

  const [showAddMenu, setShowAddMenu] = useState(false)
  const [dragEffect, setDragEffect] = useState<DragEffectState>({ isDragging: false, effectId: null })
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const selectedTrack = useMemo(() => {
    return project.tracks.find((t) => t.id === selectedTrackId) ?? null
  }, [project.tracks, selectedTrackId])

  const handleParamChange = useCallback(
    (effectId: string, key: string, value: number) => {
      updateEffect(effectId, { params: { [key]: value } })
    },
    [updateEffect]
  )

  const handleToggleBypass = useCallback(
    (effectId: string, enabled: boolean) => {
      updateEffect(effectId, { enabled: !enabled })
    },
    [updateEffect]
  )

  const handleToggleSwitch = useCallback(
    (effectId: string, key: string, currentValue: boolean) => {
      updateEffect(effectId, { params: { [key]: !currentValue ? 1 : 0 } })
    },
    [updateEffect]
  )

  const handleEffectDragStart = useCallback(
    (e: React.DragEvent, effectId: string) => {
      setDragEffect({ isDragging: true, effectId })
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', effectId)
    },
    []
  )

  const handleEffectDragEnd = useCallback(() => {
    setDragEffect({ isDragging: false, effectId: null })
    setDragOverIndex(null)
  }, [])

  const handleEffectDragOver = useCallback(
    (e: React.DragEvent, index: number) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      setDragOverIndex(index)
    },
    []
  )

  const handleEffectDrop = useCallback(
    (e: React.DragEvent, dropIndex: number) => {
      e.preventDefault()
      if (!selectedTrack || !dragEffect.effectId) return

      const effects = [...selectedTrack.effects]
      const dragIndex = effects.findIndex((ef) => ef.id === dragEffect.effectId)
      if (dragIndex === -1) return

      const [removed] = effects.splice(dragIndex, 1)
      const targetIndex = dragIndex < dropIndex ? dropIndex - 1 : dropIndex
      effects.splice(targetIndex, 0, removed)

      updateTrack(selectedTrack.id, { effects })
      setDragEffect({ isDragging: false, effectId: null })
      setDragOverIndex(null)
    },
    [selectedTrack, dragEffect, updateTrack]
  )

  const handleAddEffect = useCallback(
    (type: EffectType) => {
      if (!selectedTrackId) return
      addEffect(selectedTrackId, type)
      setShowAddMenu(false)
    },
    [selectedTrackId, addEffect]
  )

  const renderEffectCard = (effect: Effect, index: number) => {
    const config = EFFECT_CONFIGS[effect.type]
    if (!config) return null

    const isDraggingThis = dragEffect.effectId === effect.id
    const isDropTarget = dragOverIndex === index && !isDraggingThis

    return (
      <div
        key={effect.id}
        draggable
        onDragStart={(e) => handleEffectDragStart(e, effect.id)}
        onDragEnd={handleEffectDragEnd}
        onDragOver={(e) => handleEffectDragOver(e, index)}
        onDrop={(e) => handleEffectDrop(e, index)}
        className={cn(
          'bg-dark-panel border border-dark-border rounded-lg p-3 transition-all',
          'cursor-grab active:cursor-grabbing',
          isDraggingThis && 'opacity-50 scale-95',
          isDropTarget && 'border-accent-cyan shadow-lg shadow-accent-cyan/20'
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 flex flex-col justify-center gap-0.5">
              <div className="h-0.5 bg-gray-600 rounded" />
              <div className="h-0.5 bg-gray-600 rounded" />
              <div className="h-0.5 bg-gray-600 rounded" />
            </div>
            <h3 className="text-sm font-semibold text-gray-200">{config.label}</h3>
          </div>
          <div className="flex items-center gap-2">
            <LEDButton
              active={effect.enabled}
              onClick={() => handleToggleBypass(effect.id, effect.enabled)}
              color={effect.enabled ? 'green' : 'red'}
              label={effect.enabled ? 'ON' : 'OFF'}
            />
            <button
              onClick={() => removeEffect(effect.id)}
              className="w-7 h-7 flex items-center justify-center rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Remove effect"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {config.params.map((param) => (
            <Knob
              key={param.key}
              label={param.label}
              value={Number(effect.params[param.key] ?? param.min)}
              min={param.min}
              max={param.max}
              step={param.step}
              logarithmic={param.logarithmic}
              onChange={(v) => handleParamChange(effect.id, param.key, v)}
            />
          ))}
        </div>

        {config.toggles && config.toggles.length > 0 && (
          <div className="flex gap-2 mt-3 pt-3 border-t border-dark-border">
            {config.toggles.map((toggle) => (
              <LEDButton
                key={toggle.key}
                active={Boolean(effect.params[toggle.key])}
                onClick={() => handleToggleSwitch(effect.id, toggle.key, Boolean(effect.params[toggle.key]))}
                color="amber"
                label={toggle.label}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-full h-full flex flex-col bg-dark-bg p-4 overflow-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-200">Effects Rack</h2>
        <div className="relative">
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-2 px-3 py-1.5 bg-accent-cyan text-dark-bg rounded-md text-sm font-medium hover:bg-accent-cyan/90 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add Effect
          </button>
          {showAddMenu && (
            <div className="absolute right-0 top-full mt-1 bg-dark-panel border border-dark-border rounded-md shadow-xl z-10 min-w-[160px]">
              {ADDABLE_EFFECTS.map((ef) => (
                <button
                  key={ef.type}
                  onClick={() => handleAddEffect(ef.type)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-dark-border hover:text-white transition-colors first:rounded-t-md last:rounded-b-md"
                >
                  {ef.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedTrack ? (
        <div className="space-y-3">
          {selectedTrack.effects.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border border-dashed border-dark-border rounded-lg">
              No effects yet. Click "Add Effect" to insert one.
            </div>
          ) : (
            selectedTrack.effects.map((effect, index) => renderEffectCard(effect, index))
          )}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500 border border-dashed border-dark-border rounded-lg">
          Select a track to view its effects.
        </div>
      )}
    </div>
  )
}
