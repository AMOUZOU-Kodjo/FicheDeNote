export function DataTable({
  columns,
  rows,
  rowKey,
  emptyLabel = 'Aucune donnée',
  stickyFirst = false,
  className = '',
}) {
  if (rows.length === 0) {
    return <p className="rounded-box border border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/70">{emptyLabel}</p>;
  }
  return (
    <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100">
      <table className={`table table-sm w-full ${className}`}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key}
                className={`whitespace-nowrap ${stickyFirst && index === 0 ? 'sticky-left' : ''} ${
                  column.align === 'right' ? 'text-right' : ''
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowKey ? rowKey(row) : rowIndex} className={row.className ?? ''}>
              {columns.map((column, index) => (
                <td
                  key={column.key}
                  className={`${stickyFirst && index === 0 ? 'sticky-left' : ''} ${
                    column.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
