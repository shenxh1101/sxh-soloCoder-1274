import { useEffect, useRef } from 'react';
import type { SynthParams } from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { Knob } from '@/components/ui';
import { cn } from '@/lib/utils';

const WAVEFORMS = ['sine', 'square', 'sawtooth', 'triangle'] as const;
const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass', 'notch'] as const;
const LFO_TARGETS = ['cutoff', 'pitch'] as const;

interface PanelSectionProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

function PanelSection({ title, children, className }: PanelSectionProps) {
  return (
    <div
      className={cn(
        'relative rounded-lg border border-dark-border bg-dark-panel p-4',
        className
      )}
    >
      <div className="absolute -top-2.5 left-3 px-2 bg-dark-panel text-xs text-gray-400 uppercase tracking-widest font-semibold">
        {title}
      </div>
      {children}
    </div>
  );
}

interface EnvelopeCanvasProps {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

function EnvelopeCanvas({ attack, decay, sustain, release }: EnvelopeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#3a3a40';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const total = attack + decay + 1 + release;
    const attackX = (attack / total) * w;
    const decayX = ((attack + decay) / total) * w;
    const sustainX = ((attack + decay + 0.8) / total) * w;
    const releaseX = w;
    const sustainY = h - sustain * (h - 10) - 5;

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, h - 5);
    ctx.lineTo(attackX, 5);
    ctx.lineTo(decayX, sustainY);
    ctx.lineTo(sustainX, sustainY);
    ctx.lineTo(releaseX, h - 5);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(0, 229, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(0, h - 5);
    ctx.lineTo(attackX, 5);
    ctx.lineTo(decayX, sustainY);
    ctx.lineTo(sustainX, sustainY);
    ctx.lineTo(releaseX, h - 5);
    ctx.lineTo(releaseX, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }, [attack, decay, sustain, release]);

  return (
    <canvas
      ref={canvasRef}
      width={160}
      height={80}
      className="rounded bg-dark-bg border border-dark-border"
    />
  );
}

export function SynthPanel() {
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const tracks = useProjectStore((s) => s.project.tracks);
  const updateTrack = useProjectStore((s) => s.updateTrack);

  const track = tracks.find((t) => t.id === selectedTrackId);
  if (!track || track.instrumentType !== 'synth') {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Select a synth track
      </div>
    );
  }

  const params = track.instrumentParams as SynthParams;

  const update = (patch: Partial<SynthParams>) => {
    updateTrack(track.id, { instrumentParams: { ...params, ...patch } });
  };

  return (
    <div className="h-full overflow-auto p-4 bg-dark-bg">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <PanelSection title="OSC 1">
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-gray-400 uppercase">Wave</label>
              <select
                value={params.osc1Type}
                onChange={(e) => update({ osc1Type: e.target.value as OscillatorType })}
                className="bg-dark-bg text-gray-200 px-3 py-1.5 rounded border border-dark-border outline-none focus:border-accent-cyan/50 text-sm"
              >
                {WAVEFORMS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <Knob
              value={params.osc1Level}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ osc1Level: v })}
              label="Level"
            />
            <Knob
              value={params.osc1Detune}
              min={-100}
              max={100}
              step={1}
              onChange={(v) => update({ osc1Detune: v })}
              label="Detune"
            />
          </div>
        </PanelSection>

        <PanelSection title="OSC 2">
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-gray-400 uppercase">Wave</label>
              <select
                value={params.osc2Type}
                onChange={(e) => update({ osc2Type: e.target.value as OscillatorType })}
                className="bg-dark-bg text-gray-200 px-3 py-1.5 rounded border border-dark-border outline-none focus:border-accent-cyan/50 text-sm"
              >
                {WAVEFORMS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <Knob
              value={params.osc2Level}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ osc2Level: v })}
              label="Level"
            />
            <Knob
              value={params.osc2Detune}
              min={-100}
              max={100}
              step={1}
              onChange={(v) => update({ osc2Detune: v })}
              label="Detune"
            />
          </div>
        </PanelSection>

        <PanelSection title="FILTER">
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-gray-400 uppercase">Type</label>
              <select
                value={params.filterType}
                onChange={(e) => update({ filterType: e.target.value as BiquadFilterType })}
                className="bg-dark-bg text-gray-200 px-3 py-1.5 rounded border border-dark-border outline-none focus:border-accent-cyan/50 text-sm"
              >
                {FILTER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <Knob
              value={params.filterCutoff}
              min={20}
              max={20000}
              step={10}
              onChange={(v) => update({ filterCutoff: v })}
              label="Cutoff"
            />
            <Knob
              value={params.filterResonance}
              min={0}
              max={20}
              step={0.1}
              onChange={(v) => update({ filterResonance: v })}
              label="Reso"
            />
          </div>
        </PanelSection>

        <PanelSection title="ENVELOPE" className="md:col-span-2 lg:col-span-2">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <Knob
                value={params.envAttack}
                min={0.001}
                max={2}
                step={0.01}
                onChange={(v) => update({ envAttack: v })}
                label="A"
              />
              <Knob
                value={params.envDecay}
                min={0.001}
                max={2}
                step={0.01}
                onChange={(v) => update({ envDecay: v })}
                label="D"
              />
              <Knob
                value={params.envSustain}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => update({ envSustain: v })}
                label="S"
              />
              <Knob
                value={params.envRelease}
                min={0.001}
                max={5}
                step={0.01}
                onChange={(v) => update({ envRelease: v })}
                label="R"
              />
            </div>
            <EnvelopeCanvas
              attack={params.envAttack}
              decay={params.envDecay}
              sustain={params.envSustain}
              release={params.envRelease}
            />
          </div>
        </PanelSection>

        <PanelSection title="LFO">
          <div className="flex items-center gap-4">
            <Knob
              value={params.lfoRate}
              min={0.1}
              max={20}
              step={0.1}
              onChange={(v) => update({ lfoRate: v })}
              label="Rate"
            />
            <Knob
              value={params.lfoDepth}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ lfoDepth: v })}
              label="Depth"
            />
            <div className="flex flex-col gap-2">
              <label className="text-xs text-gray-400 uppercase">Target</label>
              <select
                value={params.lfoTarget}
                onChange={(e) => update({ lfoTarget: e.target.value as 'cutoff' | 'pitch' })}
                className="bg-dark-bg text-gray-200 px-3 py-1.5 rounded border border-dark-border outline-none focus:border-accent-cyan/50 text-sm"
              >
                {LFO_TARGETS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </PanelSection>
      </div>
    </div>
  );
}
