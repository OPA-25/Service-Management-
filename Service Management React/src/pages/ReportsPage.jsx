import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

const REPORT_CONFIG = {
  'vehicle-service': { title: 'Vehicle Service Report', endpoint: '/admin/reports/vehicle-service', exportName: 'vehicle-service-report.xlsx' },
  'parts-history': { title: 'Parts History Report', endpoint: '/admin/reports/parts-history', exportName: 'parts-history.xlsx' },
  'mechanic-monthly': { title: 'Mechanic Monthly Report', endpoint: '/admin/reports/mechanic-monthly', exportName: 'mechanic-monthly-report.xlsx' },
  inventory: { title: 'Inventory Stock Report', endpoint: '/admin/reports/inventory', exportName: 'inventory-report.xlsx' },
  'inward-grn': { title: 'Inward GRN Transaction Report', endpoint: '/admin/reports/inward-grn', exportName: 'inward-grn-report.xlsx' },
  issuance: { title: 'Issuance Transaction Report', endpoint: '/admin/reports/issuance', exportName: 'issuance-report.xlsx' },
  'workshop-consumables': { title: 'Workshop Consumables Usage', endpoint: '/admin/reports/workshop-consumables', exportName: 'workshop-consumables.xlsx' },
  'profit-loss': { title: 'Profit & Loss Report', endpoint: '/admin/reports/profit-loss', exportName: 'profit-loss-report.xlsx' },
};

export default function ReportsPage({ reportKey }) {
  const cfg = REPORT_CONFIG[reportKey] || REPORT_CONFIG['vehicle-service'];
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({});
  const [breakdown, setBreakdown] = useState(null);

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.append(k, v); });
    const q = p.toString();
    api.get(`${cfg.endpoint}${q ? `?${q}` : ''}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || null);
    });
  };

  useEffect(() => {
    const def = reportKey === 'mechanic-monthly' ? { month: new Date().toISOString().slice(0, 7) } : {};
    setFilters(def);
    setBreakdown(null);
    const p = new URLSearchParams();
    Object.entries(def).forEach(([k, v]) => { if (v) p.append(k, v); });
    const q = p.toString();
    api.get(`${cfg.endpoint}${q ? `?${q}` : ''}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || null);
    });
  }, [reportKey]);

  const openPlBreakdown = async (r) => {
    const res = await api.get(`/admin/reports/profit-loss/${r.record_type || 'job_card'}/${r.id}`);
    setBreakdown({ row: r, ...res.data });
  };

  const columnsMap = {
    'vehicle-service': [
      { header: 'Job Card', accessor: 'job_card_no', render: (r) => <Link to={`/job-cards/${r.id}/edit`} className="fw-semibold text-decoration-none">{r.job_card_no}</Link> },
      { header: 'Truck No', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
      { header: 'Model', accessor: 'make_model' },
      { header: 'Level', accessor: 'level' },
      { header: 'Job Type', accessor: 'job_type' },
      { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
      { header: 'Time In', accessor: 'time_in' },
      { header: 'Parts Cost', accessor: 'parts_cost', render: (r) => `₹${Number(r.parts_cost || 0).toFixed(2)}` },
      { header: 'Labour Cost', accessor: 'labour_cost', render: (r) => `₹${Number(r.labour_cost || 0).toFixed(2)}` },
      { header: 'Total Cost', accessor: 'total_cost', render: (r) => <strong>₹{Number(r.total_cost || 0).toFixed(2)}</strong> },
    ],
    'parts-history': [
      { header: 'Job Card', accessor: 'job_card_no' },
      { header: 'Truck No', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
      { header: 'Item Name', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'OEM Part No', accessor: 'oem_part_no' },
      { header: 'Qty', accessor: 'qty', render: (r) => `${r.qty} ${r.uom || ''}` },
      { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Issued' ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{r.status}</span> },
      { header: 'Sale Value', accessor: 'sale_value', render: (r) => `₹${Number(r.sale_value || 0).toFixed(2)}` },
      { header: 'GST', accessor: 'gst_amount', render: (r) => `₹${Number(r.gst_amount || 0).toFixed(2)}` },
    ],
    'mechanic-monthly': [
      { header: 'Mechanic ID', accessor: 'mechanic_id' },
      { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
      { header: 'Designation', accessor: 'designation' },
      { header: 'Primary Skill', accessor: 'primary_skill' },
      { header: 'Shift', accessor: 'shift' },
      { header: 'Tasks Completed', accessor: 'tasks_count' },
      { header: 'Total Hours', accessor: 'total_hrs', render: (r) => Number(r.total_hrs || 0).toFixed(2) },
      { header: 'Total Earned', accessor: 'earned', render: (r) => <strong className="text-success">₹{Number(r.earned || 0).toFixed(2)}</strong> },
    ],
    inventory: [
      { header: 'Item Code', accessor: 'item_id' },
      { header: 'Item Name', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'Type', accessor: 'item_type' },
      { header: 'Category', accessor: 'category' },
      { header: 'Brand', accessor: 'brand' },
      { header: 'UOM', accessor: 'uom' },
      { header: 'Rate', accessor: 'std_purchase_rate', render: (r) => `₹${Number(r.std_purchase_rate || 0).toFixed(2)}` },
      { header: 'Stock Qty', accessor: 'stock_qty', render: (r) => <span className={`sm-badge ${Number(r.stock_qty) <= Number(r.reorder_level || 0) ? 'sm-badge-danger' : 'sm-badge-ok'}`}>{r.stock_qty}</span> },
      { header: 'Stock Value', accessor: 'stock_value', render: (r) => <strong>₹{Number(r.stock_value || 0).toFixed(2)}</strong> },
    ],
    'inward-grn': [
      { header: 'Txn No', accessor: 'transaction_no' },
      { header: 'Date', accessor: 'transaction_date' },
      { header: 'GRN No', accessor: 'source_no' },
      { header: 'Item', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'Category', accessor: 'category' },
      { header: 'Qty Added', accessor: 'quantity', render: (r) => `${r.quantity} ${r.uom || ''}` },
      { header: 'Balance After', accessor: 'balance_quantity' },
    ],
    issuance: [
      { header: 'Txn No', accessor: 'transaction_no' },
      { header: 'Date', accessor: 'transaction_date' },
      { header: 'Source Type', accessor: 'source_type' },
      { header: 'Source No', accessor: 'source_no' },
      { header: 'Item', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'Stock Type', accessor: 'stock_type', render: (r) => <span className={`badge ${r.stock_type === 'used' ? 'bg-warning text-dark' : 'bg-light text-dark border'}`}>{r.stock_type || 'new'}</span> },
      { header: 'Qty Issued', accessor: 'quantity', render: (r) => `${r.quantity} ${r.uom || ''}` },
    ],
    'workshop-consumables': [
      { header: 'Item Name', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'Category', accessor: 'category' },
      { header: 'UOM', accessor: 'uom' },
      { header: 'Total Issued Qty', accessor: 'total_issued', render: (r) => <strong>{r.total_issued}</strong> },
      { header: 'Issue Transactions', accessor: 'txns_count' },
    ],
    'profit-loss': [
      { header: 'Type', accessor: 'record_type', render: (r) => <span className={`badge ${r.record_type === 'machine_work_order' ? 'bg-secondary' : 'bg-primary'}`}>{r.record_type === 'machine_work_order' ? 'MWO' : 'Job Card'}</span> },
      { header: 'Reference', accessor: 'ref_no', render: (r) => <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none" onClick={() => openPlBreakdown(r)}>{r.ref_no}</button> },
      { header: 'Vehicle / Machine', accessor: 'asset_ref' },
      { header: 'Status', accessor: 'status' },
      { header: 'Parts Rev', accessor: 'parts_revenue', render: (r) => `₹${Number(r.parts_revenue || 0).toFixed(2)}` },
      { header: 'Labour Rev', accessor: 'labour_revenue', render: (r) => `₹${Number(r.labour_revenue || 0).toFixed(2)}` },
      { header: 'Total Revenue', accessor: 'revenue', render: (r) => `₹${Number(r.revenue || 0).toFixed(2)}` },
      { header: 'Total Cost', accessor: 'cost', render: (r) => `₹${Number(r.cost || 0).toFixed(2)}` },
      { header: 'Net Profit / Loss', accessor: 'profit', render: (r) => <strong className={Number(r.profit) < 0 ? 'text-danger' : 'text-success'}>₹{Number(r.profit || 0).toFixed(2)}</strong> },
      { header: 'Breakdown', render: (r) => <button type="button" className="btn btn-xs btn-navy-outline" onClick={() => openPlBreakdown(r)}>View Breakdown</button> },
    ],
  };

  return (
    <Layout title={cfg.title} category="Reports & Analytics">
      {reportKey === 'profit-loss' && summary && (
        <div className="stat-kpi-grid mb-3">
          <div className="stat-kpi-card"><div className="kpi-label">Transactions</div><div className="kpi-value">{rows.length}</div></div>
          <div className="stat-kpi-card"><div className="kpi-label">Total Revenue</div><div className="kpi-value text-primary">₹{Number(summary.total_revenue || 0).toFixed(2)}</div></div>
          <div className="stat-kpi-card"><div className="kpi-label">Total Cost / Payout</div><div className="kpi-value text-danger">₹{Number(summary.total_cost || 0).toFixed(2)}</div></div>
          <div className="stat-kpi-card"><div className="kpi-label">Net Profit</div><div className={`kpi-value ${Number(summary.net_profit) < 0 ? 'text-danger' : 'text-success'}`}>₹{Number(summary.net_profit || 0).toFixed(2)}</div></div>
        </div>
      )}

      {/* Filter Toolbar matching Laravel per-report filters */}
      <div className="card p-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          {reportKey === 'vehicle-service' && (
            <>
              <div><label className="form-label small mb-1">Truck / JC No</label><input className="form-control form-control-sm" value={filters.truck_no || ''} onChange={(e) => setFilters({ ...filters, truck_no: e.target.value })} /></div>
              <div><label className="form-label small mb-1">Status</label><select className="form-select form-select-sm" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All</option>{['Open', 'In Progress', 'QC Pending', 'Hold', 'Completed', 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div><label className="form-label small mb-1">Job Type</label><select className="form-select form-select-sm" value={filters.job_type || ''} onChange={(e) => setFilters({ ...filters, job_type: e.target.value })}><option value="">All</option>{['Preventive', 'Breakdown', 'Running Repair', 'Accident'].map((j) => <option key={j} value={j}>{j}</option>)}</select></div>
            </>
          )}
          {reportKey === 'parts-history' && (
            <>
              <div><label className="form-label small mb-1">Search Part / Truck</label><input className="form-control form-control-sm" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
              <div><label className="form-label small mb-1">Status</label><select className="form-select form-select-sm" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All</option><option value="Pending">Pending</option><option value="Issued">Issued</option><option value="Rejected">Rejected</option></select></div>
            </>
          )}
          {reportKey === 'mechanic-monthly' && (
            <>
              <div><label className="form-label small mb-1">Month</label><input type="month" className="form-control form-control-sm" value={filters.month || ''} onChange={(e) => setFilters({ ...filters, month: e.target.value })} /></div>
              <div><label className="form-label small mb-1">Designation</label><select className="form-select form-select-sm" value={filters.designation || ''} onChange={(e) => setFilters({ ...filters, designation: e.target.value })}><option value="">All</option>{['Mechanic', 'Senior Mechanic', 'Helper', 'Electrician', 'Welder', 'Fitter'].map((d) => <option key={d} value={d}>{d}</option>)}</select></div>
              <div><label className="form-label small mb-1">Search Mechanic</label><input className="form-control form-control-sm" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
            </>
          )}
          {reportKey === 'inventory' && (
            <>
              <div><label className="form-label small mb-1">Search Item</label><input className="form-control form-control-sm" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
              <div><label className="form-label small mb-1">Stock Status</label><select className="form-select form-select-sm" value={filters.stock_status || ''} onChange={(e) => setFilters({ ...filters, stock_status: e.target.value })}><option value="">All</option><option value="in_stock">Healthy Stock</option><option value="low_stock">Low Stock</option><option value="out_of_stock">Out of Stock</option></select></div>
            </>
          )}
          {reportKey === 'issuance' && (
            <div><label className="form-label small mb-1">Source</label><select className="form-select form-select-sm" value={filters.source_type || ''} onChange={(e) => setFilters({ ...filters, source_type: e.target.value })}><option value="">All</option><option value="job_card">Job Card</option><option value="machine_work_order">Machine Work Order</option></select></div>
          )}
          {reportKey === 'profit-loss' && (
            <div><label className="form-label small mb-1">Type</label><select className="form-select form-select-sm" value={filters.record_type || ''} onChange={(e) => setFilters({ ...filters, record_type: e.target.value })}><option value="">All (JC &amp; MWO)</option><option value="job_card">Job Cards Only</option><option value="machine_work_order">Machine Work Orders Only</option></select></div>
          )}
          {reportKey !== 'mechanic-monthly' && reportKey !== 'inventory' && (
            <>
              <div><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date || ''} onChange={(e) => setFilters({ ...filters, from_date: e.target.value })} /></div>
              <div><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date || ''} onChange={(e) => setFilters({ ...filters, to_date: e.target.value })} /></div>
            </>
          )}
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Apply</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setFilters({}); load({}); }}>Reset</button>
        </div>
      </div>

      <DataTable
        data={rows}
        columns={columnsMap[reportKey] || columnsMap['vehicle-service']}
        onExport={() => downloadBlob(`${cfg.endpoint}/export`, cfg.exportName)}
      />

      <Modal open={!!breakdown} size="xl" title={`Financial Breakdown — ${breakdown?.row?.ref_no || ''}`} onClose={() => setBreakdown(null)}>
        {breakdown && (
          <div>
            <div className="row g-2 mb-3 p-2 bg-light rounded border small">
              <div className="col-md-3"><span className="text-muted">Reference:</span><div className="fw-bold">{breakdown.row.ref_no}</div></div>
              <div className="col-md-3"><span className="text-muted">Revenue:</span><div className="fw-bold text-primary">₹{Number(breakdown.row.revenue || 0).toFixed(2)}</div></div>
              <div className="col-md-3"><span className="text-muted">Cost / Expense:</span><div className="fw-bold text-danger">₹{Number(breakdown.row.cost || 0).toFixed(2)}</div></div>
              <div className="col-md-3"><span className="text-muted">Net Profit:</span><div className={`fw-bold ${Number(breakdown.row.profit) < 0 ? 'text-danger' : 'text-success'}`}>₹{Number(breakdown.row.profit || 0).toFixed(2)}</div></div>
            </div>
            <h6 className="fw-bold">Tasks &amp; Labour</h6>
            <table className="table table-sm table-bordered mb-3">
              <thead className="table-light"><tr><th>Task</th><th>Status</th><th>Std Hrs</th><th>Actual Hrs</th><th>Task Amount</th></tr></thead>
              <tbody>
                {(breakdown.tasks || []).map((t) => (
                  <tr key={t.id}><td>{t.task}</td><td>{t.status}</td><td>{t.std_hrs || t.standard_hours || '-'}</td><td>{t.actual_hrs ?? '-'}</td><td>₹{t.task_amount ?? t.cost ?? 0}</td></tr>
                ))}
                {!(breakdown.tasks || []).length && <tr><td colSpan={5} className="text-center text-muted">No tasks.</td></tr>}
              </tbody>
            </table>
            <h6 className="fw-bold">Parts &amp; Materials</h6>
            <table className="table table-sm table-bordered">
              <thead className="table-light"><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Cost</th><th>Sale Value</th><th>Status</th></tr></thead>
              <tbody>
                {(breakdown.parts || []).map((p) => (
                  <tr key={p.id}><td>{p.item_name}</td><td>{p.qty} {p.uom}</td><td>₹{p.rate || p.unit_rate || 0}</td><td>₹{p.value || p.total_cost || 0}</td><td>₹{p.sale_value ?? '-'}</td><td>{p.status}</td></tr>
                ))}
                {!(breakdown.parts || []).length && <tr><td colSpan={6} className="text-center text-muted">No parts.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
