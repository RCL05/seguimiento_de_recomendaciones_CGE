import { ReactNode } from "react";

export type Column<T> = {
  key: string;
  header: string;
  render: (item: T) => ReactNode;
  className?: string;
};

/**
 * Tabla responsiva (design.md §5): en escritorio es una tabla; por debajo de
 * 640 px cada fila se muestra como tarjeta, con la etiqueta de cada dato tomada
 * de su encabezado (`data-label`). No hay desplazamiento horizontal en móvil.
 */
export function DataTable<T>({
  caption,
  columns,
  items,
  getKey,
}: {
  caption: string;
  columns: Column<T>[];
  items: T[];
  getKey: (item: T) => string;
}) {
  return (
    <div className="table-wrap data-table">
      <table>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.className}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={getKey(item)}>
              {columns.map((column) => (
                <td key={column.key} data-label={column.header} className={column.className}>
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
