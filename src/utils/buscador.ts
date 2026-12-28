/**
 * Lógica interactiva de BuscadorPropiedades.astro aislada para dejar el componente
 * enfocado en su HTML y CSS.
 */
import { FILTROS_BUSCADOR } from '../data/sitio';
import type {
  ClaveCaracteristica,
  FiltrosBusqueda,
  PropiedadFiltrable,
} from '../types/propiedad';
import { trackEvent } from './analytics';
import {
  admiteFiltrosExtra,
  contarCoincidencias,
  FILTROS_VACIOS,
  serializarFiltrosAURL,
  tieneFiltrosActivos,
} from './filtros';
import { sincronizarSelectorCampo } from './selectores-campo';

const CLAVES_FILTROS = FILTROS_BUSCADOR.map((item) => item.key);

// Formatea un número entero con puntos de miles (ej. 600000 -> "600.000").
function formatearMiles(valor: number): string {
  return valor.toLocaleString('es-AR');
}

// Coloca el cursor justo después de `digitosObjetivo` dígitos dentro de un texto ya formateado.
function posicionarCursorPorDigitos(input: HTMLInputElement, digitosObjetivo: number) {
  const texto = input.value;
  let nuevaPos = texto.length;
  if (digitosObjetivo <= 0) {
    nuevaPos = 0;
  } else {
    let vistos = 0;
    for (let i = 0; i < texto.length; i += 1) {
      if (/\d/.test(texto[i] || '')) vistos += 1;
      if (vistos === digitosObjetivo) {
        nuevaPos = i + 1;
        break;
      }
    }
  }
  try {
    input.setSelectionRange(nuevaPos, nuevaPos);
  } catch {
    // Algunos navegadores móviles no permiten mover el cursor si el input perdió el foco.
  }
}

// Formatea un input numérico con puntos de miles mientras se escribe y resuelve Backspace/Delete junto al punto.
function vincularInputMiles(input: HTMLInputElement, onChange?: (soloDigitos: string) => void) {
  function aplicarDesdeDigitos(soloDigitos: string, digitosAntesDelCursor: number) {
    if (!soloDigitos) {
      input.value = '';
      onChange?.('');
      return;
    }
    input.value = formatearMiles(Number(soloDigitos));
    posicionarCursorPorDigitos(input, digitosAntesDelCursor);
    onChange?.(soloDigitos);
  }

  input.addEventListener('beforeinput', (event) => {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (start === null || end === null || start !== end) return;

    const valor = input.value;
    if (event.inputType === 'deleteContentBackward' && start > 0 && valor[start - 1] === '.') {
      event.preventDefault();
      const digitosAntes = valor.slice(0, start).replace(/[^\d]/g, '');
      const digitosDespues = valor.slice(start).replace(/[^\d]/g, '');
      if (!digitosAntes) return;
      aplicarDesdeDigitos(digitosAntes.slice(0, -1) + digitosDespues, digitosAntes.length - 1);
    } else if (
      event.inputType === 'deleteContentForward' &&
      start < valor.length &&
      valor[start] === '.'
    ) {
      event.preventDefault();
      const digitosAntes = valor.slice(0, start).replace(/[^\d]/g, '');
      const digitosDespues = valor.slice(start + 1).replace(/[^\d]/g, '');
      if (!digitosDespues) return;
      aplicarDesdeDigitos(digitosAntes + digitosDespues.slice(1), digitosAntes.length);
    }
  });

  input.addEventListener('input', () => {
    const posAnterior = input.selectionStart ?? input.value.length;
    const digitosAntes = input.value.slice(0, posAnterior).replace(/[^\d]/g, '').length;
    const soloDigitos = input.value.replace(/[^\d]/g, '');
    aplicarDesdeDigitos(soloDigitos, digitosAntes);
  });
}

// Si el catálogo trae 2+ ciudades, filtra las opciones de Barrio según la ciudad elegida.
function sincronizarOpcionesBarrio(
  barrioSelect: HTMLSelectElement,
  propiedades: PropiedadFiltrable[],
  state: FiltrosBusqueda,
) {
  const ciudadElegida = state.q.trim().toLowerCase();
  const barriosFiltrados = Array.from(
    new Set(
      propiedades
        .filter((p) => !ciudadElegida || (p.ciudad || '').trim().toLowerCase() === ciudadElegida)
        .map((p) => p.barrio.trim())
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, 'es'));

  barrioSelect.innerHTML = '';
  const optTodos = document.createElement('option');
  optTodos.value = '';
  optTodos.textContent = 'Cualquiera';
  barrioSelect.appendChild(optTodos);

  barriosFiltrados.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    barrioSelect.appendChild(opt);
  });

  if (state.barrio && !barriosFiltrados.includes(state.barrio)) {
    state.barrio = '';
  }
  barrioSelect.value = state.barrio;
  sincronizarSelectorCampo(barrioSelect);
}

// En el Hero "Alquiler" es el estado inicial, así que solo mostramos conteo si el usuario tocó algo o cambió filtros.
function debeMostrarConteo(
  mode: 'hero' | 'catalog',
  usuarioModificoFiltro: boolean,
  state: FiltrosBusqueda,
): boolean {
  if (usuarioModificoFiltro) return true;
  if (mode === 'hero') {
    return tieneFiltrosActivos({
      ...state,
      operacion: state.operacion === 'Alquiler' ? 'Todas' : state.operacion,
    });
  }
  return tieneFiltrosActivos(state);
}

function iniciarBuscador(form: HTMLFormElement) {
  const mode = form.dataset.mode === 'catalog' ? 'catalog' : 'hero';
  const maxPrice = Number(form.dataset.maxPrice || '4000000');

  const itemsEl =
    form.querySelector<HTMLScriptElement>('[data-search-items]') ||
    document.querySelector<HTMLScriptElement>('[data-catalog-items]');
  const propiedades: PropiedadFiltrable[] = itemsEl?.textContent
    ? (JSON.parse(itemsEl.textContent) as PropiedadFiltrable[])
    : [];

  const opTabs = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-op-tab]'));
  const primaryGrid = form.querySelector<HTMLElement>('[data-primary-grid]');
  const citySelect = form.querySelector<HTMLSelectElement>('[data-field-city]');
  const tipoSelect = form.querySelector<HTMLSelectElement>('[data-field-tipo]');
  const barrioSelect = form.querySelector<HTMLSelectElement>('[data-field-barrio]');
  const priceField = form.querySelector<HTMLElement>('[data-price-field]');
  const priceLabel = form.querySelector<HTMLElement>('[data-price-label]');
  const pricePrefix = form.querySelector<HTMLElement>('[data-price-prefix]');
  const priceInput = form.querySelector<HTMLInputElement>('[data-field-price]');
  const priceError = form.querySelector<HTMLElement>('[data-price-error]');
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-submit-btn]');
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]');
  const zeroHint = form.querySelector<HTMLElement>('[data-zero-hint]');
  const zeroClearBtn = form.querySelector<HTMLButtonElement>('[data-zero-clear]');
  const moreWrap = form.querySelector<HTMLElement>('[data-more-filters-wrap]');
  const moreBtn = form.querySelector<HTMLButtonElement>('[data-more-filters-toggle]');
  const moreLabel = form.querySelector<HTMLElement>('[data-more-filters-label]');
  const moreCount = form.querySelector<HTMLElement>('[data-more-filters-count]');
  const boxesSection = form.querySelector<HTMLElement>('[data-boxes-section]');
  const ambBtns = form.querySelectorAll<HTMLButtonElement>('[data-amb-box]');
  const featureBtns = form.querySelectorAll<HTMLButtonElement>('[data-feature-box]');

  const state: FiltrosBusqueda = {
    ...FILTROS_VACIOS,
    operacion: mode === 'hero' ? 'Alquiler' : 'Todas',
    ambientes: [],
  };

  let usuarioModificoFiltro = false;

  function mostrarErrorPrecio(mensaje: string) {
    if (!priceError || !priceInput) return;
    priceError.textContent = mensaje;
    priceError.classList.toggle('is-hidden', !mensaje);
    priceInput.setAttribute('aria-invalid', String(Boolean(mensaje)));
  }

  function actualizarContadorEnVivo() {
    if (!submitLabel || !submitBtn) return;

    const total = contarCoincidencias(propiedades, state);
    const mostrarConteo = debeMostrarConteo(mode, usuarioModificoFiltro, state);
    const sinResultados = propiedades.length > 0 && total === 0 && mostrarConteo;

    if (propiedades.length === 0 || !mostrarConteo) {
      submitLabel.textContent = 'Ver propiedades';
    } else if (total === 0) {
      submitLabel.textContent = '0 propiedades';
    } else if (total === 1) {
      submitLabel.textContent = 'Ver 1 propiedad';
    } else {
      submitLabel.textContent = `Ver ${total} propiedades`;
    }

    zeroHint?.classList.toggle('is-hidden', !sinResultados);
    // En el Hero deshabilitamos el envío si da 0 para ahorrar una navegación vacía;
    // en /propiedades queda habilitado para mostrar el estado vacío con el botón "Ver todas".
    submitBtn.disabled = mode === 'hero' && sinResultados;
  }

  // Limpia ambientes y características residenciales (y pliega el acordeón) para tipos como Terreno u Otro.
  function limpiarFiltrosExtra() {
    state.ambientes = [];
    CLAVES_FILTROS.forEach((key) => {
      state[key] = false;
    });
    boxesSection?.classList.remove('is-expanded');
    moreBtn?.setAttribute('aria-expanded', 'false');
    if (moreLabel) moreLabel.textContent = 'Más filtros';
  }

  function actualizarVista() {
    const esTodas = state.operacion === 'Todas';
    const esVenta = state.operacion === 'Venta';
    const soportaExtras = admiteFiltrosExtra(state.tipo);

    opTabs.forEach((btn) => {
      const activo = btn.dataset.opTab === state.operacion;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-selected', String(activo));
      btn.tabIndex = activo ? 0 : -1;
    });

    primaryGrid?.classList.toggle('has-price', !esTodas);
    primaryGrid?.classList.toggle('no-more-filters', !soportaExtras);
    priceField?.classList.toggle('is-hidden', esTodas);
    moreWrap?.classList.toggle('is-hidden', !soportaExtras);
    boxesSection?.classList.toggle('is-hidden', !soportaExtras);

    if (priceLabel && pricePrefix && priceInput) {
      priceLabel.textContent = esVenta ? 'Precio máx. (USD)' : 'Precio máx. ($)';
      pricePrefix.textContent = esVenta ? 'USD' : '$';
      priceInput.placeholder = esVenta ? 'Ej. 180.000' : 'Ej. 600.000';
      priceInput.classList.toggle('is-usd', esVenta);
      priceInput.classList.toggle('is-ars', !esVenta);
    }

    if (citySelect && citySelect.value !== state.q) {
      citySelect.value = state.q;
      sincronizarSelectorCampo(citySelect);
      if (barrioSelect) sincronizarOpcionesBarrio(barrioSelect, propiedades, state);
    }

    if (tipoSelect && tipoSelect.value !== state.tipo) {
      tipoSelect.value = state.tipo;
      sincronizarSelectorCampo(tipoSelect);
    }

    if (barrioSelect && barrioSelect.value !== state.barrio) {
      barrioSelect.value = state.barrio;
      sincronizarSelectorCampo(barrioSelect);
    }

    ambBtns.forEach((btn) => {
      const activo = state.ambientes.includes(Number(btn.dataset.ambBox));
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
      btn.querySelector('.box-check')?.classList.toggle('is-hidden', !activo);
    });

    featureBtns.forEach((btn) => {
      const key = btn.dataset.featureBox as ClaveCaracteristica;
      const soloVenta = btn.dataset.onlyVenta === 'true';
      btn.classList.toggle('is-hidden', soloVenta && !esVenta);

      const activo = Boolean(state[key]) && (!soloVenta || esVenta);
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
      btn.querySelector('.box-check')?.classList.toggle('is-hidden', !activo);
      btn.querySelector('.box-icon')?.classList.toggle('is-hidden', activo);
    });

    const caracteristicasActivas = CLAVES_FILTROS.filter(
      (key) => state[key] && (key !== 'credito' || esVenta),
    ).length;
    const boxesActivos = soportaExtras ? state.ambientes.length + caracteristicasActivas : 0;

    if (moreCount) {
      moreCount.textContent = String(boxesActivos);
      moreCount.classList.toggle('is-hidden', boxesActivos === 0);
    }

    actualizarContadorEnVivo();
  }

  function seleccionarOperacion(nuevaOp: FiltrosBusqueda['operacion']) {
    if (state.operacion === nuevaOp) return;
    usuarioModificoFiltro = true;
    state.operacion = nuevaOp;
    state.precioMax = undefined;
    if (nuevaOp !== 'Venta') state.credito = false;
    if (priceInput) priceInput.value = '';
    mostrarErrorPrecio('');
    actualizarVista();
  }

  opTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      seleccionarOperacion(btn.dataset.opTab as FiltrosBusqueda['operacion']);
    });

    btn.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const siguiente = opTabs[(idx + delta + opTabs.length) % opTabs.length];
      if (!siguiente) return;
      siguiente.focus();
      seleccionarOperacion(siguiente.dataset.opTab as FiltrosBusqueda['operacion']);
    });
  });

  zeroClearBtn?.addEventListener('click', () => {
    const opActual = mode === 'hero' ? state.operacion : 'Todas';
    Object.assign(state, FILTROS_VACIOS, {
      operacion: opActual,
      ambientes: [],
      orden: state.orden,
    });
    usuarioModificoFiltro = false;
    if (priceInput) priceInput.value = '';
    mostrarErrorPrecio('');
    actualizarVista();
    if (mode === 'catalog') {
      form.dispatchEvent(
        new CustomEvent('catalog:apply-filters', {
          bubbles: true,
          detail: { ...state, ambientes: [], pagina: 1 },
        }),
      );
    }
  });

  citySelect?.addEventListener('change', () => {
    usuarioModificoFiltro = true;
    state.q = citySelect.value;
    if (barrioSelect) sincronizarOpcionesBarrio(barrioSelect, propiedades, state);
    actualizarVista();
  });

  tipoSelect?.addEventListener('change', () => {
    usuarioModificoFiltro = true;
    state.tipo = tipoSelect.value || 'Todos';
    if (!admiteFiltrosExtra(state.tipo)) {
      limpiarFiltrosExtra();
    }
    actualizarVista();
  });

  barrioSelect?.addEventListener('change', () => {
    usuarioModificoFiltro = true;
    state.barrio = barrioSelect.value;
    actualizarVista();
  });

  if (priceInput) {
    vincularInputMiles(priceInput, (limpio) => {
      usuarioModificoFiltro = true;
      if (!limpio) {
        state.precioMax = undefined;
        mostrarErrorPrecio('');
        actualizarContadorEnVivo();
        return;
      }

      const monto = Number(limpio);
      if (monto <= 0) {
        state.precioMax = undefined;
        mostrarErrorPrecio('Ingresá un valor mayor a 0.');
        actualizarContadorEnVivo();
        return;
      }
      if (monto > maxPrice) {
        state.precioMax = undefined;
        mostrarErrorPrecio(`El máximo permitido es ${formatearMiles(maxPrice)}.`);
        actualizarContadorEnVivo();
        return;
      }

      state.precioMax = monto;
      mostrarErrorPrecio('');
      actualizarContadorEnVivo();
    });
  }

  moreBtn?.addEventListener('click', () => {
    const abierto = Boolean(boxesSection?.classList.toggle('is-expanded'));
    moreBtn.setAttribute('aria-expanded', String(abierto));
    if (moreLabel) moreLabel.textContent = abierto ? 'Menos filtros' : 'Más filtros';
  });

  ambBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      usuarioModificoFiltro = true;
      const num = Number(btn.dataset.ambBox);
      state.ambientes = state.ambientes.includes(num)
        ? state.ambientes.filter((n) => n !== num)
        : [...state.ambientes, num].sort((a, b) => a - b);
      actualizarVista();
    });
  });

  featureBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      usuarioModificoFiltro = true;
      const key = btn.dataset.featureBox as ClaveCaracteristica;
      state[key] = !state[key];
      actualizarVista();
    });
  });

  form.addEventListener('catalog:sync-form', (event) => {
    const nuevos = (event as CustomEvent<FiltrosBusqueda>).detail;
    if (!nuevos) return;
    Object.assign(state, nuevos, {
      ambientes: [...nuevos.ambientes],
      credito: nuevos.operacion === 'Venta' && nuevos.credito,
    });
    if (!admiteFiltrosExtra(state.tipo)) {
      limpiarFiltrosExtra();
    }
    usuarioModificoFiltro = tieneFiltrosActivos(state);
    if (priceInput) {
      priceInput.value = nuevos.precioMax ? formatearMiles(nuevos.precioMax) : '';
    }
    mostrarErrorPrecio('');
    actualizarVista();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const muestraPrecio = state.operacion !== 'Todas';
    const digitosPrecio = (priceInput?.value || '').replace(/[^\d]/g, '');
    let precioValido: number | undefined = undefined;

    if (muestraPrecio && digitosPrecio !== '') {
      const monto = Number(digitosPrecio);
      if (!Number.isFinite(monto) || monto <= 0 || monto > maxPrice) {
        mostrarErrorPrecio(`Ingresá un monto entre 1 y ${formatearMiles(maxPrice)}.`);
        priceInput?.focus();
        return;
      }
      precioValido = monto;
    }

    mostrarErrorPrecio('');

    const resultado: FiltrosBusqueda = {
      ...state,
      q: (citySelect?.value || state.q).trim(),
      barrio: (barrioSelect?.value || state.barrio).trim(),
      ambientes: [...state.ambientes],
      precioMax: muestraPrecio ? precioValido : undefined,
      credito: state.operacion === 'Venta' && state.credito,
      pagina: 1,
    };

    trackEvent('search_properties', {
      source: mode,
      operacion: resultado.operacion,
      tipo: resultado.tipo,
      ...(resultado.q ? { ciudad: resultado.q } : {}),
      ...(resultado.barrio ? { barrio: resultado.barrio } : {}),
      ...(resultado.ambientes.length > 0 ? { ambientes: resultado.ambientes } : {}),
      ...(resultado.precioMax ? { precio_max: resultado.precioMax } : {}),
      filtros: CLAVES_FILTROS.filter((key) => resultado[key]),
    });

    if (mode === 'hero') {
      const qs = serializarFiltrosAURL(resultado).toString();
      window.location.href = qs ? `/propiedades?${qs}` : '/propiedades';
      return;
    }

    form.dispatchEvent(
      new CustomEvent('catalog:apply-filters', { bubbles: true, detail: resultado }),
    );
  });

  actualizarVista();
}

export function iniciarBuscadores() {
  document.querySelectorAll<HTMLFormElement>('[data-search-form]').forEach(iniciarBuscador);
}
