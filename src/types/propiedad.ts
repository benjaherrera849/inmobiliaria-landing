import type { ImageMetadata } from 'astro';

export type Operacion = 'Venta' | 'Alquiler';
export type TipoPropiedad = 'Casa' | 'Departamento' | 'Terreno' | 'Local';
export type Moneda = 'USD' | 'ARS';
export type ImagenPropiedad = ImageMetadata | string;

export interface Propiedad {
  id: string;
  titulo: string;
  operacion: Operacion;
  tipo: TipoPropiedad;
  precio: string;
  precioNumero: number;
  moneda: Moneda;
  ubicacion: string;
  barrio: string;
  ciudad?: string;
  expensas?: string;
  plazo?: string;
  actualizacion?: string;
  garantia?: string;
  coords?: { lat: number; lng: number };
  metros: number;
  ambientes: number;
  habitaciones: number;
  banos: number;
  cochera: boolean;
  patio: boolean;
  aptoMascotas: boolean;
  parrilla: boolean;
  aptoCredito: boolean;
  destacada: boolean;
  imagen: ImagenPropiedad;
  galeria: ImagenPropiedad[];
  descripcion: string;
}

export type OrdenCatalogo = 'destacadas' | 'precio-asc' | 'precio-desc' | 'metros-desc';

export interface FiltrosBusqueda {
  operacion: 'Todas' | Operacion;
  tipo: string;
  q: string;
  barrio: string;
  ambientes: number[];
  precioMax?: number;
  mascotas: boolean;
  patio: boolean;
  cochera: boolean;
  parrilla: boolean;
  credito: boolean;
  orden: OrdenCatalogo;
  pagina: number;
}

// Claves booleanas de características del buscador, derivadas directo de FiltrosBusqueda.
export type ClaveCaracteristica = 'mascotas' | 'patio' | 'cochera' | 'parrilla' | 'credito';

// Subconjunto liviano de Propiedad que se serializa en /propiedades para filtrar en el navegador
// sin enviar descripciones ni imágenes al JS del cliente.
export type PropiedadFiltrable = Pick<
  Propiedad,
  | 'id'
  | 'operacion'
  | 'tipo'
  | 'titulo'
  | 'barrio'
  | 'ubicacion'
  | 'ciudad'
  | 'metros'
  | 'ambientes'
  | 'habitaciones'
  | 'moneda'
  | 'precioNumero'
  | 'destacada'
  | 'aptoMascotas'
  | 'patio'
  | 'cochera'
  | 'parrilla'
  | 'aptoCredito'
>;

// Datos mínimos de cada propiedad que necesita el mapa interactivo (extiende campos de Propiedad).
export type PropiedadMapa = Pick<
  Propiedad,
  'id' | 'titulo' | 'operacion' | 'tipo' | 'barrio' | 'metros' | 'ambientes'
> & {
  zona: string;
  lat: number;
  lng: number;
  precioTexto: string;
  esAlquiler: boolean;
  pinLabel: string;
  ariaLabel: string;
  imagen: string;
};
