/**
 * Controlador reutilizable para SelectorCampo.astro (menú desplegable personalizado con estética
 * unificada al selector de ordenamiento de /propiedades).
 *
 * Mantiene un <select> nativo oculto sincronizado para preservar FormData, eventos `change`,
 * `aria-invalid`, etiquetas <label for="..."> y opciones dinámicas (ej. barrios por ciudad).
 */

const CHECK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="icono select-check"><path d="M20 6 9 17l-5-5"/></svg>';

const instanciasAbiertas = new Set<() => void>();
let globalesInicializados = false;

function cerrarTodos(excepto?: () => void) {
  instanciasAbiertas.forEach((cerrar) => {
    if (cerrar !== excepto) cerrar();
  });
}

function pintarDesdeSelect(wrapper: HTMLElement, select: HTMLSelectElement) {
  const valueEl = wrapper.querySelector<HTMLElement>('[data-select-value]');
  const menu = wrapper.querySelector<HTMLElement>('[data-select-menu]');
  if (!valueEl || !menu) return;

  const opciones = Array.from(select.options);
  const actual = select.selectedOptions[0] ?? opciones[0];
  valueEl.textContent = actual?.textContent?.trim() || '';
  valueEl.classList.toggle('is-placeholder', actual?.value === '' && select.required);

  // Reconstruye la lista de botones si cambió la cantidad o valores de <option> (ej. barrios por ciudad).
  const botonesExistentes = Array.from(
    menu.querySelectorAll<HTMLButtonElement>('[data-select-option]'),
  );
  const mismaLista =
    botonesExistentes.length === opciones.length &&
    botonesExistentes.every(
      (btn, idx) =>
        btn.dataset.selectOption === opciones[idx]?.value &&
        btn.querySelector('span')?.textContent === opciones[idx]?.textContent?.trim(),
    );

  if (!mismaLista) {
    menu.innerHTML = '';
    const fragment = document.createDocumentFragment();
    opciones.forEach((opt) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'none');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'option');
      btn.className = 'select-option';
      btn.dataset.selectOption = opt.value;

      const texto = document.createElement('span');
      texto.textContent = opt.textContent?.trim() || '';
      btn.appendChild(texto);
      btn.insertAdjacentHTML('beforeend', CHECK_SVG);

      li.appendChild(btn);
      fragment.appendChild(li);
    });
    menu.appendChild(fragment);
  }

  menu.querySelectorAll<HTMLButtonElement>('[data-select-option]').forEach((btn) => {
    const seleccionado = btn.dataset.selectOption === select.value;
    btn.classList.toggle('is-selected', seleccionado);
    btn.setAttribute('aria-selected', String(seleccionado));
  });
}

// Permite que buscador.ts o formulario-tasacion.ts sincronicen la vista tras cambiar select.value por código.
export function sincronizarSelectorCampo(select: HTMLSelectElement | null) {
  const wrapper = select?.closest<HTMLElement>('[data-custom-select]');
  if (wrapper && select) pintarDesdeSelect(wrapper, select);
}

function vincularSelector(wrapper: HTMLElement) {
  if (wrapper.dataset.selectBound === 'true') return;
  wrapper.dataset.selectBound = 'true';

  const select = wrapper.querySelector<HTMLSelectElement>('[data-select-native]');
  const trigger = wrapper.querySelector<HTMLButtonElement>('[data-select-trigger]');
  const menu = wrapper.querySelector<HTMLElement>('[data-select-menu]');
  if (!select || !trigger || !menu) return;

  function cerrar(devolverFoco = false) {
    if (menu?.classList.contains('is-hidden')) return;
    menu?.classList.add('is-hidden');
    trigger?.setAttribute('aria-expanded', 'false');
    wrapper.classList.remove('is-open');
    instanciasAbiertas.delete(cerrarSilencioso);
    if (devolverFoco) trigger?.focus();
  }

  const cerrarSilencioso = () => cerrar(false);

  function abrir() {
    cerrarTodos(cerrarSilencioso);
    pintarDesdeSelect(wrapper, select!);
    menu?.classList.remove('is-hidden');
    trigger?.setAttribute('aria-expanded', 'true');
    wrapper.classList.add('is-open');
    instanciasAbiertas.add(cerrarSilencioso);
  }

  function seleccionarValor(valor: string) {
    const cambio = select!.value !== valor;
    select!.value = valor;
    pintarDesdeSelect(wrapper, select!);
    cerrar(true);
    if (cambio) {
      select!.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  trigger.addEventListener('click', () => {
    const abierto = !menu.classList.contains('is-hidden');
    if (abierto) cerrar();
    else abrir();
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (menu.classList.contains('is-hidden')) abrir();
      const opciones = Array.from(menu.querySelectorAll<HTMLButtonElement>('[data-select-option]'));
      const seleccionada =
        opciones.find((b) => b.classList.contains('is-selected')) ?? opciones[0];
      seleccionada?.focus();
    }
  });

  menu.addEventListener('click', (event) => {
    const btn = (event.target as Element | null)?.closest<HTMLButtonElement>(
      '[data-select-option]',
    );
    if (!btn) return;
    seleccionarValor(btn.dataset.selectOption ?? '');
  });

  menu.addEventListener('keydown', (event) => {
    const opciones = Array.from(menu.querySelectorAll<HTMLButtonElement>('[data-select-option]'));
    const actualIdx = opciones.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const siguiente = opciones[(actualIdx + delta + opciones.length) % opciones.length];
      siguiente?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      opciones[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      opciones[opciones.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      cerrar();
    }
  });

  // Redirige el foco al botón visual si se hace clic en <label for="..."> o si un script llama select.focus().
  select.addEventListener('focus', () => {
    trigger.focus();
  });

  // Refleja cambios en aria-invalid del <select> nativo sobre el botón visible.
  const attrObserver = new MutationObserver(() => {
    const invalido = select.getAttribute('aria-invalid');
    if (invalido) trigger.setAttribute('aria-invalid', invalido);
    else trigger.removeAttribute('aria-invalid');
  });
  attrObserver.observe(select, { attributes: true, attributeFilter: ['aria-invalid'] });

  pintarDesdeSelect(wrapper, select);
}

export function initSelectoresCampo() {
  document.querySelectorAll<HTMLElement>('[data-custom-select]').forEach(vincularSelector);

  if (globalesInicializados) return;
  globalesInicializados = true;

  document.addEventListener('click', (event) => {
    if (instanciasAbiertas.size === 0) return;
    const dentro = (event.target as Element | null)?.closest('[data-custom-select]');
    if (!dentro) cerrarTodos();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && instanciasAbiertas.size > 0) {
      cerrarTodos();
    }
  });
}
