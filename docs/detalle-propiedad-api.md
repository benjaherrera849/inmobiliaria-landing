# Contrato de API — Vista de Detalle de Propiedad

La vista de detalle de propiedad (`src/pages/propiedad/[id].astro`) consume el modelo `Propiedad` definido en `src/types/propiedad.ts`.

## Endpoint esperado

- **Método y ruta**: `GET crm/propiedades/{id}`
- **Formato de respuesta**: `application/json`
- **Contrato**: objeto JSON correspondiente a `Propiedad` (sin el campo `amenidades`).

## Contrato de campos (`Propiedad`)

| Campo | Tipo | Obligatorio | Notas / Restricciones |
| --- | --- | --- | --- |
| `id` | `string` | Sí | Identificador único de la propiedad (ej. `"p1"`). Se usa en la URL `/propiedad/{id}` y en el código de referencia (`Ref. P1`). |
| `titulo` | `string` | Sí | Título comercial mostrado como encabezado principal (`<h1>`). |
| `operacion` | `'Venta' \| 'Alquiler'` | Sí | Tipo de operación inmobiliaria. |
| `tipo` | `'Casa' \| 'Departamento' \| 'Terreno' \| 'Local'` | Sí | Categoría del inmueble. |
| `precio` | `string` | Sí | Texto formateado para mostrar en pantalla (ej. `"USD 185.000"`, `"$ 540.000 / mes"`, o `"Consultar"`). |
| `precioNumero` | `number` | Sí | Valor numérico del precio en la moneda indicada (`0` cuando es a consultar). Se usa para ordenar, filtrar y etiquetas cortas del mapa. |
| `moneda` | `'USD' \| 'ARS'` | Sí | Moneda del valor numérico (`USD` o `ARS`). |
| `ubicacion` | `string` | Sí | Dirección y ubicación legible completa (ej. `"Av. Sarmiento 2140 · Mariano Moreno, Olavarría"`). |
| `barrio` | `string` | Sí | Nombre del barrio o zona (ej. `"Mariano Moreno"`). |
| `ciudad` | `string` | No | Nombre de la localidad (ej. `"Olavarría"`). |
| `actualizacion` | `string` | No | Frecuencia/índice de actualización en alquileres (ej. `"Trimestral por IPC"`). Se muestra en **Condiciones de alquiler** cuando `operacion === 'Alquiler'`. |
| `garantia` | `string` | No | Garantías aceptadas en alquileres (ej. `"Recibo de sueldo o seguro de caución"`). Se muestra en **Condiciones de alquiler** cuando `operacion === 'Alquiler'`. |
| `coords` | `{ lat: number; lng: number }` | No | Coordenadas geográficas exactas para el mapa. Si se omite, el frontend estima coordenadas por barrio. |
| `metros` | `number` | Sí | Superficie en m² (`> 0` para mostrarse en la lista de características; `0` si no aplica). |
| `ambientes` | `number` | Sí | Cantidad total de ambientes (`0` si no aplica, por ejemplo en terrenos). |
| `habitaciones` | `number` | Sí | Cantidad de dormitorios (`0` si no aplica). |
| `banos` | `number` | Sí | Cantidad de baños (`0` si no aplica). |
| `cochera` | `boolean` | Sí | Indica si cuenta con cochera. |
| `patio` | `boolean` | Sí | Indica si cuenta con espacio exterior (`Balcón` para departamentos que no son PH; `Patio` en el resto). |
| `aptoMascotas` | `boolean` | Sí | Indica si acepta mascotas. |
| `parrilla` | `boolean` | Sí | Indica si cuenta con parrilla. |
| `aptoCredito` | `boolean` | Sí | Indica si es apto crédito hipotecario. |
| `destacada` | `boolean` | Sí | Indica si la propiedad está destacada en el catálogo. |
| `imagen` | `string` | Sí | URL pública de la imagen principal (en datos locales puede ser `ImageMetadata` importado por Astro). |
| `galeria` | `string[]` | Sí | Arreglo de URLs de la galería de imágenes. Si llega vacío, la vista usa `imagen` como respaldo. |
| `descripcion` | `string` | Sí | Texto descriptivo completo del inmueble. |

> **Nota sobre `amenidades` y la sección Características**
>
> El campo `amenidades` **no existe** en el contrato de `Propiedad`. La lista con viñetas bajo el título **Características** en `src/components/propiedad/DetallePropiedad.astro` (invocado desde `src/pages/propiedad/[id].astro`) se calcula automáticamente en el frontend con `obtenerCaracteristicasPropiedad(propiedad)` a partir de los campos numéricos y booleanos (`metros`, `ambientes`, `habitaciones`, `banos`, `cochera`, `patio`, `parrilla`, `aptoMascotas`, `aptoCredito`). Cualquier detalle narrativo adicional debe enviarse dentro de `descripcion`.

## Ejemplo de respuesta JSON (`GET crm/propiedades/p1`)

```json
{
  "id": "p1",
  "titulo": "Casa moderna con jardín y parrilla en Mariano Moreno",
  "operacion": "Venta",
  "tipo": "Casa",
  "precio": "USD 185.000",
  "precioNumero": 185000,
  "moneda": "USD",
  "ubicacion": "Av. Sarmiento 2140 · Mariano Moreno, Olavarría",
  "barrio": "Mariano Moreno",
  "ciudad": "Olavarría",
  "coords": {
    "lat": -36.9006,
    "lng": -60.3324
  },
  "metros": 180,
  "ambientes": 4,
  "habitaciones": 3,
  "banos": 2,
  "cochera": true,
  "patio": true,
  "aptoMascotas": true,
  "parrilla": true,
  "aptoCredito": true,
  "destacada": true,
  "imagen": "https://cdn.lucasherrerainmobiliaria.com.ar/propiedades/p1/principal.webp",
  "galeria": [
    "https://cdn.lucasherrerainmobiliaria.com.ar/propiedades/p1/principal.webp",
    "https://cdn.lucasherrerainmobiliaria.com.ar/propiedades/p1/living-cocina.webp",
    "https://cdn.lucasherrerainmobiliaria.com.ar/propiedades/p1/exterior-2.webp"
  ],
  "descripcion": "Casa desarrollada en dos plantas sobre lote arbolado en Mariano Moreno. Amplio living-comedor, cocina con isla, galería con parrilla y cochera cubierta."
}
```
