export const NOTE_OFF = 0x80;
export const NOTE_ON = 0x90;
export const POLYPHONIC_AFTERTOUCH = 0xa0;
export const CONTROL_CHANGE = 0xb0;
export const PROGRAM_CHANGE = 0xc0;
export const CHANNEL_AFTERTOUCH = 0xd0;
export const PITCH_BEND = 0xe0;
export const SYSTEM_EXCLUSIVE = 0xf0;
export const MIDI_TIME_CODE = 0xf1;
export const SONG_POSITION = 0xf2;
export const SONG_SELECT = 0xf3;
export const TUNE_REQUEST = 0xf6;
export const TIMING_CLOCK = 0xf8;
export const START = 0xfa;
export const CONTINUE = 0xfb;
export const STOP = 0xfc;
export const ACTIVE_SENSING = 0xfe;
export const SYSTEM_RESET = 0xff;

export interface ParsedMIDIMessage {
  type: string;
  note?: number;
  velocity?: number;
  channel?: number;
  value?: number;
  controller?: number;
}

export const parseMIDIMessage = (data: Uint8Array): ParsedMIDIMessage => {
  const status = data[0];
  const command = status & 0xf0;
  const channel = (status & 0x0f) + 1;

  if (status >= 0xf0) {
    switch (status) {
      case SYSTEM_EXCLUSIVE:
        return { type: 'sysex' };
      case MIDI_TIME_CODE:
        return { type: 'timecode' };
      case SONG_POSITION:
        return { type: 'songposition', value: data[1] | (data[2] << 7) };
      case SONG_SELECT:
        return { type: 'songselect', value: data[1] };
      case TUNE_REQUEST:
        return { type: 'tunerequest' };
      case TIMING_CLOCK:
        return { type: 'clock' };
      case START:
        return { type: 'start' };
      case CONTINUE:
        return { type: 'continue' };
      case STOP:
        return { type: 'stop' };
      case ACTIVE_SENSING:
        return { type: 'sensing' };
      case SYSTEM_RESET:
        return { type: 'reset' };
      default:
        return { type: 'unknown' };
    }
  }

  switch (command) {
    case NOTE_OFF:
      return { type: 'noteoff', note: data[1], velocity: data[2], channel };
    case NOTE_ON:
      return data[2] === 0
        ? { type: 'noteoff', note: data[1], velocity: 0, channel }
        : { type: 'noteon', note: data[1], velocity: data[2], channel };
    case POLYPHONIC_AFTERTOUCH:
      return { type: 'aftertouch', note: data[1], value: data[2], channel };
    case CONTROL_CHANGE:
      return { type: 'controlchange', controller: data[1], value: data[2], channel };
    case PROGRAM_CHANGE:
      return { type: 'programchange', value: data[1], channel };
    case CHANNEL_AFTERTOUCH:
      return { type: 'channelaftertouch', value: data[1], channel };
    case PITCH_BEND:
      return { type: 'pitchbend', value: data[1] | (data[2] << 7), channel };
    default:
      return { type: 'unknown', channel };
  }
};
