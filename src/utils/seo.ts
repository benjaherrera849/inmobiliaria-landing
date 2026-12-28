import { BRAND_CONTACT } from '../data/sitio';
import type { Propiedad } from '../types/propiedad';
import type { BreadcrumbItem } from '../types/ui';

/**
 * Resuelve una ruta o URL relativa respecto al dominio del sitio manteniendo `/` en la raíz
 * y eliminando la barra final en subrutas para alinear canonicals con `drop-trailing-slash`.
 */
export function normalizarUrlCanonica(pathOrUrl: string, siteBase: URL): string {
  const url = new URL(pathOrUrl, siteBase);
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.replace(/\/+$/, '');
  }
  return url.toString();
}

/**
 * Entidad principal del negocio (RealEstateAgent) basada únicamente en datos verificados de BRAND_CONTACT.
 */
export function construirEntidadInmobiliaria(
  siteOrigin: string,
  logoUrl: string,
  imageUrl: string,
): Record<string, unknown> {
  return {
    '@type': 'RealEstateAgent',
    '@id': `${siteOrigin}/#organization`,
    name: BRAND_CONTACT.fullName,
    alternateName: 'Inmobiliaria Lucas Herrera Olavarría',
    description:
      'Inmobiliaria en Olavarría, Buenos Aires especializada en alquileres, compra, venta de casas, departamentos, terrenos y locales, y tasaciones sin cargo.',
    url: `${siteOrigin}/`,
    logo: {
      '@type': 'ImageObject',
      url: logoUrl,
    },
    image: imageUrl,
    telephone: BRAND_CONTACT.phoneDisplay,
    email: BRAND_CONTACT.email,
    sameAs: [BRAND_CONTACT.instagramUrl],
    founder: {
      '@type': 'Person',
      name: BRAND_CONTACT.brokerFullName,
      jobTitle: BRAND_CONTACT.brokerRole,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Lamadrid 2620',
      addressLocality: 'Olavarría',
      addressRegion: 'Buenos Aires',
      addressCountry: 'AR',
    },
    areaServed: {
      '@type': 'City',
      name: 'Olavarría',
      containedInPlace: {
        '@type': 'AdministrativeArea',
        name: 'Buenos Aires',
      },
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '15:00',
      },
    ],
  };
}

/**
 * Entidad WebSite vinculada a la organización e incluyendo SearchAction hacia el buscador del catálogo.
 */
export function construirWebSiteSchema(siteOrigin: string): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${siteOrigin}/#website`,
    url: `${siteOrigin}/`,
    name: BRAND_CONTACT.fullName,
    inLanguage: 'es-AR',
    publisher: { '@id': `${siteOrigin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteOrigin}/propiedades?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Genera el nodo BreadcrumbList 1-indexado usando la URL canónica de la página para el último ítem.
 */
export function construirBreadcrumbSchema(
  items: BreadcrumbItem[],
  siteOrigin: string,
  pageUrl: string,
): Record<string, unknown> {
  const baseUrl = new URL(siteOrigin);
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      item: item.href ? normalizarUrlCanonica(item.href, baseUrl) : pageUrl,
    })),
  };
}

/**
 * Genera los nodos CollectionPage + ItemList para el catálogo de propiedades.
 */
export function construirCatalogoSchema(
  propiedades: Propiedad[],
  canonicalUrl: string,
  siteOrigin: string,
): Record<string, unknown>[] {
  const listId = `${canonicalUrl}#itemlist`;
  return [
    {
      '@type': 'CollectionPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: `Propiedades en Olavarría: alquiler y venta | ${BRAND_CONTACT.fullName}`,
      description:
        'Catálogo de casas, departamentos, terrenos y locales en alquiler y venta en Olavarría, Buenos Aires.',
      inLanguage: 'es-AR',
      isPartOf: { '@id': `${siteOrigin}/#website` },
      about: { '@id': `${siteOrigin}/#organization` },
      mainEntity: { '@id': listId },
    },
    {
      '@type': 'ItemList',
      '@id': listId,
      name: 'Propiedades disponibles en Olavarría',
      numberOfItems: propiedades.length,
      itemListElement: propiedades.map((propiedad, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: propiedad.titulo,
        url: `${siteOrigin}/propiedad/${propiedad.id}`,
      })),
    },
  ];
}

/**
 * Genera el nodo Service para la página de tasaciones inmobiliarias sin cargo en Olavarría.
 */
export function construirTasacionesSchema(
  canonicalUrl: string,
  siteOrigin: string,
): Record<string, unknown> {
  return {
    '@type': 'Service',
    '@id': `${canonicalUrl}#service`,
    name: 'Tasación de propiedades en Olavarría',
    serviceType: 'Tasación inmobiliaria',
    description:
      'Tasación sin cargo y sin compromiso para alquiler o venta de casas, departamentos, terrenos y locales en Olavarría basada en comparables reales por barrio.',
    url: canonicalUrl,
    provider: { '@id': `${siteOrigin}/#organization` },
    areaServed: {
      '@type': 'City',
      name: 'Olavarría',
    },
    offers: {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'ARS',
      description: 'Evaluación inicial sin cargo ni compromiso',
    },
  };
}

/**
 * Genera el nodo RealEstateListing para la ficha individual de cada propiedad,
 * enlazando mainEntity con el tipo de inmueble más específico según Schema.org.
 */
export function construirPropiedadSchema(
  propiedad: Propiedad,
  canonicalUrl: string,
  imageUrls: string[],
  siteOrigin: string,
): Record<string, unknown> {
  const esResidencial = propiedad.tipo === 'Departamento' || propiedad.tipo === 'Casa';
  const mainEntityType =
    propiedad.tipo === 'Departamento'
      ? 'Apartment'
      : propiedad.tipo === 'Casa'
        ? 'SingleFamilyResidence'
        : 'Place';

  const address = {
    '@type': 'PostalAddress',
    streetAddress: propiedad.ubicacion,
    addressLocality: propiedad.ciudad || 'Olavarría',
    addressRegion: 'Buenos Aires',
    addressCountry: 'AR',
  };

  const mainEntity: Record<string, unknown> = {
    '@type': mainEntityType,
    name: propiedad.titulo,
    description: propiedad.descripcion,
    image: imageUrls,
    address,
  };

  if (propiedad.coords) {
    mainEntity.geo = {
      '@type': 'GeoCoordinates',
      latitude: propiedad.coords.lat,
      longitude: propiedad.coords.lng,
    };
  }

  if (esResidencial) {
    if (propiedad.metros > 0) {
      mainEntity.floorSize = {
        '@type': 'QuantitativeValue',
        value: propiedad.metros,
        unitCode: 'MTK',
        unitText: 'm²',
      };
    }
    if (propiedad.ambientes > 0) mainEntity.numberOfRooms = propiedad.ambientes;
    if (propiedad.habitaciones > 0) mainEntity.numberOfBedrooms = propiedad.habitaciones;
    if (propiedad.banos > 0) mainEntity.numberOfBathroomsTotal = propiedad.banos;
    if (propiedad.aptoMascotas) mainEntity.petsAllowed = true;
  } else if (propiedad.metros > 0) {
    mainEntity.additionalProperty = [
      {
        '@type': 'PropertyValue',
        name: 'Superficie',
        value: propiedad.metros,
        unitCode: 'MTK',
        unitText: 'm²',
      },
    ];
  }

  return {
    '@type': 'RealEstateListing',
    '@id': `${canonicalUrl}#listing`,
    name: propiedad.titulo,
    description: propiedad.descripcion,
    url: canonicalUrl,
    image: imageUrls,
    publisher: { '@id': `${siteOrigin}/#organization` },
    ...(propiedad.precioNumero > 0
      ? {
          offers: {
            '@type': 'Offer',
            price: propiedad.precioNumero,
            priceCurrency: propiedad.moneda,
            availability: 'https://schema.org/InStock',
            url: canonicalUrl,
            businessFunction:
              propiedad.operacion === 'Alquiler'
                ? 'https://purl.org/goodrelations/v1#LeaseOut'
                : 'https://purl.org/goodrelations/v1#Sell',
            seller: { '@id': `${siteOrigin}/#organization` },
          },
        }
      : {}),
    mainEntity,
  };
}

/**
 * Envuelve los nodos conectados en un único bloque JSON-LD `@graph`.
 */
export function construirGrafoJsonLd(nodos: Record<string, unknown>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': nodos,
  };
}
