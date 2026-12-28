# Lucas Herrera Negocios Inmobiliarios — Frontend

Sitio web de **Lucas Herrera Negocios Inmobiliarios**, orientado a alquileres, venta y tasaciones en Olavarría, Buenos Aires.

## Origen y evolución del proyecto

Este frontend partió de una landing demo (https://landing-demo-benjah.vercel.app/) y se transformó por completo para adaptarlo a la identidad de **Lucas Herrera Negocios Inmobiliarios** y al contexto real de **Olavarría**:

- **Identidad y diseño**: se construyó una paleta cálida y luminosa alineada con el logo oficial de la marca, tipografía cuidada y microinteracciones sutiles (indicadores deslizantes, hover magnético, galería con visor ampliado) buscando una experiencia estética, moderna y agradable tanto en celular como en desktop.
- **Contexto local**: se adaptaron el contenido, el catálogo, los barrios y las coordenadas reales del casco urbano de Olavarría para el explorador en mapa y la ubicación de cada ficha.
- **Preparado para la API y el CRM**: toda la capa de datos y tipos quedó definida desde el principio para enchufar el backend sin reescribir la interfaz. Hoy el catálogo consume la URL configurada en `PUBLIC_CATALOG_URL` con respaldo automático a datos demo (cuando se conecte a la api y esta no tenga publicaciones o de timeout, va a mostrar una pagina 404), y los formularios de consulta y tasación ya validan y arman los payloads listos para conectar sus endpoints `POST`.

## Decisiones técnicas

- **Astro 5 + enfoque vanilla**: se eligió Astro en modo estático (`output: 'static'`) con HTML semántico, CSS vanilla y TypeScript/JS puro en el cliente, evitando cargar frameworks de UI o librerías de estilos innecesarias.
- **Leaflet con carga diferida**: es la única dependencia externa de UI; se importa de forma dinámica recién cuando el usuario se acerca al mapa (`IntersectionObserver`), usando MapTiler con fallback automático a OpenStreetMap.
- **Arquitectura modular**: las páginas en `src/pages/` son finas y se limitan a componer el `Layout` e inyectar datos por props. Cada componente concentra su propia lógica y estilos, mientras que los tokens y patrones reutilizados viven en `src/styles/global.css`.
- **Accesibilidad y rendimiento**: diseño *mobile-first*, navegación por teclado, estados `:focus-visible`, imágenes optimizadas en WebP y soporte completo para `prefers-reduced-motion`.
- **SEO, GEO/AEO y URLs limpias**: URLs canónicas sin barra final (`drop-trailing-slash`), `robots.txt` habilitando buscadores y bots de IA, `sitemap.xml` y `llms.txt` generados en build, JSON-LD `@graph` por página y sección local de FAQs. Ver la guía de calidad de URLs (incluida la mejora futura a slugs descriptivos en `/propiedad/[id]`) en [docs/seo-y-geo.md](docs/seo-y-geo.md).

## Flujo de desarrollo con IA

El desarrollo, las iteraciones visuales y la auditoría de código se apoyaron en un flujo asistido por IA combinando distintas estrategias según la necesidad:

- **Selección de modelos por tarea**: se utilizaron distintos modelos según el tipo de trabajo —modelos de mayor razonamiento para decisiones de arquitectura, auditorías completas y refactorizaciones estructurales, y modelos más ágiles para ajustes acotados, iteraciones de UI y tareas puntuales.
- **Patrón orquestador con subagentes**: cuando hubo que abordar varios frentes o modificaciones en paralelo, se trabajó con un agente orquestador encargado de dividir el trabajo, coordinar subagentes especializados en paralelo y consolidar los resultados verificando siempre tipado y compilación (`astro check` y `astro build`).

## Inicio rápido

```bash
npm install
cp .env.example .env
npm run dev
```

Comandos principales:

- `npm run dev` — servidor de desarrollo local.
- `npm run check` — verificación de tipos con TypeScript y Astro.
- `npm run build` — genera el sitio estático en `dist/` (listo para Cloudflare Workers Assets según `wrangler.jsonc`).
- `npm run preview` — previsualiza el build de producción.

## Documentación

- [docs/arquitectura-y-backend.md](docs/arquitectura-y-backend.md) — resumen en lenguaje directo de los flujos, puntos delicados y contrato con el backend.
- [docs/detalle-propiedad-api.md](docs/detalle-propiedad-api.md) — contrato campo por campo del endpoint de detalle de propiedad.
- [docs/seo-y-geo.md](docs/seo-y-geo.md) — optimizaciones SEO/GEO/AEO implementadas, criterios de calidad para URLs y checklist de publicación.
- [.agents/README.md](.agents/README.md) — referencia técnica detallada de atributos `data-*`, eventos y servicios externos para facilitar debugging futuro.
