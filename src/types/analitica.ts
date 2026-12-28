export interface AnalyticsEventMap {
  search_properties: {
    source: 'hero' | 'catalog';
    operacion: string;
    tipo: string;
    ciudad?: string;
    barrio?: string;
    ambientes?: number[];
    precio_max?: number;
    filtros: string[];
  };
  view_property: {
    property_id: string;
    property_title: string;
    operacion: string;
    tipo: string;
    barrio: string;
    precio: number;
    moneda: string;
  };
  gallery_swipe: {
    property_id: string;
    slide_index: number;
    source: 'card' | 'detail';
  };
  map_pin_click: {
    property_id: string;
    barrio: string;
    expanded_mobile: boolean;
  };
  map_expand_mobile: {
    total_pins: number;
  };
  click_whatsapp: {
    property_id?: string;
    source: 'detail_sidebar' | 'detail_sticky' | 'tasaciones' | 'floating';
  };
  submit_property_inquiry: {
    property_id: string;
    barrio: string;
    operacion: string;
  };
  submit_valuation_form: {
    operacion: string;
    tipo: string;
    ambientes: string;
    zona: string;
  };
}
