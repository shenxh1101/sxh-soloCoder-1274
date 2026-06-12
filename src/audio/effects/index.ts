interface AudioEffect {
  input: AudioNode;
  output: AudioNode;
}

export function createReverb(
  ctx: AudioContext,
  wet: number = 0.3,
  decay: number = 2
): AudioEffect {
  const input = ctx.createGain();
  const output = ctx.createGain();

  const convolver = ctx.createConvolver();
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * decay;
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
    }
  }
  convolver.buffer = impulse;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1 - wet;

  const wetGain = ctx.createGain();
  wetGain.gain.value = wet;

  input.connect(dryGain);
  input.connect(convolver);
  convolver.connect(wetGain);
  dryGain.connect(output);
  wetGain.connect(output);

  return { input, output };
}

export function createDelay(
  ctx: AudioContext,
  time: number = 0.3,
  feedback: number = 0.4,
  wet: number = 0.3
): AudioEffect {
  const input = ctx.createGain();
  const output = ctx.createGain();

  const delay = ctx.createDelay(5.0);
  delay.delayTime.value = time;

  const feedbackGain = ctx.createGain();
  feedbackGain.gain.value = feedback;

  const wetGain = ctx.createGain();
  wetGain.gain.value = wet;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1 - wet;

  input.connect(delay);
  input.connect(dryGain);
  delay.connect(feedbackGain);
  feedbackGain.connect(delay);
  delay.connect(wetGain);
  dryGain.connect(output);
  wetGain.connect(output);

  return { input, output };
}

export function createDistortion(
  ctx: AudioContext,
  amount: number = 50,
  wet: number = 0.5
): AudioEffect {
  const input = ctx.createGain();
  const output = ctx.createGain();

  const shaper = ctx.createWaveShaper();
  const samples = 44100;
  const curve = new Float32Array(samples);
  const deg = Math.PI / 180;

  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  shaper.curve = curve;
  shaper.oversample = '4x';

  const wetGain = ctx.createGain();
  wetGain.gain.value = wet;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1 - wet;

  input.connect(shaper);
  input.connect(dryGain);
  shaper.connect(wetGain);
  dryGain.connect(output);
  wetGain.connect(output);

  return { input, output };
}

export function createCompressor(
  ctx: AudioContext,
  threshold: number = -24,
  ratio: number = 12,
  attack: number = 0.003,
  release: number = 0.25,
  wet: number = 1
): AudioEffect {
  const input = ctx.createGain();
  const output = ctx.createGain();

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = threshold;
  compressor.ratio.value = ratio;
  compressor.attack.value = attack;
  compressor.release.value = release;

  const wetGain = ctx.createGain();
  wetGain.gain.value = wet;

  const dryGain = ctx.createGain();
  dryGain.gain.value = 1 - wet;

  input.connect(compressor);
  input.connect(dryGain);
  compressor.connect(wetGain);
  dryGain.connect(output);
  wetGain.connect(output);

  return { input, output };
}

interface EQBand {
  freq: number;
  q: number;
  gain: number;
}

export function createEQ(
  ctx: AudioContext,
  bands: EQBand[]
): AudioEffect {
  const input = ctx.createGain();
  const output = ctx.createGain();

  let prevNode: AudioNode = input;

  bands.forEach((band) => {
    const filter = ctx.createBiquadFilter();
    filter.type = 'peaking';
    filter.frequency.value = band.freq;
    filter.Q.value = band.q;
    filter.gain.value = band.gain;
    prevNode.connect(filter);
    prevNode = filter;
  });

  prevNode.connect(output);

  return { input, output };
}
