import { useCallback, useEffect, useRef, useState } from "react";

import { AsyncState, AsyncStatus } from "../../../components/AsyncState";
import { formatDate, formatDateTime } from "../../../components/format";
import { RecommendationBadges } from "../../../components/ui";
import type { RecommendationDetail } from "../../../models";
import { recommendationsService } from "../../../services";

/**
 * Vista 2 del flujo de consulta (design.md §3): detalle de una recomendación.
 * Operación: GET /api/v1/recomendaciones/{id} (consultarRecomendacion).
 */
export function RecomendacionDetalle({ id, onBack }: { id: string; onBack: () => void }) {
  const [status, setStatus] = useState<AsyncStatus>("loading");
  const [error, setError] = useState<unknown>();
  const [detail, setDetail] = useState<RecommendationDetail | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const load = useCallback(() => {
    let active = true;
    setStatus("loading");
    recommendationsService
      .get(id)
      .then((data) => {
        if (!active) return;
        setDetail(data);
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
  }, [id]);

  useEffect(() => load(), [load]);

  // Al abrir el detalle, el foco va al título: el lector de pantalla anuncia el cambio de vista.
  useEffect(() => {
    if (status === "ready") heading.current?.focus();
  }, [status]);

  return (
    <section className="card stack" aria-labelledby="detalle-titulo">
      <div className="detail-header">
        <h2 id="detalle-titulo" ref={heading} tabIndex={-1}>
          {detail ? `Recomendación ${detail.number}` : "Detalle de la recomendación"}
        </h2>
        <button type="button" className="button" onClick={onBack}>
          ← Volver al listado
        </button>
      </div>

      <AsyncState
        status={status}
        error={error}
        resource="la recomendación"
        loadingLabel="Cargando la recomendación..."
        onRetry={load}
      >
        {detail && (
          <>
            <p>{detail.description}</p>
            <RecommendationBadges item={detail} />
            <dl className="detail-meta">
              <div>
                <dt>Unidad responsable</dt>
                <dd>{detail.unit_id}</dd>
              </div>
              <div>
                <dt>Plazo legal</dt>
                <dd>{detail.legal_days} días</dd>
              </div>
              <div>
                <dt>Vence</dt>
                <dd>{formatDate(detail.due_date)}</dd>
              </div>
              <div>
                <dt>Vencimiento registrado</dt>
                <dd>{formatDateTime(detail.overdue_registered_at)}</dd>
              </div>
            </dl>

            <h3>Evidencias</h3>
            {detail.evidencias.length === 0 ? (
              <p className="muted">Todavía no se han cargado evidencias.</p>
            ) : (
              <ul className="evidence-list">
                {detail.evidencias.map((evidence) => (
                  <li key={evidence.id}>
                    <div>
                      <strong>{evidence.filename}</strong>
                      <span className="cell-sub">
                        {evidence.type === "FINAL" ? "Final" : "Borrador"} · cargada el{" "}
                        {formatDateTime(evidence.uploaded_at)}
                      </span>
                    </div>
                    <span
                      className={`badge ${evidence.status === "ANULADA" ? "danger" : "neutral"}`}
                    >
                      {evidence.status === "ANULADA"
                        ? "Anulada"
                        : evidence.validated
                          ? "✓ Validada"
                          : "Pendiente de dictamen"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </AsyncState>
    </section>
  );
}
