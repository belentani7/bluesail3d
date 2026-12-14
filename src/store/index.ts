// store/index.ts — Zustand Store Global BELENTANI
// Personalizar: añadir slices específicos del proyecto

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { ExperienceKey } from '../types/global';

// @types/three 0.187 ya no exporta WebGPURenderer.
type WebGPURenderer = THREE.WebGLRenderer;

// ── Types ────────────────────────────────────────────────────────────────

interface WebGLSlice {
  renderer: THREE.WebGLRenderer | WebGPURenderer | null;
  camera: THREE.Camera | null;
  scene: THREE.Scene | null;
  setRenderer: (r: THREE.WebGLRenderer | WebGPURenderer | null) => void;
  setCamera: (c: THREE.Camera) => void;
  setScene: (s: THREE.Scene) => void;
}

interface AudioSlice {
  audioContext: AudioContext | null;
  isPlaying: boolean;
  currentTrack: string | null;
  volume: number;
  setAudioContext: (ctx: AudioContext) => void;
  setPlaying: (playing: boolean) => void;
  setTrack: (track: string | null) => void;
  setVolume: (vol: number) => void;
}

interface AssetsSlice {
  loaded: Map<string, unknown>;
  loading: Set<string>;
  failed: Map<string, Error>;
  registerAsset: (key: string, asset: unknown) => void;
  setLoading: (key: string, loading: boolean) => void;
  setFailed: (key: string, error: Error) => void;
  getAsset: <T>(key: string) => T | null;
}

interface MCPSlice {
  connections: Map<string, MCPConnection>;
  tools: Map<string, MCPTool>;
  resources: Map<string, MCPResource>;
  connect: (name: string, config: MCPConfig) => Promise<void>;
  disconnect: (name: string) => void;
  callTool: (server: string, tool: string, args: unknown) => Promise<unknown>;
  getResource: (uri: string) => Promise<unknown>;
}

interface MCPConnection {
  name: string;
  transport: 'stdio' | 'streamable-http';
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  client: unknown; // MCPClient
}

interface MCPTool {
  name: string;
  description: string;
  inputSchema: object;
  server: string;
}

interface MCPResource {
  uri: string;
  name: string;
  mimeType: string;
  description?: string;
}

interface MCPConfig {
  transport: 'stdio' | 'streamable-http';
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
}

interface UISlice {
  modals: Map<string, boolean>;
  panels: Map<string, boolean>;
  toasts: Toast[];
  openModal: (id: string) => void;
  closeModal: (id: string) => void;
  togglePanel: (id: string) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

interface Toast {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
  duration?: number;
}

interface PerformanceSlice {
  fps: number;
  frameTime: number;
  drawCalls: number;
  triangles: number;
  gpuMemory: number;
  audioLatency: number;
  showHUD: boolean;
  updateMetrics: (metrics: Partial<PerformanceSlice>) => void;
  toggleHUD: () => void;
}

interface ExperienceSlice {
  current: ExperienceKey;
  available: ExperienceKey[];
  setExperience: (exp: ExperienceKey) => void;
  registerExperience: (exp: ExperienceKey) => void;
}

// ── Store Composition ──────────────────────────────────────────────────

type AppStore = WebGLSlice & AudioSlice & AssetsSlice & MCPSlice & UISlice & PerformanceSlice & ExperienceSlice;

// Initial state creators
const createWebGLSlice = (set: any) => ({
  renderer: null,
  camera: null,
  scene: null,
  setRenderer: (r: THREE.WebGLRenderer | WebGPURenderer | null) => set({ renderer: r }),
  setCamera: (c: THREE.Camera) => set({ camera: c }),
  setScene: (s: THREE.Scene) => set({ scene: s }),
});

const createAudioSlice = (set: any) => ({
  audioContext: null,
  isPlaying: false,
  currentTrack: null,
  volume: 0.8,
  setAudioContext: (ctx: AudioContext) => set({ audioContext: ctx }),
  setPlaying: (playing: boolean) => set({ isPlaying: playing }),
  setTrack: (track: string | null) => set({ currentTrack: track }),
  setVolume: (vol: number) => set({ volume: Math.max(0, Math.min(1, vol)) }),
});

const createAssetsSlice = (set: any) => ({
  loaded: new Map(),
  loading: new Set<string>(),
  failed: new Map(),
  registerAsset: (key: string, asset: unknown) =>
    set((state: any) => {
      const loaded = new Map(state.loaded);
      loaded.set(key, asset);
      const loading = new Set(state.loading);
      loading.delete(key);
      return { loaded, loading };
    }),
  setLoading: (key: string, loading: boolean) =>
    set((state: any) => {
      const loadingSet = new Set(state.loading);
      if (loading) loadingSet.add(key); else loadingSet.delete(key);
      return { loading: loadingSet };
    }),
  setFailed: (key: string, error: Error) =>
    set((state: any) => {
      const failed = new Map(state.failed);
      failed.set(key, error);
      const loading = new Set(state.loading);
      loading.delete(key);
      return { failed, loading };
    }),
  getAsset: <T>(_key: string): T | null => {
    // This is a getter, not a setter - use directly from state
    return null; // Placeholder, actual access via useStore.getState().loaded.get(key)
  },
});

const createMCPSlice = (set: any) => ({
  connections: new Map(),
  tools: new Map(),
  resources: new Map(),
  connect: async (name: string, config: MCPConfig) => {
    set((state: any) => {
      const connections = new Map(state.connections);
      connections.set(name, { name, transport: config.transport, status: 'connecting', client: null });
      return { connections };
    });
    // Implementation delegated to mcp/client.ts
  },
  disconnect: (name: string) =>
    set((state: any) => {
      const connections = new Map(state.connections);
      connections.delete(name);
      return { connections };
    }),
  callTool: async (_server: string, _tool: string, _args: unknown) => {
    // Implementation delegated to mcp/client.ts
    return null;
  },
  getResource: async (_uri: string) => {
    // Implementation delegated to mcp/client.ts
    return null;
  },
});

const createUISlice = (set: any) => ({
  modals: new Map(),
  panels: new Map(),
  toasts: [],
  openModal: (id: string) =>
    set((state: any) => {
      const modals = new Map(state.modals);
      modals.set(id, true);
      return { modals };
    }),
  closeModal: (id: string) =>
    set((state: any) => {
      const modals = new Map(state.modals);
      modals.set(id, false);
      return { modals };
    }),
  togglePanel: (id: string) =>
    set((state: any) => {
      const panels = new Map(state.panels);
      panels.set(id, !panels.get(id));
      return { panels };
    }),
  addToast: (toast: Omit<Toast, 'id'>) =>
    set((state: any) => ({
      toasts: [...state.toasts, { ...toast, id: crypto.randomUUID() }],
    })),
  removeToast: (id: string) =>
    set((state: any) => ({
      toasts: state.toasts.filter((t: Toast) => t.id !== id),
    })),
});

const createPerformanceSlice = (set: any) => ({
  fps: 0,
  frameTime: 0,
  drawCalls: 0,
  triangles: 0,
  gpuMemory: 0,
  audioLatency: 0,
  showHUD: false,
  updateMetrics: (metrics: Partial<PerformanceSlice>) => set(metrics),
  toggleHUD: () => set((state: any) => ({ showHUD: !state.showHUD })),
});

const createExperienceSlice = (set: any) => ({
  current: 'genesis' as ExperienceKey,
  experience: 'genesis' as ExperienceKey,
  available: ['genesis', 'traicion', 'omega'] as ExperienceKey[],
  setExperience: (exp: ExperienceKey) => set({ current: exp, experience: exp }),
  registerExperience: (exp: ExperienceKey) =>
    set((state: any) => {
      if (!state.available.includes(exp)) {
        return { available: [...state.available, exp] };
      }
      return state;
    }),
});

// ── Store Factory ──────────────────────────────────────────────────────

export const useStore = create<AppStore>()(
  devtools(
    persist(
      (...a) => ({
        ...createWebGLSlice(a[0]),
        ...createAudioSlice(a[0]),
        ...createAssetsSlice(a[0]),
        ...createMCPSlice(a[0]),
        ...createUISlice(a[0]),
        ...createPerformanceSlice(a[0]),
        ...createExperienceSlice(a[0]),
      }),
      {
        name: 'bluesail3d-store',
        partialize: (state) => ({
          // Solo persistir UI y preferencias, no WebGL/Audio/Assets/MCP
          ui: {
            panels: Object.fromEntries(state.panels),
            // No persistir modals ni toasts
          },
          experience: {
            current: state.current,
          },
          performance: {
            showHUD: state.showHUD,
          },
        }),
        version: 1,
      }
    ),
    { name: 'bluesail3d', enabled: import.meta.env.DEV }
  )
);

// ── Selectors tipados ──────────────────────────────────────────────────

export const useWebGL = () => useStore((s) => ({
  renderer: s.renderer,
  camera: s.camera,
  scene: s.scene,
  setRenderer: s.setRenderer,
  setCamera: s.setCamera,
  setScene: s.setScene,
}));

export const useAudio = () => useStore((s) => ({
  audioContext: s.audioContext,
  isPlaying: s.isPlaying,
  currentTrack: s.currentTrack,
  volume: s.volume,
  setAudioContext: s.setAudioContext,
  setPlaying: s.setPlaying,
  setTrack: s.setTrack,
  setVolume: s.setVolume,
}));

export const useAssets = () => useStore((s) => ({
  loaded: s.loaded,
  loading: s.loading,
  failed: s.failed,
  registerAsset: s.registerAsset,
  setLoading: s.setLoading,
  setFailed: s.setFailed,
  getAsset: <T>(key: string) => s.loaded.get(key) as T | null,
}));

export const useMCP = () => useStore((s) => ({
  connections: s.connections,
  tools: s.tools,
  resources: s.resources,
  connect: s.connect,
  disconnect: s.disconnect,
  callTool: s.callTool,
  getResource: s.getResource,
}));

export const useUI = () => useStore((s) => ({
  modals: s.modals,
  panels: s.panels,
  toasts: s.toasts,
  openModal: s.openModal,
  closeModal: s.closeModal,
  togglePanel: s.togglePanel,
  addToast: s.addToast,
  removeToast: s.removeToast,
}));

export const usePerformance = () => useStore((s) => ({
  fps: s.fps,
  frameTime: s.frameTime,
  drawCalls: s.drawCalls,
  triangles: s.triangles,
  gpuMemory: s.gpuMemory,
  audioLatency: s.audioLatency,
  showHUD: s.showHUD,
  updateMetrics: s.updateMetrics,
  toggleHUD: s.toggleHUD,
}));

export const useExperience = () => useStore((s) => ({
  current: s.current,
  available: s.available,
  setExperience: s.setExperience,
  registerExperience: s.registerExperience,
}));

// Import THREE for types
import * as THREE from 'three';