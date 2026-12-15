export type AudioEngineState = 'suspended' | 'running' | 'closed';

export interface AudioEngineConfig {
  fftSize: number;
  smoothingTimeConstant: number;
  minDecibels: number;
  maxDecibels: number;
}

const DEFAULT_CONFIG: AudioEngineConfig = {
  fftSize: 2048,
  smoothingTimeConstant: 0.8,
  minDecibels: -100,
  maxDecibels: -30,
};

/**
 * Web Audio API engine with analyser for audio-reactive visuals.
 * Provides time-domain and frequency data, plus a GPU texture upload target
 * for shaders that react to audio. Respects the browser's autoplay policy.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gain: GainNode | null = null;
  private config: AudioEngineConfig;
  private state: AudioEngineState = 'suspended';
  private started = false;

  private frequencyData: Float32Array | null = null;
  private timeDomainData: Float32Array | null = null;

  constructor(config: AudioEngineConfig = DEFAULT_CONFIG) {
    this.config = config;
  }

  getState(): AudioEngineState {
    return this.state;
  }

  isRunning(): boolean {
    return this.state === 'running';
  }

  async init(): Promise<void> {
    if (this.ctx) return;

    const AudioCtor: new () => AudioContext =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: new () => AudioContext }).webkitAudioContext;
    if (!AudioCtor) {
      this.state = 'closed';
      return;
    }

    const ctx = new AudioCtor();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = this.config.fftSize;
    analyser.smoothingTimeConstant = this.config.smoothingTimeConstant;
    analyser.minDecibels = this.config.minDecibels;
    analyser.maxDecibels = this.config.maxDecibels;

    const gain = ctx.createGain();
    gain.gain.value = 1.0;

    analyser.connect(gain);
    gain.connect(ctx.destination);

    const bufferLength = analyser.frequencyBinCount;
    this.frequencyData = new Float32Array(bufferLength) as unknown as Float32Array;
    this.timeDomainData = new Float32Array(bufferLength) as unknown as Float32Array;

    this.ctx = ctx;
    this.analyser = analyser;
    this.gain = gain;

    this.state = ctx.state === 'running' ? 'running' : 'suspended';

    if (this.state === 'suspended') {
      try {
        await ctx.resume();
        this.state = 'running';
      } catch {
        // Resume will be retried on next user gesture
      }
    }
  }

  async resume(): Promise<void> {
    if (!this.ctx) await this.init();
    const ctx = this.ctx;
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.state = 'running';
    this.started = true;
  }

  async suspend(): Promise<void> {
    const ctx = this.ctx;
    if (ctx && ctx.state === 'running') {
      await ctx.suspend();
    }
    this.state = 'suspended';
  }

  async close(): Promise<void> {
    const ctx = this.ctx;
    if (ctx) {
      await ctx.close();
    }
    this.ctx = null;
    this.analyser = null;
    this.gain = null;
    this.state = 'closed';
    this.started = false;
  }

  setGain(value: number): void {
    const gain = this.gain;
    if (gain) {
      gain.gain.value = Math.max(0, Math.min(1, value));
    }
  }

  getContext(): AudioContext | null {
    return this.ctx;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getFrequencyData(out: Float32Array): number {
    const analyser = this.analyser;
    const freqData = this.frequencyData;
    if (!analyser || !freqData) return 0;
    analyser.getFloatFrequencyData(freqData as unknown as Float32Array);
    const n = Math.min(out.length, freqData.length);
    out.set(freqData.subarray(0, n) as unknown as Float32Array);
    return n;
  }

  getTimeDomainData(out: Float32Array): number {
    const analyser = this.analyser;
    const timeData = this.timeDomainData;
    if (!analyser || !timeData) return 0;
    analyser.getFloatTimeDomainData(timeData as unknown as Float32Array);
    const n = Math.min(out.length, timeData.length);
    out.set(timeData.subarray(0, n) as unknown as Float32Array);
    return n;
  }

  getFrequencyBuffer(): Float32Array | null {
    return this.frequencyData;
  }

  getBinCount(): number {
    return this.analyser?.frequencyBinCount ?? 0;
  }

  uploadToTexture(gl: WebGL2RenderingContext, texture: WebGLTexture): boolean {
    const analyser = this.analyser;
    const freqData = this.frequencyData;
    if (!analyser || !freqData) return false;

    const binCount = analyser.frequencyBinCount;
    analyser.getFloatFrequencyData(freqData as unknown as Float32Array);

    const byteData = new Uint8Array(binCount);
    for (let i = 0; i < binCount; i++) {
      const db = freqData[i];
      const norm = Math.max(0, Math.min(1, (db + 100) / 100));
      byteData[i] = Math.round(norm * 255);
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.LUMINANCE, binCount, 1, 0,
      gl.LUMINANCE, gl.UNSIGNED_BYTE, byteData,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return true;
  }

  createFrequencyTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
    if (!this.analyser) return null;
    const binCount = this.analyser.frequencyBinCount;
    const texture = gl.createTexture();
    if (!texture) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, binCount, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  dispose(): void {
    this.ctx = null;
    this.analyser = null;
    this.gain = null;
    this.frequencyData = null;
    this.timeDomainData = null;
    this.state = 'closed';
    this.started = false;
  }
}

