/**
 * Lógica interactiva de FormularioTasacion.astro aislada para mantener el componente enfocado en HTML/CSS.
 *
 * Mantiene actualizado el enlace directo de WhatsApp, adapta "Ambientes" para terrenos,
 * valida campos obligatorios y muestra la vista de confirmación post-envío.
 */
import { notifyToast, trackEvent } from './analytics';
import { buildWhatsAppUrl } from './formato';
import { sincronizarSelectorCampo } from './selectores-campo';

export function iniciarFormularioTasacion() {
  const widget = document.querySelector<HTMLElement>('[data-valuation-widget]');
  if (!widget) return;

  const formView = widget.querySelector('[data-form-view]');
  const summaryView = widget.querySelector('[data-summary-view]');
  const form = widget.querySelector<HTMLFormElement>('[data-valuation-form]');
  const opButtons = widget.querySelectorAll<HTMLButtonElement>('[data-val-op]');
  const tipoSelect = document.getElementById('tas-tipo') as HTMLSelectElement | null;
  const ambSelect = document.getElementById('tas-ambientes') as HTMLSelectElement | null;
  const ambLabel = widget.querySelector('[data-amb-label]');
  const zonaInput = document.getElementById('tas-zona') as HTMLInputElement | null;
  const nombreInput = document.getElementById('tas-nombre') as HTMLInputElement | null;
  const telInput = document.getElementById('tas-telefono') as HTMLInputElement | null;
  const waDirect = widget.querySelector<HTMLAnchorElement>('[data-wa-direct]');
  const waSummary = widget.querySelector<HTMLAnchorElement>('[data-wa-summary]');

  let operacion: 'Alquilar' | 'Vender' = 'Alquilar';

  function actualizarLinkWhatsApp() {
    if (!waDirect) return;
    const tipo = tipoSelect?.value || 'Departamento';
    const ambientes = ambSelect?.value || '';
    const zona = zonaInput?.value.trim() || '';
    const mensaje = `Hola! Quiero solicitar una tasación para ${operacion.toLowerCase()} mi ${tipo.toLowerCase()}${ambientes ? ` (${ambientes})` : ''}${zona ? ` en ${zona}` : ''}.`;
    waDirect.href = buildWhatsAppUrl(mensaje);
  }

  // Si el propietario elige "Terreno", ambientes pasa a opcional y se preselecciona "No aplica".
  function ajustarSiEsTerreno() {
    if (!tipoSelect || !ambSelect || !ambLabel) return;
    const esTerreno = tipoSelect.value === 'Terreno';
    if (esTerreno && !ambSelect.value) ambSelect.value = 'No aplica';
    ambLabel.textContent = esTerreno ? 'Ambientes (opcional)' : 'Ambientes *';
    ambSelect.required = !esTerreno;
    sincronizarSelectorCampo(ambSelect);
  }

  opButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      operacion = btn.dataset.valOp === 'Vender' ? 'Vender' : 'Alquilar';
      opButtons.forEach((otro) => {
        const activo = otro === btn;
        otro.classList.toggle('is-active', activo);
        otro.setAttribute('aria-pressed', String(activo));
      });
      actualizarLinkWhatsApp();
    });
  });

  tipoSelect?.addEventListener('change', () => {
    ajustarSiEsTerreno();
    actualizarLinkWhatsApp();
  });
  ambSelect?.addEventListener('change', actualizarLinkWhatsApp);
  zonaInput?.addEventListener('input', actualizarLinkWhatsApp);

  [waDirect, waSummary].forEach((link) => {
    link?.addEventListener('click', () => {
      trackEvent('click_whatsapp', { source: 'tasaciones' });
    });
  });

  [ambSelect, zonaInput, nombreInput, telInput].forEach((campo) => {
    campo?.addEventListener('input', () => campo.removeAttribute('aria-invalid'));
    campo?.addEventListener('change', () => campo.removeAttribute('aria-invalid'));
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();

    const datos = new FormData(form);
    const tipo = String(datos.get('tipo') || 'Departamento');
    const esTerreno = tipo === 'Terreno';
    const ambientes = String(datos.get('ambientes') || (esTerreno ? 'No aplica' : ''));
    const superficie = String(datos.get('superficie') || '').trim();
    const zona = String(datos.get('zona') || '').trim();
    const nombre = String(datos.get('nombre') || '').trim();
    const telefono = String(datos.get('telefono') || '').trim();

    const faltantes: HTMLElement[] = [];
    if (!esTerreno && !ambientes && ambSelect) faltantes.push(ambSelect);
    if (!zona && zonaInput) faltantes.push(zonaInput);
    if (!nombre && nombreInput) faltantes.push(nombreInput);
    if (!telefono && telInput) faltantes.push(telInput);

    if (faltantes.length > 0) {
      faltantes.forEach((campo) => campo.setAttribute('aria-invalid', 'true'));
      faltantes[0]?.focus();
      notifyToast({
        type: 'error',
        title: 'Completá ambientes, barrio, tu nombre y WhatsApp o teléfono para continuar.',
      });
      return;
    }

    // Punto de integración con backend de tasaciones: enviar `POST` con
    // { operacion, tipo, ambientes, superficie, zona, nombre, telefono, comentario } cuando exista API.
    trackEvent('submit_valuation_form', { operacion, tipo, ambientes, zona });

    notifyToast({
      type: 'success',
      title: 'Solicitud de tasación recibida',
      description: `Gracias ${nombre}. Te contactamos a la brevedad por tu ${tipo.toLowerCase()} en ${zona}.`,
    });

    const ponerTexto = (selector: string, valor: string) => {
      const el = widget.querySelector(selector);
      if (el) el.textContent = valor;
    };

    ponerTexto('[data-sum-zona-text]', zona);
    ponerTexto('[data-sum-telefono-text]', telefono);
    ponerTexto('[data-sum-operacion]', operacion);
    ponerTexto('[data-sum-tipo]', tipo);
    ponerTexto('[data-sum-zona]', zona);
    ponerTexto('[data-sum-ambientes]', ambientes);
    ponerTexto('[data-sum-nombre]', nombre);

    const filaSup = widget.querySelector('[data-sum-superficie-row]');
    filaSup?.classList.toggle('is-hidden', !superficie);
    ponerTexto('[data-sum-superficie]', superficie);

    if (waSummary) {
      const resumen = `Hola! Acabo de enviar una solicitud de tasación en la web:\n- Operación: ${operacion}\n- Tipo: ${tipo}\n- Ambientes: ${ambientes}${superficie ? `\n- Superficie aprox.: ${superficie}` : ''}\n- Zona: ${zona}\n- Nombre: ${nombre}`;
      waSummary.href = buildWhatsAppUrl(resumen);
    }

    formView?.classList.add('is-hidden');
    summaryView?.classList.remove('is-hidden');
  });

  // Permite cargar otra propiedad conservando nombre y teléfono para no reescribirlos.
  widget.querySelector('[data-reset-valuation]')?.addEventListener('click', () => {
    if (ambSelect) ambSelect.value = '';
    if (zonaInput) zonaInput.value = '';
    const sup = document.getElementById('tas-superficie') as HTMLInputElement | null;
    const com = document.getElementById('tas-comentario') as HTMLTextAreaElement | null;
    if (sup) sup.value = '';
    if (com) com.value = '';

    ajustarSiEsTerreno();
    actualizarLinkWhatsApp();
    summaryView?.classList.add('is-hidden');
    formView?.classList.remove('is-hidden');
  });

  actualizarLinkWhatsApp();
}
