import type { AccesoRapidoSeo, FaqItem } from '../types/ui';

/**
 * Preguntas frecuentes sobre servicios inmobiliarios en Olavarría.
 * Todos los datos están respaldados por la información oficial del sitio (sitio.ts y procesos.ts).
 */
export const FAQ_INMOBILIARIA: FaqItem[] = [
  {
    pregunta: '¿Dónde queda Lucas Herrera Negocios Inmobiliarios en Olavarría y qué horarios atiende?',
    respuesta:
      'Nuestra oficina está ubicada en Lamadrid 2620, Olavarría, Buenos Aires. Atendemos de lunes a viernes de 9 a 15 hs, por teléfono y WhatsApp al +54 9 2284 52-8910 o por correo a lhnegociosinmobiliarios@gmail.com.',
  },
  {
    pregunta: '¿Qué servicios inmobiliarios ofrecen en Olavarría?',
    respuesta:
      'Trabajamos en alquileres, compra y venta de casas, departamentos, PH, terrenos y locales comerciales en Olavarría, además de tasaciones sin cargo basadas en operaciones reales de cada barrio.',
  },
  {
    pregunta: '¿Qué requisitos y garantías se piden para alquilar una propiedad?',
    respuesta:
      'Según cada unidad publicada, aceptamos recibos de sueldo, seguro de caución o garantía propietaria/familiar. Antes de reservar informamos las condiciones completas y leemos el contrato punto por punto.',
  },
  {
    pregunta: '¿Cómo son los plazos y la actualización de los contratos de alquiler?',
    respuesta:
      'Cada ficha detalla las condiciones vigentes de la propiedad (habitualmente contratos de 24 meses para vivienda o 36 meses para locales comerciales, con actualización trimestral o cuatrimestral por IPC y expensas informadas desde el inicio).',
  },
  {
    pregunta: '¿Tienen casas o departamentos en venta aptos para crédito hipotecario?',
    respuesta:
      'Sí. En el catálogo podés activar el filtro "Apto crédito" para ver inmuebles en venta en Olavarría que cuentan con planos y escritura al día para gestionar créditos hipotecarios.',
  },
  {
    pregunta: '¿Cuánto cuesta solicitar una tasación en Olavarría?',
    respuesta:
      'La tasación es sin cargo y sin compromiso. Analizamos comparables reales cerrados en tu barrio y coordinamos una visita para definir un valor de alquiler o venta realista.',
  },
];

/**
 * Enlaces internos curados hacia vistas pre-filtradas del catálogo y secciones clave.
 * Mejoran la rastreabilidad temática local sin crear páginas duplicadas.
 */
export const ACCESOS_CATALOGO_SEO: AccesoRapidoSeo[] = [
  { label: 'Alquileres en Olavarría', href: '/propiedades?operacion=Alquiler' },
  { label: 'Propiedades en venta en Olavarría', href: '/propiedades?operacion=Venta' },
  { label: 'Casas en Olavarría', href: '/propiedades?tipo=Casa' },
  { label: 'Departamentos en Olavarría', href: '/propiedades?tipo=Departamento' },
  { label: 'Terrenos en Olavarría', href: '/propiedades?tipo=Terreno' },
  { label: 'Propiedades apto crédito', href: '/propiedades?operacion=Venta&credito=1' },
  { label: 'Tasaciones en Olavarría', href: '/tasaciones' },
];

/**
 * Barrios principales de Olavarría usados para enlaces internos discretos en el Footer.
 */
export const BARRIOS_OLAVARRIA_SEO: string[] = [
  'Centro',
  'Los Robles',
  'Luján',
  'Mariano Moreno',
  'Parque Mitre',
  'Pueblo Nuevo',
  'San Vicente',
  'Villa Floresta',
];
