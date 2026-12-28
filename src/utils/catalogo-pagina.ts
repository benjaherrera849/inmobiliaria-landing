/**
 * Controlador de cliente para /propiedades (filtrado en vivo, ordenamiento y paginación clásica).
 *
 * Aislado en src/utils/ para mantener CatalogoPropiedades.astro enfocado en su HTML/CSS.
 */
import { PROPIEDADES_POR_PAGINA } from '../data/sitio';
import type { FiltrosBusqueda, OrdenCatalogo, PropiedadFiltrable } from '../types/propiedad';
import {
  coincideConFiltros,
  FILTROS_VACIOS,
  ordenarPropiedadesFiltrables,
  parseFiltrosDesdeURL,
  serializarFiltrosAURL,
  tieneFiltrosActivos,
} from './filtros';

// Calcula qué números de página mostrar (con "…" si el catálogo crece a más de 7 páginas).
function calcularPaginasVisibles(actual: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const paginas: (number | 'ellipsis')[] = [1];
  if (actual > 3) paginas.push('ellipsis');
  const inicio = Math.max(2, actual - 1);
  const fin = Math.min(total - 1, actual + 1);
  for (let i = inicio; i <= fin; i += 1) paginas.push(i);
  if (actual < total - 2) paginas.push('ellipsis');
  paginas.push(total);
  return paginas;
}

function renderizarPaginacion(
  paginationNav: HTMLElement | null,
  paginaActual: number,
  totalPaginas: number,
  onSelectPage: (pagina: number) => void,
) {
  if (!paginationNav) return;
  paginationNav.innerHTML = '';

  if (totalPaginas <= 1) {
    paginationNav.classList.add('is-hidden');
    return;
  }

  paginationNav.classList.remove('is-hidden');

  const crearBoton = (
    texto: string,
    destino: number,
    opciones: { activo?: boolean; disabled?: boolean; aria?: string } = {},
  ) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `page-btn tabular-nums${opciones.activo ? ' is-active' : ''}`;
    btn.textContent = texto;
    btn.disabled = Boolean(opciones.disabled);
    if (opciones.aria) btn.setAttribute('aria-label', opciones.aria);
    if (opciones.activo) btn.setAttribute('aria-current', 'page');
    btn.addEventListener('click', () => onSelectPage(destino));
    return btn;
  };

  paginationNav.appendChild(
    crearBoton('Anterior', paginaActual - 1, {
      disabled: paginaActual <= 1,
      aria: 'Página anterior',
    }),
  );

  const numeros = document.createElement('div');
  numeros.className = 'page-numbers';

  calcularPaginasVisibles(paginaActual, totalPaginas).forEach((entrada) => {
    if (entrada === 'ellipsis') {
      const dots = document.createElement('span');
      dots.className = 'page-ellipsis';
      dots.textContent = '…';
      dots.setAttribute('aria-hidden', 'true');
      numeros.appendChild(dots);
    } else {
      numeros.appendChild(
        crearBoton(String(entrada), entrada, {
          activo: entrada === paginaActual,
          aria: `Ir a página ${entrada}`,
        }),
      );
    }
  });

  paginationNav.appendChild(numeros);
  paginationNav.appendChild(
    crearBoton('Siguiente', paginaActual + 1, {
      disabled: paginaActual >= totalPaginas,
      aria: 'Página siguiente',
    }),
  );
}

export function iniciarCatalogoPagina() {
  const page = document.querySelector<HTMLElement>('[data-catalog-page]');
  const dataEl = page?.querySelector<HTMLScriptElement>('[data-catalog-items]');
  if (!page || !dataEl?.textContent) return;

  const items = JSON.parse(dataEl.textContent) as PropiedadFiltrable[];
  const searchForm = page.querySelector<HTMLElement>('[data-search-form]');
  const resultsBar = page.querySelector<HTMLElement>('[data-results-bar]');
  const grid = page.querySelector<HTMLElement>('[data-catalog-grid]');
  const cards = Array.from(page.querySelectorAll<HTMLElement>('[data-property-card]'));
  const cardsById = new Map(cards.map((card) => [card.dataset.propertyId || '', card]));
  const paginationNav = page.querySelector<HTMLElement>('[data-pagination]');
  const countEl = page.querySelector('[data-results-count]');
  const queryChip = page.querySelector<HTMLButtonElement>('[data-query-chip]');
  const queryChipLabel = page.querySelector<HTMLElement>('[data-query-chip-label]');
  const sortDropdown = page.querySelector<HTMLElement>('[data-sort-dropdown]');
  const sortTrigger = page.querySelector<HTMLButtonElement>('[data-sort-trigger]');
  const sortLabel = page.querySelector<HTMLElement>('[data-sort-label]');
  const sortMenu = page.querySelector<HTMLElement>('[data-sort-menu]');
  const sortOptions = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-sort-option]'));
  const clearBtn = page.querySelector('[data-clear-filters]');
  const emptyState = page.querySelector('[data-empty-state]');
  const hasCitySelect = Boolean(searchForm?.querySelector('[data-field-city]'));

  let filtrosActuales: FiltrosBusqueda = { ...FILTROS_VACIOS, ambientes: [] };

  function sincronizarOrdenUI(orden: OrdenCatalogo) {
    sortOptions.forEach((btn) => {
      const activo = btn.dataset.sortOption === orden;
      btn.classList.toggle('is-selected', activo);
      btn.setAttribute('aria-selected', String(activo));
      if (activo && sortLabel) {
        sortLabel.textContent = btn.querySelector('span')?.textContent || 'Relevancia';
      }
    });
  }

  function cerrarMenuOrden(devolverFoco = false) {
    if (!sortMenu || sortMenu.classList.contains('is-hidden')) return;
    sortMenu.classList.add('is-hidden');
    sortTrigger?.setAttribute('aria-expanded', 'false');
    if (devolverFoco) sortTrigger?.focus();
  }

  function aplicarFiltros(
    filtros: FiltrosBusqueda,
    modoHistorial: 'none' | 'push' | 'replace' = 'none',
    hacerScroll = false,
  ) {
    const barrioLower = filtros.barrio.toLowerCase();
    const textoLower = filtros.q.toLowerCase();
    const itemsCoincidentes = ordenarPropiedadesFiltrables(
      items.filter((item) => coincideConFiltros(item, filtros, barrioLower, textoLower)),
      filtros.orden,
    );

    const coincidentes = itemsCoincidentes
      .map((item) => cardsById.get(item.id))
      .filter((card): card is HTMLElement => Boolean(card));

    const totalCoincidentes = coincidentes.length;
    const totalPaginas = Math.max(1, Math.ceil(totalCoincidentes / PROPIEDADES_POR_PAGINA));
    const paginaSegura = Math.min(Math.max(1, filtros.pagina || 1), totalPaginas);
    filtrosActuales = { ...filtros, pagina: paginaSegura };

    const inicio = (paginaSegura - 1) * PROPIEDADES_POR_PAGINA;
    const fin = inicio + PROPIEDADES_POR_PAGINA;
    const visiblesOrdenadas = coincidentes.slice(inicio, fin);
    const visiblesSet = new Set(visiblesOrdenadas);

    // Agrupamos las tarjetas visibles en un DocumentFragment para reordenar con un único reflow del grid.
    if (grid) {
      const fragment = document.createDocumentFragment();
      visiblesOrdenadas.forEach((card) => {
        card.classList.remove('is-hidden');
        fragment.appendChild(card);
      });
      grid.prepend(fragment);
      cards.forEach((card) => {
        if (!visiblesSet.has(card)) {
          card.classList.add('is-hidden');
        }
      });
    }

    sincronizarOrdenUI(filtrosActuales.orden);

    if (countEl) {
      if (totalPaginas > 1) {
        const hasta = Math.min(fin, totalCoincidentes);
        countEl.textContent = `Mostrando ${inicio + 1}–${hasta} de ${totalCoincidentes} propiedades encontradas`;
      } else {
        countEl.textContent = `${totalCoincidentes} ${totalCoincidentes === 1 ? 'propiedad' : 'propiedades'} encontradas`;
      }
    }

    const mostrarChipQ = Boolean(filtrosActuales.q) && !hasCitySelect;
    queryChip?.classList.toggle('is-hidden', !mostrarChipQ);
    if (mostrarChipQ && queryChipLabel) {
      queryChipLabel.textContent = `Búsqueda: "${filtrosActuales.q}"`;
    }

    renderizarPaginacion(paginationNav, paginaSegura, totalPaginas, (destino) => {
      aplicarFiltros({ ...filtrosActuales, pagina: destino }, 'push', true);
    });

    const hayFiltros = tieneFiltrosActivos(filtrosActuales);
    clearBtn?.classList.toggle('is-hidden', !(hayFiltros && totalCoincidentes > 0));
    grid?.classList.toggle('is-hidden', totalCoincidentes === 0);
    emptyState?.classList.toggle('is-hidden', totalCoincidentes > 0);

    if (filtros.operacion === 'Alquiler' || filtros.operacion === 'Venta') {
      window.dispatchEvent(new CustomEvent('process:sync-tab', { detail: filtros.operacion }));
    }

    if (modoHistorial !== 'none') {
      const qs = serializarFiltrosAURL(filtrosActuales).toString();
      const nuevaUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      if (nuevaUrl !== `${window.location.pathname}${window.location.search}`) {
        if (modoHistorial === 'push') {
          window.history.pushState(null, '', nuevaUrl);
        } else {
          window.history.replaceState(null, '', nuevaUrl);
        }
      }
    }

    if (hacerScroll && resultsBar) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultsBar.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function sincronizarDesdeURL() {
    const desdeUrl = parseFiltrosDesdeURL(new URLSearchParams(window.location.search));
    searchForm?.dispatchEvent(new CustomEvent('catalog:sync-form', { detail: desdeUrl }));
    aplicarFiltros(desdeUrl, 'none', false);
  }

  function limpiarTodo() {
    const vacio = { ...FILTROS_VACIOS, ambientes: [] };
    searchForm?.dispatchEvent(new CustomEvent('catalog:sync-form', { detail: vacio }));
    aplicarFiltros(vacio, 'push');
  }

  page.addEventListener('catalog:apply-filters', (event) => {
    const filtros = (event as CustomEvent<FiltrosBusqueda>).detail;
    if (filtros) {
      aplicarFiltros({ ...filtros, orden: filtrosActuales.orden, pagina: 1 }, 'push');
    }
  });

  sortTrigger?.addEventListener('click', () => {
    const abierto = sortMenu && !sortMenu.classList.contains('is-hidden');
    if (abierto) {
      cerrarMenuOrden();
    } else {
      sortMenu?.classList.remove('is-hidden');
      sortTrigger.setAttribute('aria-expanded', 'true');
    }
  });

  sortOptions.forEach((btn) => {
    btn.addEventListener('click', () => {
      const orden = (btn.dataset.sortOption || 'destacadas') as OrdenCatalogo;
      cerrarMenuOrden(true);
      aplicarFiltros({ ...filtrosActuales, orden, pagina: 1 }, 'replace');
    });
  });

  document.addEventListener('click', (event) => {
    if (sortDropdown && !sortDropdown.contains(event.target as Node)) {
      cerrarMenuOrden();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') cerrarMenuOrden(true);
  });

  queryChip?.addEventListener('click', () => {
    const sinQ = { ...filtrosActuales, q: '', pagina: 1 };
    searchForm?.dispatchEvent(new CustomEvent('catalog:sync-form', { detail: sinQ }));
    aplicarFiltros(sinQ, 'push');
  });

  clearBtn?.addEventListener('click', limpiarTodo);
  page.querySelector('[data-empty-reset]')?.addEventListener('click', limpiarTodo);

  // Permite usar los botones Atrás / Adelante del navegador entre páginas y filtros.
  window.addEventListener('popstate', sincronizarDesdeURL);

  sincronizarDesdeURL();
}
