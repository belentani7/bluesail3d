# DEV_STATUS — bluesail3d

Actualizado: 2026-12-13

## Alcance de esta pasada

Reparar la coherencia entre imágenes y descripciones del proyecto `bluesail3d` (catamarán compartido de Lloret de Mar) y entregar una vista móvil autocontenida en un solo `HTML + CSS + JS` con marco de teléfono, además de un despliegue verificable.

## Defecto reproducido

- `src/App.tsx` usaba en la galería tres fotos: `bluesail-catamaran.jpg`, `costa-brava-cove.jpg` y `catamaran-tour.jpg`.
- `costa-brava-cove.jpg` y `catamaran-tour.jpg` muestran el catamarán de **otro operador** (marca "SeaSun" legible en el casco), no el barco de Blue Sail.
- `bluesail-catamaran.jpg` es en realidad un **velero de un solo casco** con librería "Bluesail Costa Brava"; los textos lo presentaban como "catamarán de 23 m".
- `cala-sailing.jpg` (lancha motora de terceros) estaba en `public/images` sin uso.
- `public/sw.js` y `app.config.ts` seguían apuntando a las fotos retiradas.

## Hecho

1. Galería de `src/App.tsx` sustituida por material propio y derechos seguros:
   - `/images/bluesail-velero.jpg` (foto real del velero, copia de la foto propia).
   - `/images/cala-ilustracion.svg` (ilustración editorial).
   - `/images/atardecer-ilustracion.svg` (ilustración editorial).
2. Alt y pies honestos en los 4 idiomas (`es`, `en`, `ca`, `fr`): la foto se describe como **velero**; las otras dos se etiquetan como **ilustración**. Se añadió `boatPhotoAlt` para la foto del bloque "El barco".
3. Fotos de terceros preservadas fuera de `public/` en `_third_party_unused/`: `costa-brava-cove.jpg`, `catamaran-tour.jpg`, `cala-sailing.jpg`. No se borró ningún original.
4. `src/components/HeroScene.tsx`: fallback WebGL apunta a `/images/bluesail-velero.jpg` con alt "Blue Sail Costa Brava".
5. `public/sw.js`: precache actualizado a los tres recursos vigentes. `app.config.ts`: `logoUrl` actualizado.
6. Nuevo `phone/index.html` (un solo archivo, 194 854 bytes): marco de teléfono 390×844, dynamic island, barra de estado con reloj, i18n ES/EN/CA/FR, timeline que recalcula horas según salida, selector de salidas (10:45 / 15:00 / 19:00), stepper de pasajeros con total (48 €/persona, 1–20), galería con foto real + 2 ilustraciones SVG inline, tab bar inferior, `prefers-reduced-motion`, foco visible y `aria` en controles.
7. La foto del teléfono va embebida como data URI JPEG de 960 px (sin peticiones externas de imagen); solo las fuentes se cargan de Google Fonts.

## Verificado

| Comprobación | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm check` (`tsc -b`) | exit 0 |
| Build Vite | `pnpm build` | exit 0, `dist/` con `bluesail-velero.jpg` + 2 SVG |
| Referencias huérfanas | `rg "costa-brava-cove|catamaran-tour|cala-sailing|bluesail-catamaran"` (sin `dist/`, `node_modules/`, `_third_party_unused/`) | 0 resultados |
| Consola navegador (390×844 y 1440×900) | Playwright Chromium | 0 `pageerror`, 0 `console.error` |
| i18n | Playwright: clic ES/EN/CA/FR | `lang` cambia, H1 y tab bar traducidos, alt de foto traducido |
| Galería | Playwright: 3 puntos | `01/03`, `02/03`, `03/03` con pies correctos |
| Reserva | Playwright | +2 pasajeros → 192 €; − hasta 1 → 48 € y botón deshabilitado |
| Sin desbordamiento horizontal | Playwright 390 px | `body.scrollWidth = 390`, `innerWidth = 390` |
| Escalado del marco | Playwright 1440×900 / 1024×768 | 373×807 y 313×678, centrado |
| Foto embebida | Playwright | `naturalWidth = 960`, `naturalHeight = 600`, alt correcto |

Capturas de evidencia en `qa/2026-12-13/`:

- `phone-390-top.png`, `phone-390-booking.png`
- `phone-gallery-photo.png`, `phone-gallery-cala.png`, `phone-gallery-atardecer.png`
- `phone-1440-frame.png`

## Despliegue

- Preview en el proyecto Vercel existente `bluesail-costa-brava` (`prj_Qr2Q3AfiS2M7pdm9SVDO6eAz41EO`), sin tocar producción:
  `https://bluesail-costa-brava-ewtfi6ufb-belentani7pedro-6758s-projects.vercel.app`
- Estado del deployment: `READY`; verificación con bypass de protección: HTTP 200, 616 986 B, título `Blue Sail Costa Brava · Vista móvil`.
- Producción intacta: `https://bluesail-costa-brava.vercel.app/` sigue devolviendo el sitio real (`Bluesail Costa Brava – Catamarán y charters`, 40 559 B).
- El proyecto tiene *Vercel Authentication* en todos los deployments: la URL de preview solo carga con sesión iniciada en Vercel. No se creó ningún proyecto ni dominio nuevo.

## Pendiente

- Revisar la vista React (`pnpm dev`) con el navegador del usuario; las capturas de esta pasada corresponden al archivo `phone/index.html`.
- Auditoría a11y automática (axe/pa11y) sobre `phone/index.html`: no se ejecutó esta pasada; la revisión fue manual + Playwright (foco, `aria`, contraste de tokens).
- Publicar la reparación del proyecto React en producción: no solicitado en esta pasada y no se sustituyó el sitio real.
- El pie de la galería React usa una etiqueta de marca común ("Blue Sail · Costa Brava") para foto e ilustraciones; el texto descriptivo sí distingue cada tipo.

## Riesgo

- `vercel curl` creó automáticamente un *Protection Bypass for Automation* en `bluesail-costa-brava` para poder verificar el preview con protección activa. El valor no se ha leído ni impreso. Conviene revocarlo en Vercel → Deployment Protection cuando ya no se necesite.
- `_third_party_unused/` conserva material de terceros: no debe volver a `public/` ni desplegarse.
- `bluesail3d` no es repositorio git: los cambios están solo en el árbol de trabajo.
