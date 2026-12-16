import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import api from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

const FREQ_DAYS = { Weekly: 7, Monthly: 30, Quarterly: 90, 'Half-Yearly': 180, Yearly: 365 };

export default function WorkshopMachinesPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, running: 0, under_repair: 0, under_maintenance: 0, breakdown: 0, calibration_due: 0, maintenance_cost: 0 });
  const [lookups, setLookups] = useState({ categories: [], makes: [], models: [], locations: [], conditions: [], serviceOptions: [], vendors: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ asset: '', category: '', location: '', condition: '' });

  // Create / Edit Modal
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    machine_tool: '', category: '', make: '', model: '', year_installed: new Date().getFullYear(),
    quantity: 1, location: '', serial_number: '', maintenance_frequency: 'Quarterly', frequency_days: 90, remark: '',
    units: [],
  });

  // Action Modals
  const [viewMachine, setViewMachine] = useState(null);
  const [periodModal, setPeriodModal] = useState(null);
  const [periodForm, setPeriodForm] = useState({ maintenance_frequency: 'Monthly', frequency_days: 30, reason: '' });
  const [condModal, setCondModal] = useState(null);
  const [condForm, setCondForm] = useState({ condition: 'Running', remark: '' });
  const [completeModal, setCompleteModal] = useState(null);
  const [completeForm, setCompleteForm] = useState({ completed_date: new Date().toISOString().slice(0, 10), serviced_by: 'In-House', remark: '' });
  const [vendorModal, setVendorModal] = useState(null);
  const [vendorForm, setVendorForm] = useState({ vendor_id: '', expected_back_at: '', planned_downtime_minutes: '', remark: '' });
  const [completeVendorModal, setCompleteVendorModal] = useState(null);
  const [completeVendorForm, setCompleteVendorForm] = useState({ completed_at: new Date().toISOString().slice(0, 16), actual_downtime_minutes: '', remark: '' });

  const load = async () => {
    const res = await api.get('/admin/workshop-machines');
    setRows(res.data.data || []);
    setSummary(res.data.summary || {});
  };

  useEffect(() => {
    load();
    api.get('/admin/workshop-machines/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, []);

  const handleQtyChange = (qVal) => {
    const q = Math.max(1, Math.min(50, Number(qVal) || 1));
    const units = Array.from({ length: q }, (_, i) => form.units[i] || {
      location: form.location, serial_number: '', maintenance_frequency: form.maintenance_frequency, frequency_days: form.frequency_days,
    });
    setForm({ ...form, quantity: q, units });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/workshop-machines/${editing.id}`, form);
    else await api.post('/admin/workshop-machines', form);
    setOpen(false);
    setEditing(null);
    await load();
    Swal.fire('Saved', 'Workshop machine saved.', 'success');
  };

  const filtered = useMemo(() => {
    return rows.filter((r) =>
      (!filters.asset || r.asset_code === filters.asset) &&
      (!filters.category || r.category === filters.category) &&
      (!filters.location || r.location === filters.location) &&
      (!filters.condition || r.condition === filters.condition)
    );
  }, [rows, filters]);

  const openView = async (id) => {
    const r = await api.get(`/admin/workshop-machines/${id}`);
    setViewMachine(r.data);
  };

  const filteredModels = (lookups.models || []).filter((m) => !form.make || m.make_name === form.make);

  const columns = [
    { header: 'Asset', accessor: 'asset_code', render: (r) => <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" onClick={() => openView(r.id)}>{r.asset_code}</button> },
    { header: 'Machine / tool', accessor: 'machine_tool', render: (r) => <strong>{r.machine_tool}</strong> },
    { header: 'Category', accessor: 'category' },
    { header: 'Make / model', render: (r) => `${r.make || '-'} / ${r.model || '-'}` },
    { header: 'Location', accessor: 'location' },
    { header: 'Period', accessor: 'maintenance_frequency' },
    { header: 'Last done', accessor: 'last_maintenance', render: (r) => r.last_maintenance || '-' },
    { header: 'Next due', accessor: 'next_due', render: (r) => r.next_due || '-' },
    { header: 'Days', accessor: 'days_to_due', render: (r) => r.days_to_due != null ? <span className={Number(r.days_to_due) < 0 ? 'text-danger fw-bold' : ''}>{r.days_to_due}</span> : '-' },
    { header: 'Condition', accessor: 'condition', render: (r) => <span className={`sm-badge ${r.condition === 'Running' ? 'sm-badge-ok' : r.condition === 'Breakdown' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.condition}</span> },
    { header: 'Maintenance', accessor: 'maintenance_status' },
    {
      header: 'Action',
      render: (r) => (
        <div className="d-flex gap-1 flex-wrap">
          <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={() => openView(r.id)}>View</button>
          <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => { setEditing(r); setForm({ ...r, units: [] }); setOpen(true); }}>Edit</button>
          <button type="button" className="btn btn-xs btn-outline-warning py-0" onClick={() => { setPeriodModal(r); setPeriodForm({ maintenance_frequency: r.maintenance_frequency || 'Monthly', frequency_days: r.frequency_days || 30, reason: '' }); }}>Period</button>
          <button type="button" className="btn btn-xs btn-outline-info py-0" onClick={() => { setCondModal(r); setCondForm({ condition: r.condition || 'Running', remark: '' }); }}>Condition</button>
          <button type="button" className="btn btn-xs btn-success py-0" onClick={() => { setCompleteModal(r); setCompleteForm({ completed_date: new Date().toISOString().slice(0, 10), serviced_by: r.serviced_by || 'In-House', remark: '' }); }}>Complete Maint</button>
          {r.maintenance_status === 'Under Vendor Maintenance' ? (
            <button type="button" className="btn btn-xs btn-dark py-0" onClick={() => setCompleteVendorModal(r)}>Finish Vendor</button>
          ) : (
            <button type="button" className="btn btn-xs btn-outline-dark py-0" onClick={() => { setVendorModal(r); setVendorForm({ vendor_id: '', expected_back_at: '', planned_downtime_minutes: '', remark: '' }); }}>Vendor Maint</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout title="Workshop Machine Master" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Machines &amp; tools</div><div className="kpi-value">{summary.total || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Running</div><div className="kpi-value text-success">{summary.running || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Under repair</div><div className="kpi-value text-warning">{summary.under_repair || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Under maintenance</div><div className="kpi-value text-info">{summary.under_maintenance || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Breakdown</div><div className="kpi-value text-danger">{summary.breakdown || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Calibration due</div><div className="kpi-value">{summary.calibration_due || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Maintenance Cost</div><div className="kpi-value">₹{Number(summary.maintenance_cost || 0).toLocaleString()}</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div><h6 className="fw-bold mb-0">Workshop machines &amp; tools</h6><small className="text-muted">Maintenance scheduling and completion managed inline</small></div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}><i className="fa-solid fa-filter me-1" /> Filter</button>
            <Link to="/machine-maintenance-records" className="btn btn-sm btn-navy-outline">Maintenance Records</Link>
            <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm({ machine_tool: '', category: '', make: '', model: '', year_installed: new Date().getFullYear(), quantity: 1, location: '', serial_number: '', maintenance_frequency: 'Quarterly', frequency_days: 90, remark: '', units: [] }); setOpen(true); }}>+ Add Machine</button>
          </div>
        </div>
        {showFilters && (
          <div className="row g-2 pt-3 mt-2 border-top align-items-end">
            <div className="col-md-2"><label className="form-label small mb-1">Asset</label><select className="form-select form-select-sm" value={filters.asset} onChange={(e) => setFilters({ ...filters, asset: e.target.value })}><option value="">All Assets</option>{rows.map((m) => <option key={m.id} value={m.asset_code}>{m.asset_code}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Category</label><select className="form-select form-select-sm" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}><option value="">All Categories</option>{lookups.categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Location</label><select className="form-select form-select-sm" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })}><option value="">All Locations</option>{lookups.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Condition</label><select className="form-select form-select-sm" value={filters.condition} onChange={(e) => setFilters({ ...filters, condition: e.target.value })}><option value="">All Conditions</option>{lookups.conditions.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
            <div className="col-md-2"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setFilters({ asset: '', category: '', location: '', condition: '' })}>Reset</button></div>
          </div>
        )}
      </div>

      <DataTable columns={columns} data={filtered} />

      {/* Add / Edit Machine Modal (supports Quantity 1..50 dynamic unit repeater) */}
      <Modal open={open} size="xl" title={editing ? `Edit Machine: ${editing.asset_code}` : 'Add Workshop Machine'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Machine / Tool *</label><input className="form-control" value={form.machine_tool} onChange={(e) => setForm({ ...form, machine_tool: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Category *</label><select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required><option value="">Select Category</option>{lookups.categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Make *</label><select className="form-select" value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value, model: '' })} required><option value="">Select Make</option>{lookups.makes.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Model *</label><select className="form-select" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required><option value="">Select Model</option>{filteredModels.map((m) => <option key={m.id} value={m.name}>{m.make_name} - {m.name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Year Installed *</label><input type="number" className="form-control" value={form.year_installed} onChange={(e) => setForm({ ...form, year_installed: e.target.value })} required /></div>
            {!editing && (
              <div className="col-md-6"><label className="form-label small fw-bold">Quantity (1–50) *</label><input type="number" min="1" max="50" className="form-control" value={form.quantity} onChange={(e) => handleQtyChange(e.target.value)} required /></div>
            )}
          </div>

          {Number(form.quantity || 1) === 1 || editing ? (
            <div className="row g-3 mb-3">
              <div className="col-md-6"><label className="form-label small fw-bold">Location *</label><select className="form-select" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required><option value="">Select Location</option>{lookups.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}</select></div>
              <div className="col-md-6"><label className="form-label small fw-bold">Serial Number</label><input className="form-control" value={form.serial_number || ''} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label small fw-bold">Maintenance Period *</label><select className="form-select" value={form.maintenance_frequency} onChange={(e) => setForm({ ...form, maintenance_frequency: e.target.value, frequency_days: FREQ_DAYS[e.target.value] || 90 })} required>{Object.entries(FREQ_DAYS).map(([k, v]) => <option key={k} value={k}>{k} ({v} days)</option>)}</select></div>
              <div className="col-md-6"><label className="form-label small fw-bold">Frequency (days) *</label><input type="number" className="form-control" value={form.frequency_days} onChange={(e) => setForm({ ...form, frequency_days: e.target.value })} required /></div>
            </div>
          ) : (
            <div className="mb-3">
              <h6 className="small fw-bold mb-2">Individual Unit Configuration ({form.quantity} Units)</h6>
              {form.units.map((u, idx) => (
                <div key={idx} className="row g-2 mb-2 p-2 border rounded bg-light align-items-center">
                  <div className="col-md-1 fw-bold small">#{idx + 1}</div>
                  <div className="col-md-4"><select className="form-select form-select-sm" value={u.location} onChange={(e) => { const n = [...form.units]; n[idx].location = e.target.value; setForm({ ...form, units: n }); }} required><option value="">Location *</option>{lookups.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}</select></div>
                  <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Serial No" value={u.serial_number} onChange={(e) => { const n = [...form.units]; n[idx].serial_number = e.target.value; setForm({ ...form, units: n }); }} /></div>
                  <div className="col-md-4"><select className="form-select form-select-sm" value={u.maintenance_frequency} onChange={(e) => { const n = [...form.units]; n[idx].maintenance_frequency = e.target.value; n[idx].frequency_days = FREQ_DAYS[e.target.value] || 90; setForm({ ...form, units: n }); }}>{Object.keys(FREQ_DAYS).map((k) => <option key={k} value={k}>{k}</option>)}</select></div>
                </div>
              ))}
            </div>
          )}

          <div className="mb-3"><label className="form-label small fw-bold">Remark</label><textarea className="form-control" rows={2} value={form.remark || ''} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Machine</button></div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal open={Boolean(viewMachine)} size="xl" title={`Machine Detail • ${viewMachine?.asset_code || ''}`} onClose={() => setViewMachine(null)}>
        {viewMachine && (
          <>
            <div className="row g-2 mb-3 small">
              <div className="col-md-4"><strong>Machine:</strong> {viewMachine.machine_tool}</div>
              <div className="col-md-4"><strong>Make/Model:</strong> {viewMachine.make} {viewMachine.model}</div>
              <div className="col-md-4"><strong>Condition:</strong> {viewMachine.condition}</div>
              <div className="col-md-4"><strong>Location:</strong> {viewMachine.location}</div>
              <div className="col-md-4"><strong>Period:</strong> {viewMachine.maintenance_frequency} ({viewMachine.frequency_days}d)</div>
              <div className="col-md-4"><strong>Next Due:</strong> {viewMachine.next_due || '-'}</div>
            </div>
            <h6 className="fw-bold small">Maintenance Records History</h6>
            <table className="table table-sm mb-0"><thead className="table-light"><tr><th>Date</th><th>Transaction</th><th>Serviced By</th><th>Condition</th><th>Remark</th></tr></thead>
              <tbody>{(viewMachine.maintenance_records || []).map((rec) => <tr key={rec.id}><td>{rec.created_at}</td><td>{rec.transaction_type}</td><td>{rec.serviced_by}</td><td>{rec.condition}</td><td>{rec.remark}</td></tr>)}</tbody>
            </table>
          </>
        )}
      </Modal>

      {/* 5 Action Modals */}
      <Modal open={Boolean(periodModal)} title="Change Maintenance Period" onClose={() => setPeriodModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post(`/admin/workshop-machines/${periodModal.id}/change-period`, periodForm); setPeriodModal(null); load(); }}>
          <div className="mb-3"><label className="form-label small fw-bold">Asset</label><input className="form-control bg-light" value={`${periodModal?.asset_code} - ${periodModal?.machine_tool}`} readOnly /></div>
          <div className="mb-3"><label className="form-label small fw-bold">New Maintenance Period *</label><select className="form-select" value={periodForm.maintenance_frequency} onChange={(e) => setPeriodForm({ ...periodForm, maintenance_frequency: e.target.value, frequency_days: FREQ_DAYS[e.target.value] || 90 })} required>{Object.entries(FREQ_DAYS).map(([k, v]) => <option key={k} value={k}>{k} ({v} days)</option>)}</select></div>
          <div className="mb-3"><label className="form-label small fw-bold">Reason for Change *</label><textarea className="form-control" rows={2} value={periodForm.reason} onChange={(e) => setPeriodForm({ ...periodForm, reason: e.target.value })} required /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setPeriodModal(null)}>Cancel</button><button type="submit" className="btn btn-warning">Update Period</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(condModal)} title="Change Condition" onClose={() => setCondModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post(`/admin/workshop-machines/${condModal.id}/change-condition`, condForm); setCondModal(null); load(); }}>
          <div className="mb-3"><label className="form-label small fw-bold">Condition *</label><select className="form-select" value={condForm.condition} onChange={(e) => setCondForm({ ...condForm, condition: e.target.value })} required>{(lookups.conditions.length ? lookups.conditions : [{ name: 'Running' }, { name: 'Calibration Due' }, { name: 'Need Repair' }, { name: 'Under Repair' }, { name: 'Under Maintenance' }, { name: 'Breakdown' }]).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select></div>
          <div className="mb-3"><label className="form-label small fw-bold">Remark</label><textarea className="form-control" rows={2} value={condForm.remark} onChange={(e) => setCondForm({ ...condForm, remark: e.target.value })} /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCondModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Save Condition</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(completeModal)} title="Complete Maintenance" onClose={() => setCompleteModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post(`/admin/workshop-machines/${completeModal.id}/complete-maintenance`, completeForm); setCompleteModal(null); load(); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Maintenance Done Date *</label><input type="date" className="form-control" value={completeForm.completed_date} onChange={(e) => setCompleteForm({ ...completeForm, completed_date: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Service Done By *</label><select className="form-select" value={completeForm.serviced_by} onChange={(e) => setCompleteForm({ ...completeForm, serviced_by: e.target.value })} required>{(lookups.serviceOptions.length ? lookups.serviceOptions : [{ name: 'In-House' }, { name: 'Vendor' }]).map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}</select></div>
            <div className="col-12"><label className="form-label small fw-bold">Work Done Remarks</label><textarea className="form-control" rows={2} value={completeForm.remark} onChange={(e) => setCompleteForm({ ...completeForm, remark: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCompleteModal(null)}>Cancel</button><button type="submit" className="btn btn-success">Save Completion</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(vendorModal)} title="Vendor / Manufacturer Maintenance" onClose={() => setVendorModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post(`/admin/workshop-machines/${vendorModal.id}/schedule-vendor-maintenance`, vendorForm); setVendorModal(null); load(); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Vendor *</label><select className="form-select" value={vendorForm.vendor_id} onChange={(e) => setVendorForm({ ...vendorForm, vendor_id: e.target.value })} required><option value="">Select vendor</option>{lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name} ({v.vendor_id})</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Expected Back *</label><input type="datetime-local" className="form-control" value={vendorForm.expected_back_at} onChange={(e) => setVendorForm({ ...vendorForm, expected_back_at: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Planned Downtime (mins)</label><input type="number" className="form-control" value={vendorForm.planned_downtime_minutes} onChange={(e) => setVendorForm({ ...vendorForm, planned_downtime_minutes: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-bold">Remark</label><textarea className="form-control" rows={2} value={vendorForm.remark} onChange={(e) => setVendorForm({ ...vendorForm, remark: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setVendorModal(null)}>Cancel</button><button type="submit" className="btn btn-info text-white">Schedule Vendor Maintenance</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(completeVendorModal)} title="Complete Vendor Maintenance" onClose={() => setCompleteVendorModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post(`/admin/workshop-machines/${completeVendorModal.id}/complete-vendor-maintenance`, completeVendorForm); setCompleteVendorModal(null); load(); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Completed At *</label><input type="datetime-local" className="form-control" value={completeVendorForm.completed_at} onChange={(e) => setCompleteVendorForm({ ...completeVendorForm, completed_at: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Actual Downtime (mins)</label><input type="number" className="form-control" value={completeVendorForm.actual_downtime_minutes} onChange={(e) => setCompleteVendorForm({ ...completeVendorForm, actual_downtime_minutes: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-bold">Completion Remark</label><textarea className="form-control" rows={2} value={completeVendorForm.remark} onChange={(e) => setCompleteVendorForm({ ...completeVendorForm, remark: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCompleteVendorModal(null)}>Cancel</button><button type="submit" className="btn btn-success">Complete and Restore Condition</button></div>
        </form>
      </Modal>
    </Layout>
  );
}
