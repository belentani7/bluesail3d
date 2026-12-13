# Requisitos del producto

## Objetivo

Experiencia turística de Blue Sail Costa Brava para el catamarán compartido de Lloret de Mar. Se mantiene la arquitectura acordada: React + TypeScript + Three.js/WebGL en el frontend y Java 21 para los datos informativos; Python se limita a scripts auxiliares y pruebas de integración.

## Información publicada por Blue Sail

La oferta revisada publica una salida compartida de cuatro horas los sábados, con salidas anunciadas a las 10:45, 15:00 y 19:00 (Sunset party). Precio indicado: 48 € por persona; eslora: 23 m; manga: 8 m; capacidad publicada: hasta 123 personas. El punto de embarque es la playa de Lloret de Mar, frente al Ayuntamiento; se recomienda presentarse al menos 15 minutos antes. La estructura aproximada es una hora de navegación de ida, dos horas de parada para baño/actividades y una hora de regreso. Véase [docs/sources.md](docs/sources.md) para la fuente y matices.

La fuente enumera patrón, combustible, material de esnórquel, limpieza, seguro, amarre, animador/DJ, refrescos, fruta, cerveza y barbacoa. La experiencia a bordo descrita también incluye solárium, música, asientos, toldo, escaleras y colchonetas. Las condiciones de servicio, cancelación y seguridad se consultan en la página oficial.

## Funciones del sitio

- Escena WebGL/Three.js visible, animada e interactiva, con catamarán de dos cascos, movimiento del mar, costa, controles de cámara y hotspots. La geometría es una ilustración 3D de producto, no un modelo de ingeniería.
- Modo de navegación, fondeo y fiesta; selector de encuadre y calidad (automática, detalle o ahorro); la salida elegida modifica la iluminación. El ajuste automático es una heurística por dispositivo, no una medición universal de GPU.
- Horarios accesibles: la selección actualiza una secuencia aproximada de hitos a partir de la duración publicada, no una promesa de cronograma operativo.
- Directorio de hotspots usable con teclado y puntero, panel que se cierra con Escape, controles accesibles y preferencia de movimiento reducido.
- Contenido adaptable en español, inglés, catalán y francés; preferencia de idioma guardada localmente cuando el navegador lo permite.
- Secciones informativas de precio/especificaciones, etapas del viaje, inclusiones, galería y reserva. Las etapas costeras se describen genéricamente: no se anuncian calas concretas como parte garantizada del itinerario.
- El CTA de reserva conduce a FareHarbor. El número de personas y el total del sitio son orientativos; fecha, plazas, precio final y pago se confirman en el flujo oficial.
- Backend Java expone `/api/health`, `/api/tour` y `/api/route`; contiene únicamente información pública estática. Python aporta pruebas de contrato contra el proceso Java real.

## Límites de integración

No hay disponibilidad o meteorología en vivo, pagos propios, cuenta de usuario, almacenamiento de reservas, analítica de clientes, Gemini, Google Cloud, WebGPU ni itinerario garantizado. No se crean datos falsos para simular esos servicios. La PWA incluye manifest e iconos propios; en producción el service worker precarga la shell y los recursos generados, sin guardar respuestas `/api`. Su operación completamente sin conexión requiere verificación en un origen HTTPS de producción y no sustituye a disponibilidad en vivo. El HTML inicial incorpora contenido editorial indexable, títulos y metadatos sociales no dependientes de JavaScript. No se inventan canonical ni URLs sociales absolutas hasta configurar el dominio público de esta aplicación. Las fotografías editoriales del proyecto no sustituyen a la fuente comercial; confirmar los derechos de reutilización antes de publicar imágenes extraídas de terceros.

## Aceptación

- La Preview sirve la aplicación y `/manus-routes.json` responde como JSON con las rutas del frontend.
- La escena 3D responde al ratón/tacto y a los selectores; los hotspots ofrecen alternativa de teclado.
- Los tres horarios (10:45, 15:00 y 19:00) muestran hitos calculados como aproximados y cambian la luz; reserva abre el sitio externo sin simular disponibilidad.
- Java compila y responde correctamente en salud, tour y ruta; los métodos no admitidos y las rutas inexistentes reciben respuestas HTTP explícitas.
- `pnpm check`, `pnpm build` y `pnpm test:api` terminan satisfactoriamente; la interfaz se comprueba en escritorio y móvil.
- `pnpm test:pwa` valida manifest, iconos, contenido HTML inicial y política de caché; el registro del service worker solo está activo en producción y excluye las API.
- Se respeta `prefers-reduced-motion` y existe fallback visual si WebGL no está disponible.
