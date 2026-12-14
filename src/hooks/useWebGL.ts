// hooks/useWebGL.ts — Hook principal para Three.js lifecycle BELENTANI HYPERGL
// Personalizar: configuración específica de renderer/experience

import { useEffect, useRef, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { ChromaticAberrationShader } from 'three/addons/shaders/ChromaticAberrationShader.js';
import { useStore } from '../store';
import type { ExperienceKey } from '../types/global';

// @types/three 0.187 ya no exporta WebGPURenderer.
type WebGPURenderer = THREE.WebGLRenderer;

// ── HYPERGL: DPR adaptativo y niveles de postprocessing ────────────────

interface QualityLevel {
  dpr: number;
  postProcessing: 'none' | 'low' | 'high';
  particleMultiplier: number;
  shadowMap: boolean;
}

function getQualityLevel(_gl: THREE.WebGLRenderer | WebGPURenderer): QualityLevel {
  const hwConcurrency = navigator.hardwareConcurrency || 4;
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.5);

  // Auto-downgrade based on frame time (measured externally)
  const avgFrameTime = (window as any).__AVG_FRAME_TIME__ || 16.67;

  if (avgFrameTime > 24 || hwConcurrency <= 4) {
    return {
      dpr: Math.min(dpr, 1.0),
      postProcessing: 'none',
      particleMultiplier: 0.3,
      shadowMap: false,
    };
  } else if (avgFrameTime > 18 || hwConcurrency <= 8) {
    return {
      dpr: Math.min(dpr, 1.25),
      postProcessing: 'low',
      particleMultiplier: 0.6,
      shadowMap: false,
    };
  } else {
    return {
      dpr,
      postProcessing: 'high',
      particleMultiplier: 1.0,
      shadowMap: true,
    };
  }
}

// ── Configuración por experiencia ──────────────────────────────────────

interface ExperienceConfig {
  name: ExperienceKey;
  glbPath: string;
  ktx2Paths: Record<string, string>;
  shaderPaths: {
    vertex: string;
    fragment: string;
    compute?: string;
  };
  camera?: {
    position: [number, number, number];
    fov: number;
    near: number;
    far: number;
  };
  postProcessing?: boolean;
  // HYPERGL specific
  uboDefaults?: Record<string, number | number[]>;
  materialDefaults?: Record<string, any>;
}

const EXPERIENCE_CONFIGS: Record<ExperienceKey, ExperienceConfig> = {
  genesis: {
    name: 'genesis',
    glbPath: '/assets/geometry/genesis.glb',
    ktx2Paths: {
      environment: '/assets/textures/environment.ktx2',
      noise: '/assets/textures/noise.ktx2',
      caustics: '/assets/textures/caustics.ktx2',
    },
    shaderPaths: {
      vertex: '/assets/shaders/genesis/vertex.glsl',
      fragment: '/assets/shaders/genesis/fragment.glsl',
    },
    camera: { position: [0, 2, 8], fov: 60, near: 0.1, far: 1000 },
    postProcessing: true,
    uboDefaults: {
      u_ior: 1.33,
      u_thickness: 150.0,
      u_roughness: 0.05,
      u_absorption: [0.02, 0.08, 0.15],
      u_density: 0.15,
    },
    materialDefaults: {
      transmission: 0.95,
      thickness: 0.5,
      ior: 1.33,
      specularIntensity: 0.8,
      specularColor: new THREE.Color(0x00ffff),
      envMapIntensity: 1.0,
    },
  },
  traicion: {
    name: 'traicion',
    glbPath: '/assets/geometry/traicion.glb',
    ktx2Paths: {
      environment: '/assets/textures/environment.ktx2',
      particles: '/assets/textures/particles.ktx2',
      fire: '/assets/textures/fire.ktx2',
      ash: '/assets/textures/ash.ktx2',
    },
    shaderPaths: {
      vertex: '/assets/shaders/traicion/vertex.glsl',
      fragment: '/assets/shaders/traicion/fragment.glsl',
    },
    camera: { position: [0, 0, 5], fov: 75, near: 0.01, far: 500 },
    postProcessing: true,
    uboDefaults: {
      u_ior: 1.5,
      u_thickness: 300.0,
      u_roughness: 0.3,
      u_absorption: [0.5, 0.2, 0.1],
    },
    materialDefaults: {
      metalness: 0.8,
      roughness: 0.3,
      emissiveIntensity: 1.0,
    },
  },
  omega: {
    name: 'omega',
    glbPath: '/assets/geometry/omega.glb',
    ktx2Paths: {
      environment: '/assets/textures/environment.ktx2',
      galaxy: '/assets/textures/galaxy.ktx2',
      nebula: '/assets/textures/nebula.ktx2',
    },
    shaderPaths: {
      vertex: '/assets/shaders/omega/vertex.glsl',
      fragment: '/assets/shaders/omega/fragment.glsl',
      compute: '/assets/shaders/omega/compute.wgsl',
    },
    camera: { position: [0, 0, 10], fov: 50, near: 0.1, far: 5000 },
    postProcessing: true,
    uboDefaults: {
      u_ior: 1.31,
      u_thickness: 100.0,
      u_roughness: 0.1,
      u_absorption: [0.01, 0.005, 0.02],
      u_galaxyCenter: [0, 0, 0],
      u_galaxyRadius: 50.0,
      u_starCount: 100000,
    },
    materialDefaults: {
      transmission: 0.1,
      ior: 1.31,
      emissiveIntensity: 2.0,
    },
  },
};

// ── Loaders configurados ──────────────────────────────────────────────

const createGLTFLoader = (renderer: THREE.WebGLRenderer | WebGPURenderer) => {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(new DRACOLoader().setDecoderPath('/vendor/draco/'));
  loader.setMeshoptDecoder(MeshoptDecoder);
  const ktx2 = new KTX2Loader().setTranscoderPath('/vendor/basis/');
  (ktx2 as any).detectGPU(renderer);
  loader.setKTX2Loader(ktx2);
  return loader;
}

// ── Hook Principal ────────────────────────────────────────────────────

export function useWebGL(experience: ExperienceKey) {
  const { setRenderer, setCamera, setScene } = useStore();
  const config = EXPERIENCE_CONFIGS[experience];
  const experienceRef = useRef<THREE.Group | null>(null);
  const loaderRef = useRef<ReturnType<typeof createGLTFLoader> | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const qualityRef = useRef<QualityLevel | null>(null);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  // Three.js context from @react-three/fiber
  const { gl, scene: r3fScene, camera: r3fCamera, size, viewport } = useThree();

  // Inicializar loaders
  useEffect(() => {
    loaderRef.current = createGLTFLoader(gl);
    return () => { loaderRef.current = null; };
  }, [gl]);

  // Configurar renderer/camera/scene en store + quality level
  useEffect(() => {
    setRenderer(gl);
    setCamera(r3fCamera);
    setScene(r3fScene);

    // Quality level inicial
    const quality = getQualityLevel(gl);
    qualityRef.current = quality;

    // Aplicar DPR
    gl.setPixelRatio(quality.dpr);
    gl.setSize(window.innerWidth, window.innerHeight);

    // Configurar camera de la experiencia
    if (config.camera) {
      r3fCamera.position.set(...config.camera.position);
      (r3fCamera as THREE.PerspectiveCamera).fov = config.camera.fov;
      r3fCamera.near = config.camera.near;
      r3fCamera.far = config.camera.far;
      (r3fCamera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }

    // Configurar renderer optimizado
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.shadowMap.enabled = quality.shadowMap;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.info.autoReset = false;

    // Post-processing setup
    if (config.postProcessing && quality.postProcessing !== 'none') {
      setupPostProcessing(gl, r3fScene, r3fCamera, quality);
    }

    return () => {
      composerRef.current?.dispose();
      composerRef.current = null;
      bloomPassRef.current = null;
    };
  }, [gl, r3fScene, r3fCamera, config, setRenderer, setCamera, setScene]);

  // Post-processing setup
  const setupPostProcessing = useCallback((
    renderer: THREE.WebGLRenderer | WebGPURenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    quality: QualityLevel
  ) => {
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    if (quality.postProcessing === 'high') {
      // Bloom
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.8,   // strength
        0.4,   // radius
        0.85   // threshold
      );
      composer.addPass(bloomPass);
      bloomPassRef.current = bloomPass;

      // Chromatic aberration (subtle)
      const aberrationPass = new ShaderPass(ChromaticAberrationShader);
      aberrationPass.uniforms['offset'].value = 0.001;
      composer.addPass(aberrationPass);
    } else if (quality.postProcessing === 'low') {
      // Solo bloom ligero
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.4,
        0.6,
        0.9
      );
      composer.addPass(bloomPass);
      bloomPassRef.current = bloomPass;
    }

    composerRef.current = composer;
  }, []);

  // Cargar experiencia (GLB + KTX2 + Shaders)
  useEffect(() => {
    if (!loaderRef.current || experienceRef.current) return;

    const loadExperience = async () => {
      try {
        // 1. Cargar GLB (geometría + materiales)
        const gltf = await loaderRef.current!.loadAsync(config.glbPath);
        const experienceGroup = gltf.scene;

        // Optimizar: merge geometries, dispose unused
        experienceGroup.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.frustumCulled = true;
            if (child.geometry) {
              child.geometry.computeBoundingSphere();
              child.geometry.computeBoundingBox();
            }
            // Materiales optimizados con defaults HYPERGL
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => optimizeMaterial(mat, config.materialDefaults));
            } else if (child.material) {
              optimizeMaterial(child.material, config.materialDefaults);
            }
          }
        });

        // Añadir a escena
        r3fScene.add(experienceGroup);
        experienceRef.current = experienceGroup;

        // 2. Cargar KTX2 textures adicionales
        const ktx2Loader = new KTX2Loader().setTranscoderPath('/vendor/basis/');
        (ktx2Loader as any).detectGPU(gl);

        for (const [name, path] of Object.entries(config.ktx2Paths)) {
          const texture = await ktx2Loader.loadAsync(path);
          texture.name = name;
          // Las texturas KTX2 ya están en GPU, solo registrar
        }

        // 3. Cargar shaders custom (se usan via ShaderMaterial en experience components)
        // Los shaders se cargan dinámicamente en los componentes de experiencia

      } catch (error) {
        console.error(`Failed to load experience ${experience}:`, error);
      }
    };

    loadExperience();

    return () => {
      // Cleanup
      if (experienceRef.current) {
        r3fScene.remove(experienceRef.current);
        disposeThreeObject(experienceRef.current);
        experienceRef.current = null;
      }
    };
  }, [experience, gl, r3fScene, config]);

  // Loop de render con métricas de performance + auto-quality
  useFrame((state, delta) => {
    const now = performance.now();
    frameCountRef.current++;

    // Calcular FPS cada segundo
    if (now - lastTimeRef.current >= 1000) {
      const fps = frameCountRef.current * 1000 / (now - lastTimeRef.current);
      const frameTime = (now - lastTimeRef.current) / frameCountRef.current;

      useStore.getState().updateMetrics({
        fps,
        frameTime,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        gpuMemory: estimateGPUMemory(gl),
      });

      // Auto-quality adjustment (hysteresis)
      const avgFrameTime = 1000 / fps;
      (window as any).__AVG_FRAME_TIME__ = avgFrameTime;

      const newQuality = getQualityLevel(gl);
      if (newQuality.postProcessing !== qualityRef.current?.postProcessing ||
          newQuality.dpr !== qualityRef.current?.dpr) {
        qualityRef.current = newQuality;
        // Re-setup renderer with new quality
        gl.setPixelRatio(newQuality.dpr);
        gl.shadowMap.enabled = newQuality.shadowMap;
        // Note: full post-processing rebuild would need composer rebuild
        console.log('[HYPERGL] Quality adjusted:', newQuality);
      }

      frameCountRef.current = 0;
      lastTimeRef.current = now;
      gl.info.reset();
    }

    // Actualizar experience si tiene update loop
    if (experienceRef.current && 'update' in experienceRef.current) {
      (experienceRef.current as any).update(delta, state.clock.getElapsedTime());
    }

    // Render con composer si existe
    if (composerRef.current) {
      composerRef.current.render(delta);
    }
  });

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      gl.setSize(window.innerWidth, window.innerHeight);
      gl.setPixelRatio(qualityRef.current?.dpr || Math.min(window.devicePixelRatio, 1.5));
      (r3fCamera as THREE.PerspectiveCamera).aspect = window.innerWidth / window.innerHeight;
      (r3fCamera as THREE.PerspectiveCamera).updateProjectionMatrix();
      composerRef.current?.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [gl, r3fCamera]);

  return {
    scene: r3fScene,
    camera: r3fCamera,
    gl,
    experienceGroup: experienceRef.current,
    size,
    viewport,
  };
}

// ── Helpers ────────────────────────────────────────────────────────────

function optimizeMaterial(material: THREE.Material, defaults?: Record<string, any>) {
  if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
    material.flatShading = false;
    material.needsUpdate = true;
    // Apply HYPERGL defaults
    if (defaults) {
      Object.entries(defaults).forEach(([key, value]) => {
        if (key in material && key !== 'needsUpdate') {
          (material as any)[key] = value instanceof THREE.Color ? value.clone() : value;
        }
      });
    }
  }
  // Forzar side: FrontSide salvo que sea transparente
  if (material.transparent === false && material.side !== THREE.FrontSide) {
    material.side = THREE.FrontSide;
    material.needsUpdate = true;
  }
}

function disposeThreeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach(m => m.dispose());
      } else {
        child.material?.dispose();
      }
    }
  });
}

function estimateGPUMemory(renderer: THREE.WebGLRenderer | WebGPURenderer): number {
  const info = renderer.info;
  let mem = 0;
  // Geometrías: ~bytes por atributo
  info.memory.geometries * 10000; // rough
  // Texturas
  info.memory.textures * 4 * 1024 * 1024; // rough 4MB per texture avg
  return mem;
}

// ── Hook para shaders custom ────────────────────────────────────────

export function useShader(experience: ExperienceKey) {
  const config = EXPERIENCE_CONFIGS[experience];
  const vertexRef = useRef<string>('');
  const fragmentRef = useRef<string>('');

  useEffect(() => {
    const loadShaders = async () => {
      try {
        const [vert, frag] = await Promise.all([
          fetch(config.shaderPaths.vertex).then(r => r.text()),
          fetch(config.shaderPaths.fragment).then(r => r.text()),
        ]);
        vertexRef.current = vert;
        fragmentRef.current = frag;
      } catch (error) {
        console.error(`Failed to load shaders for ${experience}:`, error);
      }
    };
    loadShaders();
  }, [experience, config.shaderPaths]);

  return {
    vertex: vertexRef.current,
    fragment: fragmentRef.current,
  };
}

// ── HYPERGL: Compute shader hook para WebGPU (Omega) ──────────────────

export function useComputeShader(experience: ExperienceKey) {
  const config = EXPERIENCE_CONFIGS[experience];
  const computeRef = useRef<string>('');

  useEffect(() => {
    const computePath = config.shaderPaths.compute;
    if (!computePath) return;

    const loadCompute = async () => {
      try {
        const compute = await fetch(computePath).then(r => r.text());
        computeRef.current = compute;
      } catch (error) {
        console.error(`Failed to load compute shader for ${experience}:`, error);
      }
    };
    loadCompute();
  }, [experience, config.shaderPaths.compute]);

  return {
    compute: computeRef.current,
  };
}