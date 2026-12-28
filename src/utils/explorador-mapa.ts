/**
 * Lógica interactiva de ExploradorMapa.astro aislada para mantener el componente enfocado en HTML/CSS.
 *
 * Sincroniza filtros de operación y zona, la tarjeta de vista previa (desktop y móvil),
 * los controles de zoom/recentrado y la carga diferida de Leaflet mediante IntersectionObserver.
 */
import type { PropiedadMapa } from '../types/propiedad';
import { trackEvent } from './analytics';
import { crearMapaCiudad, type ControladorMapa } from './mapa-leaflet';

interface PreviewRefs {
  img: HTMLImageElement | null;
  op: Element | null;
  barrio: Element | null;
  title: Element | null;
  price: Element | null;
  specs: Element | null;
  suffix: Element | null;
  link: HTMLAnchorElement | null;
}

export function iniciarExploradorMapa() {
  const explorer = document.querySelector<HTMLElement>('[data-map-explorer]');
  const dataEl = explorer?.querySelector<HTMLScriptElement>('[data-map-items]');
  if (!explorer || !dataEl?.textContent) return;

  const todas = JSON.parse(dataEl.textContent) as PropiedadMapa[];
  let zonaActual = 'Todas';
  let opActual: 'Todas' | 'Alquiler' | 'Venta' = 'Todas';
  let idActivo: string | null = todas[0]?.id ?? null;

  const desktopCanvas = explorer.querySelector<HTMLElement>('[data-desktop-map]');
  const mobilePreviewCanvas = explorer.querySelector<HTMLElement>('[data-mobile-preview-map]');
  const mobileFullCanvas = explorer.querySelector<HTMLElement>('[data-mobile-full-map]');
  const mobileModal = explorer.querySelector<HTMLElement>('[data-mobile-modal]');
  const openMobileBtn = explorer.querySelector<HTMLButtonElement>('[data-open-mobile-map]');
  const closeMobileBtn = explorer.querySelector<HTMLButtonElement>('[data-close-mobile-map]');
  const visibleCountEl = explorer.querySelector('[data-visible-count]');
  const opButtons = explorer.querySelectorAll<HTMLButtonElement>('[data-map-op]');
  const zoneButtons = explorer.querySelectorAll<HTMLButtonElement>('[data-zone-btn]');
  const listItems = explorer.querySelectorAll<HTMLLIElement>('[data-list-item]');
  const listButtons = explorer.querySelectorAll<HTMLButtonElement>('[data-select-pin]');

  // Cachea las referencias DOM de las tarjetas preview (desktop y móvil) una sola vez al iniciar.
  const previewRefs: PreviewRefs[] = Array.from(
    explorer.querySelectorAll<HTMLElement>('[data-preview]'),
  ).map((card) => ({
    img: card.querySelector<HTMLImageElement>('[data-preview-img]'),
    op: card.querySelector('[data-preview-op]'),
    barrio: card.querySelector('[data-preview-barrio]'),
    title: card.querySelector('[data-preview-title]'),
    price: card.querySelector('[data-preview-price]'),
    specs: card.querySelector('[data-preview-specs]'),
    suffix: card.querySelector('[data-preview-suffix]'),
    link: card.querySelector<HTMLAnchorElement>('[data-preview-link]'),
  }));

  let mapaDesktop: ControladorMapa | null = null;
  let mapaPreviewMovil: ControladorMapa | null = null;
  let mapaModalMovil: ControladorMapa | null = null;
  let iniciandoDesktop = false;
  let iniciandoPreviewMovil = false;
  let overflowAnterior = '';

  const visibles = () =>
    todas.filter(
      (item) =>
        (opActual === 'Todas' || item.operacion === opActual) &&
        (zonaActual === 'Todas' || item.zona === zonaActual),
    );

  function actualizarTarjetaPreview(item: PropiedadMapa | null) {
    if (!item) return;
    const specsText = `${item.metros} m²${item.ambientes > 0 ? ` · ${item.ambientes} amb.` : ''}`;

    previewRefs.forEach((refs) => {
      if (refs.img) {
        refs.img.src = item.imagen;
        refs.img.alt = item.titulo;
      }
      if (refs.op) refs.op.textContent = item.operacion;
      if (refs.barrio) refs.barrio.textContent = item.barrio;
      if (refs.title) refs.title.textContent = item.titulo;
      if (refs.price) refs.price.textContent = item.precioTexto;
      if (refs.specs) refs.specs.textContent = specsText;
      refs.suffix?.classList.toggle('is-hidden', !item.esAlquiler);
      if (refs.link) refs.link.href = `/propiedad/${item.id}`;
    });
  }

  function sincronizar(
    opciones: { encuadrar?: boolean; enfocarPin?: boolean; resetActivo?: boolean } = {},
  ) {
    const lista = visibles();
    const activa = opciones.resetActivo
      ? (lista[0] ?? null)
      : (lista.find((item) => item.id === idActivo) ?? lista[0] ?? null);
    idActivo = activa?.id ?? null;

    opButtons.forEach((btn) => {
      const activo = btn.dataset.mapOp === opActual;
      btn.classList.toggle('is-active', activo);
      btn.setAttribute('aria-pressed', String(activo));
    });

    zoneButtons.forEach((btn) =>
      btn.classList.toggle('is-active', btn.dataset.zoneBtn === zonaActual),
    );
    if (visibleCountEl) visibleCountEl.textContent = String(lista.length);

    listItems.forEach((li) => {
      const coincideOp = opActual === 'Todas' || li.dataset.itemOp === opActual;
      const coincideZona = zonaActual === 'Todas' || li.dataset.itemZona === zonaActual;
      li.classList.toggle('is-hidden', !(coincideOp && coincideZona));
    });
    listButtons.forEach((btn) =>
      btn.classList.toggle('is-active', btn.dataset.selectPin === idActivo),
    );

    actualizarTarjetaPreview(activa);

    mapaDesktop?.renderPins(lista, idActivo);
    if (opciones.encuadrar) mapaDesktop?.fitItems(lista);
    else if (opciones.enfocarPin) mapaDesktop?.panToItem(activa);

    mapaPreviewMovil?.renderPins(todas, idActivo);

    mapaModalMovil?.renderPins(lista, idActivo);
    if (opciones.encuadrar) mapaModalMovil?.fitItems(lista);
    else if (opciones.enfocarPin) mapaModalMovil?.panToItem(activa);
  }

  function alTocarPin(id: string, esModalMovil: boolean) {
    idActivo = id;
    const prop = todas.find((item) => item.id === id);
    if (prop) {
      trackEvent('map_pin_click', {
        property_id: prop.id,
        barrio: prop.barrio,
        expanded_mobile: esModalMovil,
      });
    }
    sincronizar({ enfocarPin: true });
  }

  async function iniciarMapaVisible() {
    const lista = visibles();

    if (
      desktopCanvas &&
      !mapaDesktop &&
      !iniciandoDesktop &&
      window.matchMedia('(min-width: 768px)').matches
    ) {
      iniciandoDesktop = true;
      try {
        mapaDesktop = await crearMapaCiudad(desktopCanvas, {
          interactive: true,
          topPadding: 78,
          items: todas,
          onPinClick: (id) => alTocarPin(id, false),
        });
        mapaDesktop.invalidate();
        mapaDesktop.renderPins(lista, idActivo);
        mapaDesktop.fitItems(lista, true);
      } finally {
        iniciandoDesktop = false;
      }
    }

    if (
      mobilePreviewCanvas &&
      !mapaPreviewMovil &&
      !iniciandoPreviewMovil &&
      window.matchMedia('(max-width: 767px)').matches
    ) {
      iniciandoPreviewMovil = true;
      try {
        mapaPreviewMovil = await crearMapaCiudad(mobilePreviewCanvas, {
          interactive: false,
          topPadding: 24,
          items: todas,
        });
        mapaPreviewMovil.invalidate();
        mapaPreviewMovil.renderPins(todas, idActivo);
        mapaPreviewMovil.fitItems(todas, true);
      } finally {
        iniciandoPreviewMovil = false;
      }
    }
  }

  async function abrirModalMovil() {
    if (!mobileModal) return;
    overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileModal.classList.remove('is-hidden');
    closeMobileBtn?.focus();
    trackEvent('map_expand_mobile', { total_pins: todas.length });

    if (mobileFullCanvas && !mapaModalMovil) {
      mapaModalMovil = await crearMapaCiudad(mobileFullCanvas, {
        interactive: true,
        topPadding: 24,
        items: todas,
        onPinClick: (id) => alTocarPin(id, true),
      });
    }

    const lista = visibles();
    mapaModalMovil?.invalidate();
    mapaModalMovil?.renderPins(lista, idActivo);
    mapaModalMovil?.fitItems(lista, true);
  }

  function cerrarModalMovil() {
    if (!mobileModal || mobileModal.classList.contains('is-hidden')) return;
    mobileModal.classList.add('is-hidden');
    document.body.style.overflow = overflowAnterior;
    openMobileBtn?.focus();
  }

  // Mantiene el foco de teclado dentro del modal fullscreen en móvil (focus trap simple).
  mobileModal?.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || mobileModal.classList.contains('is-hidden')) return;
    const focusables = Array.from(
      mobileModal.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;

    const primero = focusables[0];
    const ultimo = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === primero) {
      event.preventDefault();
      ultimo?.focus();
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault();
      primero?.focus();
    }
  });

  opButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nuevaOp = btn.dataset.mapOp;
      opActual = nuevaOp === 'Alquiler' || nuevaOp === 'Venta' ? nuevaOp : 'Todas';
      sincronizar({ encuadrar: true, resetActivo: true });
    });
  });

  zoneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      zonaActual = btn.dataset.zoneBtn || 'Todas';
      sincronizar({ encuadrar: true, resetActivo: true });
    });
  });

  listButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      idActivo = btn.dataset.selectPin || null;
      sincronizar({ enfocarPin: true });
    });
  });

  openMobileBtn?.addEventListener('click', () => {
    void abrirModalMovil();
  });
  closeMobileBtn?.addEventListener('click', cerrarModalMovil);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarModalMovil();
  });

  explorer.querySelectorAll<HTMLButtonElement>('[data-map-zoom-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      (btn.dataset.mapZoomIn === 'mobile' ? mapaModalMovil : mapaDesktop)?.zoomIn();
    });
  });
  explorer.querySelectorAll<HTMLButtonElement>('[data-map-zoom-out]').forEach((btn) => {
    btn.addEventListener('click', () => {
      (btn.dataset.mapZoomOut === 'mobile' ? mapaModalMovil : mapaDesktop)?.zoomOut();
    });
  });
  explorer.querySelectorAll<HTMLButtonElement>('[data-map-recenter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      (btn.dataset.mapRecenter === 'mobile' ? mapaModalMovil : mapaDesktop)?.fitItems(visibles());
    });
  });

  // Descarga Leaflet recién cuando el usuario se acerca a 320px del mapa para no cargar el Home inicial.
  const observador = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observador.disconnect();
        void iniciarMapaVisible();
      }
    },
    { rootMargin: '320px 0px' },
  );
  observador.observe(explorer);

  window.matchMedia('(min-width: 768px)').addEventListener('change', (e) => {
    if (e.matches) cerrarModalMovil();
    void iniciarMapaVisible();
  });
}
