# design.md — Design System de SITRA-CGE UNL

Artefacto complementario de SDD (no es un archivo nativo de Spec Kit). Define las reglas de interfaz del frontend web (`frontend/`, React 19 + TypeScript + Vite) y su relación con la especificación y el contrato API.

- Fuente de los tokens: `frontend/src/styles.css` (bloque `:root`).
- Componentes reutilizables: `frontend/src/components/`.
- Prototipo: `docs/prototipo/`.

## 1. Propósito y usuarios

| Usuario (actor) | Objetivo principal en la interfaz | Contexto de uso |
|---|---|---|
| UAI (A-01) | Registrar recomendaciones, revisar evidencias y dictaminar | Escritorio, sesiones largas, mucha información tabular |
| Ejecutor de unidad (A-02) | Ver lo asignado a su unidad, registrar hitos y cargar PDF | Escritorio y móvil |
| Rectorado (A-03) | Ver el estado institucional y la mora | Escritorio y móvil, consultas breves |
| Auditor CGE (A-06) | Consultar el historial y verificar la integridad | Escritorio, solo lectura |
| DTI (A-05) | Administrar usuarios, unidades y notificaciones | Escritorio |

## 2. Principios UI/UX

1. **Una tarea por pantalla.** Cada ruta responde a una tarea del actor (consultar, registrar, dictaminar).
2. **El estado siempre visible.** Toda consulta muestra carga, resultado, vacío o error; nunca una pantalla en blanco.
3. **Mensajes para personas.** Nunca se muestran trazas ni mensajes técnicos del servidor (`describeApiError`).
4. **El color nunca va solo.** Cada estado se acompaña de texto o símbolo: `✓ Validada`, "Vencida", `×` en los errores.
5. **Navegación propia.** Cada vista tiene su botón para volver (por ejemplo, "← Volver al listado"); no se depende del botón Atrás del navegador.
6. **La interfaz no decide permisos.** Ocultar un menú es solo comodidad; la autorización efectiva está en el backend (403/404).

## 3. User flow de la feature prioritaria

**Feature:** F-006 · Consulta del estado de cumplimiento. **Actor:** UAI (también Ejecutor, Rectorado y Auditor CGE).
**Objetivo:** encontrar una recomendación y revisar su estado y sus evidencias.

```mermaid
flowchart TD
  A[Inicio de sesión<br/>POST /api/v1/sesiones] -->|200| B[Menú: Consulta de recomendaciones]
  A -->|401| A1[Mensaje: credencial no válida]
  B --> C{Listado<br/>GET /api/v1/recomendaciones}
  C -->|cargando| C0[Consultando recomendaciones…]
  C -->|200 con datos| D[Tabla / tarjetas + paginación]
  C -->|200 vacío| E[No hay recomendaciones que coincidan]
  C -->|400| F[Revise los datos]
  C -->|401| A
  C -->|403| G[Acceso no autorizado]
  C -->|5xx / sin red| H[El servidor no está disponible + Reintentar]
  H -->|Reintentar| C
  D -->|Filtrar y Buscar| C
  E -->|Limpiar| C
  D -->|Ver detalle| I{Detalle<br/>GET /api/v1/recomendaciones/:id}
  I -->|200| J[Datos, estado y evidencias]
  I -->|404| K[No disponible]
  J -->|Volver al listado| D
  K -->|Volver al listado| D
```

| Pantalla | Acción | Endpoint | Respuestas | Estado de interfaz |
|---|---|---|---|---|
| Listado | Filtrar, buscar y paginar | `GET /api/v1/recomendaciones` | 200, 400, 401, 403 | carga / lista / vacío / validación / no autorizado / error |
| Detalle | Ver una recomendación y sus evidencias | `GET /api/v1/recomendaciones/{id}` | 200, 401, 403, 404 | carga / detalle / no disponible / error |

## 4. Identidad visual y tokens

**Tipografía:** Inter (alternativas: Segoe UI, system-ui), 15 px de base, interlineado 1,5. Títulos: 1.6rem (h1), 1.15rem (h2), 1rem (h3).

**Espaciado:** múltiplos de 4 px: `--space-1` 0.25rem, `--space-2` 0.5rem, `--space-3` 0.75rem, `--space-4` 1rem, `--space-5` 1.5rem, `--space-6` 2rem.

**Bordes:** `--radius-sm` 6 px, `--radius-md` 10 px, `--radius-lg` 14 px.

**Colores base:**

| Token | Valor | Uso |
|---|---|---|
| `--brand-900` | `#0d2a47` | Barra lateral |
| `--accent-600` / `--accent-700` | `#087f8c` / `#066a74` | Acción principal, enlaces, foco |
| `--surface-0` / `--surface-1` | `#f4f6f9` / `#ffffff` | Fondo de la aplicación / tarjetas |
| `--text-primary` | `#13283d` | Texto principal |
| `--text-secondary` | `#4a6074` | Texto secundario |
| `--text-muted` | `#5c6f82` | Texto auxiliar (antes `#6b7f91`; se corrigió por contraste) |

**Tokens semánticos** (los componentes usan estos, no la paleta):

| Token (fondo / texto) | Valores | Uso | Símbolo |
|---|---|---|---|
| `--color-success-bg` / `--color-success-fg` | `#e7f6ee` / `#0b6b46` | Operación correcta, evidencia validada | ✓ |
| `--color-info-bg` / `--color-info-fg` | `#f1ecff` / `#4b2f8c` | Información | i |
| `--color-warning-bg` / `--color-warning-fg` | `#fff6dc` / `#7a5400` | Advertencias, plazos próximos | ! |
| `--color-error-bg` / `--color-error-fg` | `#fdeeee` / `#b42323` | Errores, vencida, anulada | × |
| `--color-focus` | `#087f8c` | Contorno de foco | — |

## 5. Componentes reutilizables

| Componente | Archivo | Cuándo usarlo |
|---|---|---|
| `PageHeader` | `components/ui.tsx` | Encabezado de cada pantalla: antetítulo, título y descripción |
| `AsyncState` | `components/AsyncState.tsx` | Toda consulta a la API: muestra carga, error (con **Reintentar** solo si es temporal), vacío o el contenido |
| `DataTable` | `components/DataTable.tsx` | Listados con varias columnas; tabla en escritorio y tarjetas en móvil |
| `describeApiError` | `components/errors.ts` | Traducir un código HTTP a un mensaje para personas |
| `RecommendationBadges` / `StateBadge` | `components/ui.tsx` | Estado, vencimiento y prioridad de una recomendación |
| `Notice` | `components/ui.tsx` | Avisos de éxito, información, advertencia o error |
| `EmptyState` | `components/ui.tsx` | Listas sin resultados |

**Tabla o tarjetas:** los listados de recomendaciones comparan varios atributos a la vez (número, unidad, vencimiento, estado), así que en escritorio se usa una tabla. Por debajo de 640 px, una tabla obligaría a desplazarse en horizontal, así que cada fila pasa a ser una tarjeta con la etiqueta de cada dato.

**Formularios:** cada campo tiene `<label>` visible; los filtros vacíos no se envían a la API.

## 6. Estados de interfaz

| Estado | Cuándo | Qué se muestra | Accesibilidad |
|---|---|---|---|
| Carga | Solicitud en curso | Indicador giratorio y texto "Consultando…" | `role="status"`, `aria-live="polite"` |
| Éxito | 200 con datos | Contenido | — |
| Vacío | 200 sin datos | Título y sugerencia de cambiar los filtros | `role="status"` |
| Validación | 400 | "Revise los datos" y el detalle | `role="alert"` |
| Sesión vencida | 401 | Vuelta al inicio de sesión | — |
| No autorizado | 403 | "Acceso no autorizado" | `role="alert"` |
| No disponible | 404 | "No se encontró…" | `role="alert"` |
| Conflicto | 409 | El motivo de la regla incumplida | `role="alert"` |
| Error temporal | 5xx o sin red | "El servidor no está disponible" y **Reintentar** | `role="alert"` |

## 7. Reglas responsivas

| Ancho | Comportamiento |
|---|---|
| > 1100 px | Barra lateral fija y contenido en dos columnas cuando aplica |
| ≤ 1100 px | Las vistas de dos columnas pasan a una |
| ≤ 880 px | La barra lateral pasa arriba como banda horizontal |
| ≤ 640 px | Las tablas (`DataTable`) pasan a tarjetas; los filtros ocupan el ancho completo; botones de al menos 44 px de alto |

Ninguna función se pierde en móvil: los mismos filtros, acciones y estados existen en todos los anchos.

## 8. Accesibilidad (WCAG 2.1 AA)

- **Contraste:** todos los pares texto/fondo cumplen ≥ 4.5:1 (ver la tabla del §9).
- **Foco visible:** `outline` de 3 px con `--color-focus` y separación de 2 px. Se usa `outline` y no solo `box-shadow`, porque las sombras desaparecen en el modo de alto contraste de Windows.
- **Teclado:** todo se opera con Tab, Enter y Espacio. Al abrir el detalle, el foco va a su título; al volver, regresa al botón "Ver detalle" de la fila abierta.
- **Etiquetas:** todo campo tiene `<label>`; los botones repetidos llevan `aria-label` con el número de la recomendación.
- **Tablas:** `<caption>` (visualmente oculta) y encabezados con `scope="col"`.
- **Movimiento reducido:** con `prefers-reduced-motion` se detienen las transiciones y el indicador de carga.
- **Color y símbolo:** ver el principio 4.

## 9. Verificación de contraste

Calculado con la fórmula de luminancia relativa de WCAG 2.1 sobre los valores de `styles.css`:

| Texto / fondo | Contraste | AA (4.5:1) |
|---|---|---|
| `--text-primary` / `--surface-0` | 13.87:1 | Cumple |
| `--text-secondary` / `--surface-1` | 6.53:1 | Cumple |
| `--text-muted` (`#5c6f82`) / `--surface-0` | 4.79:1 | Cumple (antes 3.83:1, no cumplía) |
| `--text-muted` (`#5c6f82`) / `--surface-1` | 5.18:1 | Cumple (antes 4.14:1, no cumplía) |
| Éxito: texto / fondo | 5.87:1 | Cumple |
| Información: texto / fondo | 8.72:1 | Cumple |
| Advertencia: texto / fondo | 6.29:1 | Cumple |
| Error: texto / fondo | 5.82:1 | Cumple |
| Texto blanco / `--accent-600` (botón principal) | 4.75:1 | Cumple |
| `--accent-700` (enlaces) / `--surface-1` | 6.32:1 | Cumple |
| Insignias de estado (5) y de prioridad alta | 7.01:1 a 8.29:1 | Cumple |

## 10. Arquitectura del frontend

```
frontend/src/
├── features/<feature>/
│   ├── pages/        Pantallas (una por ruta)
│   └── components/   Componentes propios de la feature
├── components/       Componentes compartidos (AsyncState, DataTable, ui, errors)
├── services/         Acceso a la API: un servicio por recurso (*.service.ts) y apiClient.ts
├── models/           Tipos según el contrato OpenAPI
├── routes.tsx        Rutas y roles que pueden verlas
└── styles.css        Tokens y estilos
```

- **Páginas y componentes** muestran datos y estados; no llaman a `fetch` directamente.
- **Servicios** traducen entre la interfaz y la API; no deciden qué mostrar.
- **Reglas de negocio y autorización** viven en el backend. La interfaz solo oculta opciones que el rol no puede usar.
- **Responsabilidades transversales:** el token y la sesión vencida (401) se manejan en `services/apiClient.ts`. No se agregaron guards ni un gestor de estado global porque ninguna pantalla los necesita todavía.

## 11. Trazabilidad

| Feature | Requisito | Pantalla | Componentes | Servicio | Operación API |
|---|---|---|---|---|---|
| F-006 | HU-02 · CA-02.2 · RF-019 | `ConsultaRecomendacionesPage` (listado) | `DataTable`, `AsyncState`, `RecommendationBadges` | `recommendationsService.listPage` | `GET /api/v1/recomendaciones` |
| F-006 | HU-02 · CA-02.1 | `RecomendacionDetalle` (detalle) | `AsyncState`, `RecommendationBadges` | `recommendationsService.get` | `GET /api/v1/recomendaciones/{id}` |
