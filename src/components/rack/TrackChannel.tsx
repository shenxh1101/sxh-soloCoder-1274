import { useEffect, useRef, useState } from 'react';
import type { Track, EffectType, InstrumentType } from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { Knob, Fader, LEDButton } from '@/components/ui';
import { Trash2, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TrackChannelProps {
  track: Track;
  isSelected: boolean;
  onSelect: () => void;
}

const INSTRUMENT_TYPES: { value: InstrumentType; label: string }[] = [
  { value: 'synth', label: 'Synth' },
  { value: 'drum', label: 'Drum' },
  { value: 'sampler', label: 'Sampler' },
];

const EFFECT_TYPES: { value: EffectType; label: string }[] = [
  { value: 'reverb', label: 'Reverb' },
  { value: 'delay', label: 'Delay' },
  { value: 'distortion', label: 'Distortion' },
  { value: 'filter', label: 'Filter' },
  { value: 'compressor', label: 'Compressor' },
  { value: 'eq', label: 'EQ' },
];

function LevelMeter() {
  const [level, setLevel] = useState(0);
  const rafRef = useRef<number>();

  useEffect(() => {
    const animate = () => {
      const target = Math.random() * 0.8 + 0.1;
      setLevel((prev) => prev + (target - prev) * 0.3);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const bars = 12;

  return (
    <div className="flex flex-col gap-0.5 h-32 justify-end w-2">
      {Array.from({ length: bars }).map((_, i) => {
        const threshold = i / bars;
        const isActive = level > threshold;
        const color = i > bars * 0.8
          ? 'bg-accent-red'
          : i > bars * 0.5
          ? 'bg-accent-amber'
          : 'bg-emerald-500';
        return (
          <div
            key={i}
            className={cn(
              'w-full h-2 rounded-sm transition-opacity duration-75',
              isActive ? color : 'bg-gray-700'
            )}
          />
        );
      })}
    </div>
  );
}

export function TrackChannel({ track, isSelected, onSelect }: TrackChannelProps) {
  const updateTrack = useProjectStore((s) => s.updateTrack);
  const removeTrack = useProjectStore((s) => s.removeTrack);
  const addEffect = useProjectStore((s) => s.addEffect);
  const removeEffect = useProjectStore((s) => s.removeEffect);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(track.name);

  useEffect(() => {
    setNameValue(track.name);
  }, [track.name]);

  const handleNameSubmit = () => {
    if (nameValue.trim() && nameValue !== track.name) {
      updateTrack(track.id, { name: nameValue.trim() });
    } else {
      setNameValue(track.name);
    }
    setIsEditingName(false);
  };

  return (
    <div
      onClick={onSelect}
      className={cn(
        'relative rounded-lg border p-3 cursor-pointer transition-all duration-150',
        'bg-dark-panel',
        isSelected
          ? 'border-accent-cyan shadow-[0_0_15px_rgba(0,229,255,0.15)]'
          : 'border-dark-border hover:border-gray-600'
      )}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg" style={{ backgroundColor: track.color }} />

      <div className="flex flex-col gap-3 pl-2">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            {isEditingName ? (
              <input
                autoFocus
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                onBlur={handleNameSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleNameSubmit();
                  if (e.key === 'Escape') {
                    setNameValue(track.name);
                    setIsEditingName(false);
                  }
                }}
                className="w-full bg-dark-bg text-sm font-medium text-white px-2 py-1 rounded border border-accent-cyan/50 outline-none"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditingName(true);
                }}
                className="text-sm font-medium text-white truncate hover:text-accent-cyan transition-colors"
              >
                {track.name}
              </button>
            )}
            <select
              value={track.instrumentType}
              onChange={(e) => {
                e.stopPropagation();
                const type = e.target.value as InstrumentType;
                const drumSounds = ['Kick', 'Snare', 'HatC', 'HatO', 'Tom1', 'Tom2', 'Clap', 'Ride'] as const;
                const defaults = type === 'synth'
                  ? {
                      osc1Type: 'sawtooth' as const, osc1Level: 0.5, osc1Detune: 0,
                      osc2Type: 'square' as const, osc2Level: 0.3, osc2Detune: 7,
                      filterType: 'lowpass' as const, filterCutoff: 2000, filterResonance: 1,
                      envAttack: 0.05, envDecay: 0.1, envSustain: 0.7, envRelease: 0.3,
                      lfoRate: 5, lfoDepth: 0, lfoTarget: 'cutoff' as const,
                    }
                  : type === 'drum'
                  ? (() => {
                      const pads = {} as Record<string, { volume: number; pitch: number }>;
                      drumSounds.forEach((s) => { pads[s] = { volume: 0.7, pitch: 1 }; });
                      const pattern = drumSounds.map(() => Array(16).fill(false));
                      return { pads, pattern };
                    })()
                  : { sampleStart: 0, sampleEnd: 1, pitchShift: 0, loop: false, samples: [] };
                updateTrack(track.id, { instrumentType: type, instrumentParams: defaults });
              }}
              onClick={(e) => e.stopPropagation()}
              className="mt-1 w-full text-xs bg-dark-bg text-gray-300 px-2 py-0.5 rounded border border-dark-border outline-none focus:border-accent-cyan/50"
            >
              {INSTRUMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Delete track "${track.name}"?`)) {
                removeTrack(track.id);
              }
            }}
            className="p-1 text-gray-500 hover:text-accent-red transition-colors"
            title="Delete track"
          >
            <Trash2 size={14} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1">
          <LEDButton
            active={track.muted}
            color="amber"
            onClick={(e?: React.MouseEvent) => {
              e?.stopPropagation();
              updateTrack(track.id, { muted: !track.muted });
            }}
            title="Mute"
          >
            M
          </LEDButton>
          <LEDButton
            active={track.solo}
            color="green"
            onClick={(e?: React.MouseEvent) => {
              e?.stopPropagation();
              updateTrack(track.id, { solo: !track.solo });
            }}
            title="Solo"
          >
            S
          </LEDButton>
          <LEDButton
            active={track.armed}
            color="red"
            onClick={(e?: React.MouseEvent) => {
              e?.stopPropagation();
              updateTrack(track.id, { armed: !track.armed });
            }}
            title="Arm for recording"
          >
            R
          </LEDButton>
        </div>

        <div className="flex items-center justify-center gap-4">
          <Knob
            value={track.pan}
            min={-1}
            max={1}
            step={0.01}
            onChange={(v) => updateTrack(track.id, { pan: v })}
            label="Pan"
            size={44}
          />
          <div className="flex items-end gap-2">
            <Fader
              value={track.volume}
              min={0}
              max={1}
              step={0.01}
              orientation="vertical"
              onChange={(v) => updateTrack(track.id, { volume: v })}
              size={undefined}
            />
            <LevelMeter />
          </div>
        </div>

        <div className="space-y-1">
          {track.effects.map((effect) => (
            <div
              key={effect.id}
              className="flex items-center justify-between px-2 py-1 rounded bg-dark-bg border border-dark-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <Volume2 size={12} className="text-gray-400" />
                <span className="text-xs text-gray-300 capitalize">{effect.type}</span>
              </div>
              <button
                type="button"
                onClick={() => removeEffect(effect.id)}
                className="p-0.5 text-gray-500 hover:text-accent-red transition-colors"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          <select
            value=""
            onChange={(e) => {
              const val = e.target.value as EffectType;
              if (val) {
                e.stopPropagation();
                addEffect(track.id, val);
                e.target.value = '';
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full text-xs bg-dark-bg text-gray-400 px-2 py-1.5 rounded border border-dashed border-dark-border outline-none focus:border-accent-cyan/50 hover:text-gray-200 cursor-pointer"
          >
            <option value="">+ Add Effect</option>
            {EFFECT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
