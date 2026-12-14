// hooks/useAudio.ts — Hook Web Audio API + AudioWorklet BELENTANI
// Personalizar: tracks, configuración DSP

import { useEffect, useRef, useCallback, useState } from 'react';
import { useStore } from '../store';

interface AudioTrack {
  id: string;
  name: string;
  url: string;
  format: 'opus' | 'flac' | 'wav';
  duration: number;
  bpm?: number;
  key?: string;
  loudness?: number; // LUFS
  truePeak?: number; // dBTP
}

interface AudioWorkletMessage {
  type: 'fft' | 'beat' | 'loudness' | 'config';
  payload: unknown;
}

interface FFTData {
  frequencyBins: Float32Array;  // 512 bins @ 48kHz
  timeDomain: Float32Array;     // 128 samples
  timestamp: number;
}

interface BeatData {
  beat: boolean;
  confidence: number;
  bpm: number;
  timestamp: number;
}

// Tracks del proyecto (personalizar)
const PROJECT_TRACKS: AudioTrack[] = [
  // {
  //   id: 'genesis',
  //   name: 'Genesis',
  //   url: '/assets/audio/genesis.opus',
  //   format: 'opus',
  //   duration: 245.6,
  //   bpm: 128,
  //   key: 'C minor',
  //   loudness: -14.0,
  //   truePeak: -1.2,
  // },
];

export function useAudio() {
  const {
    audioContext,
    isPlaying,
    currentTrack,
    volume,
    setAudioContext,
    setPlaying,
    setTrack,
    setVolume,
  } = useStore();

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const audioWorkletRef = useRef<AudioWorkletNode | null>(null);
  const workletPortRef = useRef<MessagePort | null>(null);

  // SharedArrayBuffer para zero-copy audio→main thread
  const fftBufferRef = useRef<SharedArrayBuffer | null>(null);
  const fftFloat32Ref = useRef<Float32Array | null>(null);
  const beatBufferRef = useRef<SharedArrayBuffer | null>(null);
  const beatDataRef = useRef<BeatData | null>(null);

  // State para React
  const [fftData, setFFTData] = useState<FFTData | null>(null);
  const [beatData, setBeatData] = useState<BeatData | null>(null);
  const [tracks] = useState<AudioTrack[]>(PROJECT_TRACKS);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // ── Inicialización AudioContext ────────────────────────────────────

  const initAudioContext = useCallback(async () => {
    if (audioContext) return audioContext;

    const ctx = new AudioContext({
      latencyHint: 'interactive',
      sampleRate: 48000,
    });

    // Resume si suspended (política de autoplay)
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Gain master
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);

    // Analyser para FFT fallback (si Worklet no disponible)
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    analyser.connect(gain);

    // AudioWorklet para DSP en hilo de audio
    try {
      await ctx.audioWorklet.addModule('/audio/worklets/audio-processor.js');
      const worklet = new AudioWorkletNode(ctx, 'audio-processor', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: {
          fftSize: 1024,
          sampleRate: ctx.sampleRate,
        },
      });
      worklet.connect(gain);

      // SharedArrayBuffer para zero-copy
      const fftSAB = new SharedArrayBuffer(512 * 4); // 512 floats
      const beatSAB = new SharedArrayBuffer(32); // BeatData struct

      worklet.port.postMessage({
        type: 'init',
        payload: { fftBuffer: fftSAB, beatBuffer: beatSAB },
      }, [fftSAB, beatSAB]);

      fftBufferRef.current = fftSAB;
      fftFloat32Ref.current = new Float32Array(fftSAB);
      beatBufferRef.current = beatSAB;

      worklet.port.onmessage = (e: MessageEvent<AudioWorkletMessage>) => {
        if (e.data.type === 'fft' && fftFloat32Ref.current) {
          // Data ya en SharedArrayBuffer, solo notificar
          setFFTData({
            frequencyBins: new Float32Array(fftFloat32Ref.current),
            timeDomain: new Float32Array(128), // Fill from worklet if needed
            timestamp: performance.now(),
          });
        }
        if (e.data.type === 'beat') {
          const beat = e.data.payload as BeatData;
          beatDataRef.current = beat;
          setBeatData(beat);
        }
      };

      audioWorkletRef.current = worklet;
      workletPortRef.current = worklet.port;
      analyserNodeRef.current = analyser;
    } catch (error) {
      console.warn('AudioWorklet not available, using AnalyserNode fallback:', error);
      // Fallback: usar AnalyserNode en main thread
      const updateFFT = () => {
        if (!analyserNodeRef.current) return;
        const freqData = new Float32Array(analyser.frequencyBinCount);
        const timeData = new Float32Array(analyser.fftSize);
        analyserNodeRef.current.getFloatFrequencyData(freqData);
        analyserNodeRef.current.getFloatTimeDomainData(timeData);
        setFFTData({
          frequencyBins: freqData,
          timeDomain: timeData,
          timestamp: performance.now(),
        });
        requestAnimationFrame(updateFFT);
      };
      updateFFT();
    }

    setAudioContext(ctx);
    gainNodeRef.current = gain;
    analyserNodeRef.current = analyser;

    return ctx;
  }, [audioContext, volume, setAudioContext]);

  // Auto-inicializar en primera interacción usuario
  useEffect(() => {
    const initOnInteraction = async () => {
      await initAudioContext();
      document.removeEventListener('click', initOnInteraction);
      document.removeEventListener('keydown', initOnInteraction);
    };
    document.addEventListener('click', initOnInteraction, { once: true });
    document.addEventListener('keydown', initOnInteraction, { once: true });
    return () => {
      document.removeEventListener('click', initOnInteraction);
      document.removeEventListener('keydown', initOnInteraction);
    };
  }, [initAudioContext]);

  // ── Controles de Playback ──────────────────────────────────────────

  const play = useCallback(async (trackId?: string) => {
    const ctx = audioContext || await initAudioContext();
    if (!ctx) return;

    const track = trackId ? tracks.find(t => t.id === trackId) : tracks[0];
    if (!track) return;

    // Crear/actualizar audio element
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.src = '';
      if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
      }
    }

    const audio = new Audio(track.url);
    audio.crossOrigin = 'anonymous';
    audio.preload = 'metadata';

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('ended', () => {
      setPlaying(false);
      setTrack(null);
      setCurrentTime(0);
    });

    audio.addEventListener('error', (e) => {
      console.error('Audio playback error:', e);
      setPlaying(false);
    });

    // Conectar a AudioContext
    const source = ctx.createMediaElementSource(audio);
    source.connect(gainNodeRef.current!);

    audioElementRef.current = audio;
    sourceNodeRef.current = source;

    await audio.play();
    setPlaying(true);
    setTrack(track.id);
  }, [audioContext, tracks, initAudioContext, setPlaying, setTrack, setDuration]);

  const pause = useCallback(() => {
    audioElementRef.current?.pause();
    setPlaying(false);
  }, [setPlaying]);

  const stop = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    setPlaying(false);
    setTrack(null);
    setCurrentTime(0);
  }, [setPlaying, setTrack]);

  const seek = useCallback((time: number) => {
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = Math.max(0, Math.min(time, duration));
    }
  }, [duration]);

  const setVolumeLevel = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolume(clamped);
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(clamped, audioContext!.currentTime, 0.01);
    }
  }, [audioContext, setVolume]);

  // ── Helpers para WebGL Shaders ─────────────────────────────────────

  const getFrequencyBands = useCallback((bands: number = 8): Float32Array => {
    if (!fftData?.frequencyBins) return new Float32Array(bands);

    const bins = fftData.frequencyBins;
    const binCount = bins.length;
    const bandSize = Math.floor(binCount / bands);
    const result = new Float32Array(bands);

    for (let i = 0; i < bands; i++) {
      const start = i * bandSize;
      const end = Math.min(start + bandSize, binCount);
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += Math.max(0, bins[j] + 100); // dB to positive
      }
      result[i] = sum / (end - start) / 100; // Normalize 0-1
    }
    return result;
  }, [fftData]);

  const getBassEnergy = useCallback((): number => {
    if (!fftData?.frequencyBins) return 0;
    // Bass: ~20-250Hz = bins 0-10 @ 48kHz/1024 FFT
    const bassBins = fftData.frequencyBins.slice(0, 11);
    let sum = 0;
    for (const bin of bassBins) sum += Math.max(0, bin + 100);
    return Math.min(1, sum / 11 / 100);
  }, [fftData]);

  const getMidEnergy = useCallback((): number => {
    if (!fftData?.frequencyBins) return 0;
    // Mid: ~250-4000Hz = bins 11-85
    const midBins = fftData.frequencyBins.slice(11, 86);
    let sum = 0;
    for (const bin of midBins) sum += Math.max(0, bin + 100);
    return Math.min(1, sum / 75 / 100);
  }, [fftData]);

  const getTrebleEnergy = useCallback((): number => {
    if (!fftData?.frequencyBins) return 0;
    // Treble: ~4000-20000Hz = bins 86-255
    const trebleBins = fftData.frequencyBins.slice(86, 256);
    let sum = 0;
    for (const bin of trebleBins) sum += Math.max(0, bin + 100);
    return Math.min(1, sum / 170 / 100);
  }, [fftData]);

  // ── Cleanup ────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      stop();
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close().catch(console.error);
      }
      audioWorkletRef.current?.disconnect();
    };
  }, []); // Solo al desmontar app

  return {
    // State
    isPlaying,
    currentTrack,
    volume,
    currentTime,
    duration,
    tracks,
    fftData,
    beatData,

    // Controls
    play,
    pause,
    stop,
    seek,
    setVolume: setVolumeLevel,

    // Analysis helpers
    getFrequencyBands,
    getBassEnergy,
    getMidEnergy,
    getTrebleEnergy,

    // Raw access para shaders
    analyserNode: analyserNodeRef.current,
    audioWorklet: audioWorkletRef.current,
    workletPort: workletPortRef.current,
  };
}