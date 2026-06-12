import type { Project, Track, Note, SynthParams, DrumParams } from '@/types'

const midiToFreq = (note: number): number => {
  return 440 * Math.pow(2, (note - 69) / 12)
}

const floatTo16BitPCM = (output: DataView, offset: number, input: Float32Array): void => {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]))
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
}

const writeString = (view: DataView, offset: number, string: string): void => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i))
  }
}

export const encodeWAV = (audioBuffer: AudioBuffer): Blob => {
  const numChannels = audioBuffer.numberOfChannels
  const sampleRate = audioBuffer.sampleRate
  const format = 1
  const bitDepth = 16

  const bytesPerSample = bitDepth / 8
  const blockAlign = numChannels * bytesPerSample

  const buffers: Float32Array[] = []
  let totalLength = 0

  for (let i = 0; i < numChannels; i++) {
    const channelData = audioBuffer.getChannelData(i)
    buffers.push(channelData)
    totalLength += channelData.length
  }

  const interleaved = new Float32Array(totalLength)
  let offset = 0

  if (numChannels === 2) {
    const left = buffers[0]
    const right = buffers[1]
    for (let i = 0; i < left.length; i++) {
      interleaved[offset++] = left[i]
      interleaved[offset++] = right[i]
    }
  } else {
    for (let i = 0; i < buffers[0].length; i++) {
      interleaved[offset++] = buffers[0][i]
    }
  }

  const dataLength = interleaved.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataLength)
  const view = new DataView(buffer)

  writeString(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataLength, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, format, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitDepth, true)
  writeString(view, 36, 'data')
  view.setUint32(40, dataLength, true)

  floatTo16BitPCM(view, 44, interleaved)

  return new Blob([view], { type: 'audio/wav' })
}

const createNoiseBuffer = (ctx: BaseAudioContext, duration: number): AudioBuffer => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

const renderSynthNote = (
  ctx: OfflineAudioContext,
  destination: AudioNode,
  params: SynthParams,
  note: number,
  velocity: number,
  startTime: number,
  endTime: number
): void => {
  const freq = midiToFreq(note)
  const vel = Math.max(0, Math.min(1, velocity))

  const osc1 = ctx.createOscillator()
  osc1.type = params.osc1Type
  osc1.frequency.value = freq
  osc1.detune.value = params.osc1Detune

  const osc1Gain = ctx.createGain()
  osc1Gain.gain.value = params.osc1Level

  const osc2 = ctx.createOscillator()
  osc2.type = params.osc2Type
  osc2.frequency.value = freq
  osc2.detune.value = params.osc2Detune

  const osc2Gain = ctx.createGain()
  osc2Gain.gain.value = params.osc2Level

  const filter = ctx.createBiquadFilter()
  filter.type = params.filterType
  filter.frequency.value = params.filterCutoff
  filter.Q.value = params.filterResonance

  const gain = ctx.createGain()
  const attackEnd = startTime + params.envAttack
  const decayEnd = attackEnd + params.envDecay
  const releaseEnd = endTime + params.envRelease

  gain.gain.setValueAtTime(0, startTime)
  gain.gain.linearRampToValueAtTime(vel, attackEnd)
  gain.gain.linearRampToValueAtTime(vel * params.envSustain, decayEnd)
  gain.gain.setValueAtTime(gain.gain.value, endTime)
  gain.gain.linearRampToValueAtTime(0, releaseEnd)

  osc1.connect(osc1Gain)
  osc2.connect(osc2Gain)
  osc1Gain.connect(filter)
  osc2Gain.connect(filter)
  filter.connect(gain)
  gain.connect(destination)

  if (params.lfoDepth > 0) {
    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = params.lfoRate

    const lfoGain = ctx.createGain()

    if (params.lfoTarget === 'cutoff') {
      lfoGain.gain.value = params.lfoDepth * params.filterCutoff
      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)
    } else {
      lfoGain.gain.value = params.lfoDepth * 100
      lfo.connect(lfoGain)
      lfoGain.connect(osc1.detune)
      const lfoGain2 = ctx.createGain()
      lfoGain2.gain.value = params.lfoDepth * 100
      lfo.connect(lfoGain2)
      lfoGain2.connect(osc2.detune)
    }

    lfo.start(startTime)
    lfo.stop(releaseEnd + 0.05)
  }

  osc1.start(startTime)
  osc2.start(startTime)
  osc1.stop(releaseEnd + 0.05)
  osc2.stop(releaseEnd + 0.05)
}

const triggerDrum = (
  ctx: OfflineAudioContext,
  destination: AudioNode,
  drumParams: DrumParams,
  pitch: number,
  velocity: number,
  startTime: number
): void => {
  const drumSound = (() => {
    switch (pitch) {
      case 36: return 'Kick'
      case 38: return 'Snare'
      case 42: return 'HatC'
      case 46: return 'HatO'
      case 47: return 'Tom1'
      case 45: return 'Tom2'
      case 39: return 'Clap'
      case 51: return 'Ride'
      default: return null
    }
  })()

  if (!drumSound) return

  const pad = drumParams.pads[drumSound as keyof typeof drumParams.pads]
  if (!pad) return

  const vel = Math.max(0, Math.min(1, velocity)) * pad.volume
  const padPitch = pad.pitch

  switch (drumSound) {
    case 'Kick': {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(150 * padPitch, startTime)
      osc.frequency.exponentialRampToValueAtTime(50 * padPitch, startTime + 0.15)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(vel, startTime + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5)

      osc.connect(gain)
      gain.connect(destination)
      osc.start(startTime)
      osc.stop(startTime + 0.55)
      break
    }
    case 'Snare': {
      const noise = ctx.createBufferSource()
      noise.buffer = createNoiseBuffer(ctx, 0.3)

      const noiseFilter = ctx.createBiquadFilter()
      noiseFilter.type = 'bandpass'
      noiseFilter.frequency.value = 1500 * padPitch
      noiseFilter.Q.value = 0.8

      const noiseGain = ctx.createGain()
      noiseGain.gain.setValueAtTime(0, startTime)
      noiseGain.gain.linearRampToValueAtTime(vel * 0.6, startTime + 0.005)
      noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2)

      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(200 * padPitch, startTime)
      osc.frequency.exponentialRampToValueAtTime(100 * padPitch, startTime + 0.1)

      const oscGain = ctx.createGain()
      oscGain.gain.setValueAtTime(0, startTime)
      oscGain.gain.linearRampToValueAtTime(vel * 0.5, startTime + 0.003)
      oscGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12)

      noise.connect(noiseFilter)
      noiseFilter.connect(noiseGain)
      noiseGain.connect(destination)

      osc.connect(oscGain)
      oscGain.connect(destination)

      noise.start(startTime)
      noise.stop(startTime + 0.25)
      osc.start(startTime)
      osc.stop(startTime + 0.15)
      break
    }
    case 'HatC':
    case 'HatO': {
      const closed = drumSound === 'HatC'
      const noise = ctx.createBufferSource()
      noise.buffer = createNoiseBuffer(ctx, closed ? 0.1 : 0.5)

      const highpass = ctx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.value = 7000 * padPitch

      const bandpass = ctx.createBiquadFilter()
      bandpass.type = 'bandpass'
      bandpass.frequency.value = 10000 * padPitch
      bandpass.Q.value = 1

      const gain = ctx.createGain()
      const decay = closed ? 0.05 : 0.3
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(vel, startTime + 0.001)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + decay)

      noise.connect(highpass)
      highpass.connect(bandpass)
      bandpass.connect(gain)
      gain.connect(destination)

      noise.start(startTime)
      noise.stop(startTime + decay + 0.05)
      break
    }
    case 'Tom1':
    case 'Tom2': {
      const startFreq = drumSound === 'Tom1' ? 200 : 140
      const endFreq = drumSound === 'Tom1' ? 80 : 50
      const decay = drumSound === 'Tom1' ? 0.4 : 0.6

      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(startFreq * padPitch, startTime)
      osc.frequency.exponentialRampToValueAtTime(endFreq * padPitch, startTime + decay)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(vel, startTime + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + decay + 0.2)

      osc.connect(gain)
      gain.connect(destination)
      osc.start(startTime)
      osc.stop(startTime + decay + 0.25)
      break
    }
    case 'Clap': {
      const times = [0, 0.01, 0.02, 0.035]
      times.forEach((offset, i) => {
        const noise = ctx.createBufferSource()
        noise.buffer = createNoiseBuffer(ctx, 0.1)

        const bandpass = ctx.createBiquadFilter()
        bandpass.type = 'bandpass'
        bandpass.frequency.value = 1500 * padPitch
        bandpass.Q.value = 1.2

        const gain = ctx.createGain()
        const vol = i === times.length - 1 ? vel : vel * 0.5
        gain.gain.setValueAtTime(0, startTime + offset)
        gain.gain.linearRampToValueAtTime(vol, startTime + offset + 0.002)
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + offset + (i === times.length - 1 ? 0.15 : 0.03))

        noise.connect(bandpass)
        bandpass.connect(gain)
        gain.connect(destination)

        noise.start(startTime + offset)
        noise.stop(startTime + offset + 0.2)
      })
      break
    }
    case 'Ride': {
      const noise = ctx.createBufferSource()
      noise.buffer = createNoiseBuffer(ctx, 1.5)

      const bandpass = ctx.createBiquadFilter()
      bandpass.type = 'bandpass'
      bandpass.frequency.value = 5000 * padPitch
      bandpass.Q.value = 2

      const highpass = ctx.createBiquadFilter()
      highpass.type = 'highpass'
      highpass.frequency.value = 3000 * padPitch

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(vel, startTime + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.2)

      noise.connect(bandpass)
      bandpass.connect(highpass)
      highpass.connect(gain)
      gain.connect(destination)

      noise.start(startTime)
      noise.stop(startTime + 1.3)
      break
    }
  }
}

export const exportProjectToWAV = async (
  project: Project,
  onProgress?: (p: number) => void
): Promise<Blob> => {
  const beatDuration = 60 / project.bpm
  const sampleRate = project.sampleRate || 44100

  let lastBeat = 0
  project.tracks.forEach((track) => {
    track.clips.forEach((clip) => {
      const clipEnd = clip.startBeat + clip.lengthBeats
      if (clipEnd > lastBeat) {
        lastBeat = clipEnd
      }
      clip.notes.forEach((note) => {
        const noteEnd = clip.startBeat + note.startBeat + note.lengthBeats
        if (noteEnd > lastBeat) {
          lastBeat = noteEnd
        }
      })
    })
  })

  if (lastBeat === 0) {
    lastBeat = 4
  }

  const totalDuration = lastBeat * beatDuration + 2
  const offlineCtx = new OfflineAudioContext(2, Math.ceil(sampleRate * totalDuration), sampleRate)

  const masterGain = offlineCtx.createGain()
  masterGain.gain.value = 0.8
  masterGain.connect(offlineCtx.destination)

  onProgress?.(0.1)

  const totalTracks = project.tracks.length
  let processedTracks = 0

  for (const track of project.tracks) {
    if (track.muted) {
      processedTracks++
      onProgress?.(0.1 + (processedTracks / totalTracks) * 0.6)
      continue
    }

    const trackGain = offlineCtx.createGain()
    trackGain.gain.value = Math.max(0, Math.min(1, track.volume))

    const panner = offlineCtx.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, track.pan))

    trackGain.connect(panner)
    panner.connect(masterGain)

    const allNotes: Note[] = []
    track.clips.forEach((clip) => {
      clip.notes.forEach((note) => {
        allNotes.push({
          ...note,
          startBeat: clip.startBeat + note.startBeat,
        })
      })
    })

    if (track.instrumentType === 'synth') {
      const synthParams = track.instrumentParams as SynthParams
      allNotes.forEach((note) => {
        const startTime = note.startBeat * beatDuration
        const endTime = (note.startBeat + note.lengthBeats) * beatDuration
        renderSynthNote(offlineCtx, trackGain, synthParams, note.pitch, note.velocity, startTime, endTime)
      })
    } else if (track.instrumentType === 'drum') {
      const drumParams = track.instrumentParams as DrumParams
      allNotes.forEach((note) => {
        const startTime = note.startBeat * beatDuration
        triggerDrum(offlineCtx, trackGain, drumParams, note.pitch, note.velocity, startTime)
      })
    } else if (track.instrumentType === 'sampler') {
    }

    processedTracks++
    onProgress?.(0.1 + (processedTracks / totalTracks) * 0.6)
  }

  onProgress?.(0.75)

  const renderedBuffer = await offlineCtx.startRendering()

  onProgress?.(0.9)

  const wavBlob = encodeWAV(renderedBuffer)

  onProgress?.(1)

  return wavBlob
}

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
