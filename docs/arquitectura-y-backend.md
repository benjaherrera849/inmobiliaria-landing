# Notas del proyecto — qué se puede romper y cómo habla con el backend

## Qué componentes se pueden llegar a romper (y por qué)

La regla general acá es simple: todo lo interactivo de la web funciona conectando un componente `.astro` con un script vanilla mediante atributos `data-*` y algunos eventos custom del navegador. TypeScript no te avisa si cambiás el nombre de un atributo en el HTML, así que si algo deja de responder sin tirar error en consola, casi seguro viene por ese lado.

El flujo del buscador y el catálogo es el más delicado porque cruza varios archivos. `BuscadorPropiedades.astro` se usa tanto en el Home como en `/propiedades`, y su lógica vive en `src/utils/buscador.ts`. En el Home, al tocar buscar te redirige a `/propiedades` con los filtros en la URL; en el catálogo, en vez de recargar la página, dispara un evento hacia `src/utils/catalogo-pagina.ts` (que controla `CatalogoPropiedades.astro`). A su vez, el catálogo muestra u oculta las tarjetas de `TarjetaPropiedad.astro` buscando su `id` en el DOM, actualiza la paginación y le avisa a `ProcesoOperaciones.astro` que cambie de pestaña si filtraste por Alquiler o Venta. Si tocás el HTML del buscador, de la grilla o de los botones de orden, revisá siempre que no hayas movido o renombrado esos `data-*`.

El mapa del Home (`ExploradorMapa.astro` + `PreviewMapa.astro`) también tiene varias piezas moviéndose juntas. Toda la parte de estado, filtros y modal móvil está en `src/utils/explorador-mapa.ts`, y la parte de Leaflet en `src/utils/mapa-leaflet.ts` (que también usa `MapaUbicacion.astro` en la ficha). Hay dos cosas que pueden romper el mapa visualmente: primero, los estilos de los pines de precio y de Leaflet tienen que quedarse sí o sí en `src/styles/global.css` porque Leaflet crea esos elementos por fuera de Astro; segundo, los contenedores del mapa usan `isolation: isolate` para que los controles del mapa no tapen el Header fijo.

Los carruseles de fotos en `TarjetaPropiedad.astro` y `GaleriaPropiedad.astro` comparten el mismo helper (`src/utils/carrusel.ts`), que calcula en qué foto estás leyendo el ancho y el scroll horizontal de la pista. Si cambiás cómo se apilan los slides en CSS, podés descalibrar los puntitos o las miniaturas.

A nivel global, `Layout.astro` prende tres efectos que dependen de convenciones puntuales:
- Los selectores animados (como Alquilar/Comprar o Todas/Alquiler/Venta) funcionan porque `src/utils/selectores-deslizables.ts` observa la clase `.is-active` sobre los botones hijos directos de `[data-sliding-tabs]`. Si envolvés esos botones en un `div` extra, la barrita deslizante deja de moverse.
- El efecto magnético de los botones (`src/utils/hover-magnetico.ts`) depende de la clase `.advanced-hover` y las variables `--mx` / `--my` en `global.css`.
- Los avisos flotantes (`Toast.astro`) escuchan un evento global disparado por `notifyToast()` desde `src/utils/analytics.ts`.
- En la ficha de propiedad, `PanelContacto.astro` muestra una barra fija abajo en celular, y `Layout.astro` compensa ese espacio con la prop `hasMobileStickyBar` para que no tape el Footer.

Por último, algo importante sobre cómo se genera el sitio: en `astro.config.mjs` el proyecto está en modo `static`. Eso significa que las páginas de cada propiedad (`/propiedad/[id].astro`) se construyen al momento del build. Si más adelante cargás una propiedad nueva en el CRM, no va a aparecer en la web hasta que se dispare un nuevo build (o pases la web a SSR). También tené en cuenta que las fotos hoy aceptan tanto imágenes locales importadas como URLs de texto que vengan del backend; si tocás las tarjetas o la galería, mantené esa doble rama para no romper las URLs externas cuando conectes el CRM.

---

## Contrato con el backend

Hoy el contrato lo define un solo archivo: `src/types/propiedad.ts` (la interfaz `Propiedad`). Y el único archivo que realmente hace una llamada HTTP hacia el backend es `src/utils/catalogo.ts`, dentro de `fetchCatalogoPublico()`.

¿Qué endpoint consume en este momento?
Hace un `GET` a la URL definida en la variable de entorno `PUBLIC_CATALOG_URL`. Ese llamado corre durante el build y se cachea en memoria para no pegarle tres veces al servidor al generar el Home, el catálogo y las fichas. Si `PUBLIC_CATALOG_URL` está vacía, si el servidor no responde o si devuelve una lista vacía, cae automáticamente en los datos demo de `src/data/propiedades.ts`, así la web nunca se rompe mientras no haya backend conectado.

Lo único más que apunta al CRM hoy es el enlace del Footer (`PUBLIC_CRM_URL` en `src/data/sitio.ts`). Los dos formularios —el de consulta rápida en `PanelContacto.astro` y el de tasaciones en `src/utils/formulario-tasacion.ts`— todavía no hacen ningún `fetch`: solo validan los campos, tiran el evento de analítica y muestran confirmación. Cuando tengas los endpoints `POST` listos, se enchufan directo ahí.

¿Qué estructura espera de la respuesta?
Un array JSON de propiedades (`Propiedad[]`), donde cada objeto se ve así:

```json
[
  {
    "id": "p1",
    "titulo": "Casa moderna con jardín y parrilla en Mariano Moreno",
    "operacion": "Venta",
    "tipo": "Casa",
    "precio": "USD 185.000",
    "precioNumero": 185000,
    "moneda": "USD",
    "ubicacion": "Av. Sarmiento 2140 · Mariano Moreno, Olavarría",
    "barrio": "Mariano Moreno",
    "ciudad": "Olavarría",
    "expensas": "$ 48.000 / mes",
    "plazo": "24 meses",
    "actualizacion": "Trimestral por IPC",
    "garantia": "Recibo de sueldo o seguro de caución",
    "coords": { "lat": -36.9006, "lng": -60.3324 },
    "metros": 180,
    "ambientes": 4,
    "habitaciones": 3,
    "banos": 2,
    "cochera": true,
    "patio": true,
    "aptoMascotas": true,
    "parrilla": true,
    "aptoCredito": true,
    "destacada": true,
    "imagen": "https://cdn.ejemplo.com/propiedades/p1/principal.webp",
    "galeria": [
      "https://cdn.ejemplo.com/propiedades/p1/principal.webp",
      "https://cdn.ejemplo.com/propiedades/p1/living.webp"
    ],
    "descripcion": "Casa desarrollada en dos plantas sobre lote arbolado..."
  }
]
```

Los campos `ciudad`, `expensas`, `plazo`, `actualizacion`, `garantia` y `coords` son opcionales (si falta `coords`, el frontend ubica la propiedad aproximándola por barrio; si `galeria` viene vacía, usa `imagen`). Las características con viñetas de la ficha se arman solas en el frontend a partir de esos campos numéricos y booleanos, así que el backend no necesita mandar un array de amenidades aparte.
