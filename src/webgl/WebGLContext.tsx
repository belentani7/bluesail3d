import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { detectAdaptiveQuality, type AdaptiveQualityConfig } from './adaptiveQuality';
import { ShaderRegistry } from './ShaderRegistry';

interface WebGLContextValue {
  gl: WebGL2RenderingContext | null;
  quality: AdaptiveQualityConfig;
  registry: ShaderRegistry | null;
  isSupported: boolean;
  isActive: boolean;
}

const WebGLContext = createContext<WebGLContextValue>({
  gl: null,
  quality: detectAdaptiveQuality(),
  registry: null,
  isSupported: false,
  isActive: false,
});

export function WebGLProvider({ children }: { children: ReactNode }) {
  const glRef = useRef<WebGL2RenderingContext | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const registryRef = useRef<ShaderRegistry | null>(null);
  const rafRef = useRef<number | null>(null);
  const [quality, setQuality] = useState<AdaptiveQualityConfig>(detectAdaptiveQuality());
  const [isSupported, setIsSupported] = useState(false);
  const [isActive, setIsActive] = useState(false);

  const [registry] = useState(() => null);

  // Create canvas and WebGL2 context lazily
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '0';
    canvas.style.display = 'none'; // hidden until a component opts in

    let gl: WebGL2RenderingContext | null = null;
    try {
      const ctx =
        canvas.getContext('webgl2', {
          alpha: true,
          antialias: quality.antialias,
          preserveDrawingBuffer: quality.preserveDrawingBuffer,
          powerPreference: quality.powerPreference,
        }) ||
        canvas.getContext('webgl2', {
          alpha: true,
          antialias: false,
          preserveDrawingBuffer: false,
          powerPreference: 'low-power',
        }) ||
        canvas.getContext('webgl', {
          alpha: true,
          antialias: quality.antialias,
          powerPreference: quality.powerPreference,
        });
      gl = ctx as WebGL2RenderingContext | null;
    } catch {
      // WebGL not available
    }

    if (!gl) {
      document.body.removeChild(canvas);
      setIsSupported(false);
      return;
    }

    glRef.current = gl;
    canvasRef.current = canvas;
    document.body.appendChild(canvas);
    setIsSupported(true);

    const registry = new ShaderRegistry(gl, { quality });
    registryRef.current = registry;

    // Handle WebGL context loss
    const onContextLost = (e: Event) => {
      e.preventDefault();
      registryRef.current?.destroy();
      setIsActive(false);
    };
    const onContextRestored = () => {
      const restoredGl = canvas!.getContext('webgl2') as WebGL2RenderingContext;
      if (restoredGl) {
        glRef.current = restoredGl;
        registryRef.current = new ShaderRegistry(restoredGl, { quality });
        setIsActive(true);
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      registry.destroy();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      glRef.current = null;
      canvasRef.current = null;
      registryRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setIsActive(false);
    };
  }, [quality.antialias, quality.preserveDrawingBuffer, quality.powerPreference]);

  // Suspend rendering when tab is hidden or user prefers reduced motion
  useEffect(() => {
    if (!isSupported || !glRef.current || !canvasRef.current) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleVisibility = () => {
      const active = document.visibilityState === 'visible' && !mediaQuery.matches;
      setIsActive(active);
      canvasRef.current!.style.display = active ? 'block' : 'none';
    };

    handleVisibility();

    document.addEventListener('visibilitychange', handleVisibility);
    mediaQuery.addEventListener('change', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      mediaQuery.removeEventListener('change', handleVisibility);
    };
  }, [isSupported]);

  const value: WebGLContextValue = {
    gl: glRef.current,
    quality,
    registry: registryRef.current,
    isSupported,
    isActive: isSupported && isActive,
  };

  return <WebGLContext.Provider value={value}>{children}</WebGLContext.Provider>;
}

export function useWebGL() {
  return useContext(WebGLContext);
}

