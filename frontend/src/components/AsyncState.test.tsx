import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "../services/apiClient";
import { AsyncState } from "./AsyncState";
import { DataTable } from "./DataTable";
import { describeApiError } from "./errors";

describe("AsyncState", () => {
  it("anuncia la carga con role=status", () => {
    render(<AsyncState status="loading" loadingLabel="Consultando..." />);
    expect(screen.getByRole("status")).toHaveTextContent("Consultando...");
  });

  it("muestra el estado vacío solo cuando no hay resultados", () => {
    render(<AsyncState status="ready" isEmpty emptyTitle="Sin resultados" />);
    expect(screen.getByRole("status")).toHaveTextContent("Sin resultados");
  });

  it("muestra el contenido cuando hay datos", () => {
    render(
      <AsyncState status="ready">
        <p>Contenido</p>
      </AsyncState>,
    );
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("ofrece reintentar solo ante errores temporales", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <AsyncState
        status="error"
        error={new ApiError("Error HTTP 503", "INTERNAL_ERROR", 503)}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("El servidor no está disponible");
    expect(screen.getByRole("alert")).not.toHaveTextContent("503");
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(
      <AsyncState
        status="error"
        error={new ApiError("page_size inválido", "VALIDATION_ERROR", 400)}
        onRetry={onRetry}
      />,
    );
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
  });
});

describe("describeApiError", () => {
  it.each([
    [401, "Su sesión venció", false],
    [403, "Acceso no autorizado", false],
    [404, "No disponible", false],
    [500, "El servidor no está disponible", true],
  ])("traduce %i sin mensajes técnicos", (status, title, retryable) => {
    const friendly = describeApiError(
      new ApiError("detalle técnico", "X", status),
      "la recomendación",
    );
    expect(friendly.title).toBe(title);
    expect(friendly.retryable).toBe(retryable);
    if (status !== 400 && status !== 409) expect(friendly.detail).not.toContain("detalle técnico");
  });

  it("un error de red se puede reintentar", () => {
    expect(describeApiError(new TypeError("Failed to fetch"))).toMatchObject({ retryable: true });
  });
});

describe("DataTable", () => {
  it("rotula cada celda con su encabezado para la vista móvil", () => {
    render(
      <DataTable
        caption="Recomendaciones"
        columns={[
          { key: "n", header: "Número", render: (item: { id: string; n: string }) => item.n },
          { key: "id", header: "Id", render: (item) => item.id },
        ]}
        items={[{ id: "1", n: "R-01" }]}
        getKey={(item) => item.id}
      />,
    );

    expect(screen.getByRole("table", { name: "Recomendaciones" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Número" })).toHaveAttribute("scope", "col");
    expect(screen.getByRole("cell", { name: "R-01" })).toHaveAttribute("data-label", "Número");
  });
});
