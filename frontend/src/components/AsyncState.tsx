import { ReactNode } from "react";

import { describeApiError } from "./errors";

export type AsyncStatus = "loading" | "error" | "ready";

/**
 * Estados de una consulta a la API (design.md §6): carga, error, vacío y contenido.
 * Un solo componente para que todas las pantallas los muestren igual.
 */
export function AsyncState({
  status,
  error,
  isEmpty = false,
  resource,
  loadingLabel = "Cargando...",
  emptyTitle = "No hay resultados",
  emptyHint,
  onRetry,
  children,
}: {
  status: AsyncStatus;
  error?: unknown;
  isEmpty?: boolean;
  /** Qué se consulta, para el mensaje de error ("las recomendaciones"). */
  resource?: string;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyHint?: ReactNode;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  if (status === "loading") {
    return (
      <p className="async-state loading" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        {loadingLabel}
      </p>
    );
  }

  if (status === "error") {
    const friendly = describeApiError(error, resource);
    return (
      <div className="async-state error">
        <p className="notice error" role="alert">
          <span>
            <strong>{friendly.title}.</strong> {friendly.detail}
          </span>
        </p>
        {friendly.retryable && onRetry && (
          <button type="button" onClick={onRetry}>
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="empty-state" role="status">
        <strong>{emptyTitle}</strong>
        {emptyHint}
      </div>
    );
  }

  return <>{children}</>;
}
