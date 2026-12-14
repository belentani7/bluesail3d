// hooks/useAssets.ts — Hook de carga y gestión de assets BELENTANI
// Personalizar: manifest de assets del proyecto

import { useEffect, useRef, useCallback, useState } from 'react';
import { useStore } from '../store';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Audio } from 'three';

interface AssetManifest {
  geometry: Record<string, string>;      // key -> .glb path
  textures: Record<string, string>;      // key -> .ktx2 path
  shaders: Record<string, { vert: string; frag: string; comp?: string }>;
  audio: Record<string, { url: string; format: 'opus' | 'flac' | 'wav'; metadata?: any }>;
  fonts: Record<string, string>;         // key -> .woff2 path
  images: Record<string, string>;        // key -> .avif/.webp path
  data: Record<string, string>;          // key -> .parquet/.arrow/.json path
}

interface LoadOptions {
  priority?: 'high' | 'low';
  cache?: boolean;
  onProgress?: (loaded: number, total: number) => void;
}

interface AssetLoadingState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  progress: number;
  error: Error | null;
  data: unknown;
}

// Manifest por defecto (personalizar por proyecto)
const DEFAULT_MANIFEST: AssetManifest = {
  geometry: {
    // 'genesis-scene': '/assets/geometry/genesis.glb',
    // 'traicion-scene': '/assets/geometry/traicion.glb',
    // 'omega-scene': '/assets/geometry/omega.glb',
  },
  textures: {
    // 'environment': '/assets/textures/environment.ktx2',
    // 'noise': '/assets/textures/noise.ktx2',
  },
  shaders: {
    // 'genesis': { vert: '/assets/shaders/genesis/vertex.glsl', frag: '/assets/shaders/genesis/fragment.glsl' },
  },
  audio: {
    // 'genesis-track': { url: '/assets/audio/genesis.opus', format: 'opus', metadata: { bpm: 128, key: 'Cm' } },
  },
  fonts: {
    // 'main': '/assets/fonts/inter.woff2',
    // 'display': '/assets/fonts/display.woff2',
  },
  images: {
    // 'logo': '/assets/images/logo.avif',
  },
  data: {
    // 'catalog': '/assets/data/catalog.parquet',
  },
};

export function useAssets(manifest: AssetManifest = DEFAULT_MANIFEST) {
  const {
    registerAsset,
    setLoading,
    setFailed,
    getAsset,
    loaded,
    loading,
    failed,
  } = useStore();

  const loaderRefs = useRef({
    gltf: null as GLTFLoader | null,
    ktx2: null as KTX2Loader | null,
    draco: null as DRACOLoader | null,
    texture: new THREE.TextureLoader(),
    audio: new AudioLoader(),
    font: new THREE.FontLoader(),
    file: new THREE.FileLoader(),
  });

  const [state, setState] = useState<Map<string, AssetLoadingState>>(new Map());

  // Inicializar loaders
  useEffect(() => {
    const { gl } = useStore.getState();
    if (gl) {
      loaderRefs.current.gltf = new GLTFLoader();
      loaderRefs.current.gltf.setDRACOLoader(
        new DRACOLoader().setDecoderPath('/vendor/draco/')
      );
      loaderRefs.current.gltf.setMeshoptDecoder(MeshoptDecoder);
      loaderRefs.current.gltf.setKTX2Loader(
        new KTX2Loader()
          .setTranscoderPath('/vendor/basis/')
          .detectGPU(gl)
      );
      loaderRefs.current.ktx2 = new KTX2Loader()
        .setTranscoderPath('/vendor/basis/')
        .detectGPU(gl);
    }
  }, []);

  // ── Generic Loaders ────────────────────────────────────────────────

  const loadGLB = useCallback(async (key: string, path: string, options: LoadOptions = {}) => {
    if (!loaderRefs.current.gltf) throw new Error('GLTFLoader not initialized');

    setLoading(key, true);
    setState(prev => {
      const next = new Map(prev);
      next.set(key, { status: 'loading', progress: 0, error: null, data: null });
      return next;
    });

    try {
      const gltf = await loaderRefs.current.gltf.loadAsync(path, (xhr) => {
        if (xhr.lengthComputable && options.onProgress) {
          options.onProgress(xhr.loaded, xhr.total);
          setState(prev => {
            const next = new Map(prev);
            const curr = next.get(key);
            if (curr) next.set(key, { ...curr, progress: xhr.loaded / xhr.total });
            return next;
          });
        }
      });

      // Optimizar escena
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.frustumCulled = true;
          child.geometry?.computeBoundingSphere();
          child.geometry?.computeBoundingBox();
        }
      });

      registerAsset(key, gltf);
      setState(prev => {
        const next = new Map(prev);
        next.set(key, { status: 'loaded', progress: 1, error: null, data: gltf });
        return next;
      });
      return gltf;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      setState(prev => {
        const next = new Map(prev);
        next.set(key, { status: 'error', progress: 0, error: err, data: null });
        return next;
      });
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadKTX2 = useCallback(async (key: string, path: string, options: LoadOptions = {}) => {
    if (!loaderRefs.current.ktx2) throw new Error('KTX2Loader not initialized');

    setLoading(key, true);
    try {
      const texture = await loaderRefs.current.ktx2.loadAsync(path);
      texture.name = key;
      texture.colorSpace = 'srgb';
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = false; // KTX2 ya tiene mipmaps

      registerAsset(key, texture);
      return texture;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadShader = useCallback(async (key: string, vertPath: string, fragPath: string, compPath?: string) => {
    setLoading(key, true);
    try {
      const [vertex, fragment, compute] = await Promise.all([
        fetch(vertPath).then(r => r.text()),
        fetch(fragPath).then(r => r.text()),
        compPath ? fetch(compPath).then(r => r.text()) : Promise.resolve(undefined),
      ]);

      const shader = { vertex, fragment, compute };
      registerAsset(key, shader);
      return shader;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadAudio = useCallback(async (key: string, url: string, format: 'opus' | 'flac' | 'wav' = 'opus') => {
    setLoading(key, true);
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();

      // Para Web Audio, usar AudioContext.decodeAudioData
      const { audioContext } = useStore.getState();
      if (!audioContext) throw new Error('AudioContext not initialized');

      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      registerAsset(key, { buffer: audioBuffer, format, url });
      return audioBuffer;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadFont = useCallback(async (key: string, path: string) => {
    setLoading(key, true);
    try {
      const font = await loaderRefs.current.font.loadAsync(path);
      registerAsset(key, font);
      return font;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadImage = useCallback(async (key: string, path: string) => {
    setLoading(key, true);
    try {
      const texture = await loaderRefs.current.texture.loadAsync(path);
      texture.colorSpace = 'srgb';
      registerAsset(key, texture);
      return texture;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  const loadData = useCallback(async (key: string, path: string) => {
    setLoading(key, true);
    try {
      const response = await fetch(path);
      let data: unknown;

      if (path.endsWith('.parquet') || path.endsWith('.arrow')) {
        // Parquet/Arrow - usar biblioteca WASM o convertir a JSON en servidor
        const arrayBuffer = await response.arrayBuffer();
        // Parse con Apache Arrow WASM o similar
        data = { buffer: arrayBuffer, format: path.endsWith('.parquet') ? 'parquet' : 'arrow' };
      } else if (path.endsWith('.json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      registerAsset(key, data);
      return data;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setFailed(key, err);
      throw err;
    }
  }, [registerAsset, setLoading, setFailed]);

  // ── Batch Loading ──────────────────────────────────────────────────

  const loadManifest = useCallback(async (options: LoadOptions = {}) => {
    const results = new Map<string, unknown>();
    let total = 0;
    let loaded = 0;

    const categories = [
      { items: manifest.geometry, loader: loadGLB },
      { items: manifest.textures, loader: loadKTX2 },
      { items: manifest.shaders, loader: (k, v) => loadShader(k, v.vert, v.frag, v.comp) },
      { items: manifest.audio, loader: (k, v) => loadAudio(k, v.url, v.format) },
      { items: manifest.fonts, loader: loadFont },
      { items: manifest.images, loader: loadImage },
      { items: manifest.data, loader: loadData },
    ];

    for (const { items, loader } of categories) {
      total += Object.keys(items).length;
    }

    for (const { items, loader } of categories) {
      await Promise.all(
        Object.entries(items).map(async ([key, value]) => {
          try {
            let result;
            if ('vert' in value) {
              result = await loader(key, value.vert, value.frag, value.comp);
            } else if ('url' in value && 'format' in value) {
              result = await loader(key, value.url, value.format);
            } else {
              result = await loader(key, value as string);
            }
            results.set(key, result);
            loaded++;
            options.onProgress?.(loaded, total);
          } catch (error) {
            console.error(`Failed to load asset ${key}:`, error);
            loaded++;
            options.onProgress?.(loaded, total);
          }
        })
      );
    }

    return results;
  }, [manifest, loadGLB, loadKTX2, loadShader, loadAudio, loadFont, loadImage, loadData]);

  const loadCategory = useCallback(async (category: keyof AssetManifest, options: LoadOptions = {}) => {
    const items = manifest[category];
    if (!items) return {};

    const results: Record<string, unknown> = {};
    let loaded = 0;
    const total = Object.keys(items).length;

    const loaderMap = {
      geometry: loadGLB,
      textures: loadKTX2,
      shaders: (k: string, v: any) => loadShader(k, v.vert, v.frag, v.comp),
      audio: (k: string, v: any) => loadAudio(k, v.url, v.format),
      fonts: loadFont,
      images: loadImage,
      data: loadData,
    };

    const loader = loaderMap[category];
    if (!loader) throw new Error(`No loader for category ${category}`);

    await Promise.all(
      Object.entries(items).map(async ([key, value]) => {
        try {
          let result;
          if ('vert' in value) {
            result = await loader(key, value.vert, value.frag, value.comp);
          } else if ('url' in value && 'format' in value) {
            result = await loader(key, value.url, value.format);
          } else {
            result = await loader(key, value as string);
          }
          results[key] = result;
        } catch (error) {
          console.error(`Failed to load ${category}/${key}:`, error);
        } finally {
          loaded++;
          options.onProgress?.(loaded, total);
        }
      })
    );

    return results;
  }, [manifest, loadGLB, loadKTX2, loadShader, loadAudio, loadFont, loadImage, loadData]);

  // ── Getters ────────────────────────────────────────────────────────

  const getGLB = useCallback(<T = THREE.Group>(key: string) => getAsset<T>(key), [getAsset]);
  const getTexture = useCallback(<T = THREE.Texture>(key: string) => getAsset<T>(key), [getAsset]);
  const getShader = useCallback((key: string) => getAsset<{ vertex: string; fragment: string; compute?: string }>(key), [getAsset]);
  const getAudioBuffer = useCallback((key: string) => getAsset<{ buffer: AudioBuffer; format: string }>(key), [getAsset]);
  const getFont = useCallback(<T = THREE.Font>(key: string) => getAsset<T>(key), [getAsset]);
  const getImage = useCallback(<T = THREE.Texture>(key: string) => getAsset<T>(key), [getAsset]);
  const getData = useCallback(<T = unknown>(key: string) => getAsset<T>(key), [getAsset]);

  // ── State Access ──────────────────────────────────────────────────

  const getState = useCallback((key: string) => state.get(key) || { status: 'idle', progress: 0, error: null, data: null }, [state]);
  const isLoaded = useCallback((key: string) => state.get(key)?.status === 'loaded', [state]);
  const isLoading = useCallback((key: string) => state.get(key)?.status === 'loading', [state]);
  const hasError = useCallback((key: string) => state.get(key)?.status === 'error', [state]);

  return {
    // Loaders
    loadGLB,
    loadKTX2,
    loadShader,
    loadAudio,
    loadFont,
    loadImage,
    loadData,
    loadManifest,
    loadCategory,

    // Getters
    getGLB,
    getTexture,
    getShader,
    getAudioBuffer,
    getFont,
    getImage,
    getData,

    // State
    getState,
    isLoaded,
    isLoading,
    hasError,
    allStates: state,
  };
}

// Simple AudioLoader wrapper
class AudioLoader extends THREE.Loader {
  load(url: string, onLoad: (buffer: ArrayBuffer) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: ErrorEvent) => void) {
    const request = new XMLHttpRequest();
    request.open('GET', url, true);
    request.responseType = 'arraybuffer';
    request.onload = () => onLoad(request.response);
    request.onprogress = onProgress as any;
    request.onerror = onError as any;
    request.send();
    return request;
  }
}