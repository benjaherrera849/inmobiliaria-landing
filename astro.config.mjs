import { defineConfig } from 'astro/config';

const siteUrl = process.env.PUBLIC_SITE_URL || 'https://lucasherrerainmobiliaria.com.ar';

export default defineConfig({
  site: siteUrl,
  output: 'static',
  build: {
    format: 'directory',
  },
  // Pre-empaqueta Leaflet al arrancar `astro dev` para evitar 504 (Outdated Optimize Dep)
  // cuando se importa dinámicamente al scrollear hasta el mapa.
  vite: {
    optimizeDeps: {
      include: ['leaflet'],
    },
  },
});
