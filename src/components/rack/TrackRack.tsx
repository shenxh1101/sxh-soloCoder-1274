import { useProjectStore } from '@/store/projectStore';
import { TrackChannel } from './TrackChannel';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function TrackRack() {
  const tracks = useProjectStore((s) => s.project.tracks);
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const addTrack = useProjectStore((s) => s.addTrack);
  const selectTrack = useProjectStore((s) => s.selectTrack);

  return (
    <div className="flex flex-col h-full bg-dark-bg border-r border-dark-border">
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {tracks.map((track) => (
          <TrackChannel
            key={track.id}
            track={track}
            isSelected={selectedTrackId === track.id}
            onSelect={() => selectTrack(track.id)}
          />
        ))}
      </div>
      <div className="p-2 border-t border-dark-border">
        <button
          type="button"
          onClick={addTrack}
          className={cn(
            'w-full py-2 px-4 rounded border border-dashed border-dark-border',
            'flex items-center justify-center gap-2',
            'text-gray-400 hover:text-accent-cyan hover:border-accent-cyan/50',
            'hover:bg-accent-cyan/5 transition-all duration-150'
          )}
        >
          <Plus size={16} />
          <span className="text-sm font-medium">Add Track</span>
        </button>
      </div>
    </div>
  );
}
