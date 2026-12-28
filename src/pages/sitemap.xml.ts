import type { APIRoute } from 'astro';
import { fetchCatalogoPublico } from '../utils/catalogo';

function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const siteOrigin = (site ?? new URL('https://lucasherrerainmobiliaria.com.ar')).origin;
  const propiedades = await fetchCatalogoPublico();

  const rutasEstaticas = [`${siteOrigin}/`, `${siteOrigin}/propiedades`, `${siteOrigin}/tasaciones`];
  const rutasPropiedades = propiedades.map((p) => `${siteOrigin}/propiedad/${encodeURIComponent(p.id)}`);
  const todas = [...rutasEstaticas, ...rutasPropiedades];

  const urlsXml = todas
    .map((loc) => `  <url>\n    <loc>${escaparXml(loc)}</loc>\n  </url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
