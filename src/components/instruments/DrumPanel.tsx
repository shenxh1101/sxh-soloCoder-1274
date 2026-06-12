import type { DrumParams, DrumSound } from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { usePlaybackStore } from '@/store/playbackStore';
import { Knob } from '@/components/ui';
import { cn } from '@/lib/utils';

const DRUM_CONFIG: { sound: DrumSound; midiNote: number; shortName: string }[] = [
  { sound: 'Kick', midiNote: 36, shortName: 'KICK' },
  { sound: 'Snare', midiNote: 38, shortName: 'SNR' },
  { sound: 'HatC', midiNote: 42, shortName: 'HHC' },
  { sound: 'HatO', midiNote: 46, shortName: 'HHO' },
  { sound: 'Tom1', midiNote: 48, shortName: 'TM1' },
  { sound: 'Tom2', midiNote: 45, shortName: 'TM2' },
  { sound: 'Clap', midiNote: 39, shortName: 'CLP' },
  { sound: 'Ride', midiNote: 51, shortName: 'RID' },
];

export function DrumPanel() {
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const tracks = useProjectStore((s) => s.project.tracks);
  const updateTrack = useProjectStore((s) => s.updateTrack);
  const currentBeat = usePlaybackStore((s) => s.currentBeat);
  const bpm = useProjectStore((s) => s.project.bpm);

  const track = tracks.find((t) => t.id === selectedTrackId);
  if (!track || track.instrumentType !== 'drum') {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Select a drum track
      </div>
    );
  }

  const params = track.instrumentParams as DrumParams;
  const currentStep = Math.floor(currentBeat * 4) % 16;
  const _ = bpm;

  const toggleStep = (row: number, col: number) => {
    const newPattern = params.pattern.map((r, ri) =>
      r.map((c, ci) => (ri === row && ci === col ? !c : c))
    );
    updateTrack(track.id, { instrumentParams: { ...params, pattern: newPattern } });
  };

  const updatePad = (sound: DrumSound, patch: Partial<{ volume: number; pitch: number }>) => {
    updateTrack(track.id, {
      instrumentParams: {
        ...params,
        pads: {
          ...params.pads,
          [sound]: { ...params.pads[sound], ...patch },
        },
      },
    });
  };

  return (
    <div className="h-full overflow-auto p-4 bg-dark-bg">
      <div className="bg-dark-panel rounded-lg border border-dark-border p-4">
        <div className="space-y-2">
          {DRUM_CONFIG.map((drum, rowIdx) => (
            <div key={drum.sound} className="flex items-center gap-3">
              <div className="w-16">
                <div className="text-sm font-bold text-gray-200">{drum.shortName}</div>
                <div className="text-xs text-gray-500 font-mono">C{Math.floor(drum.midiNote / 12) - 1}</div>
              </div>

              <div className="flex items-center gap-2 w-40">
                <Knob
                  value={params.pads[drum.sound].volume}
                  min={0}
                  max={1}
                  step={0.01}
                  onChange={(v) => updatePad(drum.sound, { volume: v })}
                  label="Vol"
                  size={36}
                />
                <Knob
                  value={params.pads[drum.sound].pitch}
                  min={0.5}
                  max={2}
                  step={0.01}
                  onChange={(v) => updatePad(drum.sound, { pitch: v })}
                  label="Pitch"
                  size={36}
                />
              </div>

              <div className="flex items-center gap-1 flex-1 relative">
                {params.pattern[rowIdx]?.map((active, colIdx) => {
                  const isCurrent = currentStep === colIdx;
                  const isDownbeat = colIdx % 4 === 0;
                  return (
                    <button
                      key={colIdx}
                      type="button"
                      onClick={() => toggleStep(rowIdx, colIdx)}
                      className={cn(
                        'w-7 h-7 rounded-sm border transition-all duration-75',
                        active
                          ? 'bg-accent-amber border-accent-amber/50 shadow-[0_0_8px_rgba(255,170,0,0.5)]'
                          : isDownbeat
                          ? 'bg-gray-700/50 border-gray-600 hover:bg-gray-600'
                          : 'bg-dark-bg border-dark-border hover:bg-gray-700/50',
                        isCurrent && 'ring-2 ring-accent-cyan ring-offset-1 ring-offset-dark-panel'
                      )}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex items-center pt-2 pl-56">
            {Array.from({ length: 16 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-7 text-center text-xs font-mono',
                  i % 4 === 0 ? 'text-gray-400' : 'text-gray-600',
                  currentStep === i && 'text-accent-cyan font-bold'
                )}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
