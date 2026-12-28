import { BRAND_CONTACT } from '../data/sitio';
import type { Propiedad } from '../types/propiedad';

export function buildWhatsAppUrl(mensaje: string): string {
  return `https://wa.me/${BRAND_CONTACT.whatsappNumber}?text=${encodeURIComponent(mensaje)}`;
}

export function formatCurrencyARS(amount: number): string {
  const rounded = Math.round(amount);
  return `$ ${rounded.toLocaleString('es-AR')}`;
}

// Etiqueta compacta para los pines del mapa: maneja "Consultar" (0), miles ("$ 540k") y millones ("$ 1,25M").
export function formatShortPinLabel(propiedad: Pick<Propiedad, 'moneda' | 'precioNumero'>): string {
  if (!propiedad.precioNumero || propiedad.precioNumero <= 0) return 'Consultar';
  const prefijo = propiedad.moneda === 'ARS' ? '$' : 'USD';
  if (propiedad.precioNumero >= 1_000_000) {
    const millones = (propiedad.precioNumero / 1_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    return `${prefijo} ${millones}M`;
  }
  const miles = Math.round(propiedad.precioNumero / 1000);
  return `${prefijo} ${miles}k`;
}

// Detecta si el espacio exterior corresponde a Balcón o Patio (un PH en planta baja tiene Patio, no Balcón).
export function etiquetaEspacioExterior(p: Pick<Propiedad, 'tipo' | 'titulo'>): 'Balcón' | 'Patio' {
  const esPh = /\bph\b/i.test(p.titulo);
  return p.tipo === 'Departamento' && !esPh ? 'Balcón' : 'Patio';
}

// Devuelve atributos diferenciales reales para chips de tarjeta sin repetir el tipo de inmueble.
export function getHighlights(p: Propiedad): string[] {
  const tags: string[] = [];
  if (p.patio) tags.push(etiquetaEspacioExterior(p));
  if (p.aptoMascotas) tags.push('Apto mascotas');
  if (p.cochera) tags.push('Cochera');
  if (p.parrilla) tags.push('Parrilla');
  if (p.aptoCredito) tags.push('Apto crédito');
  return tags;
}

// Genera la lista legible de características para la ficha a partir de los campos estructurados.
export function obtenerCaracteristicasPropiedad(p: Propiedad): string[] {
  const caracteristicas: string[] = [];
  if (p.metros > 0) caracteristicas.push(`${p.metros} m²`);
  if (p.ambientes > 0) {
    caracteristicas.push(`${p.ambientes} ${p.ambientes === 1 ? 'ambiente' : 'ambientes'}`);
  }
  if (p.habitaciones > 0) {
    caracteristicas.push(`${p.habitaciones} ${p.habitaciones === 1 ? 'dormitorio' : 'dormitorios'}`);
  }
  if (p.banos > 0) {
    caracteristicas.push(`${p.banos} ${p.banos === 1 ? 'baño' : 'baños'}`);
  }
  if (p.cochera) caracteristicas.push('Cochera');
  if (p.patio) caracteristicas.push(etiquetaEspacioExterior(p));
  if (p.parrilla) caracteristicas.push('Parrilla');
  if (p.aptoMascotas) caracteristicas.push('Apto mascotas');
  if (p.aptoCredito) caracteristicas.push('Apto crédito');
  return caracteristicas;
}
