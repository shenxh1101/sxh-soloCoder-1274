import { useRef, useState } from 'react';
import { FilePlus, Save, FolderOpen, Download, MousePointer2, Pencil, Eraser, Music2, Drum, Sliders, AudioWaveform } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';
import { useUIStore } from '@/store/uiStore';
import { exportProjectToWAV, downloadBlob } from '@/utils/export';
import { cn } from '@/lib/utils';
import type { ToolType, PanelType, Project } from '@/types';

const TOOLS: { type: ToolType; icon: typeof MousePointer2; label: string }[] = [
  { type: 'select', icon: MousePointer2, label: 'Select' },
  { type: 'pencil', icon: Pencil, label: 'Draw' },
  { type: 'eraser', icon: Eraser, label: 'Erase' },
];

const PANELS: { type: PanelType; icon: typeof Music2; label: string }[] = [
  { type: 'synth', icon: Music2, label: 'Synth' },
  { type: 'drum', icon: Drum, label: 'Drum' },
  { type: 'sampler', icon: AudioWaveform, label: 'Sampler' },
  { type: 'effects', icon: Sliders, label: 'Effects' },
];

const generateId = () => Math.random().toString(36).slice(2, 11);

const TRACK_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#3b82f6',
  '#8b5cf6',
  '#14b8a6',
];

const createDefaultSynthParams = () => ({
  osc1Type: 'sawtooth' as const,
  osc1Level: 0.5,
  osc1Detune: 0,
  osc2Type: 'square' as const,
  osc2Level: 0.3,
  osc2Detune: 7,
  filterType: 'lowpass' as const,
  filterCutoff: 2000,
  filterResonance: 1,
  envAttack: 0.05,
  envDecay: 0.1,
  envSustain: 0.7,
  envRelease: 0.3,
  lfoRate: 5,
  lfoDepth: 0,
  lfoTarget: 'cutoff' as const,
});

const createDefaultDrumParams = () => {
  const drumSounds = ['Kick', 'Snare', 'HatC', 'HatO', 'Tom1', 'Tom2', 'Clap', 'Ride'] as const;
  const pads = {} as Record<string, { volume: number; pitch: number }>;
  drumSounds.forEach((s) => {
    pads[s] = { volume: 0.7, pitch: 1 };
  });
  const pattern = drumSounds.map(() => Array(16).fill(false));
  return { pads, pattern };
};

const createDefaultSamplerParams = () => ({
  sampleStart: 0,
  sampleEnd: 1,
  pitchShift: 0,
  loop: false,
  samples: [],
});

const createInitialTracks = () => [
  {
    id: generateId(),
    name: 'Synth Lead',
    color: TRACK_COLORS[0],
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: true,
    instrumentType: 'synth' as const,
    instrumentParams: createDefaultSynthParams(),
    effects: [],
    clips: [],
  },
  {
    id: generateId(),
    name: 'Drum Kit',
    color: TRACK_COLORS[1],
    volume: 0.75,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    instrumentType: 'drum' as const,
    instrumentParams: createDefaultDrumParams(),
    effects: [],
    clips: [],
  },
  {
    id: generateId(),
    name: 'Sampler',
    color: TRACK_COLORS[2],
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    instrumentType: 'sampler' as const,
    instrumentParams: createDefaultSamplerParams(),
    effects: [],
    clips: [],
  },
];

export function MainToolbar() {
  const saveProject = useProjectStore((s) => s.saveProject);
  const loadProject = useProjectStore((s) => s.loadProject);
  const selectedTool = useUIStore((s) => s.selectedTool);
  const setSelectedTool = useUIStore((s) => s.setSelectedTool);
  const activePanel = useUIStore((s) => s.activePanel);
  const setActivePanel = useUIStore((s) => s.setActivePanel);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const handleNewProject = () => {
    const tracks = createInitialTracks();
    const newProject: Project = {
      name: 'Untitled Project',
      bpm: 120,
      sampleRate: 44100,
      tracks,
    };
    loadProject(newProject);
  };

  const handleSaveJSON = () => {
    const project = saveProject();
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const safeName = project.name.replace(/[^a-z0-9-_]/gi, '_') || 'project';
    downloadBlob(blob, `${safeName}.json`);
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text) as Project;
      loadProject(data);
    } catch (err) {
      console.error('Failed to load project:', err);
      alert('Failed to load project file');
    }

    e.target.value = '';
  };

  const handleExportWAV = async () => {
    if (exporting) return;

    try {
      setExporting(true);
      setExportProgress(0);

      const project = saveProject();
      const blob = await exportProjectToWAV(project, (p) => {
        setExportProgress(p);
      });

      const safeName = project.name.replace(/[^a-z0-9-_]/gi, '_') || 'project';
      downloadBlob(blob, `${safeName}.wav`);
    } catch (err) {
      console.error('Failed to export WAV:', err);
      alert('Failed to export WAV');
    } finally {
      setExporting(false);
      setExportProgress(0);
    }
  };

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-dark-panel border-b border-dark-border">
      <div className="flex items-center gap-1">
        <button
          onClick={handleNewProject}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
            'bg-dark-bg border border-dark-border text-gray-300',
            'hover:border-gray-500 hover:text-white transition-all'
          )}
          title="New Project"
        >
          <FilePlus size={14} />
          <span>New</span>
        </button>

        <button
          onClick={handleSaveJSON}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
            'bg-dark-bg border border-dark-border text-gray-300',
            'hover:border-gray-500 hover:text-white transition-all'
          )}
          title="Save JSON"
        >
          <Save size={14} />
          <span>Save</span>
        </button>

        <button
          onClick={handleLoadClick}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
            'bg-dark-bg border border-dark-border text-gray-300',
            'hover:border-gray-500 hover:text-white transition-all'
          )}
          title="Load JSON"
        >
          <FolderOpen size={14} />
          <span>Load</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />

        <button
          onClick={handleExportWAV}
          disabled={exporting}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium',
            'bg-dark-bg border border-dark-border text-gray-300',
            'hover:border-gray-500 hover:text-white transition-all',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          title="Export WAV"
        >
          <Download size={14} />
          <span>{exporting ? `Exporting ${Math.round(exportProgress * 100)}%` : 'Export WAV'}</span>
        </button>
      </div>

      <div className="h-6 w-px bg-dark-border mx-2" />

      <div className="flex items-center gap-1">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = selectedTool === tool.type;
          return (
            <button
              key={tool.type}
              onClick={() => setSelectedTool(tool.type)}
              className={cn(
                'relative flex items-center justify-center w-9 h-9 rounded-md transition-all',
                'bg-dark-bg border',
                isActive
                  ? 'border-accent-cyan text-accent-cyan shadow-[0_0_12px_rgba(0,229,255,0.3)]'
                  : 'border-dark-border text-gray-400 hover:text-gray-200 hover:border-gray-500'
              )}
              title={tool.label}
            >
              <Icon size={16} />
            </button>
          );
        })}
      </div>

      <div className="h-6 w-px bg-dark-border mx-2" />

      <div className="flex items-center gap-1">
        {PANELS.map((panel) => {
          const Icon = panel.icon;
          const isActive = activePanel === panel.type;
          return (
            <button
              key={panel.type}
              onClick={() => setActivePanel(panel.type)}
              className={cn(
                'relative flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                'bg-dark-bg border',
                isActive
                  ? 'border-accent-amber text-accent-amber shadow-[0_0_12px_rgba(255,170,0,0.25)]'
                  : 'border-dark-border text-gray-400 hover:text-gray-200 hover:border-gray-500'
              )}
            >
              <Icon size={14} />
              <span>{panel.label}</span>
            </button>
          );
        })}
      </div>

      {exporting && (
        <div className="flex items-center gap-2 ml-auto">
          <div className="w-32 h-2 bg-dark-bg rounded-full overflow-hidden border border-dark-border">
            <div
              className="h-full bg-accent-cyan transition-all duration-200"
              style={{ width: `${exportProgress * 100}%` }}
            />
          </div>
          <span className="text-xs text-gray-400 font-mono">{Math.round(exportProgress * 100)}%</span>
        </div>
      )}
    </div>
  );
}
