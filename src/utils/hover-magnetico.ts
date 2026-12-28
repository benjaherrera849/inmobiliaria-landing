/**
 * Efecto magnético con interpolación lineal (LERP) para CTAs espaciados con clase `.advanced-hover`.
 *
 * Solo corre en punteros finos (mouse/trackpad) y respeta `prefers-reduced-motion: reduce`.
 * El loop de `requestAnimationFrame` se activa recién al entrar el cursor y se detiene
 * automáticamente cuando el botón vuelve a reposo para consumir 0% de CPU en inactivo.
 */

interface EstadoMagnetico {
  el: HTMLElement;
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
  rafId: number | null;
  rect: DOMRect | null;
}

const MAX_OFFSET_X = 8;
const MAX_OFFSET_Y = 5;
const PULL_FACTOR = 0.28;
const LERP_FACTOR = 0.16;
const REST_EPSILON = 0.05;

const lerp = (actual: number, objetivo: number, factor: number) =>
  actual + (objetivo - actual) * factor;

const clamp = (valor: number, min: number, max: number) => Math.max(min, Math.min(max, valor));

function aplicarVariables(estado: EstadoMagnetico) {
  const { el, currentX, currentY } = estado;
  el.style.setProperty('--mx', `${currentX.toFixed(2)}px`);
  el.style.setProperty('--my', `${currentY.toFixed(2)}px`);
}

function arrancarLoop(estado: EstadoMagnetico) {
  if (estado.rafId !== null) return;

  const tick = () => {
    estado.currentX = lerp(estado.currentX, estado.targetX, LERP_FACTOR);
    estado.currentY = lerp(estado.currentY, estado.targetY, LERP_FACTOR);

    const cercaDelObjetivo =
      Math.abs(estado.targetX - estado.currentX) < REST_EPSILON &&
      Math.abs(estado.targetY - estado.currentY) < REST_EPSILON;

    if (cercaDelObjetivo) {
      estado.currentX = estado.targetX;
      estado.currentY = estado.targetY;
      aplicarVariables(estado);
      estado.rafId = null;
      return;
    }

    aplicarVariables(estado);
    estado.rafId = window.requestAnimationFrame(tick);
  };

  estado.rafId = window.requestAnimationFrame(tick);
}

export function initHoverMagnetico() {
  if (typeof window === 'undefined') return;

  const tienePunteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefiereMenosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!tienePunteroFino || prefiereMenosMovimiento) return;

  const estados: EstadoMagnetico[] = [];

  document.querySelectorAll<HTMLElement>('.advanced-hover').forEach((el) => {
    if (el.dataset.magneticBound === 'true') return;
    el.dataset.magneticBound = 'true';

    const estado: EstadoMagnetico = {
      el,
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      rafId: null,
      rect: null,
    };
    estados.push(estado);

    // Cacheamos el rect al entrar el cursor para no forzar layout reads en cada pointermove.
    el.addEventListener('pointerenter', () => {
      estado.rect = el.getBoundingClientRect();
    });

    el.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (!estado.rect) estado.rect = el.getBoundingClientRect();
      const rect = estado.rect;
      const centerX = rect.left + rect.width / 2 - estado.currentX;
      const centerY = rect.top + rect.height / 2 - estado.currentY;

      estado.targetX = clamp((event.clientX - centerX) * PULL_FACTOR, -MAX_OFFSET_X, MAX_OFFSET_X);
      estado.targetY = clamp((event.clientY - centerY) * PULL_FACTOR, -MAX_OFFSET_Y, MAX_OFFSET_Y);
      arrancarLoop(estado);
    });

    const resetear = () => {
      estado.targetX = 0;
      estado.targetY = 0;
      estado.rect = null;
      arrancarLoop(estado);
    };

    el.addEventListener('pointerleave', resetear);
    el.addEventListener('pointercancel', resetear);
  });

  if (estados.length > 0) {
    const invalidarRects = () => {
      for (const estado of estados) estado.rect = null;
    };
    window.addEventListener('scroll', invalidarRects, { passive: true });
    window.addEventListener('resize', invalidarRects, { passive: true });
  }
}
