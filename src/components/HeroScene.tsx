import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import CatamaranScene, { type BoatHotspot, type BoatMode, type CameraView, type RenderQuality } from './CatamaranScene';

type DepartureLight = 'morning' | 'day' | 'sunset';
type EffectiveQuality = 'balanced' | 'high' | 'eco';
type Props = { mode: BoatMode; departure: DepartureLight; camera: CameraView; quality: RenderQuality; onHotspot: (spot: BoatHotspot) => void };

function chooseAutomaticQuality(): EffectiveQuality {
  const device = navigator as Navigator & { deviceMemory?: number };
  const lowMemory = (device.deviceMemory ?? 8) <= 4;
  const modestCpu = (navigator.hardwareConcurrency || 4) <= 4;
  const smallOrTouch = window.matchMedia('(max-width: 680px), (pointer: coarse)').matches;
  return lowMemory || modestCpu || smallOrTouch ? 'eco' : 'balanced';
}

export default function HeroScene({ mode, departure, camera, quality, onHotspot }: Props) {
  const [webgl, setWebgl] = useState(true);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [effectiveQuality, setEffectiveQuality] = useState<EffectiveQuality>('balanced');

  useEffect(() => {
    try {
      const probe = document.createElement('canvas');
      const context = probe.getContext('webgl2') || probe.getContext('webgl');
      setWebgl(Boolean(context));
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebgl(false);
    }
  }, []);

  useEffect(() => {
    const updateQuality = () => setEffectiveQuality(quality === 'auto' ? chooseAutomaticQuality() : quality);
    const media = window.matchMedia('(max-width: 680px), (pointer: coarse)');
    updateQuality();
    window.addEventListener('resize', updateQuality);
    media.addEventListener('change', updateQuality);
    return () => {
      window.removeEventListener('resize', updateQuality);
      media.removeEventListener('change', updateQuality);
    };
  }, [quality]);

  useEffect(() => {
    if (!canvas) return;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebgl(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    return () => canvas.removeEventListener('webglcontextlost', onContextLost);
  }, [canvas]);

  if (!webgl) return <img className="webgl-fallback" src="/images/bluesail-velero.jpg" alt="Blue Sail Costa Brava"/>;

  const dpr: [number, number] = effectiveQuality === 'high' ? [1, 1.35] : effectiveQuality === 'eco' ? [0.65, 0.82] : [0.75, 1.05];
  return <Canvas
    dpr={dpr}
    shadows={effectiveQuality !== 'eco'}
    camera={{ position: [12, 8, 13], fov: 42 }}
    gl={{ antialias: effectiveQuality !== 'eco', powerPreference: effectiveQuality === 'high' ? 'high-performance' : 'default', alpha: false }}
    onCreated={({ gl }) => setCanvas(gl.domElement)}
    fallback={<img className="webgl-fallback" src="/images/bluesail-velero.jpg" alt="Blue Sail Costa Brava"/>}
  >
    <CatamaranScene mode={mode} departure={departure} camera={camera} quality={effectiveQuality} onHotspot={onHotspot}/>
  </Canvas>;
}
