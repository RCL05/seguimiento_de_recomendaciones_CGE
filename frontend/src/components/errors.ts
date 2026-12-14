import { ApiError } from "../services/apiClient";

export type FriendlyError = {
  title: string;
  detail: string;
  /** Solo los errores temporales se pueden reintentar con la misma solicitud. */
  retryable: boolean;
};

/**
 * Traduce un error de la API a un mensaje para la persona usuaria (design.md §6).
 * Nunca muestra trazas ni mensajes técnicos del servidor.
 */
export function describeApiError(error: unknown, resource = "la información"): FriendlyError {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return { title: "Revise los datos", detail: error.message, retryable: false };
      case 401:
        return {
          title: "Su sesión venció",
          detail: "Inicie sesión de nuevo para continuar.",
          retryable: false,
        };
      case 403:
        return {
          title: "Acceso no autorizado",
          detail: `Su rol no tiene permiso para consultar ${resource}.`,
          retryable: false,
        };
      case 404:
        return {
          title: "No disponible",
          detail: `No se encontró ${resource}.`,
          retryable: false,
        };
      case 409:
        return { title: "No se puede completar", detail: error.message, retryable: false };
      default:
        if (error.status >= 500) {
          return {
            title: "El servidor no está disponible",
            detail: "Intente de nuevo en unos momentos.",
            retryable: true,
          };
        }
    }
  }
  return {
    title: "No hay conexión con el servidor",
    detail: "Compruebe su conexión e intente de nuevo.",
    retryable: true,
  };
}
