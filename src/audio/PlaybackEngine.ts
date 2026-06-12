import { AudioEngine } from './AudioEngine';
import { Scheduler } from './Scheduler';
import { SubtractiveSynth } from './instruments/SubtractiveSynth';
import { DrumSynth, DrumType } from './instruments/DrumSynth';
import { Sampler } from './instruments/Sampler';
import { createReverb, createDelay, createDistortion, createCompressor, createEQ } from './effects';
import { useProjectStore } from '@/store/projectStore';
import { usePlaybackStore } from '@/store/playbackStore';
import type { Track, Effect, Clip, Note } from '@/types';

interface AudioEffect {
  input: AudioNode;
  output: AudioNode;
}

interface TrackAudioChain {
  instrument: SubtractiveSynth | DrumSynth | Sampler;
  effects: AudioEffect[];
  volumeGain: GainNode;
  panNode: StereoPannerNode;
  scheduledNotes: Set<string>;
}

const MIDI_TO_DRUM: Record<number, DrumType> = {
  36: 'KICK',
  38: 'SNARE',
  42: 'HAT_CLOSED',
  46: 'HAT_OPEN',
  48: 'TOM1',
  45: 'TOM2',
  39: 'CLAP',
  51: 'RIDE',
};

export class PlaybackEngine {
  private static instance: PlaybackEngine | null = null;
  private audioEngine: AudioEngine;
  private scheduler: Scheduler;
  private ctx: AudioContext;
  private trackChains: Map<string, TrackAudioChain> = new Map();
  private unsubscribeScheduler: (() => void) | null = null;
  private currentSchedulingBeat: number = -1;
  private isInitialized: boolean = false;

  private constructor() {
    this.audioEngine = AudioEngine.getInstance();
    this.ctx = this.audioEngine.ctx;
    const bpm = useProjectStore.getState().project.bpm;
    this.scheduler = Scheduler.getInstance(bpm);
  }

  static getInstance(): PlaybackEngine {
    if (!PlaybackEngine.instance) {
      PlaybackEngine.instance = new PlaybackEngine();
    }
    return PlaybackEngine.instance;
  }

  async init(): Promise<void> {
    if (this.isInitialized) return;
    await this.audioEngine.init();
    this.buildTrackChains();
    this.registerSchedulerCallback();
    this.subscribeToStores();
    this.isInitialized = true;
  }

  private buildTrackChains(): void {
    const tracks = useProjectStore.getState().project.tracks;

    this.trackChains.forEach((chain) => {
      try {
        chain.instrument.output.disconnect();
        chain.effects.forEach((ef) => {
          ef.input.disconnect();
          ef.output.disconnect();
        });
        chain.volumeGain.disconnect();
        chain.panNode.disconnect();
      } catch {
        // ignore disconnect errors
      }
    });
    this.trackChains.clear();

    tracks.forEach((track) => {
      this.buildTrackChain(track);
    });
  }

  private buildTrackChain(track: Track): void {
    const instrument = this.createInstrument(track);
    const effects = this.createEffects(track.effects);
    const volumeGain = this.ctx.createGain();
    volumeGain.gain.value = track.volume;
    const panNode = this.ctx.createStereoPanner();
    panNode.pan.value = track.pan;

    let prevNode: AudioNode = instrument.output;
    effects.forEach((ef) => {
      prevNode.connect(ef.input);
      prevNode = ef.output;
    });
    prevNode.connect(volumeGain);
    volumeGain.connect(panNode);
    panNode.connect(this.audioEngine.masterGain);

    if (track.instrumentType === 'sampler') {
      const sampler = instrument as Sampler;
      const samplerParams = track.instrumentParams as { samples?: { rootNote: number; buffer: AudioBuffer | null }[] };
      if (samplerParams.samples) {
        samplerParams.samples.forEach((s) => {
          if (s.buffer) {
            sampler.loadSample(s.buffer, s.rootNote);
          }
        });
      }
    }

    this.trackChains.set(track.id, {
      instrument,
      effects,
      volumeGain,
      panNode,
      scheduledNotes: new Set(),
    });
  }

  private createInstrument(track: Track): SubtractiveSynth | DrumSynth | Sampler {
    switch (track.instrumentType) {
      case 'synth': {
        const synth = new SubtractiveSynth();
        const params = track.instrumentParams as {
          osc1Type?: OscillatorType;
          osc1Level?: number;
          osc1Detune?: number;
          osc2Type?: OscillatorType;
          osc2Level?: number;
          osc2Detune?: number;
          filterType?: BiquadFilterType;
          filterCutoff?: number;
          filterResonance?: number;
          envAttack?: number;
          envDecay?: number;
          envSustain?: number;
          envRelease?: number;
          lfoRate?: number;
          lfoDepth?: number;
          lfoTarget?: 'cutoff' | 'pitch';
        };
        const WAVE_TYPES = ['sine', 'square', 'sawtooth', 'triangle'] as const;
        const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass', 'notch'] as const;
        type WaveType = (typeof WAVE_TYPES)[number];
        type FilterType = (typeof FILTER_TYPES)[number];
        if (params.osc1Type && WAVE_TYPES.includes(params.osc1Type as WaveType)) synth.osc1Wave = params.osc1Type as WaveType;
        if (params.osc1Level !== undefined) synth.osc1Level = params.osc1Level;
        if (params.osc1Detune !== undefined) synth.osc1Detune = params.osc1Detune;
        if (params.osc2Type && WAVE_TYPES.includes(params.osc2Type as WaveType)) synth.osc2Wave = params.osc2Type as WaveType;
        if (params.osc2Level !== undefined) synth.osc2Level = params.osc2Level;
        if (params.osc2Detune !== undefined) synth.osc2Detune = params.osc2Detune;
        if (params.filterType && FILTER_TYPES.includes(params.filterType as FilterType)) synth.filterType = params.filterType as FilterType;
        if (params.filterCutoff !== undefined) synth.filterCutoff = params.filterCutoff;
        if (params.filterResonance !== undefined) synth.filterResonance = params.filterResonance;
        if (params.envAttack !== undefined) synth.envAttack = params.envAttack;
        if (params.envDecay !== undefined) synth.envDecay = params.envDecay;
        if (params.envSustain !== undefined) synth.envSustain = params.envSustain;
        if (params.envRelease !== undefined) synth.envRelease = params.envRelease;
        if (params.lfoRate !== undefined) synth.lfoRate = params.lfoRate;
        if (params.lfoDepth !== undefined) synth.lfoDepth = params.lfoDepth;
        if (params.lfoTarget) synth.lfoTarget = params.lfoTarget;
        return synth;
      }
      case 'drum': {
        const drum = new DrumSynth();
        const params = track.instrumentParams as { pads?: Record<string, { volume: number; pitch: number }> };
        if (params.pads) {
          const drumNameToType: Record<string, DrumType> = {
            Kick: 'KICK',
            Snare: 'SNARE',
            HatC: 'HAT_CLOSED',
            HatO: 'HAT_OPEN',
            Tom1: 'TOM1',
            Tom2: 'TOM2',
            Clap: 'CLAP',
            Ride: 'RIDE',
          };
          Object.entries(params.pads).forEach(([name, pad]) => {
            const type = drumNameToType[name];
            if (type) {
              drum.setVolume(type, pad.volume);
              drum.setPitch(type, pad.pitch);
            }
          });
        }
        return drum;
      }
      case 'sampler':
      default:
        return new Sampler();
    }
  }

  private createEffects(effects: Effect[]): AudioEffect[] {
    const result: AudioEffect[] = [];
    effects.forEach((ef) => {
      if (!ef.enabled) return;
      switch (ef.type) {
        case 'reverb':
          result.push(
            createReverb(
              this.ctx,
              Number(ef.params.mix ?? 0.3),
              Number(ef.params.decay ?? 2)
            )
          );
          break;
        case 'delay':
          result.push(
            createDelay(
              this.ctx,
              Number(ef.params.time ?? 0.3),
              Number(ef.params.feedback ?? 0.4),
              Number(ef.params.mix ?? 0.3)
            )
          );
          break;
        case 'distortion':
          result.push(
            createDistortion(
              this.ctx,
              Number(ef.params.amount ?? 50),
              Number(ef.params.mix ?? 0.5)
            )
          );
          break;
        case 'compressor':
          result.push(
            createCompressor(
              this.ctx,
              Number(ef.params.threshold ?? -24),
              Number(ef.params.ratio ?? 12),
              Number(ef.params.attack ?? 0.003),
              Number(ef.params.release ?? 0.25),
              Number(ef.params.mix ?? 1)
            )
          );
          break;
        case 'eq':
          result.push(
            createEQ(this.ctx, [
              { freq: Number(ef.params.lowFreq ?? 200), q: Number(ef.params.lowQ ?? 1), gain: Number(ef.params.lowGain ?? 0) },
              { freq: Number(ef.params.midFreq ?? 1000), q: Number(ef.params.midQ ?? 1), gain: Number(ef.params.midGain ?? 0) },
              { freq: Number(ef.params.highFreq ?? 5000), q: Number(ef.params.highQ ?? 1), gain: Number(ef.params.highGain ?? 0) },
            ])
          );
          break;
      }
    });
    return result;
  }

  private registerSchedulerCallback(): void {
    if (this.unsubscribeScheduler) this.unsubscribeScheduler();

    this.unsubscribeScheduler = this.scheduler.schedule((beatTime: number, audioTime: number) => {
      const roundedBeat = Math.round(beatTime * 16) / 16;
      usePlaybackStore.getState().setCurrentBeat(roundedBeat);

      if (this.currentSchedulingBeat >= roundedBeat) return;
      this.currentSchedulingBeat = roundedBeat;

      const state = useProjectStore.getState();
      const tracks = state.project.tracks;
      const hasSolo = tracks.some((t) => t.solo);

      tracks.forEach((track) => {
        if (track.muted) return;
        if (hasSolo && !track.solo) return;

        const chain = this.trackChains.get(track.id);
        if (!chain) return;

        track.clips.forEach((clip: Clip) => {
          clip.notes.forEach((note: Note) => {
            const noteStart = clip.startBeat + note.startBeat;
            const noteKey = `${clip.id}-${note.id}`;

            if (
              noteStart >= roundedBeat &&
              noteStart < roundedBeat + 0.1 &&
              !chain.scheduledNotes.has(noteKey)
            ) {
              chain.scheduledNotes.add(noteKey);
              this.scheduleNoteOn(track, chain, note, noteStart, audioTime + (noteStart - roundedBeat) * (60 / this.scheduler.getBpm()));

              const noteEndTime = audioTime + (noteStart + note.lengthBeats - roundedBeat) * (60 / this.scheduler.getBpm());
              this.scheduleNoteOff(track, chain, note, noteEndTime, noteKey);
            }
          });
        });
      });
    });
  }

  private scheduleNoteOn(
    track: Track,
    chain: TrackAudioChain,
    note: Note,
    _noteStartBeat: number,
    audioTime: number
  ): void {
    if (track.instrumentType === 'drum') {
      const drumType = MIDI_TO_DRUM[note.pitch];
      if (drumType) {
        (chain.instrument as DrumSynth).triggerDrum(drumType, note.velocity, audioTime);
      }
    } else if (track.instrumentType === 'synth') {
      (chain.instrument as SubtractiveSynth).noteOn(note.pitch, note.velocity, audioTime);
    } else if (track.instrumentType === 'sampler') {
      (chain.instrument as Sampler).noteOn(note.pitch, note.velocity, audioTime);
    }
  }

  private scheduleNoteOff(
    track: Track,
    chain: TrackAudioChain,
    note: Note,
    audioTime: number,
    noteKey: string
  ): void {
    if (track.instrumentType === 'synth') {
      (chain.instrument as SubtractiveSynth).noteOff(note.pitch, audioTime);
    } else if (track.instrumentType === 'sampler') {
      (chain.instrument as Sampler).noteOff(note.pitch, audioTime);
    }

    setTimeout(() => {
      chain.scheduledNotes.delete(noteKey);
    }, (audioTime - this.ctx.currentTime + 0.5) * 1000);
  }

  private subscribeToStores(): void {
    let lastBpm = useProjectStore.getState().project.bpm;
    let lastTracksJson = JSON.stringify(useProjectStore.getState().project.tracks);
    let lastIsPlaying = usePlaybackStore.getState().isPlaying;

    useProjectStore.subscribe(() => {
      const state = useProjectStore.getState();
      if (state.project.bpm !== lastBpm) {
        lastBpm = state.project.bpm;
        this.scheduler.setBpm(lastBpm);
      }
      const tracksJson = JSON.stringify(state.project.tracks);
      if (tracksJson !== lastTracksJson) {
        lastTracksJson = tracksJson;
        this.buildTrackChains();
      }
    });

    usePlaybackStore.subscribe(() => {
      const isPlaying = usePlaybackStore.getState().isPlaying;
      if (isPlaying !== lastIsPlaying) {
        lastIsPlaying = isPlaying;
        if (isPlaying) {
          this.currentSchedulingBeat = -1;
          this.trackChains.forEach((chain) => chain.scheduledNotes.clear());
          this.scheduler.start();
        } else {
          this.scheduler.stop();
          this.trackChains.forEach((chain) => chain.scheduledNotes.clear());
        }
      }
    });
  }

  playLiveNote(trackId: string, note: number, velocity: number = 0.8): void {
    if (!this.isInitialized) return;
    const chain = this.trackChains.get(trackId);
    if (!chain) return;

    const tracks = useProjectStore.getState().project.tracks;
    const track = tracks.find((t) => t.id === trackId);
    if (!track || track.muted) return;

    const hasSolo = tracks.some((t) => t.solo);
    if (hasSolo && !track.solo) return;

    const now = this.ctx.currentTime;

    if (track.instrumentType === 'drum') {
      const drumType = MIDI_TO_DRUM[note];
      if (drumType) {
        (chain.instrument as DrumSynth).triggerDrum(drumType, velocity, now);
      }
    } else if (track.instrumentType === 'synth') {
      (chain.instrument as SubtractiveSynth).noteOn(note, velocity, now);
    } else if (track.instrumentType === 'sampler') {
      (chain.instrument as Sampler).noteOn(note, velocity, now);
    }
  }

  stopLiveNote(trackId: string, note: number): void {
    if (!this.isInitialized) return;
    const chain = this.trackChains.get(trackId);
    if (!chain) return;

    const tracks = useProjectStore.getState().project.tracks;
    const track = tracks.find((t) => t.id === trackId);
    if (!track) return;

    const now = this.ctx.currentTime;

    if (track.instrumentType === 'synth') {
      (chain.instrument as SubtractiveSynth).noteOff(note, now);
    } else if (track.instrumentType === 'sampler') {
      (chain.instrument as Sampler).noteOff(note, now);
    }
  }

  updateTrackVolume(trackId: string, volume: number): void {
    const chain = this.trackChains.get(trackId);
    if (chain) {
      chain.volumeGain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.01);
    }
  }

  updateTrackPan(trackId: string, pan: number): void {
    const chain = this.trackChains.get(trackId);
    if (chain) {
      chain.panNode.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.01);
    }
  }
}
