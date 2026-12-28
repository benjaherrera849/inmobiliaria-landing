import type { NombreIcono } from '../types/ui';
import type { ClaveCaracteristica, TipoPropiedad } from '../types/propiedad';

const rawCrmUrl =
  (import.meta.env.PUBLIC_CRM_URL as string | undefined) ||
  'https://crm-inmobiliaria-demo.herrerabenjamin091.workers.dev';

export const BRAND_CONTACT = {
  fullName: 'Lucas Herrera Negocios Inmobiliarios',
  city: 'Olavarría, Buenos Aires',
  address: 'Lamadrid 2620, Olavarría, Buenos Aires',
  phoneDisplay: '+54 9 2284 52-8910',
  phoneHref: 'tel:+5492284528910',
  whatsappNumber: '5492284528910',
  email: 'lhnegociosinmobiliarios@gmail.com',
  instagramHandle: '@lucasherrerainmobiliaria',
  instagramUrl: 'https://www.instagram.com/lucasherrerainmobiliaria/',
  // Datos del titular matriculado (completar número de matrícula real cuando esté disponible).
  brokerFirstName: 'Lucas',
  brokerFullName: 'Lucas Herrera',
  brokerRole: 'Martillero y Corredor Público',
  brokerMatricula: 'Mat. N° XXXX · Universidad Nacional de Mar del Plata',
  hours: 'Lun a Vie 9 a 15 hs',
  crmUrl: rawCrmUrl.replace(/\/+$/, ''),
} as const;

export type BrandContact = typeof BRAND_CONTACT;

export const navLinks = [
  { href: '/', label: 'Inicio' },
  { href: '/propiedades', label: 'Propiedades' },
  { href: '/tasaciones', label: 'Tasaciones' },
  { href: '#contacto', label: 'Contacto' },
] as const;

export type NavLink = (typeof navLinks)[number];

export const OPCIONES_ORDEN_CATALOGO = [
  { value: 'destacadas', label: 'Relevancia' },
  { value: 'precio-asc', label: 'Menor precio' },
  { value: 'precio-desc', label: 'Mayor precio' },
  { value: 'metros-desc', label: 'Mayor superficie' },
] as const;

export const DEFAULT_CITIES = ['Olavarría'] as const;
export const MAX_SEARCH_PRICE = 4_000_000;
// Cantidad de propiedades por página en /propiedades (múltiplo de 3 para filas parejas en desktop).
export const PROPIEDADES_POR_PAGINA = 6;

// Opciones visibles en el buscador (Home y Catálogo).
// "value" coincide con los filtros de URL; "label" es el texto claro que lee el usuario.
export const TIPOS_BUSCADOR: { value: TipoPropiedad | 'Otros'; label: string }[] = [
  { value: 'Casa', label: 'Casa' },
  { value: 'Departamento', label: 'Departamento' },
  { value: 'Terreno', label: 'Terreno' },
  { value: 'Otros', label: 'Otro' },
];

// Tipos de propiedad que no utilizan filtros de ambientes ni características residenciales.
export const TIPOS_SIN_FILTROS_EXTRA = new Set<string>(['Terreno', 'Otros']);

export const AMBIENTES_BUSCADOR = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5+' },
] as const;

export const FILTROS_BUSCADOR: {
  key: ClaveCaracteristica;
  label: string;
  icon: NombreIcono;
  onlyVenta?: boolean;
}[] = [
  { key: 'mascotas', label: 'Apto mascotas', icon: 'paw-print' },
  { key: 'patio', label: 'Balcón / Patio', icon: 'trees' },
  { key: 'cochera', label: 'Cochera', icon: 'car' },
  { key: 'parrilla', label: 'Parrilla', icon: 'flame' },
  { key: 'credito', label: 'Apto crédito', icon: 'landmark', onlyVenta: true },
];

// Coordenadas reales del casco urbano de Olavarría (Buenos Aires) para centrar Leaflet y fallback por barrio.
export const OLAVARRIA_CENTER = { lat: -36.8927, lng: -60.3225 } as const;

export const OLAVARRIA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [-36.96, -60.4],
  [-36.82, -60.24],
];

export const OLAVARRIA_BARRIO_COORDS: Record<string, { lat: number; lng: number }> = {
  centro: { lat: -36.8927, lng: -60.3225 },
  'san vicente': { lat: -36.8985, lng: -60.312 },
  'pueblo nuevo': { lat: -36.8855, lng: -60.316 },
  'mariano moreno': { lat: -36.901, lng: -60.333 },
  luján: { lat: -36.887, lng: -60.3335 },
  lujan: { lat: -36.887, lng: -60.3335 },
  'parque mitre': { lat: -36.8942, lng: -60.317 },
  'villa floresta': { lat: -36.879, lng: -60.3245 },
  'los robles': { lat: -36.909, lng: -60.308 },
};
