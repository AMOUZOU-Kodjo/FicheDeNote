export function LegalTable({ headers, rows }) {
  return (
    <div className="overflow-x-auto rounded-field border border-base-300">
      <table className="legal-table table table-sm w-full min-w-0 text-sm sm:min-w-[36rem]">
        <thead>
          <tr className="bg-base-200/70 text-base-content">
            {headers.map((header) => <th key={header} className="whitespace-nowrap font-semibold">{header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="align-top">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  data-label={headers[cellIndex]}
                  className={cellIndex === 0 ? 'font-medium text-base-content' : 'text-base-content/80'}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
