import { propiedadesDemo } from '../data/propiedades';
import { OLAVARRIA_BARRIO_COORDS, OLAVARRIA_CENTER } from '../data/sitio';
import type { Propiedad, PropiedadFiltrable } from '../types/propiedad';

const CATALOG_URL = import.meta.env.PUBLIC_CATALOG_URL as string | undefined;

// Cachea el fetch del catálogo durante `astro build` para no repetir requests por cada página estática.
let catalogoCache: Promise<Propiedad[]> | null = null;

export function fetchCatalogoPublico(): Promise<Propiedad[]> {
  if (!CATALOG_URL) {
    return Promise.resolve(propiedadesDemo);
  }

  if (!catalogoCache) {
    catalogoCache = fetch(CATALOG_URL, {
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (!response.ok) return propiedadesDemo;
        const data = (await response.json()) as Propiedad[];
        return Array.isArray(data) && data.length > 0 ? data : propiedadesDemo;
      })
      .catch(() => {
        catalogoCache = null;
        return propiedadesDemo;
      });
  }

  return catalogoCache;
}

export function ordenarPriorizandoAlquiler(lista: Propiedad[]): Propiedad[] {
  return [...lista].sort((a, b) => {
    if (a.operacion !== b.operacion) {
      return a.operacion === 'Alquiler' ? -1 : 1;
    }
    return 0;
  });
}

export function obtenerCiudades(lista: Propiedad[]): string[] {
  return Array.from(
    new Set(lista.map((p) => p.ciudad?.trim()).filter((c): c is string => Boolean(c))),
  ).sort((a, b) => a.localeCompare(b, 'es'));
}

export function obtenerBarrios(lista: Propiedad[]): string[] {
  return Array.from(new Set(lista.map((p) => p.barrio.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'es'),
  );
}

// Arma la versión liviana de cada propiedad para filtrar y contar resultados en vivo en el navegador.
export function serializarPropiedadesFiltrables(lista: Propiedad[]): PropiedadFiltrable[] {
  return lista.map((p) => ({
    id: p.id,
    operacion: p.operacion,
    tipo: p.tipo,
    titulo: p.titulo,
    barrio: p.barrio,
    ubicacion: p.ubicacion,
    ciudad: p.ciudad,
    metros: p.metros,
    ambientes: p.ambientes,
    habitaciones: p.habitaciones,
    moneda: p.moneda,
    precioNumero: p.precioNumero,
    destacada: p.destacada,
    aptoMascotas: p.aptoMascotas,
    patio: p.patio,
    cochera: p.cochera,
    parrilla: p.parrilla,
    aptoCredito: p.aptoCredito,
  }));
}

// Prioriza propiedades de la misma operación (+2) y del mismo barrio (+1) para sugerir en la ficha.
export function obtenerSimilares(
  propiedad: Propiedad,
  lista: Propiedad[],
  limite = 3,
): Propiedad[] {
  return lista
    .filter((otra) => otra.id !== propiedad.id)
    .sort((a, b) => {
      const puntajeA =
        (a.operacion === propiedad.operacion ? 2 : 0) + (a.barrio === propiedad.barrio ? 1 : 0);
      const puntajeB =
        (b.operacion === propiedad.operacion ? 2 : 0) + (b.barrio === propiedad.barrio ? 1 : 0);
      return puntajeB - puntajeA;
    })
    .slice(0, limite);
}

export function resolveCoords(
  propiedad: Propiedad,
  index: number,
): { lat: number; lng: number; zona: string } {
  if (propiedad.coords) {
    return { lat: propiedad.coords.lat, lng: propiedad.coords.lng, zona: propiedad.barrio };
  }

  const key = propiedad.barrio.trim().toLowerCase();
  const known = OLAVARRIA_BARRIO_COORDS[key];
  // Desplazamiento chico determinístico para que dos propiedades del mismo barrio sin coords exactas no se encimen.
  const jitterLat = ((index % 3) - 1) * 0.0011;
  const jitterLng = ((Math.floor(index / 3) % 3) - 1) * 0.0014;

  if (known) {
    return {
      lat: known.lat + jitterLat,
      lng: known.lng + jitterLng,
      zona: propiedad.barrio,
    };
  }

  return {
    lat: OLAVARRIA_CENTER.lat + jitterLat * 3,
    lng: OLAVARRIA_CENTER.lng + jitterLng * 3,
    zona: propiedad.barrio,
  };
}
