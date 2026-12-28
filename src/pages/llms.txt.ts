import type { APIRoute } from 'astro';
import { FAQ_INMOBILIARIA } from '../data/seo';
import { BRAND_CONTACT } from '../data/sitio';
import { fetchCatalogoPublico, obtenerBarrios } from '../utils/catalogo';
import { getHighlights } from '../utils/formato';

const BARRIOS_CONOCIDOS_OLAVARRIA = [
  'Centro',
  'San Vicente',
  'Pueblo Nuevo',
  'Mariano Moreno',
  'Luján',
  'Parque Mitre',
  'Villa Floresta',
  'Los Robles',
];

export const GET: APIRoute = async ({ site }) => {
  const siteOrigin = (site ?? new URL('https://lucasherrerainmobiliaria.com.ar')).origin;
  const propiedades = await fetchCatalogoPublico();

  const barriosSet = new Set<string>([
    ...obtenerBarrios(propiedades),
    ...BARRIOS_CONOCIDOS_OLAVARRIA,
  ]);
  const barrios = Array.from(barriosSet).sort((a, b) => a.localeCompare(b, 'es'));

  const propiedadesMd = propiedades
    .map((p) => {
      const detalles: string[] = [
        `${p.operacion} · ${p.tipo}`,
        `Barrio: ${p.barrio}, ${p.ciudad || 'Olavarría'}`,
        `Dirección: ${p.ubicacion}`,
        `Precio: ${p.precio}`,
      ];
      if (p.metros > 0) detalles.push(`Superficie: ${p.metros} m²`);
      if (p.ambientes > 0) detalles.push(`${p.ambientes} ambientes`);
      if (p.habitaciones > 0) detalles.push(`${p.habitaciones} dormitorios`);
      if (p.banos > 0) detalles.push(`${p.banos} baños`);

      const highlights = getHighlights(p);
      if (highlights.length > 0) detalles.push(`Características: ${highlights.join(', ')}`);

      return `- [${p.titulo}](${siteOrigin}/propiedad/${p.id}): ${detalles.join(' | ')}. ${p.descripcion}`;
    })
    .join('\n');

  const faqsMd = FAQ_INMOBILIARIA.map((f) => `- **${f.pregunta}**: ${f.respuesta}`).join('\n');

  const matriculaValida =
    BRAND_CONTACT.brokerMatricula && !BRAND_CONTACT.brokerMatricula.includes('XXXX')
      ? `\n- Matrícula profesional: ${BRAND_CONTACT.brokerMatricula}`
      : '';

  const markdown = `# ${BRAND_CONTACT.fullName}

> Inmobiliaria en Olavarría, Buenos Aires especializada en alquileres, compra, venta de casas, departamentos, terrenos y locales comerciales, y tasaciones sin cargo basadas en operaciones reales por barrio.

## Datos de contacto verificados

- Titular: ${BRAND_CONTACT.brokerFullName} (${BRAND_CONTACT.brokerRole})${matriculaValida}
- Dirección: ${BRAND_CONTACT.address}
- Horario de atención: ${BRAND_CONTACT.hours}
- Teléfono y WhatsApp: ${BRAND_CONTACT.phoneDisplay}
- Email: ${BRAND_CONTACT.email}
- Instagram: ${BRAND_CONTACT.instagramUrl}

## Páginas principales

- [Inicio — Inmobiliaria en Olavarría](${siteOrigin}/): buscador de propiedades, destacadas, mapa interactivo por barrios y preguntas frecuentes.
- [Catálogo de propiedades en Olavarría](${siteOrigin}/propiedades): listado completo filtrable por alquiler, venta, tipo de inmueble, barrio, ambientes, presupuesto y apto crédito.
- [Tasaciones en Olavarría](${siteOrigin}/tasaciones): solicitud de tasación sin cargo para alquilar o vender con análisis de comparables reales.

## Servicios en Olavarría

- Alquileres de casas, departamentos, PH y locales comerciales con expensas, plazos, actualización y garantías informadas desde el inicio.
- Compra y venta de propiedades en Olavarría, incluyendo inmuebles aptos para crédito hipotecario.
- Tasaciones inmobiliarias sin cargo ni compromiso basadas en operaciones cerradas en cada zona.

## Barrios de Olavarría donde operamos

${barrios.map((b) => `- ${b}`).join('\n')}

## Preguntas frecuentes

${faqsMd}

## Propiedades disponibles actualmente (${propiedades.length})

${propiedadesMd}
`;

  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
