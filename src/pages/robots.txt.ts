import type { APIRoute } from 'astro';

const CRAWLERS_PERMITIDOS = [
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'Twitterbot',
  'facebookexternalhit',
  '*',
];

export const GET: APIRoute = ({ site }) => {
  const siteOrigin = (site ?? new URL('https://lucasherrerainmobiliaria.com.ar')).origin;
  const reglas = CRAWLERS_PERMITIDOS.map((bot) => `User-agent: ${bot}\nAllow: /`).join('\n\n');
  const cuerpo = `${reglas}\n\nSitemap: ${siteOrigin}/sitemap.xml\n`;

  return new Response(cuerpo, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
