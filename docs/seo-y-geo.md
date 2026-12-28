# SEO, GEO/AEO y calidad de URLs

Resumen técnico de las decisiones de **SEO** (buscadores clásicos), **AEO** (respuestas directas) y **GEO** (visibilidad para modelos de IA) implementadas en el frontend, más la guía de buenas prácticas para futuras URLs del catálogo.

## Qué está implementado hoy

- **URLs canónicas sin barra final**: `wrangler.jsonc` usa `"html_handling": "drop-trailing-slash"` y `src/utils/seo.ts` normaliza cada `<link rel="canonical">` para evitar redirecciones o duplicados entre `/propiedades` y `/propiedades/`.
- **Rastreo para buscadores e IAs (`src/pages/robots.txt.ts`)**: permite explícitamente buscadores (`Googlebot`, `Bingbot`), rastreadores de IA (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`), bots sociales y apunta al sitemap.
- **Sitemap dinámico (`src/pages/sitemap.xml.ts`)**: se genera en build con `/`, `/propiedades`, `/tasaciones` y todas las fichas `/propiedad/[id]` (excluyendo `/404`).
- **Resumen para IAs (`src/pages/llms.txt.ts`)**: expone en Markdown limpio los datos de contacto verificados (sin placeholders), servicios, barrios de Olavarría, preguntas frecuentes y el listado de propiedades con sus URLs canónicas.
- **Datos estructurados JSON-LD (`@graph`)**: `src/layouts/Layout.astro` y `src/utils/seo.ts` generan un grafo único por página indexable con `RealEstateAgent` y `WebSite` (incluyendo `SearchAction`), más:
  - `/propiedades`: `CollectionPage`, `ItemList` y `BreadcrumbList`.
  - `/tasaciones`: `Service` (tasación sin cargo) y `BreadcrumbList`.
  - `/propiedad/[id]`: `RealEstateListing` vinculado a `Apartment`, `SingleFamilyResidence` o `Place` según el tipo de inmueble, `Offer` y `BreadcrumbList`.
  - `404`: `noindex, follow` sin datos estructurados.
- **Contexto local, FAQs y enlaces internos**: `src/components/home/InformacionLocalFaq.astro` y `src/data/seo.ts` suman enlaces curados por operación/tipo/barrio y preguntas frecuentes en `<details>`/`<summary>` nativos. `src/components/Breadcrumbs.astro` refuerza la jerarquía en catálogo, tasaciones y fichas.
- **Metadatos sociales**: `lang="es-AR"`, `og:locale`, `og:image` en JPEG con respaldo automático y `og:image:alt` para vistas previas en WhatsApp y redes.

## Cómo se define una buena URL

Para buscadores, modelos de IA y personas, una URL es buena cuando cumple estos criterios:

| Criterio | Qué buscar | Ejemplo correcto | Ejemplo a evitar |
| --- | --- | --- | --- |
| **Descriptiva** | Que se entienda el tema sin abrirla | `/propiedad/casa-3-ambientes-san-vicente` | `/item?id=123&cat=4` |
| **Limpia y corta** | Minúsculas, guiones medios (`-`), sin tildes, sin `ñ`, sin espacios (`%20`) ni guiones bajos | `/tasaciones-olavarria` | `/Tasaciones_en_Olavarría/?ref=home` |
| **Sin relleno** | Evitar conectores innecesarios (`de`, `la`, `el`, `en`, `para`) | `/propiedad/alquiler-casa-san-vicente` | `/propiedad/una-casa-en-alquiler-en-el-barrio-de-san-vicente` |
| **Jerárquica** | Reflejar la estructura real del sitio | `/propiedades`, `/propiedad/...` | `/pagina-2/general/abc` |
| **Única y canónica** | Una sola versión por recurso (mismo host, HTTPS, sin barra final duplicada) | `https://lucasherrerainmobiliaria.com.ar/propiedades` | Servir `/propiedades` y `/propiedades/` como duplicados |
| **Estable** | No incluir datos que cambian seguido (precio, fecha, estado temporal) | `/propiedad/casa-moderna-mariano-moreno-p1` | `/propiedad/casa-usd-185000-2026` |
| **Segura** | Siempre bajo `https://` | `https://...` | `http://...` |

## Estado actual en este proyecto y mejora recomendada

- **Páginas principales (muy bien)**: `/`, `/propiedades` y `/tasaciones` son cortas, claras, estables y coinciden con su intención de búsqueda.
- **Fichas de propiedad (mejorable antes o al conectar el CRM)**: hoy usan el ID corto (`/propiedad/p1`, `/propiedad/p2`, etc.), que es estable pero no descriptivo.
  - Cuando el CRM genere un `slug` estable, conviene pasar a URLs del estilo:
    `/propiedad/casa-moderna-mariano-moreno-p1`
    (todo en minúsculas, sin tildes, usando guiones medios y conservando el ID al final para evitar colisiones entre dos propiedades similares).
  - Si el cambio se hace **antes de publicar**, no requiere redirecciones. Si se hace **después de publicar**, hay que agregar redirecciones 301 desde las URLs viejas hacia las nuevas para no perder enlaces ni indexación.

## Checklist al publicar en el dominio final

1. Reemplazar el placeholder `brokerMatricula: 'Mat. N° XXXX · Universidad Nacional de Mar del Plata'` en `src/data/sitio.ts` por la matrícula real de Lucas Herrera (actualmente se omite del JSON-LD y de `llms.txt`).
2. Verificar **Google Business Profile** con los mismos datos NAP del sitio (`Lamadrid 2620, Olavarría`, `+54 9 2284 52-8910`, `Lun a Vie 9 a 15 hs`), clave para búsquedas locales como *inmobiliarias Olavarría*.
3. Dar de alta el dominio en **Google Search Console** y enviar `https://lucasherrerainmobiliaria.com.ar/sitemap.xml`.
4. Validar las URLs publicadas en **Rich Results Test** de Google para confirmar que el JSON-LD se lea sin errores.
