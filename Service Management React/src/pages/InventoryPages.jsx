import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

const emptyStockLine = () => ({ item_id: '', stock_action: 'add', quantity: 1, remark: '' });

export function CurrentStockPage() {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ item_type: 'ALL', category: 'ALL', stock_status: 'ALL', search: '' });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    source_type: 'opening',
    stock_entry_date: new Date().toISOString().slice(0, 10),
    overall_remark: '',
    items: [emptyStockLine()],
  });
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerFilters, setLedgerFilters] = useState({ stock_action: 'ALL', from_date: '', to_date: '' });

  const load = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v && v !== 'ALL') params.append(k, v); });
    api.get(`/admin/current-stocks?${params.toString()}`).then((r) => setRows(r.data.data || []));
  };
  useEffect(() => { load(); }, []);

  const itemTypes = useMemo(() => [...new Set(rows.map((r) => r.item_type).filter(Boolean))], [rows]);
  const categories = useMemo(() => [...new Set(rows.map((r) => r.category).filter(Boolean))], [rows]);
  const itemById = useMemo(() => Object.fromEntries(rows.map((r) => [String(r.id), r])), [rows]);

  const openLedger = async (itemId, lf = ledgerFilters) => {
    const params = new URLSearchParams();
    Object.entries(lf).forEach(([k, v]) => { if (v && v !== 'ALL') params.append(k, v); });
    const res = await api.get(`/admin/current-stocks/${itemId}?${params.toString()}`);
    setLedgerData(res.data);
    setLedgerOpen(true);
  };

  return (
    <Layout title="Current Stock & Stock Management" category="Inventory & Store">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label small mb-1">Item Type</label>
            <select className="form-select form-select-sm" value={filters.item_type} onChange={(e) => setFilters({ ...filters, item_type: e.target.value })}>
              <option value="ALL">All Types</option>
              {itemTypes.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Category</label>
            <select className="form-select form-select-sm" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="ALL">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Stock Status</label>
            <select className="form-select form-select-sm" value={filters.stock_status} onChange={(e) => setFilters({ ...filters, stock_status: e.target.value })}>
              <option value="ALL">All Stock</option>
              <option value="in_stock">Healthy (&gt; Reorder)</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock (0)</option>
            </select>
          </div>
          <button type="button" className="btn btn-sm btn-navy" onClick={load}>Apply</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => {
            const reset = { item_type: 'ALL', category: 'ALL', stock_status: 'ALL', search: '' };
            setFilters(reset);
            api.get('/admin/current-stocks').then((r) => setRows(r.data.data || []));
          }}>Reset</button>
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => {
          setForm({ source_type: 'opening', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '', items: [emptyStockLine()] });
          setOpen(true);
        }}>
          <i className="bi bi-sliders me-1" /> Stock Manage (Opening / Adjustment)
        </button>
      </div>

      <DataTable
        data={rows}
        columns={[
          { header: 'Item Code', accessor: 'item_id' },
          {
            header: 'Item Name',
            accessor: 'item_name',
            render: (r) => (
              <button type="button" className="btn btn-link p-0 text-start fw-semibold text-decoration-none" onClick={() => openLedger(r.id)}>
                {r.item_name}
              </button>
            ),
          },
          { header: 'Type', accessor: 'item_type' },
          { header: 'Category', accessor: 'category' },
          { header: 'Brand', accessor: 'brand' },
          { header: 'UOM', accessor: 'uom' },
          {
            header: 'New Stock',
            accessor: 'current_stock',
            render: (r) => (
              <span className={`sm-badge ${Number(r.current_stock) <= 0 ? 'sm-badge-danger' : Number(r.current_stock) <= Number(r.reorder_level || 0) ? 'sm-badge-warn' : 'sm-badge-ok'}`}>
                {r.current_stock}
              </span>
            ),
          },
          {
            header: 'Used Stock',
            accessor: 'used_stock',
            render: (r) => Number(r.used_stock) > 0 ? <span className="badge bg-warning text-dark">{r.used_stock} USED</span> : '0',
          },
          { header: 'Reorder Lvl', accessor: 'reorder_level' },
          { header: 'Purchase Rate', accessor: 'std_purchase_rate', render: (r) => `₹${Number(r.std_purchase_rate || 0).toFixed(2)}` },
          {
            header: 'Actions',
            render: (r) => (
              <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => openLedger(r.id)}>
                <i className="bi bi-clock-history me-1" /> Ledger
              </button>
            ),
          },
        ]}
      />

      <Modal open={open} size="xl" title="Stock Entry (Opening Stock / Stock Adjustment)" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const ids = form.items.map((x) => x.item_id).filter(Boolean);
          if (new Set(ids).size !== ids.length) {
            return Swal.fire('Duplicate Item', 'Each row in a single stock entry must use a unique item.', 'warning');
          }
          try {
            const res = await api.post('/admin/current-stocks/manage', form);
            setOpen(false);
            await load();
            Swal.fire('Success', res.data.message, 'success');
          } catch (err) {
            Swal.fire('Error', err.response?.data?.message || 'Failed to update stock', 'error');
          }
        }}>
          <div className="row g-3 mb-3 p-3 bg-light rounded border">
            <div className="col-md-5">
              <label className="form-label small fw-semibold">Entry Type <span className="text-danger">*</span></label>
              <div className="d-flex gap-3 pt-1">
                <label className="form-check">
                  <input type="radio" className="form-check-input" checked={form.source_type === 'opening'} onChange={() => setForm({ ...form, source_type: 'opening' })} />
                  <span className="form-check-label fw-semibold">Opening Stock</span>
                </label>
                <label className="form-check">
                  <input type="radio" className="form-check-input" checked={form.source_type === 'adjustment'} onChange={() => setForm({ ...form, source_type: 'adjustment' })} />
                  <span className="form-check-label fw-semibold">Stock Adjustment</span>
                </label>
              </div>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Stock Entry Date <span className="text-danger">*</span></label>
              <input type="date" className="form-control form-control-sm" value={form.stock_entry_date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setForm({ ...form, stock_entry_date: e.target.value })} required />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Overall Remark</label>
              <input className="form-control form-control-sm" placeholder="Optional note for entire entry" value={form.overall_remark} onChange={(e) => setForm({ ...form, overall_remark: e.target.value })} />
            </div>
          </div>

          <div className="table-responsive border rounded mb-2">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>S.No</th>
                  {form.source_type === 'adjustment' && <th>Stock Action *</th>}
                  <th>Item Name *</th>
                  <th>Type / Category</th>
                  <th>Brand / UOM</th>
                  <th>In Stock</th>
                  <th>Qty *</th>
                  <th>Remark</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {form.items.map((line, idx) => {
                  const sel = itemById[String(line.item_id)];
                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      {form.source_type === 'adjustment' && (
                        <td>
                          <select className="form-select form-select-sm" value={line.stock_action} onChange={(e) => {
                            const n = [...form.items]; n[idx].stock_action = e.target.value; setForm({ ...form, items: n });
                          }}>
                            <option value="add">Add (+)</option>
                            <option value="deduct">Deduct (-)</option>
                          </select>
                        </td>
                      )}
                      <td style={{ minWidth: 230 }}>
                        <select className="form-select form-select-sm" value={line.item_id} onChange={(e) => {
                          const n = [...form.items]; n[idx].item_id = e.target.value; setForm({ ...form, items: n });
                        }} required>
                          <option value="">-- Select Item --</option>
                          {rows.map((it) => <option key={it.id} value={it.id}>{it.item_name} ({it.oem_part_no || it.item_id})</option>)}
                        </select>
                      </td>
                      <td className="small text-muted">{sel ? `${sel.item_type || '-'} / ${sel.category || '-'}` : '-'}</td>
                      <td className="small text-muted">{sel ? `${sel.brand || '-'} (${sel.uom || '-'})` : '-'}</td>
                      <td className="fw-semibold">{sel ? sel.current_stock : '-'}</td>
                      <td style={{ width: 95 }}>
                        <input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={line.quantity} onChange={(e) => {
                          const n = [...form.items]; n[idx].quantity = e.target.value; setForm({ ...form, items: n });
                        }} required />
                      </td>
                      <td>
                        <input className="form-control form-control-sm" placeholder="Line remark" value={line.remark} onChange={(e) => {
                          const n = [...form.items]; n[idx].remark = e.target.value; setForm({ ...form, items: n });
                        }} />
                      </td>
                      <td>
                        {form.items.length > 1 && (
                          <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>
                            <i className="bi bi-trash" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, emptyStockLine()] })}>
            <i className="bi bi-plus-lg me-1" /> Add Row
          </button>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Post Stock Entry</button>
          </div>
        </form>
      </Modal>

      <Modal open={ledgerOpen} size="xl" title={ledgerData ? `${ledgerData.item_name} — Stock Ledger` : 'Stock Ledger'} onClose={() => setLedgerOpen(false)}>
        {ledgerData && (
          <div>
            <div className="row g-2 mb-3">
              <div className="col-md-3"><div className="p-2 border rounded bg-light"><div className="small text-muted">Item Type / Category</div><div className="fw-semibold">{ledgerData.item_type || '-'} / {ledgerData.category || '-'}</div></div></div>
              <div className="col-md-2"><div className="p-2 border rounded bg-light"><div className="small text-muted">Added Qty</div><div className="fw-bold text-success">{ledgerData.added_quantity ?? 0}</div></div></div>
              <div className="col-md-2"><div className="p-2 border rounded bg-light"><div className="small text-muted">Deducted Qty</div><div className="fw-bold text-danger">{ledgerData.deducted_quantity ?? 0}</div></div></div>
              <div className="col-md-2"><div className="p-2 border rounded bg-light"><div className="small text-muted">Current (New)</div><div className="fw-bold text-primary">{ledgerData.current_stock ?? 0} {ledgerData.uom}</div></div></div>
              <div className="col-md-3"><div className="p-2 border rounded bg-light"><div className="small text-muted">Used Stock / Txns</div><div className="fw-bold">{ledgerData.used_stock ?? 0} USED · {ledgerData.transaction_count ?? 0} txns</div></div></div>
            </div>
            <div className="d-flex gap-2 flex-wrap mb-2 align-items-end">
              <div><label className="form-label small mb-1">Action</label><select className="form-select form-select-sm" value={ledgerFilters.stock_action} onChange={(e) => setLedgerFilters({ ...ledgerFilters, stock_action: e.target.value })}><option value="ALL">All</option><option value="add">Add</option><option value="deduct">Deduct</option></select></div>
              <div><label className="form-label small mb-1">From</label><input type="date" className="form-control form-control-sm" value={ledgerFilters.from_date} onChange={(e) => setLedgerFilters({ ...ledgerFilters, from_date: e.target.value })} /></div>
              <div><label className="form-label small mb-1">To</label><input type="date" className="form-control form-control-sm" value={ledgerFilters.to_date} onChange={(e) => setLedgerFilters({ ...ledgerFilters, to_date: e.target.value })} /></div>
              <button type="button" className="btn btn-sm btn-navy" onClick={() => openLedger(ledgerData.id, ledgerFilters)}>Filter</button>
            </div>
            <div className="table-responsive" style={{ maxHeight: 340 }}>
              <table className="table table-sm table-striped align-middle">
                <thead className="table-light">
                  <tr><th>Txn No</th><th>Date</th><th>Entry Type</th><th>Source No</th><th>Bucket</th><th>Action</th><th>Qty</th><th>Balance</th><th>Remark</th><th>By</th></tr>
                </thead>
                <tbody>
                  {(ledgerData.transactions || []).map((t) => (
                    <tr key={t.id}>
                      <td className="fw-semibold">{t.transaction_no}</td>
                      <td>{t.transaction_date}</td>
                      <td>{t.entry_type}</td>
                      <td>{t.source_no || '-'}</td>
                      <td><span className={`badge ${t.stock_type === 'used' ? 'bg-warning text-dark' : 'bg-light text-dark border'}`}>{t.stock_type || 'new'}</span></td>
                      <td><span className={`sm-badge ${t.stock_action === 'add' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{t.stock_action}</span></td>
                      <td>{t.quantity}</td>
                      <td className="fw-semibold">{t.balance_quantity}</td>
                      <td className="small">{t.remark || '-'}</td>
                      <td className="small">{t.created_by_name || '-'}</td>
                    </tr>
                  ))}
                  {!(ledgerData.transactions || []).length && <tr><td colSpan={10} className="text-center text-muted py-3">No stock transactions found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export function StockTransactionsPage() {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ source_type: 'ALL', stock_action: 'ALL', from_date: '', to_date: '' });
  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v && v !== 'ALL') p.append(k, v); });
    api.get(`/admin/stock-transactions?${p.toString()}`).then((r) => setRows(r.data.data || []));
  };
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Stock Movement" category="Inventory & Store">
      <div className="card p-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label small mb-1">Source Type</label>
            <select className="form-select form-select-sm" value={filters.source_type} onChange={(e) => setFilters({ ...filters, source_type: e.target.value })}>
              <option value="ALL">All Sources</option>
              <option value="opening">Opening Stock</option>
              <option value="adjustment">Stock Adjustment</option>
              <option value="grn">GRN Inward</option>
              <option value="job_card">Job Card Issue</option>
              <option value="machine_work_order">MWO Issue</option>
              <option value="part_return">Part Return</option>
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Action</label>
            <select className="form-select form-select-sm" value={filters.stock_action} onChange={(e) => setFilters({ ...filters, stock_action: e.target.value })}>
              <option value="ALL">All</option>
              <option value="add">Add (+)</option>
              <option value="deduct">Deduct (-)</option>
            </select>
          </div>
          <div><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
          <div><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const f = { source_type: 'ALL', stock_action: 'ALL', from_date: '', to_date: '' }; setFilters(f); load(f); }}>Reset</button>
        </div>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Txn No', accessor: 'transaction_no' },
          { header: 'Date', accessor: 'transaction_date' },
          { header: 'Entry Type', accessor: 'entry_type' },
          { header: 'Source No', accessor: 'source_no' },
          { header: 'Item', accessor: 'item_name', render: (r) => <div><div className="fw-semibold">{r.item_name}</div><small className="text-muted">{r.category || ''} {r.brand ? `· ${r.brand}` : ''}</small></div> },
          { header: 'Stock', accessor: 'stock_type', render: (r) => <span className={`badge ${r.stock_type === 'used' ? 'bg-warning text-dark' : 'bg-light text-dark border'}`}>{r.stock_type || 'new'}</span> },
          { header: 'Action', accessor: 'stock_action', render: (r) => <span className={`sm-badge ${r.stock_action === 'add' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.stock_action}</span> },
          { header: 'Qty', accessor: 'quantity', render: (r) => `${r.quantity} ${r.uom || ''}` },
          { header: 'Balance', accessor: 'balance_quantity' },
          { header: 'Remark', accessor: 'remark' },
          { header: 'By', accessor: 'created_by_name' },
        ]}
      />
    </Layout>
  );
}

export function OpeningStocksPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [filters, setFilters] = useState({ from_date: '', to_date: '' });
  const [itemsModal, setItemsModal] = useState({ open: false, doc: null, items: [] });
  const [createOpen, setCreateOpen] = useState(false);
  const [stockItems, setStockItems] = useState([]);
  const [form, setForm] = useState({ source_type: 'opening', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '', items: [emptyStockLine()] });

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.append(k, v); });
    api.get(`/admin/opening-stocks?${p.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || {});
    });
  };
  useEffect(() => {
    load();
    api.get('/admin/current-stocks').then((r) => setStockItems(r.data.data || []));
  }, []);

  const viewItems = async (r) => {
    const res = await api.get(`/admin/opening-stocks/${r.id}/items`);
    setItemsModal({ open: true, doc: r, items: res.data.data || [] });
  };

  return (
    <Layout title="Opening Stock" category="Inventory & Store">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Opening Stock Entries</div><div className="kpi-value">{summary.total_entries ?? rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Items Recorded</div><div className="kpi-value text-primary">{summary.total_items_recorded ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Latest Entry Date</div><div className="kpi-value text-secondary" style={{ fontSize: 18 }}>{summary.latest_entry_date || 'N/A'}</div></div>
      </div>

      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <div className="d-flex gap-2 align-items-end">
          <div><label className="form-label small mb-1">Date From</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
          <div><label className="form-label small mb-1">Date To</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const f = { from_date: '', to_date: '' }; setFilters(f); load(f); }}>Reset</button>
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setForm({ source_type: 'opening', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '', items: [emptyStockLine()] }); setCreateOpen(true); }}>
          + Add Opening Stock
        </button>
      </div>

      <DataTable
        data={rows}
        columns={[
          { header: 'Opening No', accessor: 'opening_stock_no', render: (r) => <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none" onClick={() => viewItems(r)}>{r.opening_stock_no}</button> },
          { header: 'Entry Type', accessor: 'entry_type' },
          { header: 'Stock Entry Date', accessor: 'stock_entry_date' },
          { header: 'Items Count', accessor: 'total_items' },
          { header: 'Total Qty', accessor: 'total_quantity' },
          { header: 'Overall Remark', accessor: 'overall_remark' },
          { header: 'Created By', accessor: 'created_by_name' },
          { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => viewItems(r)}>View Items</button> },
        ]}
      />

      <Modal open={itemsModal.open} size="lg" title={`Opening Stock Items — ${itemsModal.doc?.opening_stock_no || ''}`} onClose={() => setItemsModal({ open: false, doc: null, items: [] })}>
        <table className="table table-sm table-bordered align-middle">
          <thead className="table-light"><tr><th>#</th><th>Item Name</th><th>Category</th><th>Brand</th><th>UOM</th><th>Qty</th><th>Balance</th><th>Remark</th></tr></thead>
          <tbody>
            {itemsModal.items.map((it, i) => (
              <tr key={it.id || i}><td>{i + 1}</td><td className="fw-semibold">{it.item_name}</td><td>{it.category}</td><td>{it.brand}</td><td>{it.uom}</td><td>{it.quantity}</td><td>{it.balance_quantity}</td><td>{it.remark || '-'}</td></tr>
            ))}
          </tbody>
        </table>
      </Modal>

      <Modal open={createOpen} size="lg" title="Add Opening Stock" onClose={() => setCreateOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await api.post('/admin/current-stocks/manage', form);
            setCreateOpen(false);
            load();
            Swal.fire('Saved', res.data.message, 'success');
          } catch (err) {
            Swal.fire('Error', err.response?.data?.message || 'Failed', 'error');
          }
        }}>
          <div className="row g-2 mb-3">
            <div className="col-md-4"><label className="form-label small fw-semibold">Stock Entry Date *</label><input type="date" className="form-control form-control-sm" value={form.stock_entry_date} onChange={(e) => setForm({ ...form, stock_entry_date: e.target.value })} required /></div>
            <div className="col-md-8"><label className="form-label small fw-semibold">Overall Remark</label><input className="form-control form-control-sm" value={form.overall_remark} onChange={(e) => setForm({ ...form, overall_remark: e.target.value })} /></div>
          </div>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-6"><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const n = [...form.items]; n[idx].item_id = e.target.value; setForm({ ...form, items: n }); }} required><option value="">-- Select Item --</option>{stockItems.map((it) => <option key={it.id} value={it.id}>{it.item_name} (Curr: {it.current_stock})</option>)}</select></div>
              <div className="col-md-2"><input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={line.quantity} onChange={(e) => { const n = [...form.items]; n[idx].quantity = e.target.value; setForm({ ...form, items: n }); }} required /></div>
              <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Remark" value={line.remark} onChange={(e) => { const n = [...form.items]; n[idx].remark = e.target.value; setForm({ ...form, items: n }); }} /></div>
              <div className="col-md-1">{form.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>×</button>}</div>
            </div>
          ))}
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, emptyStockLine()] })}>+ Add Row</button>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Opening Stock</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

export function StockAdjustmentsPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [filters, setFilters] = useState({ from_date: '', to_date: '' });
  const [itemsModal, setItemsModal] = useState({ open: false, doc: null, items: [] });
  const [createOpen, setCreateOpen] = useState(false);
  const [stockItems, setStockItems] = useState([]);
  const [form, setForm] = useState({ source_type: 'adjustment', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '', items: [emptyStockLine()] });

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.append(k, v); });
    api.get(`/admin/stock-adjustments?${p.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || {});
    });
  };
  useEffect(() => {
    load();
    api.get('/admin/current-stocks').then((r) => setStockItems(r.data.data || []));
  }, []);

  const viewItems = async (r) => {
    const res = await api.get(`/admin/stock-adjustments/${r.id}/items`);
    setItemsModal({ open: true, doc: r, items: res.data.data || [] });
  };

  return (
    <Layout title="Stock Adjustment" category="Inventory & Store">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Adjustment Entries</div><div className="kpi-value">{summary.total_entries ?? rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Added Qty</div><div className="kpi-value text-success">{summary.total_added ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Deducted Qty</div><div className="kpi-value text-danger">{summary.total_deducted ?? 0}</div></div>
      </div>

      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <div className="d-flex gap-2 align-items-end">
          <div><label className="form-label small mb-1">Date From</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
          <div><label className="form-label small mb-1">Date To</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const f = { from_date: '', to_date: '' }; setFilters(f); load(f); }}>Reset</button>
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setForm({ source_type: 'adjustment', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '', items: [emptyStockLine()] }); setCreateOpen(true); }}>
          + Add Stock Adjustment
        </button>
      </div>

      <DataTable
        data={rows}
        columns={[
          { header: 'Adjustment No', accessor: 'adjustment_no', render: (r) => <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none" onClick={() => viewItems(r)}>{r.adjustment_no}</button> },
          { header: 'Date', accessor: 'stock_entry_date' },
          { header: 'Total Items', accessor: 'total_items' },
          { header: 'Added Qty', accessor: 'total_added_quantity', render: (r) => <span className="text-success fw-semibold">+{r.total_added_quantity || 0}</span> },
          { header: 'Deducted Qty', accessor: 'total_deducted_quantity', render: (r) => <span className="text-danger fw-semibold">-{r.total_deducted_quantity || 0}</span> },
          { header: 'Remark', accessor: 'overall_remark' },
          { header: 'Created By', accessor: 'created_by_name' },
          { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => viewItems(r)}>View Items</button> },
        ]}
      />

      <Modal open={itemsModal.open} size="lg" title={`Adjustment Items — ${itemsModal.doc?.adjustment_no || ''}`} onClose={() => setItemsModal({ open: false, doc: null, items: [] })}>
        <table className="table table-sm table-bordered align-middle">
          <thead className="table-light"><tr><th>#</th><th>Item Name</th><th>Action</th><th>Qty</th><th>Balance</th><th>Remark</th></tr></thead>
          <tbody>
            {itemsModal.items.map((it, i) => (
              <tr key={it.id || i}><td>{i + 1}</td><td className="fw-semibold">{it.item_name}</td><td><span className={`sm-badge ${it.stock_action === 'add' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{it.stock_action}</span></td><td>{it.quantity} {it.uom}</td><td>{it.balance_quantity}</td><td>{it.remark || '-'}</td></tr>
            ))}
          </tbody>
        </table>
      </Modal>

      <Modal open={createOpen} size="lg" title="Add Stock Adjustment" onClose={() => setCreateOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await api.post('/admin/current-stocks/manage', form);
            setCreateOpen(false);
            load();
            Swal.fire('Saved', res.data.message, 'success');
          } catch (err) {
            Swal.fire('Error', err.response?.data?.message || 'Failed', 'error');
          }
        }}>
          <div className="row g-2 mb-3">
            <div className="col-md-4"><label className="form-label small fw-semibold">Stock Entry Date *</label><input type="date" className="form-control form-control-sm" value={form.stock_entry_date} onChange={(e) => setForm({ ...form, stock_entry_date: e.target.value })} required /></div>
            <div className="col-md-8"><label className="form-label small fw-semibold">Overall Remark</label><input className="form-control form-control-sm" value={form.overall_remark} onChange={(e) => setForm({ ...form, overall_remark: e.target.value })} /></div>
          </div>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-2"><select className="form-select form-select-sm" value={line.stock_action} onChange={(e) => { const n = [...form.items]; n[idx].stock_action = e.target.value; setForm({ ...form, items: n }); }}><option value="add">Add (+)</option><option value="deduct">Deduct (-)</option></select></div>
              <div className="col-md-5"><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const n = [...form.items]; n[idx].item_id = e.target.value; setForm({ ...form, items: n }); }} required><option value="">-- Select Item --</option>{stockItems.map((it) => <option key={it.id} value={it.id}>{it.item_name} (Curr: {it.current_stock})</option>)}</select></div>
              <div className="col-md-2"><input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={line.quantity} onChange={(e) => { const n = [...form.items]; n[idx].quantity = e.target.value; setForm({ ...form, items: n }); }} required /></div>
              <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Remark" value={line.remark} onChange={(e) => { const n = [...form.items]; n[idx].remark = e.target.value; setForm({ ...form, items: n }); }} /></div>
              <div className="col-md-1">{form.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>×</button>}</div>
            </div>
          ))}
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, emptyStockLine()] })}>+ Add Row</button>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Adjustment</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

export function PartRequestsPage() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const load = (st = status) => api.get(`/admin/part-requests${st ? `?status=${st}` : ''}`).then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Part Requests" category="Inventory & Store">
      <div className="d-flex gap-2 mb-3">
        {['', 'Pending', 'Issued', 'Rejected'].map((st) => (
          <button key={st || 'ALL'} type="button" className={`btn btn-sm ${status === st ? 'btn-navy' : 'btn-navy-outline'}`} onClick={() => { setStatus(st); load(st); }}>
            {st || 'All Requests'}
          </button>
        ))}
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/part-requests/export', 'part-requests.xlsx')}
        columns={[
          { header: 'Job Card', accessor: 'job_card_no', render: (r) => <Link to={`/job-cards/${r.job_card_id}/edit`} className="fw-semibold text-decoration-none">{r.job_card_no}</Link> },
          { header: 'Truck', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
          { header: 'Item', accessor: 'item_name', render: (r) => <div><div className="fw-semibold">{r.item_name}</div><small className="text-muted">{r.oem_part_no || '-'}</small></div> },
          { header: 'Qty', accessor: 'qty', render: (r) => `${r.qty} ${r.uom || ''}` },
          { header: 'Used Split', accessor: 'used_qty', render: (r) => Number(r.used_qty || 0) > 0 ? <span className="badge bg-warning text-dark">{r.used_qty} Used</span> : '-' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Issued' ? 'sm-badge-ok' : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.status}</span> },
          { header: 'Requested By', accessor: 'requested_by_name' },
          { header: 'Issued By', accessor: 'issued_by_name' },
        ]}
      />
    </Layout>
  );
}

export function PartReturnsPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [filters, setFilters] = useState({ status: 'Submitted', return_type: 'ALL', source_type: 'ALL', from_date: '', to_date: '' });
  const [verifyRow, setVerifyRow] = useState(null);
  const [verifyForm, setVerifyForm] = useState({ qty_accepted: '', condition: 'Sealed', disposition: 'Scrap', reason: '', remark: '' });
  const [rejectRow, setRejectRow] = useState(null);
  const [rejectRemark, setRejectRemark] = useState('');

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v && v !== 'ALL') p.append(k, v); });
    api.get(`/admin/part-returns?${p.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || {});
    });
  };
  useEffect(() => { load(); }, []);

  const openVerify = (r) => {
    const line = (r.items && r.items[0]) || {};
    const isOld = String(r.return_type || '').toUpperCase() === 'OLD_REPLACED';
    const isUsed = !isOld && line.stock_type === 'used';
    const defCond = line.condition || (isOld ? 'Worn' : isUsed ? 'Opened-Usable' : 'Sealed');
    setVerifyRow(r);
    setVerifyForm({
      qty_accepted: line.qty_returned || r.line_qty_returned || 1,
      condition: defCond,
      disposition: 'Scrap',
      reason: '',
      remark: '',
    });
  };

  const isOldVerify = verifyRow && String(verifyRow.return_type || '').toUpperCase() === 'OLD_REPLACED';
  const verifyLine = verifyRow?.items?.[0] || {};
  const isUsedVerify = !isOldVerify && verifyLine.stock_type === 'used';
  const condOptions = isOldVerify ? ['Worn', 'Damaged', 'Repairable', 'Core'] : (isUsedVerify ? ['Opened-Usable', 'Damaged'] : ['Sealed', 'Opened-Usable', 'Damaged']);
  const canRestock = isOldVerify ? ['Repairable', 'Core'].includes(verifyForm.condition) : ['Sealed', 'Opened-Usable'].includes(verifyForm.condition);

  return (
    <Layout title="Return Parts Verification" category="Inventory & Store">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Returns</div><div className="kpi-value">{summary.total ?? rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Awaiting Verification</div><div className="kpi-value text-warning">{summary.submitted ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Received</div><div className="kpi-value text-success">{summary.received ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Rejected</div><div className="kpi-value text-secondary">{summary.rejected ?? 0}</div></div>
      </div>

      <div className="card p-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label small mb-1">Status</label>
            <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="Submitted">Submitted</option>
              <option value="ALL">All Statuses</option>
              <option value="Received">Received</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Return Type</label>
            <select className="form-select form-select-sm" value={filters.return_type} onChange={(e) => setFilters({ ...filters, return_type: e.target.value })}>
              <option value="ALL">All Types</option>
              <option value="UNUSED_NEW">Unused New</option>
              <option value="OLD_REPLACED">Old Replaced</option>
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Source</label>
            <select className="form-select form-select-sm" value={filters.source_type} onChange={(e) => setFilters({ ...filters, source_type: e.target.value })}>
              <option value="ALL">All Sources</option>
              <option value="job_card">Job Card</option>
              <option value="machine_work_order">Machine Work Order</option>
            </select>
          </div>
          <div><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
          <div><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => {
            const f = { status: 'Submitted', return_type: 'ALL', source_type: 'ALL', from_date: '', to_date: '' };
            setFilters(f); load(f);
          }}>Reset</button>
        </div>
      </div>

      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/part-returns/export', 'part-returns.xlsx')}
        columns={[
          {
            header: 'Return No.',
            accessor: 'return_no',
            render: (r) => (
              <div>
                <div className="fw-semibold">{r.return_no}</div>
                {r.request_group && <span className="badge bg-info text-dark" style={{ fontSize: 10 }}>Linked: {r.request_group}</span>}
              </div>
            ),
          },
          {
            header: 'Type / Source',
            accessor: 'return_type',
            render: (r) => {
              const isOld = String(r.return_type || '').toUpperCase() === 'OLD_REPLACED';
              const isUsed = r.line_stock_type === 'used';
              return (
                <div>
                  <span className={`badge ${isOld ? 'bg-secondary' : isUsed ? 'bg-warning text-dark' : 'bg-primary'}`}>
                    {isOld ? 'Old Replaced' : isUsed ? 'Unused (Used Stock)' : 'Unused New'}
                  </span>
                  <div className="small mt-1">
                    {r.source_type === 'job_card' ? (
                      <Link to={`/job-cards/${r.source_id}/edit`} className="text-decoration-none">{r.source_no}</Link>
                    ) : (
                      <Link to={`/machine-work-orders/${r.source_id}`} className="text-decoration-none">{r.source_no}</Link>
                    )}
                  </div>
                </div>
              );
            },
          },
          {
            header: 'Part',
            accessor: 'line_item_name',
            render: (r) => <div><div className="fw-semibold">{r.line_item_name || '-'}</div><small className="text-muted">{r.line_oem_part_no || 'No OEM #'}</small></div>,
          },
          { header: 'Qty Returned', accessor: 'line_qty_returned', render: (r) => `${Number(r.line_qty_returned || 0).toFixed(2)} ${r.line_uom || ''}` },
          { header: 'Condition', accessor: 'line_condition' },
          { header: 'Returned By', accessor: 'returned_by_name', render: (r) => <div>{r.returned_by_name}<div className="small text-muted">{r.returned_by_type}</div></div> },
          {
            header: 'Status',
            accessor: 'status',
            render: (r) => (
              <div>
                <span className={`badge ${r.status === 'Submitted' ? 'bg-warning text-dark' : r.status === 'Received' ? 'bg-success' : 'bg-secondary'}`}>{r.status}</span>
                {r.is_overdue && <div className="mt-1"><span className="badge bg-danger">Overdue (&gt;2d)</span></div>}
                {r.status === 'Received' && r.line_disposition && (
                  <div className="mt-1"><span className={`badge ${r.line_disposition === 'Restock' ? 'bg-primary' : 'bg-dark'}`}>{r.line_disposition === 'Restock' ? 'Inventory Added' : 'Scrapped'}</span></div>
                )}
              </div>
            ),
          },
          { header: 'Returned At', accessor: 'returned_at' },
          {
            header: 'Store Verification',
            render: (r) => r.status === 'Submitted' ? (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-navy-outline" onClick={() => openVerify(r)}>Verify Return Parts</button>
                <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => { setRejectRow(r); setRejectRemark(''); }}>Reject</button>
              </div>
            ) : (
              <div className="small">
                {r.received_by_name ? `By ${r.received_by_name}` : '-'}
                {r.remark && <div className="text-muted">{r.remark}</div>}
              </div>
            ),
          },
        ]}
      />

      <Modal open={!!verifyRow} size="lg" title={`Verify Return Parts — ${verifyRow?.return_no || ''}`} onClose={() => setVerifyRow(null)}>
        {verifyRow && (
          <form onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await api.post(`/admin/part-returns/${verifyRow.id}/receive`, verifyForm);
              setVerifyRow(null);
              await load();
              Swal.fire('Verified', res.data.message, 'success');
            } catch (err) {
              Swal.fire('Error', err.response?.data?.message || 'Verification failed', 'error');
            }
          }}>
            <div className="alert alert-light border small mb-3">
              <strong>{verifyLine.item_name || verifyRow.line_item_name}</strong> ({verifyLine.oem_part_no || 'No OEM'}) ·
              Source: <strong>{verifyRow.source_no}</strong> · Submitted Qty: <strong>{verifyLine.qty_returned || verifyRow.line_qty_returned} {verifyLine.uom}</strong>
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Accepted Quantity <span className="text-danger">*</span></label>
                <input type="number" step="0.01" min="0.01" max={verifyLine.qty_returned || verifyRow.line_qty_returned} className="form-control" value={verifyForm.qty_accepted} onChange={(e) => setVerifyForm({ ...verifyForm, qty_accepted: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Verified Condition <span className="text-danger">*</span></label>
                <select className="form-select" value={verifyForm.condition} onChange={(e) => {
                  const cond = e.target.value;
                  const nextOk = isOldVerify ? ['Repairable', 'Core'].includes(cond) : ['Sealed', 'Opened-Usable'].includes(cond);
                  setVerifyForm({ ...verifyForm, condition: cond, disposition: !nextOk ? 'Scrap' : verifyForm.disposition });
                }} required>
                  {condOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Choose Outcome <span className="text-danger">*</span></label>
                <div className="d-flex gap-4">
                  <label className="form-check">
                    <input type="radio" className="form-check-input" checked={verifyForm.disposition === 'Scrap'} onChange={() => setVerifyForm({ ...verifyForm, disposition: 'Scrap' })} />
                    <span className="form-check-label">Destroy / Scrap</span>
                  </label>
                  <label className="form-check">
                    <input type="radio" className="form-check-input" disabled={!canRestock} checked={verifyForm.disposition === 'Restock'} onChange={() => setVerifyForm({ ...verifyForm, disposition: 'Restock' })} />
                    <span className="form-check-label">
                      {isOldVerify ? 'Keep in Inventory (as Used part)' : 'Keep in Inventory'}
                      {!canRestock && <small className="text-danger ms-1">(Not allowed for {verifyForm.condition})</small>}
                    </span>
                  </label>
                </div>
              </div>
              {verifyForm.disposition === 'Restock' && (
                <div className="col-12">
                  <div className="p-2 rounded bg-info bg-opacity-10 border border-info small">
                    Return to inventory bucket: <strong>{(isOldVerify || isUsedVerify) ? 'USED Stock' : 'NEW Stock'}</strong>
                  </div>
                </div>
              )}
              <div className="col-12">
                <label className="form-label small fw-semibold">Reason <span className="text-danger">*</span></label>
                <input className="form-control" maxLength={2000} value={verifyForm.reason} onChange={(e) => setVerifyForm({ ...verifyForm, reason: e.target.value })} required placeholder="Reason for condition / disposition..." />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Remark</label>
                <input className="form-control" maxLength={2000} value={verifyForm.remark} onChange={(e) => setVerifyForm({ ...verifyForm, remark: e.target.value })} placeholder="Optional" />
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-4">
              <button type="button" className="btn btn-secondary" onClick={() => setVerifyRow(null)}>Cancel</button>
              <button type="submit" className={`btn ${verifyForm.disposition === 'Restock' ? 'btn-primary' : 'btn-dark'}`}>
                {verifyForm.disposition === 'Restock' ? 'Add to Inventory' : 'Record Scrap'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!rejectRow} title={`Reject Return — ${rejectRow?.return_no || ''}`} onClose={() => setRejectRow(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          await api.post(`/admin/part-returns/${rejectRow.id}/reject`, { remark: rejectRemark });
          setRejectRow(null);
          load();
          Swal.fire('Rejected', 'Return request rejected. No inventory quantity was added.', 'success');
        }}>
          <label className="form-label small fw-semibold">Rejection Remark <span className="text-danger">*</span></label>
          <textarea className="form-control mb-3" rows={3} value={rejectRemark} onChange={(e) => setRejectRemark(e.target.value)} required />
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setRejectRow(null)}>Cancel</button><button type="submit" className="btn btn-danger">Reject Return</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

export function ScrapMastersPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [filters, setFilters] = useState({ status: 'ALL', source_type: 'ALL', from_date: '', to_date: '' });
  const [detail, setDetail] = useState(null);
  const [sellForm, setSellForm] = useState({ qty: '', rate: '', buyer_name: '', disposal_date: new Date().toISOString().slice(0, 10), ref_no: '', remark: '' });
  const [scrapForm, setScrapForm] = useState({ qty: '', disposal_date: new Date().toISOString().slice(0, 10), reason: '', ref_no: '', remark: '' });

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v && v !== 'ALL') p.append(k, v); });
    api.get(`/admin/scrap-masters?${p.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || {});
    });
  };
  useEffect(() => { load(); }, []);

  const openDetail = async (id) => {
    const res = await api.get(`/admin/scrap-masters/${id}`);
    const s = res.data;
    setDetail(s);
    setSellForm({ qty: s.balance_qty ?? 0, rate: '', buyer_name: '', disposal_date: new Date().toISOString().slice(0, 10), ref_no: '', remark: '' });
    setScrapForm({ qty: s.balance_qty ?? 0, disposal_date: new Date().toISOString().slice(0, 10), reason: '', ref_no: '', remark: '' });
  };

  return (
    <Layout title="Scrap Inventory & Disposal Register" category="Inventory & Store">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Scrap Records</div><div className="kpi-value">{summary.total ?? rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Pending Disposal</div><div className="kpi-value text-warning">{summary.pending ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Added to Inventory</div><div className="kpi-value text-primary">{summary.inventory ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Disposed / Closed</div><div className="kpi-value text-success">{summary.disposed ?? 0}</div></div>
      </div>

      <div className="card p-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label small mb-1">Outcome / Status</label>
            <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="ALL">All Statuses</option>
              <option value="Pending Disposal">Pending Disposal</option>
              <option value="Partially Disposed">Partially Disposed</option>
              <option value="Sold">Sold</option>
              <option value="Scrapped">Scrapped</option>
              <option value="Closed">Closed</option>
              <option value="Added to Inventory">Added to Inventory</option>
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Source</label>
            <select className="form-select form-select-sm" value={filters.source_type} onChange={(e) => setFilters({ ...filters, source_type: e.target.value })}>
              <option value="ALL">All Sources</option>
              <option value="job_card">Job Card</option>
              <option value="machine_work_order">Machine Work Order</option>
            </select>
          </div>
          <div><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
          <div><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => {
            const f = { status: 'ALL', source_type: 'ALL', from_date: '', to_date: '' };
            setFilters(f); load(f);
          }}>Reset</button>
        </div>
      </div>

      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/scrap-masters/export', 'scrap-masters.xlsx')}
        columns={[
          { header: 'Reference', accessor: 'scrap_no', render: (r) => <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none" onClick={() => openDetail(r.id)}>{r.scrap_no}</button> },
          { header: 'Part', accessor: 'item_name', render: (r) => <div><div className="fw-semibold">{r.item_name}</div><small className="text-muted">{r.oem_part_no || '-'}</small></div> },
          { header: 'Condition', accessor: 'condition' },
          { header: 'Source', accessor: 'source_no', render: (r) => <div><div>{r.source_no || '-'}</div><small className="text-muted">{r.vehicle_ref || r.source_type}</small></div> },
          { header: 'Qty', accessor: 'qty', render: (r) => `${r.qty} ${r.uom || ''}` },
          { header: 'Processed', accessor: 'disposed_qty' },
          { header: 'Balance', accessor: 'balance_qty', render: (r) => <strong>{r.balance_qty ?? Math.max(0, Number(r.qty || 0) - Number(r.disposed_qty || 0))}</strong> },
          { header: 'Outcome / Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Sold' || r.status === 'Added to Inventory' ? 'sm-badge-ok' : r.status === 'Scrapped' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.status === 'Added to Inventory' ? 'Inventory Added' : r.status}</span> },
          { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-navy-outline" onClick={() => openDetail(r.id)}>Manage / History</button> },
        ]}
      />

      <Modal open={!!detail} size="xl" title={`Scrap Details — ${detail?.scrap_no || ''}`} onClose={() => setDetail(null)}>
        {detail && (
          <div>
            <div className="row g-2 mb-3 p-2 bg-light rounded border">
              <div className="col-md-3"><small className="text-muted">Part</small><div className="fw-semibold">{detail.item_name}</div></div>
              <div className="col-md-3"><small className="text-muted">Source / Vehicle</small><div className="fw-semibold">{detail.source_no || '-'} {detail.vehicle_ref ? `· ${detail.vehicle_ref}` : ''}</div></div>
              <div className="col-md-2"><small className="text-muted">Condition</small><div className="fw-semibold">{detail.condition}</div></div>
              <div className="col-md-2"><small className="text-muted">Processed / Total</small><div className="fw-semibold">{detail.disposed_qty} / {detail.qty} {detail.uom}</div></div>
              <div className="col-md-2"><small className="text-muted">Balance Qty</small><div className="fw-bold text-primary">{detail.balance_qty}</div></div>
            </div>

            {Number(detail.balance_qty || 0) > 0 && (
              <div className="row g-3 border rounded p-3 mb-3">
                <div className="col-lg-6 border-end">
                  <h6 className="fw-bold text-success">Sell Scrap</h6>
                  <form className="row g-2" onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await api.post(`/admin/scrap-masters/${detail.id}/sell`, sellForm);
                      await openDetail(detail.id);
                      load();
                      Swal.fire('Recorded', 'Scrap sale recorded.', 'success');
                    } catch (err) {
                      Swal.fire('Error', err.response?.data?.message || 'Failed to record sale', 'error');
                    }
                  }}>
                    <div className="col-4"><label className="form-label small mb-1">Qty *</label><input type="number" step="0.01" min="0.01" max={detail.balance_qty} className="form-control form-control-sm" value={sellForm.qty} onChange={(e) => setSellForm({ ...sellForm, qty: e.target.value })} required /></div>
                    <div className="col-4"><label className="form-label small mb-1">Rate *</label><input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={sellForm.rate} onChange={(e) => setSellForm({ ...sellForm, rate: e.target.value })} required /></div>
                    <div className="col-4"><label className="form-label small mb-1">Buyer *</label><input className="form-control form-control-sm" value={sellForm.buyer_name} onChange={(e) => setSellForm({ ...sellForm, buyer_name: e.target.value })} required /></div>
                    <div className="col-6"><label className="form-label small mb-1">Sale Date</label><input type="date" className="form-control form-control-sm" value={sellForm.disposal_date} onChange={(e) => setSellForm({ ...sellForm, disposal_date: e.target.value })} /></div>
                    <div className="col-6"><label className="form-label small mb-1">Gate Pass / Ref</label><input className="form-control form-control-sm" value={sellForm.ref_no} onChange={(e) => setSellForm({ ...sellForm, ref_no: e.target.value })} /></div>
                    <div className="col-12"><label className="form-label small mb-1">Remark</label><input className="form-control form-control-sm" value={sellForm.remark} onChange={(e) => setSellForm({ ...sellForm, remark: e.target.value })} /></div>
                    <div className="col-12"><button type="submit" className="btn btn-sm btn-success">Record Sale</button></div>
                  </form>
                </div>
                <div className="col-lg-6">
                  <h6 className="fw-bold text-danger">Scrap / Destroy</h6>
                  <form className="row g-2" onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await api.post(`/admin/scrap-masters/${detail.id}/scrap`, scrapForm);
                      await openDetail(detail.id);
                      load();
                      Swal.fire('Recorded', 'Scrap disposal recorded.', 'success');
                    } catch (err) {
                      Swal.fire('Error', err.response?.data?.message || 'Failed to record scrap', 'error');
                    }
                  }}>
                    <div className="col-6"><label className="form-label small mb-1">Qty *</label><input type="number" step="0.01" min="0.01" max={detail.balance_qty} className="form-control form-control-sm" value={scrapForm.qty} onChange={(e) => setScrapForm({ ...scrapForm, qty: e.target.value })} required /></div>
                    <div className="col-6"><label className="form-label small mb-1">Disposal Date</label><input type="date" className="form-control form-control-sm" value={scrapForm.disposal_date} onChange={(e) => setScrapForm({ ...scrapForm, disposal_date: e.target.value })} /></div>
                    <div className="col-12"><label className="form-label small mb-1">Reason *</label><textarea className="form-control form-control-sm" rows={2} value={scrapForm.reason} onChange={(e) => setScrapForm({ ...scrapForm, reason: e.target.value })} required /></div>
                    <div className="col-6"><label className="form-label small mb-1">Gate Pass / Ref</label><input className="form-control form-control-sm" value={scrapForm.ref_no} onChange={(e) => setScrapForm({ ...scrapForm, ref_no: e.target.value })} /></div>
                    <div className="col-6"><label className="form-label small mb-1">Remark</label><input className="form-control form-control-sm" value={scrapForm.remark} onChange={(e) => setScrapForm({ ...scrapForm, remark: e.target.value })} /></div>
                    <div className="col-12"><button type="submit" className="btn btn-sm btn-outline-danger">Record Scrap</button></div>
                  </form>
                </div>
              </div>
            )}

            <h6 className="fw-bold">Disposal History</h6>
            <div className="table-responsive">
              <table className="table table-sm table-bordered align-middle">
                <thead className="table-light">
                  <tr><th>Date</th><th>Action</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Buyer / Reason</th><th>Remark</th><th>Ref</th><th>Recorded By</th></tr>
                </thead>
                <tbody>
                  {(detail.disposals || []).map((d) => (
                    <tr key={d.id}>
                      <td>{d.disposal_date || '-'}</td>
                      <td><span className="badge bg-secondary">{d.action === 'restock' ? 'Added to Inventory' : d.action}</span></td>
                      <td>{d.qty}</td>
                      <td>{d.rate ?? '-'}</td>
                      <td>{d.amount ?? '-'}</td>
                      <td>{d.buyer_name || d.reason || '-'}</td>
                      <td>{d.remark || '-'}</td>
                      <td>{d.ref_no || '-'}</td>
                      <td>{d.done_by_name || '-'}</td>
                    </tr>
                  ))}
                  {!(detail.disposals || []).length && <tr><td colSpan={9} className="text-center text-muted py-3">No disposal history recorded yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
