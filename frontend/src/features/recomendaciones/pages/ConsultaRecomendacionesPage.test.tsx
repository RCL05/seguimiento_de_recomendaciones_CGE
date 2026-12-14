import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Recommendation } from "../../../models";
import { ApiError, recommendationsService } from "../../../services";
import { ConsultaRecomendacionesPage } from "./ConsultaRecomendacionesPage";

const recomendacion: Recommendation = {
  id: "r-1",
  report_id: "inf-1",
  number: "R-01",
  description: "Actualizar el reglamento interno de bienes.",
  unit_id: "DEP-A",
  legal_days: 90,
  due_date: "2027-02-24",
  priority: "ALTA",
  state: "EN_PROCESO",
  vencida: false,
  overdue_registered_at: null,
};

const pagina = (items: Recommendation[]) => ({
  items,
  pagination: {
    page: 1,
    page_size: 25,
    total: items.length,
    total_pages: items.length ? 1 : 0,
    has_next: false,
    has_previous: false,
  },
});

describe("ConsultaRecomendacionesPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("lista las recomendaciones y omite los filtros vacíos", async () => {
    const listPage = vi
      .spyOn(recommendationsService, "listPage")
      .mockResolvedValue(pagina([recomendacion]));

    render(<ConsultaRecomendacionesPage role="UAI" />);

    expect(screen.getByRole("status")).toHaveTextContent("Consultando recomendaciones");
    expect(await screen.findByRole("cell", { name: "R-01" })).toBeInTheDocument();
    expect(listPage).toHaveBeenCalledWith({
      page: 1,
      page_size: 25,
      state: undefined,
      priority: undefined,
      unit_id: undefined,
      vencida: undefined,
    });
  });

  it("muestra el estado vacío", async () => {
    vi.spyOn(recommendationsService, "listPage").mockResolvedValue(pagina([]));

    render(<ConsultaRecomendacionesPage role="UAI" />);

    expect(
      await screen.findByText("No hay recomendaciones que coincidan con los filtros"),
    ).toBeInTheDocument();
  });

  it("muestra un mensaje comprensible ante un 403", async () => {
    vi.spyOn(recommendationsService, "listPage").mockRejectedValue(
      new ApiError("No tiene permisos.", "PERMISSION_DENIED", 403),
    );

    render(<ConsultaRecomendacionesPage role="UAI" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Acceso no autorizado");
  });

  it("al ejecutor no le ofrece filtrar por unidad", async () => {
    vi.spyOn(recommendationsService, "listPage").mockResolvedValue(pagina([recomendacion]));

    render(<ConsultaRecomendacionesPage role="EJECUTOR" />);
    await screen.findByRole("cell", { name: "R-01" });

    expect(screen.queryByLabelText("Unidad")).not.toBeInTheDocument();
  });

  it("se recorre con el teclado: abre el detalle y devuelve el foco al volver", async () => {
    vi.spyOn(recommendationsService, "listPage").mockResolvedValue(pagina([recomendacion]));
    vi.spyOn(recommendationsService, "get").mockResolvedValue({ ...recomendacion, evidencias: [] });
    const user = userEvent.setup();
    render(<ConsultaRecomendacionesPage role="UAI" />);
    const verDetalle = await screen.findByRole("button", {
      name: "Ver detalle de la recomendación R-01, unidad DEP-A",
    });

    // Los controles tienen etiqueta y se alcanzan con Tab.
    expect(screen.getByLabelText("Estado")).toBeInTheDocument();
    verDetalle.focus();
    await user.keyboard("{Enter}");

    const titulo = await screen.findByRole("heading", { name: "Recomendación R-01" });
    expect(titulo).toHaveFocus();
    expect(screen.getByText("Todavía no se han cargado evidencias.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Volver al listado/ }));

    expect(
      await screen.findByRole("button", {
        name: "Ver detalle de la recomendación R-01, unidad DEP-A",
      }),
    ).toHaveFocus();
  });
});
