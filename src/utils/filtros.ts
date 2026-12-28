import { MAX_SEARCH_PRICE, TIPOS_SIN_FILTROS_EXTRA } from '../data/sitio';
import type { FiltrosBusqueda, OrdenCatalogo, PropiedadFiltrable } from '../types/propiedad';

// Indica si el tipo elegido admite filtros residenciales adicionales (ambientes, cochera, mascotas, etc.).
export function admiteFiltrosExtra(tipo: string): boolean {
  return !TIPOS_SIN_FILTROS_EXTRA.has(tipo);
}

const ORDENES_VALIDOS = new Set<OrdenCatalogo>([
  'destacadas',
  'precio-asc',
  'precio-desc',
  'metros-desc',
]);

export const FILTROS_VACIOS: FiltrosBusqueda = {
  operacion: 'Todas',
  tipo: 'Todos',
  q: '',
  barrio: '',
  ambientes: [],
  precioMax: undefined,
  mascotas: false,
  patio: false,
  cochera: false,
  parrilla: false,
  credito: false,
  orden: 'destacadas',
  pagina: 1,
};

// Convierte "1,3,5" en [1, 3, 5], ignorando valores fuera del rango 1..5.
export function parseAmbientesParam(raw: string | null): number[] {
  if (!raw?.trim()) return [];
  const nums = raw
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

// Lee y limpia los parámetros de la URL (?operacion=Alquiler&barrio=Centro&ambientes=2,3...)
// para que links compartidos o valores corruptos nunca rompan el catálogo.
export function parseFiltrosDesdeURL(params: URLSearchParams): FiltrosBusqueda {
  const opRaw = params.get('operacion');
  const operacion: FiltrosBusqueda['operacion'] =
    opRaw === 'Alquiler' || opRaw === 'Venta' ? opRaw : 'Todas';

  const precioNum = Number(params.get('precioMax'));
  const precioMax =
    operacion !== 'Todas' &&
    Number.isFinite(precioNum) &&
    precioNum > 0 &&
    precioNum <= MAX_SEARCH_PRICE
      ? Math.round(precioNum)
      : undefined;

  const ordenRaw = params.get('orden') as OrdenCatalogo | null;
  const orden: OrdenCatalogo =
    ordenRaw && ORDENES_VALIDOS.has(ordenRaw) ? ordenRaw : 'destacadas';

  const paginaNum = Math.floor(Number(params.get('pagina')));
  const pagina = Number.isFinite(paginaNum) && paginaNum >= 1 ? paginaNum : 1;

  const tipo = params.get('tipo')?.trim() || 'Todos';
  const conExtras = admiteFiltrosExtra(tipo);
  const isTrue = (key: string) => params.get(key) === 'true' || params.get(key) === '1';

  return {
    operacion,
    tipo,
    q: params.get('q')?.trim() || '',
    barrio: params.get('barrio')?.trim() || '',
    ambientes: conExtras ? parseAmbientesParam(params.get('ambientes')) : [],
    precioMax,
    mascotas: conExtras && isTrue('mascotas'),
    patio: conExtras && isTrue('patio'),
    cochera: conExtras && isTrue('cochera'),
    parrilla: conExtras && isTrue('parrilla'),
    credito: conExtras && operacion === 'Venta' && isTrue('credito'),
    orden,
    pagina,
  };
}

// Arma solo los query params activos para mantener URLs cortas y compartibles.
export function serializarFiltrosAURL(filtros: FiltrosBusqueda): URLSearchParams {
  const params = new URLSearchParams();
  const conExtras = admiteFiltrosExtra(filtros.tipo);
  if (filtros.operacion !== 'Todas') params.set('operacion', filtros.operacion);
  if (filtros.tipo && filtros.tipo !== 'Todos') params.set('tipo', filtros.tipo);
  if (filtros.q.trim()) params.set('q', filtros.q.trim());
  if (filtros.barrio.trim()) params.set('barrio', filtros.barrio.trim());
  if (conExtras && filtros.ambientes.length > 0) {
    params.set('ambientes', filtros.ambientes.join(','));
  }
  if (filtros.operacion !== 'Todas' && filtros.precioMax) {
    params.set('precioMax', String(filtros.precioMax));
  }
  if (conExtras && filtros.mascotas) params.set('mascotas', 'true');
  if (conExtras && filtros.patio) params.set('patio', 'true');
  if (conExtras && filtros.cochera) params.set('cochera', 'true');
  if (conExtras && filtros.parrilla) params.set('parrilla', 'true');
  if (conExtras && filtros.operacion === 'Venta' && filtros.credito) params.set('credito', 'true');
  if (filtros.orden !== 'destacadas') params.set('orden', filtros.orden);
  if (filtros.pagina > 1) params.set('pagina', String(filtros.pagina));
  return params;
}

export function tieneFiltrosActivos(f: FiltrosBusqueda): boolean {
  return (
    f.operacion !== 'Todas' ||
    f.tipo !== 'Todos' ||
    Boolean(f.q) ||
    Boolean(f.barrio) ||
    f.ambientes.length > 0 ||
    Boolean(f.precioMax && f.operacion !== 'Todas') ||
    f.mascotas ||
    f.patio ||
    f.cochera ||
    f.parrilla ||
    f.credito
  );
}

// Ordena el listado filtrado sin mezclar monedas (ARS vs USD) y dejando "Consultar" ($0) al final.
export function ordenarPropiedadesFiltrables(
  lista: PropiedadFiltrable[],
  orden: OrdenCatalogo,
): PropiedadFiltrable[] {
  if (orden === 'destacadas') return [...lista];

  return [...lista].sort((a, b) => {
    if (orden === 'metros-desc') {
      return b.metros - a.metros;
    }

    // Al ordenar por precio, primero agrupamos ARS y luego USD para que los montos sean comparables.
    if (a.moneda !== b.moneda) {
      return a.moneda === 'ARS' ? -1 : 1;
    }

    const aConsultar = a.precioNumero <= 0;
    const bConsultar = b.precioNumero <= 0;
    if (aConsultar && !bConsultar) return 1;
    if (!aConsultar && bConsultar) return -1;

    return orden === 'precio-asc'
      ? a.precioNumero - b.precioNumero
      : b.precioNumero - a.precioNumero;
  });
}

// Evalúa si una propiedad cumple todas las reglas de negocio del catálogo:
// - "barrio": coincidencia exacta (sin distinguir mayúsculas) con el barrio elegido.
// - "Otros": agrupa cualquier tipo que no sea Casa, Departamento ni Terreno (ej. Local).
// - "Ambientes": 1..4 es coincidencia exacta y 5 representa "5 o más".
// - "Precio máx.": compara ARS en Alquiler y USD en Venta.
export function coincideConFiltros(
  p: PropiedadFiltrable,
  f: FiltrosBusqueda,
  barrioLower = f.barrio.toLowerCase(),
  textoLower = f.q.toLowerCase(),
): boolean {
  if (f.operacion !== 'Todas' && p.operacion !== f.operacion) return false;

  if (f.tipo !== 'Todos') {
    if (f.tipo === 'Otros') {
      if (p.tipo === 'Casa' || p.tipo === 'Departamento' || p.tipo === 'Terreno') return false;
    } else if (p.tipo !== f.tipo) {
      return false;
    }
  }

  if (barrioLower && p.barrio.toLowerCase() !== barrioLower) return false;

  if (textoLower) {
    const coincideTexto =
      p.titulo.toLowerCase().includes(textoLower) ||
      p.barrio.toLowerCase().includes(textoLower) ||
      p.ubicacion.toLowerCase().includes(textoLower) ||
      (p.ciudad ? p.ciudad.toLowerCase().includes(textoLower) : false);
    if (!coincideTexto) return false;
  }

  if (f.ambientes.length > 0) {
    const coincideAmbientes = f.ambientes.some((a) =>
      a === 5 ? p.ambientes >= 5 : p.ambientes === a,
    );
    if (!coincideAmbientes) return false;
  }

  if (f.precioMax && f.operacion !== 'Todas') {
    if (f.operacion === 'Alquiler' && (p.moneda !== 'ARS' || p.precioNumero > f.precioMax)) {
      return false;
    }
    if (f.operacion === 'Venta' && (p.moneda !== 'USD' || p.precioNumero > f.precioMax)) {
      return false;
    }
  }

  if (f.mascotas && !p.aptoMascotas) return false;
  if (f.patio && !p.patio) return false;
  if (f.cochera && !p.cochera) return false;
  if (f.parrilla && !p.parrilla) return false;
  if (f.credito && f.operacion === 'Venta' && !p.aptoCredito) return false;

  return true;
}

// Cuenta coincidencias sin crear arreglos intermedios en cada pulsación de tecla del buscador.
export function contarCoincidencias(lista: PropiedadFiltrable[], f: FiltrosBusqueda): number {
  const barrioLower = f.barrio.toLowerCase();
  const textoLower = f.q.toLowerCase();
  let total = 0;
  for (let i = 0; i < lista.length; i += 1) {
    if (coincideConFiltros(lista[i]!, f, barrioLower, textoLower)) total += 1;
  }
  return total;
}
