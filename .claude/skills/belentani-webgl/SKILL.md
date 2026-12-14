---
name: belentani-webgl
description: >-
  Unified BELENTANI WebGL/3D skill: aesthetic (glassmorphism, neon, chromatic aberration, interactive galaxies, GLSL shaders with Three.js, postprocessing, drei, GSAP, LYGIA, tsparticles) + audio-reactive visual symphonies (GPU particles, Web Audio API analyser, GPGPU ping-pong FBOs). Adaptive quality for Intel UHD 620. Modes: aesthetic, audio-reactive, hybrid.
triggers: ["BELENTANI WEBGL", "WebGL galaxia cristal líquido BELENTANI", "shader glassmorphism neón BELENTANI", "escena Three.js cinematográfica UHD 620", "audio-reactivo WebGL Three.js BELENTANI", "visual symphony audio GPU particles"]
category: belentani-frontend
tools: ["read", "write", "edit", "bash"]
requires: []
provides: ["belentani-webgl"]
version: 2.0
---

# belentani-webgl

Unified WebGL/3D skill for the BELENTANI ecosystem. Two modes share the same tech stack, GPU targeting, and tier logic:

- **aesthetic** — glassmorphism óptico, neón, aberración cromática, galaxias interactivas, shaders GLSL, cristal líquido, metal iridiscente, partículas cósmicas
- **audio-reactive** — orquestación audio-reactiva, GPGPU particles, Web Audio API analyser, bloom/DOD post-processing, generative geometry
- **hybrid** — both combined (e.g., audio-reactive glassmorphism galaxy)

Tech stack: Three.js, Postprocessing, Drei (React), GSAP, LYGIA (GLSL), tsparticles. Target: Intel UHD 620 (adaptive tiers).

---

## Repositorios verificados (GitHub API, 2026-12-10)

Clonados en `C:\Users\USER\Documents\PROYECTOS\belentani-hypergl/` (shared):

| Repo | Especialidad | pushed_at | Local HEAD | Licencia API |
|------|--------------|-----------|------------|--------------|
| mrdoob/three.js | Motor WebGL, partículas, galaxias, shaders | 2026-12-10 | ab9d9c0 | MIT |
| pmndrs/postprocessing | Bloom, aberración cromática, profundidad, cine | 2026-11-22 | a1f1035 | Zlib |
| pmndrs/drei | Cristal refractivo, holográfico, entorno R3F | 2026-12-08 | cde4f6ae | MIT |
| patriciogonzalezvivo/lygia | Shaders modulares: ruido, luz, color, distorsión | 2026-10-24 | aa7580be | NOASSERTION |
| greensock/GSAP | Animaciones cinematográficas (3.15.1, 100 % free) | 2026-11-04 | 5e6c35f | — |
| tsparticles/tsparticles | Partículas interactivas (engine 4.6.0) | 2026-12-10 | 814efd3 | MIT |
| akella/webgl-mouseover-effects | Distorsión líquida mouseover — SOLO referencia | 2023-05-18 | 00606ac | MIT |

Codrops (`codrops`) es organización editorial (PageTransitions, HoverEffectIdeas, RainEffect), no dependencia ni clon.

---

## Instalación conjunta

```powershell
# Vanilla / Three.js base
npm install three@0.187.0 postprocessing@6.39.6 gsap@3.15.1
npm install @tsparticles/engine@4.6.0 @tsparticles/slim@4.6.0

# React / Next.js (R3F)
npm install three@0.187.0 @react-three/fiber @react-three/drei@10.7.9 @react-three/postprocessing gsap@3.15.1
npm install @tsparticles/engine@4.6.0 @tsparticles/slim@4.6.0 @tsparticles/react@3.0.0
```

Versiones npm verificadas 2026-12-10. LYGIA se consume copiando módulos GLSLURL del clon local, no vía npm.

---

## Reglas obligatorias — Estética BELENTANI (modo aesthetic / hybrid)

1. **Glassmorphism óptico con refracción real** — blur de fondo, bordes finos, refracción simulada con shader; fallback de color sólido si no hay `backdrop-filter`.
2. **Aberración cromática RGB** — desplazamiento de canales en bordes/movimiento, intensidad controlable por uniforme; desactivada en tier bajo.
3. **Cristal líquido interactivo** — distorsión fluida con puntero (técnica akella reimplementada, no dependencia).
4. **Metal iridiscente** — `iridescence`/`thickness` según ángulo (MeshPhysicalMaterial de three.js / drei).
5. **Partículas cósmicas** — galaxia Points de three.js y/o tsparticles según presupuesto del tier.
6. **Neón volumétrico** — emisivo + bloom (postprocessing), nunca bloom a pantalla completa en tier bajo.
7. **Shaders GLSL personalizados** — base LYGIA; errores de compilación de shader se muestran, nunca se tragan.
8. **Transiciones cinematográficas GSAP** — cámara, morphing y entradas/salidas con easing propio.
9. **Optimización adaptativa UHD 620** — ver tiers abajo; nada de DPR 2 en integrada.
10. **Prohibido el aspecto SaaS genérico** — sin botón primario azul, tarjetas gris claro ni kits genéricos; identidad propia por escena.

---

## Reglas obligatorias — Audio-Reactivo (modo audio-reactive / hybrid)

1. **Single render loop** — un solo `requestAnimationFrame`; pausa en `visibilitychange`.
2. **Web Audio API** — AudioContext → AnalyserNode (fftSize 2048); expone bass/mid/treble + beat via uniforms.
3. **GPGPU particles** — ping-pong FBOs, positions in float textures, updated in fragment shader.
4. **Post-processing chain** — EffectComposer: bloom, chromatic aberration, film grain, vignette (ordered).
5. **Adaptive quality** — measure frame time; drop DPR / particle count / post FX if >16.7ms sustained.
6. **Shader compile errors surfaced** — never swallowed.
7. **Dispose on scene swap** — geometries, textures, materials freed to prevent GPU leaks.
8. **prefers-reduced-motion: reduce** → static fallback or minimal motion.

---

## Tiers adaptativos (Intel UHD 620) — COMPARTIDOS

Detección: string del renderer vía `WEBGL_debug_renderer_info`. Si contiene `Intel`/`UHD`/`Iris` o no hay WebGL2, arrancar en `media`.

| Tier | DPR | Partículas | Postprocessing | multisampling | Audio (fft/uniforms) |
|------|-----|------------|----------------|---------------|---------------------|
| baja | 1 | ≤1500 | off (render directo) | 0 | bass only, 512 fft |
| media | min(dpr,1.25) | ≤4000 | bloom 1/2 res + cromatismo sutil | 0 | bass+mid, 1024 fft |
| alta | min(dpr,2) solo GPU discreta; integrada min(dpr,1.5) | ≤8000 | cadena completa | 4 | bass+mid+treble+beat, 2048 fft |

- Downgrade si frame time promedio (ventana 500 ms) > 22 ms; upgrade solo tras 3 s bajo 12 ms y máx hasta `alta`. Histéresis obligatoria.
- Un solo `requestAnimationFrame`; pausa en `visibilitychange`; tamaño por `ResizeObserver`.
- `prefers-reduced-motion: reduce` → escena estática o movimiento mínimo, sin distorsión líquida.
- Liberar geometrías, texturas y materiales al desmontar/cambiar escena.

---

## Perfil vocal BELENTANI (si hay audio)

Cálido/ahumado, aireado, andrógino sutil, close-mic, onsets suaves, fry ocasional, falsete delicado. Rechazado: belting agresivo, nasilidad artificial, vibrato excesivo, autotune/pitch-correction robótica. sample_rate 40000 Hz, pitch_guidance true, index_rate 0.65, protect_voiceless_consonants true, target_lufs -14, autotune false.

---

## Flujo de trabajo

1. Definir escena e identidad visual propia; elegir **mode**: `aesthetic` | `audio-reactive` | `hybrid`.
2. Elegir librerías según mode:
   - aesthetic: three.js + postprocessing + GSAP; drei solo en React; LYGIA para GLSL; tsparticles si tier lo permite
   - audio-reactive: three.js + postprocessing + GSAP + Web Audio API; GPGPU particles (ping-pong FBOs)
   - hybrid: combinación de ambas
3. Detectar GPU, fijar tier inicial y aplicar tabla de tiers.
4. Verificar en UHD 620: FPS estable, LCP ≤ 2500 ms, INP ≤ 200 ms, CLS ≤ 0.1, consola sin errores.

---

## Verificación

- `npm run build` exit 0 y `node --check` en cada JS tocado.
- HTTP 200 de la página y de cada asset referenciado; ruta profunda si es SPA.
- Probar tier baja y media en UHD 620 con bloom/cromatismo: sin caídas sostenidas.
- Interacción de puntero (cristal líquido) y transiciones GSAP funcionan con teclado y con `prefers-reduced-motion`.
- Modo audio-reactive: AnalyserNode entrega uniforms, GPGPU particles actualizan sin leaks, post-processing chain ordenada.