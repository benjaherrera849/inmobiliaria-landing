export type NombreIcono =
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'bath'
  | 'bed-double'
  | 'calculator'
  | 'calendar-check'
  | 'calendar-clock'
  | 'car'
  | 'check'
  | 'check-circle'
  | 'chevron-left'
  | 'chevron-right'
  | 'clipboard-list'
  | 'clock'
  | 'door-open'
  | 'file-check'
  | 'file-signature'
  | 'flame'
  | 'home'
  | 'instagram'
  | 'key-round'
  | 'landmark'
  | 'locate-fixed'
  | 'mail'
  | 'map-pin'
  | 'maximize'
  | 'menu'
  | 'minus'
  | 'paw-print'
  | 'phone'
  | 'plus'
  | 'search'
  | 'search-x'
  | 'send'
  | 'share'
  | 'shield-check'
  | 'sliders'
  | 'sparkles'
  | 'trees'
  | 'trending-up'
  | 'whatsapp'
  | 'x';

export interface ToastMensaje {
  type?: 'success' | 'error';
  title: string;
  description?: string;
  duration?: number;
}

export interface PasoProceso {
  numero: string;
  icon: NombreIcono;
  title: string;
  description: string;
}

export interface BeneficioItem {
  icon: NombreIcono;
  title: string;
  description: string;
}

export interface GuiaOperacion {
  heading: string;
  subtitle: string;
  steps: PasoProceso[];
  highlights: BeneficioItem[];
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface FaqItem {
  pregunta: string;
  respuesta: string;
}

export interface AccesoRapidoSeo {
  label: string;
  href: string;
}
