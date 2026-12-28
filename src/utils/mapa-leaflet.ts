/**
 * Wrapper chico sobre Leaflet para mantener ExploradorMapa.astro y MapaUbicacion.astro limpios.
 *
 * Excepción acordada frente a vanilla puro:
 * Leaflet se carga de forma diferida (dynamic import) recién cuando el mapa se acerca
 * a la pantalla o el usuario abre el mapa en móvil, así no pesa en la carga inicial.
 */
import type * as LeafletNS from 'leaflet';
import { OLAVARRIA_CENTER, OLAVARRIA_MAX_BOUNDS } from '../data/sitio';
import type { PropiedadMapa } from '../types/propiedad';

export interface ControladorMapa {
  renderPins: (items: PropiedadMapa[], selectedId: string | null) => void;
  fitItems: (items: PropiedadMapa[], sinAnimacion?: boolean) => void;
  panToItem: (item: PropiedadMapa | null) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  invalidate: () => void;
}

// Si hay PUBLIC_MAPTILER_KEY en .env usa MapTiler streets-v2 (más limpio y nítido en pantallas HiDPI),
// con respaldo automático a OpenStreetMap si falta la key o falla la carga.
const MAPTILER_KEY = (import.meta.env.PUBLIC_MAPTILER_KEY as string | undefined)?.trim();
const MAPTILER_ATTRIBUTION =
  '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer noopener">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">OpenStreetMap</a>';

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">OpenStreetMap</a>';

// Escapa texto antes de armar el HTML de cada pin de precio para evitar inyección accidental.
function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function reduceMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Verifica si todos los pines caen dentro del partido de Olavarría antes de fijar límites estrictos.
function estanDentroDeOlavarria(items: PropiedadMapa[]): boolean {
  if (items.length === 0) return true;
  const [[south, west], [north, east]] = OLAVARRIA_MAX_BOUNDS;
  return items.every(
    (item) => item.lat >= south && item.lat <= north && item.lng >= west && item.lng <= east,
  );
}

// Cachea la promesa para descargar Leaflet + su CSS una sola vez por visita.
let leafletPromise: Promise<typeof LeafletNS> | null = null;

function cargarLeaflet(): Promise<typeof LeafletNS> {
  if (!leafletPromise) {
    leafletPromise = Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([mod]) => {
        const candidato = (mod as unknown as { default?: typeof LeafletNS }).default;
        return candidato && typeof candidato.map === 'function'
          ? candidato
          : (mod as unknown as typeof LeafletNS);
      })
      .catch((err) => {
        leafletPromise = null;
        throw err;
      });
  }
  return leafletPromise;
}

function agregarCapaTiles(L: typeof LeafletNS, map: LeafletNS.Map) {
  if (!MAPTILER_KEY) {
    L.tileLayer(OSM_TILES, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
      className: 'city-map-tiles',
    }).addTo(map);
    return;
  }

  let cambioARespaldo = false;
  const urlMapTiler = `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}@2x.png?key=${encodeURIComponent(MAPTILER_KEY)}`;
  const capaMapTiler = L.tileLayer(urlMapTiler, {
    maxZoom: 19,
    attribution: MAPTILER_ATTRIBUTION,
    className: 'city-map-tiles',
  }).addTo(map);

  // Si la key vence, se bloquea por dominio o se queda sin cuota, vuelve a OSM sin romper el mapa.
  capaMapTiler.on('tileerror', () => {
    if (cambioARespaldo) return;
    cambioARespaldo = true;
    map.removeLayer(capaMapTiler);
    L.tileLayer(OSM_TILES, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
      className: 'city-map-tiles',
    }).addTo(map);
  });
}

// Arma el DivIcon compartido por el mapa del Home y el de la ficha de propiedad.
function crearIconoPin(
  L: typeof LeafletNS,
  opciones: { label: string; ariaLabel?: string; interactive: boolean; selected: boolean },
) {
  const tag = opciones.interactive ? 'button' : 'span';
  const attrs =
    opciones.interactive && opciones.ariaLabel
      ? ` type="button" aria-label="${escapeHtml(opciones.ariaLabel)}" aria-pressed="${opciones.selected}"`
      : '';

  return L.divIcon({
    className: 'map-pin-wrapper',
    html: `<${tag}${attrs} class="map-price-pin${opciones.selected ? ' is-selected' : ''}">${escapeHtml(opciones.label)}</${tag}>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// ResizeObserver avisa a Leaflet cuando cambia el tamaño del contenedor (ej. al abrir
// el modal fullscreen en móvil) y fuerza un recálculo tras el primer pintado.
function observarTamanoMapa(map: LeafletNS.Map, contenedor: HTMLElement) {
  const observer = new ResizeObserver(() => {
    map.invalidateSize({ animate: false });
  });
  observer.observe(contenedor);

  window.requestAnimationFrame(() => {
    map.invalidateSize({ animate: false });
  });
}

export async function crearMapaCiudad(
  contenedor: HTMLElement,
  opciones: {
    interactive: boolean;
    topPadding: number;
    items?: PropiedadMapa[];
    onPinClick?: (id: string) => void;
  },
): Promise<ControladorMapa> {
  const L = await cargarLeaflet();
  const restringirAOlavarria = estanDentroDeOlavarria(opciones.items ?? []);

  const map = L.map(contenedor, {
    center: [OLAVARRIA_CENTER.lat, OLAVARRIA_CENTER.lng],
    zoom: 13,
    minZoom: restringirAOlavarria ? 12 : 6,
    maxZoom: 18,
    ...(restringirAOlavarria
      ? { maxBounds: OLAVARRIA_MAX_BOUNDS, maxBoundsViscosity: 0.85 }
      : {}),
    zoomControl: false,
    attributionControl: opciones.interactive,
    scrollWheelZoom: false,
    dragging: opciones.interactive,
    touchZoom: opciones.interactive,
    doubleClickZoom: opciones.interactive,
    boxZoom: opciones.interactive,
    keyboard: opciones.interactive,
  });

  if (opciones.interactive && map.attributionControl) {
    map.attributionControl.setPrefix(false);
  }

  agregarCapaTiles(L, map);

  const capaPines = L.layerGroup().addTo(map);
  let yaEncuadro = false;

  observarTamanoMapa(map, contenedor);

  function renderPins(items: PropiedadMapa[], selectedId: string | null) {
    capaPines.clearLayers();

    for (const item of items) {
      const activo = item.id === selectedId;
      const icon = crearIconoPin(L, {
        label: item.pinLabel,
        ariaLabel: item.ariaLabel,
        interactive: opciones.interactive,
        selected: activo,
      });

      // keyboard: false evita anidar un contenedor role="button" de Leaflet alrededor del <button> interno.
      const marker = L.marker([item.lat, item.lng], {
        icon,
        interactive: opciones.interactive,
        keyboard: false,
        zIndexOffset: activo ? 1000 : 10,
      });

      if (opciones.interactive && opciones.onPinClick) {
        marker.on('click', () => opciones.onPinClick?.(item.id));
      }

      marker.addTo(capaPines);
    }
  }

  // Encuadra automáticamente la cámara para que entren todos los pines visibles de la zona elegida.
  function fitItems(items: PropiedadMapa[], sinAnimacion = false) {
    const animate = yaEncuadro && !sinAnimacion && !reduceMotion();
    yaEncuadro = true;

    if (items.length === 0) {
      map.setView([OLAVARRIA_CENTER.lat, OLAVARRIA_CENTER.lng], 13, { animate });
      return;
    }

    if (items.length === 1 && items[0]) {
      map.setView([items[0].lat, items[0].lng], 15, { animate });
      return;
    }

    const bounds = L.latLngBounds(items.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, {
      paddingTopLeft: [32, opciones.interactive ? opciones.topPadding : 24],
      paddingBottomRight: [32, opciones.interactive ? 48 : 36],
      maxZoom: 15,
      animate,
    });
  }

  // Si el usuario elige una propiedad desde la lista lateral y su pin quedó cerca del borde,
  // movemos la cámara suavemente hacia esa ubicación.
  function panToItem(item: PropiedadMapa | null) {
    if (!opciones.interactive || !item) return;
    const punto = L.latLng(item.lat, item.lng);
    if (!map.getBounds().pad(-0.15).contains(punto)) {
      map.panTo(punto, { animate: !reduceMotion(), duration: 0.45 });
    }
  }

  return {
    renderPins,
    fitItems,
    panToItem,
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
    invalidate: () => map.invalidateSize({ animate: false }),
  };
}

// Dibuja un mapa compacto centrado en la ubicación exacta de la propiedad con su pin de precio destacado.
export async function crearMapaUbicacionPropiedad(
  contenedor: HTMLElement,
  lat: number,
  lng: number,
  pinLabel: string,
) {
  const L = await cargarLeaflet();

  const map = L.map(contenedor, {
    center: [lat, lng],
    zoom: 16,
    minZoom: 13,
    maxZoom: 18,
    zoomControl: true,
    scrollWheelZoom: false,
  });

  if (map.attributionControl) {
    map.attributionControl.setPrefix(false);
  }

  agregarCapaTiles(L, map);

  const icon = crearIconoPin(L, {
    label: pinLabel,
    interactive: false,
    selected: true,
  });

  L.marker([lat, lng], {
    icon,
    interactive: false,
    keyboard: false,
  }).addTo(map);

  observarTamanoMapa(map, contenedor);
}
