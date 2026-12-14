---
name: belentani-ai-world-builder
description: >-
  Build intelligent, self-evolving virtual worlds with LLM-driven generation, multi-agent simulation, procedural content generation and offline-first WebGPU/WASM architecture. Use when creating generative worlds, agent societies, or procedural experiences for the BELENTANI ecosystem.
triggers: ["creating generative worlds, agent societies, or procedural experiences for the BELENTANI ecosystem"]
category: belentani-frontend
tools: ["read", "write", "edit", "bash"]
requires: []
provides: ["belentani-ai-world-builder"]
version: 1.0
---

# Belentani Ai World Builder

## CONTRACT
Build generative virtual worlds where an LLM or rule-engine drives content, multiple agents simulate societies, and the runtime runs offline-first on WebGPU/WASM. - World state: ECS (entities, components, systems) — serialize to IndexedDB for offline persistence.

## TRIGGERS
- creating generative worlds, agent societies, or procedural experiences for the BELENTANI ecosystem

## PROCEDURE
# BELENTANI AI World Builder
## CONTRACT
Build generative virtual worlds where an LLM or rule-engine drives content, multiple agents simulate societies, and the runtime runs offline-first on WebGPU/WASM.
## ARCHITECTURE
- World state: ECS (entities, components, systems) — serialize to IndexedDB for offline persistence.
- Procedural generation: seeded PRNG; deterministic terrain/biome/prop generation; chunk streaming.
- Agents: behavior trees + utility AI; optional LLM planner bridge for high-level goals (queued, rate-limited).
- Simulation tick: fixed timestep; decouple render from update; interest management for large worlds.
- Runtime: WebGPU render (WebGL2 fallback); WASM for hot simulation kernels when available.
## PROCEDURE
1. Define world schema (components), seed, and tick rate.
2. Implement deterministic generation systems (terrain, biome, props, spawns).
3. Implement agent systems (perception, utility scoring, behavior selection, action).
4. Add LLM bridge only for emergent high-level narrative; keep it async and cached.
5. Persist world + agent memory to IndexedDB; support resume.
6. Profile tick + render; budget update <8ms.
## RULES
- Determinism: same seed => same world (no unseeded Math.random in generation).
- Offline-first: full function without network; LLM enhances, never required for core loop.

## REFERENCES
- (inline)

## TROUBLESHOOTING
- - Simulation tick: fixed timestep; decouple render from update; interest management for large worlds.
