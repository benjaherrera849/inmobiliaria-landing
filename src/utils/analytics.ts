import type { AnalyticsEventMap } from '../types/analitica';
import type { ToastMensaje } from '../types/ui';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

// Empuja eventos estructurados a window.dataLayer (compatible con Google Tag Manager).
// Si GTM no está configurado en .env, igual queda registrado en memoria sin lanzar errores.
export function trackEvent<K extends keyof AnalyticsEventMap>(
  event: K,
  payload: AnalyticsEventMap[K],
) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

// Dispara el evento global que escucha Toast.astro para mostrar avisos arriba a la derecha.
export function notifyToast(detail: ToastMensaje) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('app:toast', { detail }));
}
