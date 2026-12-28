/**
 * Controlador reutilizable de carrusel horizontal con `scroll-snap`.
 *
 * Sincroniza flechas, miniaturas/puntos y swipe táctil entre TarjetaPropiedad.astro
 * y GaleriaPropiedad.astro, agrupando lecturas de scroll en requestAnimationFrame.
 */
import { trackEvent } from './analytics';

export interface OpcionesCarrusel {
  track: HTMLElement | null;
  total: number;
  propertyId: string;
  source: 'card' | 'detail';
  onChange: (indice: number) => void;
}

export interface ControladorCarrusel {
  irAFoto: (siguiente: number) => void;
  sincronizarIndice: (indice: number) => void;
  getActual: () => number;
}

export function vincularCarruselScroll({
  track,
  total,
  propertyId,
  source,
  onChange,
}: OpcionesCarrusel): ControladorCarrusel {
  let actual = 0;
  // Al mover por flecha, punto o miniatura, el scroll suave atraviesa slides intermedios;
  // guardamos el destino para no disparar cambios ni eventos en el medio del recorrido.
  let destino: number | null = null;
  let rafId = 0;

  function sincronizarIndice(indice: number) {
    actual = indice;
    onChange(indice);
  }

  function irAFoto(siguiente: number) {
    if (!track || total <= 1) return;
    const indice = (siguiente + total) % total;
    destino = indice;
    sincronizarIndice(indice);
    track.scrollTo({ left: indice * track.clientWidth, behavior: 'smooth' });
    if (propertyId) {
      trackEvent('gallery_swipe', {
        property_id: propertyId,
        slide_index: indice,
        source,
      });
    }
  }

  if (track && total > 1) {
    const limpiarDestino = () => {
      destino = null;
    };
    track.addEventListener('pointerdown', limpiarDestino);
    track.addEventListener('touchstart', limpiarDestino, { passive: true });

    track.addEventListener(
      'scroll',
      () => {
        if (rafId) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (track.clientWidth === 0) return;

          if (destino !== null) {
            if (Math.abs(track.scrollLeft - destino * track.clientWidth) < 2) destino = null;
            else return;
          }

          const indice = Math.round(track.scrollLeft / track.clientWidth);
          if (indice !== actual && indice >= 0 && indice < total) {
            sincronizarIndice(indice);
            if (propertyId) {
              trackEvent('gallery_swipe', {
                property_id: propertyId,
                slide_index: indice,
                source,
              });
            }
          }
        });
      },
      { passive: true },
    );
  }

  return {
    irAFoto,
    sincronizarIndice,
    getActual: () => actual,
  };
}
