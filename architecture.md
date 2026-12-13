# Arquitectura y dirección de diseño

## Producto y límites

Experiencia de descubrimiento/reserva de Blue Sail Costa Brava en Lloret de Mar. El frontend es React 19 + TypeScript, React Three Fiber/drei y Three.js/WebGL. El backend es Java 21 `HttpServer`, con datos informativos estáticos en JSON; Vite sirve el frontend y proxifica `/api` durante el desarrollo. Python solo se usa en el script de pruebas de integración. La reserva final se delega al enlace oficial de FareHarbor: esta aplicación no consulta disponibilidad, almacena reservas ni procesa pagos.

## Dirección visual

**Editorial mediterráneo cinematográfico**: una escena marina inmersiva acompaña contenido editorial de alto contraste, inspirado en luz, calas y materiales náuticos.

- **Principios**: realismo interpretativo sin fingir exactitud técnica; rapidez y control de calidad en móviles; condiciones comerciales transparentes; controles accesibles.
- **Color**: azul profundo para el mar y la estructura, marfil para lectura, turquesa para navegación y coral para acciones; los estados no dependen solo del color.
- **Composición**: hero WebGL a pantalla amplia, controles discretos y secciones editoriales; en móvil se conserva una altura controlada para escena y controles.
- **Motivos**: curvas batimétricas, cartelas náuticas y superficies translúcidas.
- **Interacción/animación**: modelo paramétrico de catamarán de doble casco con cubierta, velas, barandillas, asientos, cabos y toldo; agua animada por shader, estela, partículas y costa construida como malla irregular de acantilado/terreno continuo. Órbita y encuadres (360°, cubierta y aérea); modo de navegación/fondeo/fiesta; la salida cambia la luz. Calidad automática y controles manuales; menor densidad/DPR y fallback por pérdida o falta de WebGL. `prefers-reduced-motion` reduce la animación. No se usa WebGPU.
- **Tipografía**: DM Sans para interfaz y lectura, Cormorant Garamond para titulares; jerarquía editorial y contraste reforzado.
- **Marca/voz**: Blue Sail, exploradora, luminosa y hospitalaria. Mensajes concretos, con precio publicado, horarios de sábado y condiciones de reserva visibles; no se promete disponibilidad.

## Estructura principal

- `src/App.tsx`: localización (es/en/ca/fr), horarios, hitos aproximados, modo/cámara/calidad, hotspot accesible, ruta orientativa, galería y CTA FareHarbor.
- `index.html`: contenido informativo disponible sin JavaScript y metadatos en español; no declara canonical ni URLs sociales absolutas porque el dominio de esta aplicación no está configurado.
- `public/manifest.webmanifest`, `public/icons/` y `public/sw.js`: PWA de propiedad de la aplicación, shell offline y precarga del inventario de build; ninguna respuesta `/api` se guarda.
- `src/main.tsx`: registro del service worker únicamente en builds de producción. `vite.config.ts` publica `assets-manifest.json` para precargar también chunks diferidos.
- `src/components/HeroScene.tsx`: composición de escena, evaluación heurística de calidad y fallback WebGL.
- `src/components/CatamaranScene.tsx`: escena React Three Fiber, agua/shaders, barco paramétrico, costa irregular, hotspots mesh y cámara orbital.
- `src/index.css`, `src/visual-system.css` y `src/visual-polish.css`: base responsive, tokens, estados accesibles y retoques visuales con encuadre adaptativo para escritorio estrecho.
- `backend/src/main/java/com/bluesail/api/Main.java`: API Java (`/api/health`, `/api/tour`, `/api/route`), solo lectura, respuestas HTTP y caché explícitas.
- `scripts/test_api.py`: contrato de API mediante compilación/ejecución del proceso Java real.
- `scripts/test_pwa.py`: contrato local de manifest, iconos, SEO inicial y exclusión de caché API (`pnpm test:pwa`).
- `public/manus-routes.json`: manifiesto de rutas frontend.
- `docs/sources.md`: fuente comercial y referencias técnicas consultadas.

## Datos y ejecución

El precio, los horarios, el equipo del barco y la secuencia de cuatro horas se basan en información publicada por Blue Sail. Los hitos del timeline y las fases genéricas del mapa son orientativos; el itinerario real no se garantiza. Vite puede ejecutar el frontend y la API Java en paralelo en los puertos del proyecto; `/api` usa proxy en desarrollo. `pnpm check`, `pnpm build`, `pnpm test:api` y `pnpm test:pwa` son controles reproducibles. La construcción puede emitir el aviso de tamaño del chunk de Three.js; no es fallo del build.

No hay base de datos, autenticación, servicios Gemini/Google Cloud, clima, meteorología ni reserva propia. La precarga offline se implementa pero no se declara validada fuera de línea hasta comprobarla en el origen HTTPS publicado. No hay dominio público configurado, así que canonical, `og:url`, `og:image` absoluto y sitemap propio quedan pendientes de ese dato. Este trabajo no publica el sitio; publicación y checkpoint siguen siendo acciones separadas.
