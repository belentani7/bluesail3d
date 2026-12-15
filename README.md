# bluesail3d

> **BlueSails Fleet OS:** [https://bluesails-phone.vercel.app](https://bluesails-phone.vercel.app) — menú de todas las webs de la flota · **Web:** https://bluesail3d.vercel.app · **Repositorio:** belentani7/bluesail3d · © 2026 Todos los derechos reservados (UNLICENSED, sin licencia libre)


Proyecto BELENTANI: bluesail3d

> **Ecosistema**: BELENTANI / NOIACORE / PVC-U
> **Tipo**: webgl-experience
> **Stack**: TypeScript + React + Three.js r187 + WebGPU/WebGL2 + Python + MCP

---

## 🚀 Inicio Rápido

### Prerrequisitos
- **Node.js** ≥ 20.0.0
- **pnpm** ≥ 8.0.0
- **Python** ≥ 3.12 (con `uv`)
- **Git** ≥ 2.40

### Instalación

```bash
# Clonar
git clone https://github.com/belentani/bluesail3d.git
cd bluesail3d

# Dependencias Node
pnpm install

# Dependencias Python (si aplica)
uv sync

# Verificar hooks
pre-commit install
```

### Desarrollo

```bash
# Servidor de desarrollo
pnpm dev

# Type checking
pnpm typecheck

# Linting
pnpm lint

# Tests
pnpm test

# Build producción
pnpm build
```

---

## 📁 Estructura del Proyecto

```
bluesail3d/
├── public/                 # Assets estáticos (offline-first)
│   ├── assets/
│   │   ├── geometry/       # .glb (Meshopt/Draco)
│   │   ├── textures/       # .ktx2 (BasisU)
│   │   ├── shaders/        # .glsl/.wgsl
│   │   ├── audio/          # .opus/.flac
│   │   └── fonts/          # .woff2
│   ├── vendor/             # Three.js r187 + WASM decoders
│   └── index.html
├── src/
│   ├── main.tsx            # Entry point
│   ├── App.tsx             # Root component
│   ├── components/         # React components
│   ├── hooks/              # Custom hooks (WebGL, Audio, MCP, Assets)
│   ├── store/              # Zustand store global
│   ├── webgl/              # Three.js core + experiencias
│   ├── audio/              # Web Audio API + AudioWorklet
│   ├── mcp/                # MCP Client + tools
│   └── types/              # TypeScript types
├── vendor/                 # Dependencias vendorizadas
├── tests/                  # Unit, integration, e2e, visual
└── docs/                   # ADR, arquitectura, deployment
```

---

## 🎯 Stack Tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| **Frontend** | React + TypeScript | 18.x + 5.3+ |
| **Build** | Vite | 5.x |
| **3D** | Three.js | 0.187.0 |
| **Renderer** | WebGPU → WebGL2 fallback | - |
| **Shaders** | WGSL / GLSL ES 3.00 | - |
| **Animación** | GSAP | 3.12+ |
| **Estado** | Zustand | 4.5+ |
| **Audio** | Web Audio API + AudioWorklet | - |
| **Backend** | Python + FastAPI | 3.12+ / 0.109+ |
| **MCP** | MCP Python SDK | 2.3.0 |
| **Datos** | DuckDB + LanceDB + Parquet | 1.0+ / 0.8+ |
| **Compresión** | Meshopt / Draco / BasisU | - |

---

## 🎨 Experiencias WebGL

Este proyecto incluye experiencias inmersivas:

| Experiencia | Descripción | Tecla |
|-------------|-------------|-------|
| `genesis` | Capítulo Génesis | `1` / `←` `→` |
| `traicion` | Capítulo Traición | `2` |
| `omega` | Capítulo Omega | `3` |

Navegación: **Flechas ←/→** o **Alt+1/2/3**

---

## 🔧 MCP Servers

Servidores MCP disponibles:

```bash
# Filesystem
uvx mcp-server-filesystem --root ./data

# Database (DuckDB/LanceDB)
uv run python -m mcp_server_database

# Audio processing
uv run python -m mcp_server_audio

# WebGL export
uv run python -m mcp_server_webgl
```

Configuración en `.agentrc` o `claude_desktop_config.json`.

---

## 📊 Performance Budgets

| Métrica | Target |
|---------|--------|
| LCP | ≤ 2500 ms |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Bundle JS inicial | ≤ 400 KB (gz) |
| Draw calls WebGL | < 100 |
| Triángulos/frame | < 150,000 |
| VRAM texturas | < 256 MB |
| FPS objetivo | 60 |

---

## 🧪 Testing

```bash
# Unit + Integration
pnpm test

# E2E (Playwright)
pnpm test:e2e

# Visual regression
pnpm test:visual

# Coverage
pnpm test:coverage
```

---

## 🚀 Despliegue

### Frontend (Vercel/Cloudflare Pages)
```bash
pnpm build
# Deploy dist/ a Vercel/Cloudflare
```

### Backend (Railway/Fly.io/Docker)
```bash
docker build -t bluesail3d .
docker run -p 8000:8000 bluesail3d
```

### MCP (Local/Remoto)
```bash
# Local (stdio)
uv run python -m bluesail3d.server

# Remoto (Streamable HTTP)
uv run python -m bluesail3d.server --transport streamable-http --port 8000
```

---

## 📋 Estándares de Calidad

- ✅ **gitleaks**: 0 secretos
- ✅ **ruff**: 0 errors/warnings
- ✅ **pyright**: 0 errors (strict mode)
- ✅ **TypeScript**: 0 errors (strict mode)
- ✅ **ESLint**: 0 warnings
- ✅ **Prettier**: formatted
- ✅ **Tests**: ≥ 80% coverage
- ✅ **Commits**: Conventional Commits

---

## 📝 Licencia

MIT — Ver [LICENSE](LICENSE)

© 2024-2026 Pedro Marcos Santos Belentani — BELENTANI/NOIACORE/PVC-U

## Rights

All rights reserved. See [LICENSE](LICENSE). Third-party licenses and prior grants remain unaffected.


## 🌌 Módulo Integrado BELENTANI MAX+ (Tutor IA, Voz Humana y Terminal Win)
- **Tutor IA Adaptativo**: Asistencia pedagógica y técnica integrada.
- **Voz Humana de Artista**: Síntesis de voz con perfil Belentani (andrógino sutil, close-mic, -14 LUFS).
- **Terminal Windows 11 Simulada**: Interfaz de comandos interactiva integrada.
