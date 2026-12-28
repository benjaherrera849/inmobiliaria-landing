import type { BeneficioItem, GuiaOperacion, PasoProceso } from '../types/ui';

export const beneficiosPuenteHome: BeneficioItem[] = [
  {
    icon: 'calculator',
    title: 'Valor real por barrio',
    description:
      'Comparamos operaciones cerradas en tu barrio de Olavarría para no malvender ni frenar el alquiler.',
  },
  {
    icon: 'key-round',
    title: 'Alquiler sin dolores de cabeza',
    description:
      'Selección de inquilinos, verificación de garantías y contratos claros de principio a fin.',
  },
  {
    icon: 'shield-check',
    title: 'Sin compromiso ni letra chica',
    description: 'Te contamos el paso a paso y nuestros honorarios antes de publicar tu propiedad.',
  },
];

export const guiasOperacion: Record<'Alquiler' | 'Venta', GuiaOperacion> = {
  Alquiler: {
    heading: 'Cómo funciona alquilar con nosotros',
    subtitle: 'Te acompañamos desde la visita hasta las llaves, con requisitos claros.',
    steps: [
      {
        numero: '01',
        icon: 'search',
        title: 'Elegís y coordinamos visita',
        description:
          'Seleccionás las propiedades que te interesan y coordinamos recorridas presenciales en horarios flexibles, sin registro previo.',
      },
      {
        numero: '02',
        icon: 'shield-check',
        title: 'Revisamos requisitos y garantías',
        description:
          'Te detallamos documentación, opciones de garantía (recibos de sueldo, caución o propietaria) y condiciones de actualización.',
      },
      {
        numero: '03',
        icon: 'file-signature',
        title: 'Reserva y firma de contrato',
        description:
          'Aprobada la documentación, reservamos la unidad y preparamos el contrato con lectura previa punto por punto antes de firmar.',
      },
      {
        numero: '04',
        icon: 'key-round',
        title: 'Entrega de llaves y seguimiento',
        description:
          'Realizamos el inventario de ingreso, entregamos las llaves y seguimos disponibles durante todo el contrato ante cualquier necesidad.',
      },
    ],
    highlights: [
      {
        icon: 'calendar-check',
        title: 'Visitas ágiles en Olavarría',
        description: 'Coordinación directa por WhatsApp con el asesor a cargo de la propiedad.',
      },
      {
        icon: 'file-check',
        title: 'Condiciones claras antes de reservar',
        description:
          'Conocés plazos, actualización y requisitos antes de tomar cualquier decisión.',
      },
    ],
  },
  Venta: {
    heading: 'Cómo funciona comprar una propiedad',
    subtitle: 'Acompañamiento integral y seguridad jurídica en cada etapa de tu compra.',
    steps: [
      {
        numero: '01',
        icon: 'home',
        title: 'Selección y recorrida personalizada',
        description:
          'Definimos juntos barrio, presupuesto y necesidades (incluyendo aptitud para crédito hipotecario) y visitamos las mejores opciones.',
      },
      {
        numero: '02',
        icon: 'file-check',
        title: 'Chequeo documental y oferta',
        description:
          'Verificamos títulos, planos y estado legal del inmueble, y te asesoramos para presentar una oferta formal respaldada.',
      },
      {
        numero: '03',
        icon: 'landmark',
        title: 'Boleto o gestión de crédito',
        description:
          'Coordinamos la firma del boleto de compraventa o el circuito bancario si operás con crédito hipotecario, cuidando plazos y cláusulas.',
      },
      {
        numero: '04',
        icon: 'key-round',
        title: 'Escrituración y entrega de llaves',
        description:
          'Articulamos con la escribanía hasta el día de la firma de la escritura traslativa de dominio y la entrega efectiva de las llaves.',
      },
    ],
    highlights: [
      {
        icon: 'shield-check',
        title: 'Documentación verificada',
        description:
          'Trabajamos con propiedades listas para escriturar y asesoramiento transparente.',
      },
      {
        icon: 'landmark',
        title: 'Opciones apto crédito',
        description:
          'Identificamos inmuebles con planos y escritura al día para créditos hipotecarios.',
      },
    ],
  },
};

export const pasosTasacion: PasoProceso[] = [
  {
    numero: '01',
    icon: 'clipboard-list',
    title: 'Nos contás sobre tu propiedad',
    description:
      'Completás los datos básicos en menos de 2 minutos: barrio, tipo de inmueble y si querés alquilar o vender.',
  },
  {
    numero: '02',
    icon: 'trending-up',
    title: 'Analizamos comparables reales',
    description:
      'Evaluamos operaciones recientes cerradas en tu misma cuadra o zona para darte un rango realista, sin inflar precios.',
  },
  {
    numero: '03',
    icon: 'home',
    title: 'Visita y estrategia clara',
    description:
      'Coordinamos una visita sin costo, evaluamos el estado general del inmueble y definimos la mejor estrategia de publicación.',
  },
  {
    numero: '04',
    icon: 'key-round',
    title: 'Publicación y gestión integral',
    description:
      'Fotos cuidadas, filtrado de interesados, verificación de garantías y seguimiento transparente hasta la firma.',
  },
];

export const beneficiosTasacion: BeneficioItem[] = [
  {
    icon: 'shield-check',
    title: 'Alquiler seguro',
    description:
      'Validamos recibos de sueldo, seguros de caución y antecedentes antes de cada reserva.',
  },
  {
    icon: 'calculator',
    title: 'Honorarios transparentes',
    description:
      'Sin sorpresas ni costos ocultos: sabés exactamente qué incluye la administración o venta desde el día uno.',
  },
  {
    icon: 'check-circle',
    title: 'Respuesta en el día',
    description:
      'Lucas se comunica directo por WhatsApp o teléfono para coordinar sin vueltas.',
  },
];
