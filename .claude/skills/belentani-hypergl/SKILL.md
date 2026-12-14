---
name: belentani-hypergl
description: Estetica BELENTANI HYPERGL para WebGL/glassmorphism/neon/shaders en hardware limitado (Intel UHD 620), con ahorro de API/GPU, Java eficiente y flujo Superpowers+Impeccable. Usar en proyectos visuales/interactivos del usuario.
---

# BELENTANI HYPERGL

Skill de calidad visual para agentes. Combina Impeccable (criterio) + WebGL real + ahorro extremo. No homogeneizar marcas entre proyectos: cada proyecto conserva su identidad.

## Stack verificado en npm (2026-12-14)

| Paquete | Version verificada |
|---|---|
| three | 0.187.0 |
| gsap | 3.15.1 |
| postprocessing | 6.39.6 |
| @react-three/fiber | 9.8.2 |
| @react-three/drei | 10.7.9 |
| @react-three/postprocessing | 3.2.2 |
| @tsparticles/engine | 4.6.0 |

Instalacion vanilla: `npm install three postprocessing gsap`
React/Next: `npm install three @react-three/fiber @react-three/drei @react-three/postprocessing gsap`

Refs de diseño/codigo: pmndrs/postprocessing (bloom, aberracion cromatica, DOF), pmndrs/drei (materiales refractivos/holograficos), mrdoob/three.js, patriciogonzalezvivo/lygia (shaders modulares: ruido, luz, color, distorsion), Codrops (experimentos editoriales), akella/webgl-mouseover-effects (distorsion liquida), greensock/GSAP, tsparticles/tsparticles.

## Reglas visuales obligatorias

- Glassmorphism optico con refraccion real (MeshPhysicalMaterial transmission/Iridescence o shaders LYGIA), metal iridiscente, cristal liquido interactivo, neon volumetrico, particulas cosmicas (InstancedMesh o shader points, nunca miles de meshes sueltos).
- Prohibido: interfaces genericas tipo SaaS, fondos planos sin tratamiento, material estandar sin luz/fake-light cuidada, gradientes de stock.
- Tipografia y tokens propios por proyecto (CSS custom properties), focus visible accesible, responsive real (movil primero en tactil/raton).
- Movimiento cinematografico con GSAP (core + ScrollTrigger solo si aporta), curvas con intencion, 60fps sostenidos en UHD 620.

## Rendimiento en Intel UHD 620 (sin GPU dedicada)

- DPR adaptativo: `dpr = Math.min(window.devicePixelRatio || 1, 1.5)` y bajar a 1 si `hardwareConcurrency <= 4` o el frame time medio supera 24ms (autoescalar con histéresis).
- Postprocessing por niveles: bloom/aberracion/DOF solo en nivel alto; nivel bajo = sin post, targeta de color en shader simple. Medir con `renderer.info` y degradar, no asumir.
- Reusar BufferGeometry/Material; `InstancedMesh` para particulas; evitar allocations por frame en el loop (objetos temp reutilizables).
- JS/librerias pesadas solo si el proyecto las necesita; preferir shaders GLSL propios cortos antes que dependencias grandes. Lazy-load rutas WebGL.

## Java (JDK 21 + Maven presentes en esta maquina)

- Records + pattern matching + streams solo donde reduzcan asignacion; evitar objetos temporales en bucles calientes; pools/caches locales documentados.
- Maven (mvn 3.10.2 verificado). Gradle NO instalado: usar wrapper del proyecto (`gradlew`) o instalar solo si el proyecto lo exige.
- Tipado estricto, errores explicitos, sin supresion silenciosa.

## Ahorro de API (modelos, verificado 2026-12-14)

- Defecto barato en DSH web/headless: `google/gemini-flash-lite-latest` (free tier, verificado OK en headless).
- DeepSeek directo: clave valida pero saldo 402 hasta recargar en platform.deepseek.com; tras recargar, defecto premium = `deepseek-flash` (y `deepseek-v4-pro` solo para tareas complejas).
- Groq NO como defecto de agente: TPM free 8000 < prompt del agente (~11966 tokens) -> 413. Valido para tareas cortas.
- OpenRouter: limite total de la clave del entorno = $1 USD (usage ~0.018); modelos `:free` dan 429 frecuente. Usar con cuentagotas.
- Caps de salida: pedir `maxTokens` acotado por tarea; no abrir sesiones de 1M de contexto por defecto.

## Flujo Superpowers + verificacion (obligatorio)

1. Reproducir/medir antes de tocar (error exacto, exit code, salida real).
2. TDD cuando haya logica: test rojo -> cambio minimo -> verde.
3. Verificacion antes de cerrar: build/typecheck/lint/tests + smoke en navegador si hay UI (consola sin errores, rutas criticas).
4. Cierre: HECHO / VERIFICADO / PENDIENTE / RIESGO con comando + salida real. Nunca reportar como pasado lo no ejecutado.
5. Sin placeholders ni TODOs; archivo completo de inicio a fin; preservar cambios ajenos del usuario.

## Seguridad

- Claves solo en variables de entorno de usuario (PowerShell `[Environment]::SetEnvironmentVariable(nombre, valor, 'User')`); nunca en codigo, frontend, logs ni repo. Citar claves solo como nombre + ultimos 4.
- Cambios restringidos: `pwsh-sandbox` ya viene en DSH para win32; no existen paquetes npm `dsh-win32` ni `powershell-fix` (404 verificado).
