import { useEffect, useState } from 'react';
import { PlaybackEngine } from '@/audio/PlaybackEngine';
import { useMIDI } from '@/hooks/useMIDI';
import { useKeyboard } from '@/hooks/useKeyboard';
import { Transport } from '@/components/transport/Transport';
import { TrackRack } from '@/components/rack/TrackRack';
import Timeline from '@/components/timeline/Timeline';
import PianoRoll from '@/components/piano-roll/PianoRoll';
import AutomationEditor from '@/components/automation/AutomationEditor';
import { SynthPanel } from '@/components/instruments/SynthPanel';
import { DrumPanel } from '@/components/instruments/DrumPanel';
import { SamplerPanel } from '@/components/instruments/SamplerPanel';
import EffectsRack from '@/components/effects/EffectsRack';
import { MainToolbar } from '@/components/toolbar/MainToolbar';
import { useProjectStore } from '@/store/projectStore';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function App() {
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const tracks = useProjectStore((s) => s.project.tracks);
  const activePanel = useUIStore((s) => s.activePanel);
  const pianoRollVisible = useUIStore((s) => s.pianoRollVisible);
  const automationVisible = useUIStore((s) => s.automationVisible);

  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const [engineReady, setEngineReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const engine = PlaybackEngine.getInstance();
      await engine.init();
      if (mounted) {
        setEngineReady(true);
      }
    };

    const handleFirstInteraction = async () => {
      await init();
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { once: true });
    window.addEventListener('keydown', handleFirstInteraction, { once: true });

    return () => {
      mounted = false;
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  const handleNoteOn = (note: number, velocity: number) => {
    if (!engineReady || !selectedTrackId) return;
    PlaybackEngine.getInstance().playLiveNote(selectedTrackId, note, velocity);
  };

  const handleNoteOff = (note: number) => {
    if (!engineReady || !selectedTrackId) return;
    PlaybackEngine.getInstance().stopLiveNote(selectedTrackId, note);
  };

  useMIDI({
    onNoteOn: handleNoteOn,
    onNoteOff: handleNoteOff,
  });

  useKeyboard({
    onNoteOn: handleNoteOn,
    onNoteOff: handleNoteOff,
  });

  const selectedTrack = tracks.find((t) => t.id === selectedTrackId);

  const renderRightPanel = () => {
    if (rightPanelCollapsed) return null;

    switch (activePanel) {
      case 'synth':
        return <SynthPanel />;
      case 'drum':
        return <DrumPanel />;
      case 'sampler':
        return <SamplerPanel />;
      case 'effects':
        return <EffectsRack />;
      case 'mixer':
      default:
        return <EffectsRack />;
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-dark-bg text-gray-200 select-none">
      <MainToolbar />
      <Transport />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-shrink-0" style={{ width: 280 }}>
          <TrackRack />
        </div>

        <div className="flex flex-col flex-1 min-w-0 min-h-0 border-l border-dark-border">
          <div className="flex-1 min-h-0">
            <Timeline />
          </div>

          {pianoRollVisible && (
            <div className="flex-shrink-0 border-t border-dark-border" style={{ height: 320 }}>
              <PianoRoll />
            </div>
          )}

          {automationVisible && (
            <div className="flex-shrink-0">
              <AutomationEditor />
            </div>
          )}
        </div>

        <div
          className={cn(
            'flex-shrink-0 flex flex-col border-l border-dark-border bg-dark-bg transition-all duration-200',
            rightPanelCollapsed ? 'w-10' : 'w-[400px]'
          )}
        >
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-dark-border bg-dark-panel">
            {!rightPanelCollapsed && (
              <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">
                {activePanel === 'synth' && 'Synth'}
                {activePanel === 'drum' && 'Drum'}
                {activePanel === 'sampler' && 'Sampler'}
                {activePanel === 'effects' && 'Effects'}
                {activePanel === 'mixer' && 'Mixer'}
                {selectedTrack && (
                  <span className="ml-2 text-gray-500">
                    · {selectedTrack.name}
                  </span>
                )}
              </span>
            )}
            <button
              onClick={() => setRightPanelCollapsed(!rightPanelCollapsed)}
              className={cn(
                'flex items-center justify-center w-7 h-7 rounded',
                'text-gray-400 hover:text-gray-200 hover:bg-dark-bg',
                'transition-colors'
              )}
              title={rightPanelCollapsed ? 'Expand panel' : 'Collapse panel'}
            >
              {rightPanelCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>

          {!rightPanelCollapsed && (
            <div className="flex-1 min-h-0 overflow-hidden">
              {renderRightPanel()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
