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
  title,
  subtitle,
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

  const effectiveSize = pageSize === -1 ? Math.max(1, filtered.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * effectiveSize, safePage * effectiveSize);

  return (
    <div className="modern-table-card">
      {(title || subtitle) && (
        <div className="modern-table-header">
          <div>
            {title && <h5 className="table-title">{title}</h5>}
            {subtitle && <span className="table-subtitle">{subtitle}</span>}
          </div>
        </div>
      )}

      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 px-3 py-2 border-bottom bg-white">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', fontSize: 12 }}
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>Show 10 rows</option>
            <option value={25}>Show 25 rows</option>
            <option value={50}>Show 50 rows</option>
            <option value={100}>Show 100 rows</option>
            <option value={-1}>Show all rows</option>
          </select>
          {onExport && (
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={onExport}>
              <i className="fa-solid fa-file-excel me-1 text-success" /> Export
            </button>
          )}
          {extraActions}
        </div>
        <div className="d-flex align-items-center gap-2">
          <label className="mb-0 small text-muted">Search:</label>
          <input
            type="search"
            className="form-control form-control-sm"
            style={{ width: 230, fontSize: 12 }}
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
        <table className="table modern-data-table align-middle mb-0">
          <thead>
            <tr>
              <th style={{ width: 52 }}>S. No</th>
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
                  <td className="text-muted">{(safePage - 1) * effectiveSize + rIdx + 1}</td>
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

      <div className="modern-table-footer">
        <div className="footer-text">
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * effectiveSize + 1} to{' '}
          {Math.min(safePage * effectiveSize, filtered.length)} of {filtered.length} entries
        </div>
        <div className="d-flex align-items-center gap-1">
          <button
            type="button"
            className="btn btn-sm btn-navy-outline"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span
            className="btn btn-sm"
            style={{ background: '#1a233a', color: '#fff', fontSize: 11.5, padding: '3px 9px' }}
          >
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-navy-outline"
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
