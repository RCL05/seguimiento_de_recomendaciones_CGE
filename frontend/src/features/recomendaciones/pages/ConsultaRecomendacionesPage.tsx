import { FormEvent, useCallback, useEffect, useState } from "react";

import { AsyncState, AsyncStatus } from "../../../components/AsyncState";
import { Column, DataTable } from "../../../components/DataTable";
import { formatDate, STATE_OPTIONS } from "../../../components/format";
import { PageHeader, RecommendationBadges } from "../../../components/ui";
import type {
  PaginatedResult,
  Priority,
  Recommendation,
  RecommendationQuery,
  RecommendationState,
  Role,
} from "../../../models";
import { recommendationsService } from "../../../services";
import { RecomendacionDetalle } from "../components/RecomendacionDetalle";

/**
 * Feature F-006 · Consulta del estado de cumplimiento (design.md §3).
 * Vista 1: listado filtrable y paginado. Vista 2: detalle (RecomendacionDetalle).
 * Operación: GET /api/v1/recomendaciones (listarRecomendaciones).
 */

type Filters = { state: string; priority: string; unit_id: string; vencida: string };

const EMPTY_FILTERS: Filters = { state: "", priority: "", unit_id: "", vencida: "" };
const PAGE_SIZE = 25;

/** Los filtros vacíos se omiten: el backend responde 400 si recibe unit_id o priority vacíos. */
function toQuery(filters: Filters, page: number): RecommendationQuery {
  return {
    page,
    page_size: PAGE_SIZE,
    state: (filters.state || undefined) as RecommendationState | undefined,
    priority: (filters.priority || undefined) as Priority | undefined,
    unit_id: filters.unit_id.trim() || undefined,
    vencida: filters.vencida === "" ? undefined : filters.vencida === "true",
  };
}

export function ConsultaRecomendacionesPage({ role }: { role: Role }) {
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [query, setQuery] = useState<RecommendationQuery>(() => toQuery(EMPTY_FILTERS, 1));
  const [status, setStatus] = useState<AsyncStatus>("loading");
  const [error, setError] = useState<unknown>();
  const [result, setResult] = useState<PaginatedResult<Recommendation> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [returnFocusTo, setReturnFocusTo] = useState<string | null>(null);
  const isExecutor = role === "EJECUTOR";

  const load = useCallback(() => {
    // Si llega una respuesta de una consulta anterior, se descarta.
    let active = true;
    setStatus("loading");
    recommendationsService
      .listPage(query)
      .then((data) => {
        if (!active) return;
        setResult(data);
        setStatus("ready");
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(caught);
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [query]);

  useEffect(() => load(), [load]);

  // Al volver del detalle, el foco regresa al botón de la fila que se abrió.
  useEffect(() => {
    if (selectedId === null && returnFocusTo && status === "ready") {
      document.getElementById(`ver-${returnFocusTo}`)?.focus();
      setReturnFocusTo(null);
    }
  }, [selectedId, returnFocusTo, status]);

  function update(field: keyof Filters) {
    return (event: { target: { value: string } }) =>
      setDraft((current) => ({ ...current, [field]: event.target.value }));
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(toQuery(draft, 1));
  }

  function clear() {
    setDraft(EMPTY_FILTERS);
    setQuery(toQuery(EMPTY_FILTERS, 1));
  }

  function openDetail(id: string) {
    setReturnFocusTo(id);
    setSelectedId(id);
  }

  const pagination = result?.pagination;
  const page = pagination?.page ?? query.page ?? 1;

  const columns: Column<Recommendation>[] = [
    {
      key: "number",
      header: "Número",
      render: (item) => item.number,
      className: "nowrap cell-title",
    },
    { key: "description", header: "Descripción", render: (item) => item.description },
    { key: "unit", header: "Unidad", render: (item) => item.unit_id, className: "nowrap" },
    {
      key: "due",
      header: "Vence",
      render: (item) => formatDate(item.due_date),
      className: "nowrap",
    },
    { key: "state", header: "Estado", render: (item) => <RecommendationBadges item={item} /> },
    {
      key: "action",
      header: "Acción",
      render: (item) => (
        <button
          id={`ver-${item.id}`}
          type="button"
          className="button"
          // El número solo es único dentro de un informe: la unidad ayuda a distinguir filas.
          aria-label={`Ver detalle de la recomendación ${item.number}, unidad ${item.unit_id}`}
          onClick={() => openDetail(item.id)}
        >
          Ver detalle
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Consulta"
        title="Recomendaciones"
        description={
          isExecutor
            ? "Recomendaciones asignadas a su unidad, con su estado de cumplimiento y plazo legal."
            : "Estado de cumplimiento de las recomendaciones de la CGE."
        }
      />

      {selectedId ? (
        <RecomendacionDetalle id={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <section className="card" aria-labelledby="resultados-titulo">
          <div className="card-header">
            <h2 id="resultados-titulo">Resultados</h2>
          </div>

          <form className="filters" onSubmit={search} aria-label="Filtros de recomendaciones">
            <label>
              Estado
              <select value={draft.state} onChange={update("state")}>
                <option value="">Todos</option>
                {STATE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Prioridad
              <select value={draft.priority} onChange={update("priority")}>
                <option value="">Todas</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </label>
            {!isExecutor && (
              <label>
                Unidad
                <input value={draft.unit_id} onChange={update("unit_id")} placeholder="Ej. DEP-A" />
              </label>
            )}
            <label>
              Plazo
              <select value={draft.vencida} onChange={update("vencida")}>
                <option value="">Todos</option>
                <option value="true">Solo vencidas</option>
                <option value="false">Dentro de plazo</option>
              </select>
            </label>
            <div className="actions">
              <button type="submit">Buscar</button>
              <button type="button" className="button" onClick={clear}>
                Limpiar
              </button>
            </div>
          </form>

          <AsyncState
            status={status}
            error={error}
            resource="las recomendaciones"
            loadingLabel="Consultando recomendaciones..."
            isEmpty={result?.items.length === 0}
            emptyTitle="No hay recomendaciones que coincidan con los filtros"
            emptyHint={<p>Cambie o limpie los filtros para ampliar la búsqueda.</p>}
            onRetry={load}
          >
            {result && (
              <>
                <DataTable
                  caption="Recomendaciones de la CGE"
                  columns={columns}
                  items={result.items}
                  getKey={(item) => item.id}
                />
                <nav className="pagination" aria-label="Paginación">
                  <p className="muted">
                    Página {page} de {pagination?.total_pages ?? 1} ·{" "}
                    {pagination?.total ?? result.items.length} resultados
                  </p>
                  <div className="actions">
                    <button
                      type="button"
                      className="button"
                      disabled={!pagination?.has_previous}
                      onClick={() => setQuery((current) => ({ ...current, page: page - 1 }))}
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      className="button"
                      disabled={!pagination?.has_next}
                      onClick={() => setQuery((current) => ({ ...current, page: page + 1 }))}
                    >
                      Siguiente
                    </button>
                  </div>
                </nav>
              </>
            )}
          </AsyncState>
        </section>
      )}
    </>
  );
}
