import { useEffect, useRef } from 'react';
import { parseMIDIMessage } from '@/utils/midi';

interface MIDICallbacks {
  onNoteOn?: (note: number, velocity: number) => void;
  onNoteOff?: (note: number) => void;
}

interface NavigatorWithMIDI extends Navigator {
  requestMIDIAccess?: (options?: MIDIOptions) => Promise<MIDIAccess>;
}

export function useMIDI(callbacks: MIDICallbacks) {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    let access: MIDIAccess | null = null;

    const handleMessage = (e: MIDIMessageEvent) => {
      const msg = parseMIDIMessage(e.data);
      if (msg.type === 'noteon' && msg.note !== undefined && msg.velocity !== undefined) {
        callbacksRef.current.onNoteOn?.(msg.note, msg.velocity / 127);
      } else if (msg.type === 'noteoff' && msg.note !== undefined) {
        callbacksRef.current.onNoteOff?.(msg.note);
      }
    };

    const initMIDI = async () => {
      const nav = navigator as NavigatorWithMIDI;
      if (!nav.requestMIDIAccess) return;

      try {
        access = await nav.requestMIDIAccess();
        const inputs = access.inputs.values();
        for (const input of inputs) {
          input.onmidimessage = handleMessage;
        }
        access.onstatechange = () => {
          if (!access) return;
          const newInputs = access.inputs.values();
          for (const input of newInputs) {
            input.onmidimessage = handleMessage;
          }
        };
      } catch {
        // MIDI not available
      }
    };

    initMIDI();

    return () => {
      if (access) {
        const inputs = access.inputs.values();
        for (const input of inputs) {
          input.onmidimessage = null;
        }
        access.onstatechange = null;
      }
    };
  }, []);
}
