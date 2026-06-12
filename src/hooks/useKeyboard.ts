import { useEffect, useRef } from 'react';

interface KeyboardCallbacks {
  onNoteOn?: (note: number, velocity: number) => void;
  onNoteOff?: (note: number) => void;
}

const KEY_TO_NOTE: Record<string, number> = {
  'a': 60,
  'w': 61,
  's': 62,
  'e': 63,
  'd': 64,
  'f': 65,
  't': 66,
  'g': 67,
  'y': 68,
  'h': 69,
  'u': 70,
  'j': 71,
  'k': 72,
  'o': 73,
  'l': 74,
  'p': 75,
  ';': 76,
  'z': 48,
  'x': 50,
  'c': 52,
  'v': 53,
  'b': 55,
  'n': 57,
  'm': 59,
};

export function useKeyboard(callbacks: KeyboardCallbacks) {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;
  const activeNotesRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      const note = KEY_TO_NOTE[key];

      if (note !== undefined && !activeNotesRef.current.has(note)) {
        activeNotesRef.current.add(note);
        const velocity = e.shiftKey ? 1 : 0.8;
        callbacksRef.current.onNoteOn?.(note, velocity);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const note = KEY_TO_NOTE[key];

      if (note !== undefined) {
        activeNotesRef.current.delete(note);
        callbacksRef.current.onNoteOff?.(note);
      }
    };

    const handleBlur = () => {
      activeNotesRef.current.forEach((note) => {
        callbacksRef.current.onNoteOff?.(note);
      });
      activeNotesRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);
}
