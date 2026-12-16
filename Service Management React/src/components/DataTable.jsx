import React, { useMemo, useState } from 'react';

export default function DataTable({
  columns,
  data = [],
  searchPlaceholder = 'Search records...',
  onExport,
  extraActions,
  loading = false,
  initialPageSize = 10,
  rowClassName,
}) {
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => {
        const v = col.accessor ? (typeof col.accessor === 'function' ? col.accessor(row) : row[col.accessor]) : '';
        return String(v ?? '').toLowerCase().includes(q);
      })
    );
  }, [data, search, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="sm-card p-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <span className="small text-muted">Show</span>
          <select
            className="form-select form-select-sm"
            style={{ width: 75 }}
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <span className="small text-muted">entries</span>
          {onExport && (
            <button type="button" className="btn btn-sm btn-outline-success ms-2" onClick={onExport}>
              <i className="bi bi-file-earmark-excel me-1" /> Export Excel
            </button>
          )}
          {extraActions}
        </div>
        <div style={{ minWidth: 240 }}>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0" style={{ fontSize: 13.5 }}>
          <thead className="table-light">
            <tr>
              <th style={{ width: 50 }}>#</th>
              {columns.map((col, idx) => (
                <th key={idx}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-4 text-muted">
                  Loading records...
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-4 text-muted">
                  No matching records found.
                </td>
              </tr>
            ) : (
              pageRows.map((row, rIdx) => (
                <tr key={row.id ?? rIdx} className={rowClassName ? rowClassName(row) : ''}>
                  <td className="text-muted">{(safePage - 1) * pageSize + rIdx + 1}</td>
                  {columns.map((col, cIdx) => (
                    <td key={cIdx}>
                      {col.render
                        ? col.render(row)
                        : col.accessor
                        ? (typeof col.accessor === 'function' ? col.accessor(row) : row[col.accessor]) ?? '-'
                        : '-'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 small text-muted">
        <div>
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{' '}
          {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} entries
        </div>
        <div className="btn-group btn-group-sm">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span className="btn btn-outline-secondary disabled">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
