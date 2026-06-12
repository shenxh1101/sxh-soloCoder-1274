import { useRef, useState } from 'react';
import type { SamplerParams, SamplerSample } from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { AudioEngine } from '@/audio/AudioEngine';
import { noteName } from '@/utils/audio';
import { Upload, Trash2, Music } from 'lucide-react';
import { cn } from '@/lib/utils';

const generateId = () => Math.random().toString(36).slice(2, 11);

export function SamplerPanel() {
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const tracks = useProjectStore((s) => s.project.tracks);
  const updateTrack = useProjectStore((s) => s.updateTrack);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [loading, setLoading] = useState(false);

  const track = tracks.find((t) => t.id === selectedTrackId);
  if (!track || track.instrumentType !== 'sampler') {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Select a sampler track
      </div>
    );
  }

  const params = track.instrumentParams as SamplerParams;

  const updateSamples = (samples: SamplerSample[]) => {
    updateTrack(track.id, { instrumentParams: { ...params, samples } });
  };

  const removeSample = (sampleId: string) => {
    updateSamples(params.samples.filter((s) => s.id !== sampleId));
  };

  const updateSampleRootNote = (sampleId: string, rootNote: number) => {
    updateSamples(
      params.samples.map((s) => (s.id === sampleId ? { ...s, rootNote } : s))
    );
  };

  const handleFiles = async (files: FileList) => {
    if (!files || files.length === 0) return;

    const engine = AudioEngine.getInstance();
    setLoading(true);

    try {
      const newSamples: SamplerSample[] = [];

      for (const file of Array.from(files)) {
        try {
          const arrayBuffer = await file.arrayBuffer();
          const audioBuffer = await engine.ctx.decodeAudioData(arrayBuffer);

          newSamples.push({
            id: generateId(),
            name: file.name.replace(/\.[^.]+$/, ''),
            rootNote: 60,
            buffer: audioBuffer,
          });
        } catch (err) {
          console.error(`Failed to decode ${file.name}:`, err);
        }
      }

      if (newSamples.length > 0) {
        updateSamples([...params.samples, ...newSamples]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  return (
    <div className="h-full overflow-auto p-4 bg-dark-bg space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          'relative rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all duration-200',
          'flex flex-col items-center justify-center gap-3 min-h-[160px]',
          isDragOver
            ? 'border-accent-cyan bg-accent-cyan/5'
            : 'border-dark-border bg-dark-panel hover:border-gray-500 hover:bg-dark-panel/80'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <Upload
          size={36}
          className={cn(
            'transition-colors',
            isDragOver ? 'text-accent-cyan' : 'text-gray-500'
          )}
        />
        <div className="text-center">
          <p className={cn('font-medium', isDragOver ? 'text-accent-cyan' : 'text-gray-300')}>
            {loading ? 'Loading...' : 'Drop audio files here'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            or click to browse (supports WAV, MP3, OGG, etc.)
          </p>
        </div>
      </div>

      <div className="bg-dark-panel rounded-lg border border-dark-border">
        <div className="px-4 py-2 border-b border-dark-border flex items-center gap-2">
          <Music size={14} className="text-gray-400" />
          <span className="text-sm font-medium text-gray-300">Loaded Samples</span>
          <span className="text-xs text-gray-500">({params.samples.length})</span>
        </div>

        {params.samples.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-500 text-sm">
            No samples loaded yet
          </div>
        ) : (
          <div className="divide-y divide-dark-border">
            {params.samples.map((sample) => (
              <div
                key={sample.id}
                className="px-4 py-3 flex items-center gap-3 hover:bg-dark-bg/50 transition-colors"
              >
                <div className="w-8 h-8 rounded bg-accent-cyan/10 flex items-center justify-center">
                  <Music size={14} className="text-accent-cyan" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-200 truncate">
                    {sample.name}
                  </div>
                  <div className="text-xs text-gray-500 font-mono">
                    {sample.buffer
                      ? `${(sample.buffer.duration).toFixed(2)}s · ${sample.buffer.sampleRate}Hz`
                      : 'No buffer'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-400">Root:</label>
                  <select
                    value={sample.rootNote}
                    onChange={(e) =>
                      updateSampleRootNote(sample.id, Number(e.target.value))
                    }
                    className="bg-dark-bg text-gray-200 text-xs px-2 py-1 rounded border border-dark-border outline-none focus:border-accent-cyan/50"
                  >
                    {Array.from({ length: 88 }, (_, i) => i + 21).map((m) => (
                      <option key={m} value={m}>
                        {noteName(m)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeSample(sample.id)}
                  className="p-1.5 text-gray-500 hover:text-accent-red transition-colors rounded hover:bg-accent-red/10"
                  title="Remove sample"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
