/**
 * Indicador deslizante suave para selectores segmentados (`data-sliding-tabs="pill" | "underline"`).
 *
 * Observa los cambios de la clase `.is-active` mediante MutationObserver y el tamaño del contenedor
 * con ResizeObserver, evitando modificar la lógica propia de cada componente (buscador, mapa,
 * tasaciones, proceso) y manteniendo degradación progresiva si JS no corre.
 */

function sincronizarIndicador(
  contenedor: HTMLElement,
  indicador: HTMLSpanElement,
  modo: string,
  animar: boolean,
) {
  const activo = contenedor.querySelector<HTMLElement>(':scope > button.is-active');
  if (!activo || activo.offsetWidth === 0 || activo.offsetHeight === 0) return;

  if (!animar) {
    indicador.classList.add('is-instant');
  }

  if (modo === 'underline') {
    const inset = 12;
    const width = Math.max(0, activo.offsetWidth - inset * 2);
    indicador.style.width = `${width}px`;
    indicador.style.transform = `translate3d(${activo.offsetLeft + inset}px, 0, 0)`;
  } else {
    indicador.style.width = `${activo.offsetWidth}px`;
    indicador.style.height = `${activo.offsetHeight}px`;
    indicador.style.transform = `translate3d(${activo.offsetLeft}px, ${activo.offsetTop}px, 0)`;
  }

  contenedor.classList.add('has-sliding-indicator');

  if (!animar) {
    window.requestAnimationFrame(() => {
      indicador.classList.remove('is-instant');
    });
  }
}

export function initSelectoresDeslizables() {
  if (typeof window === 'undefined') return;

  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll<HTMLElement>('[data-sliding-tabs]').forEach((contenedor) => {
    if (contenedor.dataset.slidingBound === 'true') return;
    contenedor.dataset.slidingBound = 'true';

    const modo = contenedor.dataset.slidingTabs === 'underline' ? 'underline' : 'pill';
    const indicador = document.createElement('span');
    indicador.className = `sliding-indicator is-${modo}`;
    indicador.setAttribute('aria-hidden', 'true');
    contenedor.prepend(indicador);

    let inicializado = false;
    const actualizar = (animar: boolean) => {
      const activo = contenedor.querySelector<HTMLElement>(':scope > button.is-active');
      if (!activo || activo.offsetWidth === 0) return;
      sincronizarIndicador(contenedor, indicador, modo, animar && inicializado && !reducirMovimiento);
      inicializado = true;
    };

    actualizar(false);

    // Observa cambios en la clase `.is-active` de los botones hijos para deslizar el indicador.
    const mutationObserver = new MutationObserver(() => {
      actualizar(true);
    });
    contenedor.querySelectorAll(':scope > button').forEach((btn) => {
      mutationObserver.observe(btn, { attributes: true, attributeFilter: ['class'] });
    });

    // Recalcula sin salto al redimensionar o al abrir contenedores ocultos (ej. modal móvil del mapa).
    const resizeObserver = new ResizeObserver(() => {
      actualizar(false);
    });
    resizeObserver.observe(contenedor);
  });
}
