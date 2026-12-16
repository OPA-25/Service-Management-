import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

const docUrl = (p) => {
  if (!p) return '#';
  const clean = String(p).replace(/^\/+/, '');
  return clean.startsWith('uploads/') || clean.startsWith('storage/') ? `/${clean}` : `/uploads/${clean}`;
};

const emptyVehicle = (isNonConnected = false) => ({
  make: '', vehicle_model: '', branch: '', vin_no: '', reg_no: '', odometer_reading: '0',
  maker_year_month: '', purchase_date: '', purchase_time: '', registration_date: '', engine_no: '',
  fuel_type: 'DIESEL', vehicle_application: '', vehicle_code: '', vehicle_type: 'Truck',
  communication_type: isNonConnected ? 'Non Connected' : 'Connected',
  vehicle_category: '', axle_count: '', vehicle_lob: '', owner_name: '', tonnage: '',
  registration_address: '', state: '', district: '', city: '', specifications: '',
  laden_weight: '', unladen_weight: '', owned_outside: '',
  fitness_number: '', fitness_valid_upto: '', fitness_date: '', puc_valid_upto: '',
  insurance_company: '', insurance_policy_number: '', insurance_valid_upto: '',
  amc_number: '', amc_expiry_date: '', amc_expiry_km: '', amc_type: '',
  dealer_name: '', invoice_date: '', invoice_number: '',
  permit_type_toggle: 'National', permit_valid_upto: '', permit_number: '', permit: '',
  servicing_duration_months: '', servicing_remark: '', remark: '',
});

export function VehicleMasterBasePage({ isNonConnected = false }) {
  const endpoint = isNonConnected ? '/admin/non-connected-vehicles' : '/admin/vehicles';
  const title = isNonConnected ? 'Non-Connected Vehicles' : 'Connected Vehicles';
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [opts, setOpts] = useState({ makes: [], models: [], branches: [], branchMasters: [], applications: [], makeMasters: [], modelMasters: [], states: [] });
  const [cities, setCities] = useState([]);
  const [filters, setFilters] = useState({ make: '', vehicle_model: '', vehicle_type: '', branch: '', status: '' });
  const [open, setOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyVehicle(isNonConnected));
  const [pmModal, setPmModal] = useState(null);
  const [pmForm, setPmForm] = useState({ servicing_duration_months: 3, servicing_remark: '' });
  const [offboardModal, setOffboardModal] = useState(null);
  const [offForm, setOffForm] = useState({ offboard_date: new Date().toISOString().slice(0, 10), offboard_type: 'Sold', offboard_reason: '', resale_value: '', resale_date: '' });
  const [docFile, setDocFile] = useState(null);
  const [docRemark, setDocRemark] = useState('');

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.append(k, v); });
    api.get(`${endpoint}?${p.toString()}`).then((r) => {
      setRows(r.data.data || []);
      if (r.data.summary) setSummary(r.data.summary);
    });
  };

  const { id: routeId } = useParams();

  useEffect(() => {
    load();
    api.get('/admin/vehicles/filter-options').then((r) => setOpts(r.data || {}));
  }, [endpoint]);

  useEffect(() => {
    if (!isNonConnected && routeId) {
      api.get(`/admin/vehicles/${routeId}`).then((r) => setViewItem(r.data)).catch(() => {});
    }
  }, [routeId, isNonConnected]);

  const loadCitiesForState = (stateName) => {
    api.get(`/admin/vehicles/geo/cities${stateName ? `?state=${encodeURIComponent(stateName)}` : ''}`)
      .then((r) => setCities(r.data.data || []));
  };

  const filteredModels = useMemo(() => {
    const models = opts.modelMasters || [];
    if (!form.make) return models;
    const mk = form.make.toLowerCase();
    const matched = models.filter((m) => String(m.make_name || '').toLowerCase().includes(mk) || mk.includes(String(m.make_name || '').toLowerCase()));
    return matched.length ? matched : models;
  }, [opts.modelMasters, form.make]);

  const openEdit = async (r) => {
    const res = await api.get(`${endpoint}/${r.id}`);
    const data = res.data;
    setEditing(data);
    setForm({
      ...emptyVehicle(isNonConnected),
      ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v == null ? '' : String(v)])),
    });
    if (data.state) loadCitiesForState(data.state);
    else setCities([]);
    setOpen(true);
  };

  const openView = async (r) => {
    const res = await api.get(`${endpoint}/${r.id}`);
    setViewItem(res.data);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`${endpoint}/${editing.id}`, form);
      else await api.post(endpoint, form);
      setOpen(false);
      await load();
      Swal.fire('Saved', `${title} record saved.`, 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const uploadDoc = async (vehicleId) => {
    if (!docFile) return;
    const fd = new FormData();
    fd.append('file', docFile);
    fd.append('remark', docRemark);
    await api.post(`/admin/vehicles/${isNonConnected ? 'non_connected' : 'connected'}/${vehicleId}/documents`, fd);
    setDocFile(null);
    setDocRemark('');
    const res = await api.get(`${endpoint}/${vehicleId}`);
    if (viewItem?.id === vehicleId) setViewItem(res.data);
    if (editing?.id === vehicleId) setEditing(res.data);
    Swal.fire('Uploaded', 'Document attached.', 'success');
  };

  const removeDoc = async (vehicleId, docId) => {
    await api.delete(`/admin/vehicles/${isNonConnected ? 'non_connected' : 'connected'}/${vehicleId}/documents/${docId}`);
    const res = await api.get(`${endpoint}/${vehicleId}`);
    if (viewItem?.id === vehicleId) setViewItem(res.data);
    if (editing?.id === vehicleId) setEditing(res.data);
  };

  const toggleStatus = async (r) => {
    const active = r.admin_status !== 'inactive' && r.status !== 'inactive';
    await api.post(`${endpoint}/${r.id}/${active ? 'inactivate' : 'activate'}`);
    load();
  };

  const computedSummary = useMemo(() => {
    if (!isNonConnected && summary.total_vehicles != null) return summary;
    const activeCount = rows.filter((x) => x.status !== 'inactive' && x.admin_status !== 'inactive').length;
    const totalOdo = rows.reduce((s, x) => s + Number(x.odometer_reading || 0), 0);
    return { total_vehicles: rows.length, active_count: activeCount, inactive_count: rows.length - activeCount, total_odometer: totalOdo };
  }, [rows, summary, isNonConnected]);

  return (
    <Layout title={title} category="Fleet & Vehicle Masters">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Vehicles</div><div className="kpi-value">{computedSummary.total_vehicles ?? rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Active</div><div className="kpi-value text-success">{computedSummary.active_count ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Inactive</div><div className="kpi-value text-danger">{computedSummary.inactive_count ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Odometer</div><div className="kpi-value text-primary">{Number(computedSummary.total_odometer || 0).toLocaleString()} km</div></div>
        {isNonConnected && (
          <div className="stat-kpi-card"><div className="kpi-label">Subscribed</div><div className="kpi-value text-info">{rows.filter((x) => Number(x.is_subscribed) === 1).length}</div></div>
        )}
      </div>

      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div>
            <label className="form-label small mb-1">Make</label>
            <select className="form-select form-select-sm" value={filters.make} onChange={(e) => setFilters({ ...filters, make: e.target.value })}>
              <option value="">All Makes</option>
              {(opts.makeMasters || []).map((m) => <option key={m.id} value={m.make_name}>{m.make_name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label small mb-1">Status</label>
            <select className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const f = { make: '', vehicle_model: '', vehicle_type: '', branch: '', status: '' }; setFilters(f); load(f); }}>Reset</button>
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyVehicle(isNonConnected)); setCities([]); setOpen(true); }}>
          + Add {isNonConnected ? 'Non-Connected Vehicle' : 'Connected Vehicle'}
        </button>
      </div>

      <DataTable
        data={rows}
        onExport={() => downloadBlob(`${endpoint}/export`, `${isNonConnected ? 'non-connected' : 'connected'}-vehicles.xlsx`)}
        columns={[
          { header: 'Reg No', accessor: 'reg_no', render: (r) => <button type="button" className="btn btn-link p-0 text-decoration-none" onClick={() => openView(r)}><span className="truck-plate">{r.reg_no}</span></button> },
          { header: 'Make', accessor: 'make', render: (r) => <strong>{r.make || '-'}</strong> },
          { header: 'Model / App', accessor: 'vehicle_model', render: (r) => <div><div className="fw-semibold">{r.vehicle_model || '-'}</div><small className="text-muted">{r.vehicle_application || r.vehicle_lob || '-'}{r.branch ? ` · ${r.branch}` : ''}</small></div> },
          { header: 'VIN No', accessor: 'vin_no', render: (r) => <span className="small text-secondary fw-semibold">{r.vin_no}</span> },
          { header: 'Type / Fuel', accessor: 'vehicle_type', render: (r) => <div>{r.vehicle_type || '-'}<div className="small text-muted">{r.fuel_type || ''}</div></div> },
          { header: 'Odometer', accessor: 'odometer_reading', render: (r) => r.odometer_reading ? `${Number(r.odometer_reading).toLocaleString()} km` : '-' },
          ...(isNonConnected ? [{ header: 'Subscribed', accessor: 'is_subscribed', render: (r) => Number(r.is_subscribed) === 1 ? <span className="badge bg-info text-dark">Subscribed</span> : <span className="badge bg-light text-dark border">No</span> }] : []),
          { header: 'Status', accessor: 'admin_status', render: (r) => <span className={`sm-badge ${(r.admin_status !== 'inactive' && r.status !== 'inactive') ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{(r.admin_status !== 'inactive' && r.status !== 'inactive') ? 'Active' : 'Inactive'}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1 flex-wrap">
                <button type="button" className="btn btn-xs btn-outline-info" onClick={() => openView(r)}>View</button>
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => openEdit(r)}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={() => toggleStatus(r)}>{r.admin_status === 'inactive' ? 'Activate' : 'Inactivate'}</button>
                {!isNonConnected && <button type="button" className="btn btn-xs btn-navy-outline" onClick={() => { setPmModal(r); setPmForm({ servicing_duration_months: r.servicing_duration_months || 3, servicing_remark: r.servicing_remark || '' }); }}>Schedule PM</button>}
                {isNonConnected && Number(r.is_subscribed) !== 1 && (
                  <button type="button" className="btn btn-xs btn-outline-success" onClick={async () => { await api.post(`/admin/non-connected-vehicles/${r.id}/subscribe`); load(); }}>Subscribe</button>
                )}
                {isNonConnected && (
                  <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setOffboardModal(r)}>Offboard</button>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* Full 7-Section Create/Edit Modal matching Laravel */}
      <Modal open={open} size="xl" title={editing ? `Edit ${title}: ${editing.reg_no}` : `Add ${title}`} onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="card border mb-3">
            <div className="card-header py-2 bg-light"><strong className="small text-uppercase">1. Vehicle Details</strong></div>
            <div className="card-body row g-2">
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Make <span className="text-danger">*</span></label>
                <select className="form-select form-select-sm" value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} required>
                  <option value="">Select Make</option>
                  {(opts.makeMasters || []).map((m) => <option key={m.id} value={m.make_name}>{m.make_name}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Vehicle Model <span className="text-danger">*</span></label>
                <select className="form-select form-select-sm" value={form.vehicle_model} onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })} required>
                  <option value="">Select Model</option>
                  {filteredModels.map((m) => <option key={m.id} value={m.model_name}>{m.model_name}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Branch</label>
                <select className="form-select form-select-sm" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                  <option value="">Select Branch</option>
                  {(opts.branchMasters || []).map((b) => <option key={b.id} value={b.branch_name}>{b.branch_name}</option>)}
                </select>
              </div>
              <div className="col-md-4"><label className="form-label small fw-semibold">VIN / Chassis No. *</label><input className="form-control form-control-sm" value={form.vin_no} onChange={(e) => setForm({ ...form, vin_no: e.target.value })} required /></div>
              <div className="col-md-4"><label className="form-label small fw-semibold">Reg. No. *</label><input className="form-control form-control-sm" value={form.reg_no} onChange={(e) => setForm({ ...form, reg_no: e.target.value })} required /></div>
              <div className="col-md-4"><label className="form-label small fw-semibold">Odometer Reading (Km) *</label><input type="number" step="0.1" className="form-control form-control-sm" value={form.odometer_reading} onChange={(e) => setForm({ ...form, odometer_reading: e.target.value })} required /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Maker Year/Month</label><input type="month" className="form-control form-control-sm" value={form.maker_year_month} onChange={(e) => setForm({ ...form, maker_year_month: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Purchase Date</label><input type="date" className="form-control form-control-sm" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Purchase Time</label><input type="time" className="form-control form-control-sm" value={form.purchase_time} onChange={(e) => setForm({ ...form, purchase_time: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Registration Date</label><input type="date" className="form-control form-control-sm" value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Engine No.</label><input className="form-control form-control-sm" value={form.engine_no} onChange={(e) => setForm({ ...form, engine_no: e.target.value })} /></div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Fuel Type *</label>
                <select className="form-select form-select-sm" value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} required>
                  {['DIESEL', 'CNG', 'ELECTRIC', 'PETROL'].map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Vehicle Application</label>
                <select className="form-select form-select-sm" value={form.vehicle_application} onChange={(e) => setForm({ ...form, vehicle_application: e.target.value })}>
                  <option value="">Choose</option>
                  {(opts.applications || []).map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
                </select>
              </div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Vehicle Code</label><input className="form-control form-control-sm" value={form.vehicle_code} onChange={(e) => setForm({ ...form, vehicle_code: e.target.value })} /></div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Vehicle Type *</label>
                <select className="form-select form-select-sm" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} required>
                  {['Tractor & Trailer', 'Truck', 'Tipper', 'Bus', 'SCV', 'SCV EV'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              {!isNonConnected ? (
                <div className="col-md-4">
                  <label className="form-label small fw-semibold d-block">Communication Type</label>
                  <div className="d-flex gap-3 pt-1">
                    {['Connected', 'Non Connected'].map((c) => (
                      <label key={c} className="form-check">
                        <input type="radio" className="form-check-input" checked={form.communication_type === c} onChange={() => setForm({ ...form, communication_type: c })} />
                        <span className="form-check-label small">{c}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="col-md-2"><label className="form-label small fw-semibold">Category</label><input className="form-control form-control-sm" value={form.vehicle_category} onChange={(e) => setForm({ ...form, vehicle_category: e.target.value })} /></div>
                  <div className="col-md-2"><label className="form-label small fw-semibold">Axle Count</label><input type="number" className="form-control form-control-sm" value={form.axle_count} onChange={(e) => setForm({ ...form, axle_count: e.target.value })} /></div>
                </>
              )}
              <div className="col-md-4"><label className="form-label small fw-semibold">Vehicle LOB</label><input className="form-control form-control-sm" value={form.vehicle_lob} onChange={(e) => setForm({ ...form, vehicle_lob: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Owner Name</label><input className="form-control form-control-sm" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Tonnage</label><input className="form-control form-control-sm" value={form.tonnage} onChange={(e) => setForm({ ...form, tonnage: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label small fw-semibold">Registration Address</label><input className="form-control form-control-sm" value={form.registration_address} onChange={(e) => setForm({ ...form, registration_address: e.target.value })} /></div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">State</label>
                <select className="form-select form-select-sm" value={form.state} onChange={(e) => { setForm({ ...form, state: e.target.value, city: '' }); loadCitiesForState(e.target.value); }}>
                  <option value="">Select State</option>
                  {(opts.states || []).map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div className="col-md-4"><label className="form-label small fw-semibold">District</label><input className="form-control form-control-sm" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">City</label>
                <select className="form-select form-select-sm" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                  <option value="">{form.city || 'Select City'}</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Specifications</label><input className="form-control form-control-sm" value={form.specifications} onChange={(e) => setForm({ ...form, specifications: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Laden Weight</label><input className="form-control form-control-sm" value={form.laden_weight} onChange={(e) => setForm({ ...form, laden_weight: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Unladen Weight</label><input className="form-control form-control-sm" value={form.unladen_weight} onChange={(e) => setForm({ ...form, unladen_weight: e.target.value })} /></div>
              {!isNonConnected && <div className="col-md-3"><label className="form-label small fw-semibold">Owned Outside (Client)</label><input className="form-control form-control-sm" value={form.owned_outside} onChange={(e) => setForm({ ...form, owned_outside: e.target.value })} /></div>}
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <div className="card border h-100">
                <div className="card-header py-2 bg-light"><strong className="small text-uppercase">2. Fitness &amp; PUC</strong></div>
                <div className="card-body row g-2">
                  <div className="col-6"><label className="form-label small fw-semibold">Fitness Number</label><input className="form-control form-control-sm" value={form.fitness_number} onChange={(e) => setForm({ ...form, fitness_number: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Fitness Valid Upto</label><input type="date" className="form-control form-control-sm" value={form.fitness_valid_upto} onChange={(e) => setForm({ ...form, fitness_valid_upto: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Fitness Date</label><input type="date" className="form-control form-control-sm" value={form.fitness_date} onChange={(e) => setForm({ ...form, fitness_date: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">PUC Valid Upto</label><input type="date" className="form-control form-control-sm" value={form.puc_valid_upto} onChange={(e) => setForm({ ...form, puc_valid_upto: e.target.value })} /></div>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card border h-100">
                <div className="card-header py-2 bg-light"><strong className="small text-uppercase">3. Insurance Details</strong></div>
                <div className="card-body row g-2">
                  <div className="col-12"><label className="form-label small fw-semibold">Insurance Company</label><input className="form-control form-control-sm" value={form.insurance_company} onChange={(e) => setForm({ ...form, insurance_company: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Policy Number</label><input className="form-control form-control-sm" value={form.insurance_policy_number} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Valid Upto Date</label><input type="date" className="form-control form-control-sm" value={form.insurance_valid_upto} onChange={(e) => setForm({ ...form, insurance_valid_upto: e.target.value })} /></div>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card border h-100">
                <div className="card-header py-2 bg-light"><strong className="small text-uppercase">4. AMC Details</strong></div>
                <div className="card-body row g-2">
                  <div className="col-6"><label className="form-label small fw-semibold">AMC No.</label><input className="form-control form-control-sm" value={form.amc_number} onChange={(e) => setForm({ ...form, amc_number: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Expiry Date</label><input type="date" className="form-control form-control-sm" value={form.amc_expiry_date} onChange={(e) => setForm({ ...form, amc_expiry_date: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Expiry KM</label><input className="form-control form-control-sm" value={form.amc_expiry_km} onChange={(e) => setForm({ ...form, amc_expiry_km: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">AMC Type</label><input className="form-control form-control-sm" value={form.amc_type} onChange={(e) => setForm({ ...form, amc_type: e.target.value })} /></div>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card border h-100">
                <div className="card-header py-2 bg-light"><strong className="small text-uppercase">5. Dealer Details</strong></div>
                <div className="card-body row g-2">
                  <div className="col-12"><label className="form-label small fw-semibold">Dealer Name</label><input className="form-control form-control-sm" value={form.dealer_name} onChange={(e) => setForm({ ...form, dealer_name: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Invoice Date</label><input type="date" className="form-control form-control-sm" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} /></div>
                  <div className="col-6"><label className="form-label small fw-semibold">Invoice Number</label><input className="form-control form-control-sm" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} /></div>
                </div>
              </div>
            </div>
          </div>

          <div className="card border mb-3">
            <div className="card-header py-2 bg-light"><strong className="small text-uppercase">6. Permit Details</strong></div>
            <div className="card-body row g-2">
              <div className="col-md-3">
                <label className="form-label small fw-semibold d-block">Permit Type</label>
                <div className="d-flex gap-3 pt-1">
                  {['National', 'State'].map((pt) => (
                    <label key={pt} className="form-check">
                      <input type="radio" className="form-check-input" checked={form.permit_type_toggle === pt} onChange={() => setForm({ ...form, permit_type_toggle: pt })} />
                      <span className="form-check-label small">{pt}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Permit Valid Upto</label><input type="date" className="form-control form-control-sm" value={form.permit_valid_upto} onChange={(e) => setForm({ ...form, permit_valid_upto: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Permit Number</label><input className="form-control form-control-sm" value={form.permit_number} onChange={(e) => setForm({ ...form, permit_number: e.target.value })} /></div>
              <div className="col-md-3"><label className="form-label small fw-semibold">Permit Details</label><input className="form-control form-control-sm" value={form.permit} onChange={(e) => setForm({ ...form, permit: e.target.value })} /></div>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save Vehicle</button>
          </div>
        </form>
      </Modal>

      {/* View Vehicle Details + Documents + Odometer History */}
      <Modal open={!!viewItem} size="xl" title={`Vehicle Profile — ${viewItem?.reg_no || ''}`} onClose={() => setViewItem(null)}>
        {viewItem && (
          <div>
            <div className="row g-2 mb-3 p-3 bg-light rounded border small">
              <div className="col-md-3"><span className="text-muted">Make / Model:</span><div className="fw-bold">{viewItem.make} / {viewItem.vehicle_model}</div></div>
              <div className="col-md-3"><span className="text-muted">VIN / Engine:</span><div className="fw-bold">{viewItem.vin_no} / {viewItem.engine_no || '-'}</div></div>
              <div className="col-md-3"><span className="text-muted">Type / Fuel:</span><div className="fw-bold">{viewItem.vehicle_type} · {viewItem.fuel_type}</div></div>
              <div className="col-md-3"><span className="text-muted">Odometer:</span><div className="fw-bold text-primary">{Number(viewItem.odometer_reading || 0).toLocaleString()} km</div></div>
              <div className="col-md-3"><span className="text-muted">Fitness / PUC:</span><div>{viewItem.fitness_number || '-'} (till {viewItem.fitness_valid_upto || '-'})</div></div>
              <div className="col-md-3"><span className="text-muted">Insurance:</span><div>{viewItem.insurance_company || '-'} ({viewItem.insurance_valid_upto || '-'})</div></div>
              <div className="col-md-3"><span className="text-muted">AMC / Dealer:</span><div>{viewItem.amc_number || '-'} · {viewItem.dealer_name || '-'}</div></div>
              <div className="col-md-3"><span className="text-muted">State / City:</span><div>{viewItem.state || '-'} / {viewItem.city || '-'}</div></div>
            </div>

            <div className="card border mb-3">
              <div className="card-header py-2 bg-light d-flex justify-content-between align-items-center">
                <strong className="small">Vehicle Documents ({(viewItem.documents || []).length})</strong>
              </div>
              <div className="card-body">
                <div className="row g-2 align-items-end mb-2">
                  <div className="col-md-5"><input type="file" className="form-control form-control-sm" onChange={(e) => setDocFile(e.target.files?.[0] || null)} /></div>
                  <div className="col-md-5"><input className="form-control form-control-sm" placeholder="Document remark (RC, Insurance, Permit...)" value={docRemark} onChange={(e) => setDocRemark(e.target.value)} /></div>
                  <div className="col-md-2"><button type="button" className="btn btn-sm btn-navy w-100" onClick={() => uploadDoc(viewItem.id)}>Upload</button></div>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead><tr><th>File</th><th>Remark</th><th>Uploaded</th><th /></tr></thead>
                    <tbody>
                      {(viewItem.documents || []).map((d) => (
                        <tr key={d.id}>
                          <td><a href={docUrl(d.file_path)} target="_blank" rel="noreferrer">{d.original_name || d.file_path}</a></td>
                          <td>{d.remark || '-'}</td>
                          <td>{d.created_at}</td>
                          <td><button type="button" className="btn btn-xs btn-outline-danger" onClick={() => removeDoc(viewItem.id, d.id)}>Delete</button></td>
                        </tr>
                      ))}
                      {!(viewItem.documents || []).length && <tr><td colSpan={4} className="text-muted text-center small">No documents attached.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {(viewItem.odometer_histories || []).length > 0 && (
              <div className="card border">
                <div className="card-header py-2 bg-light"><strong className="small">Recent Odometer History</strong></div>
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead><tr><th>Reading (Km)</th><th>Source</th><th>Recorded At</th></tr></thead>
                    <tbody>
                      {viewItem.odometer_histories.map((o) => <tr key={o.id}><td>{o.odometer_reading}</td><td>{o.source || '-'}</td><td>{o.created_at}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!pmModal} title={`Schedule Servicing — ${pmModal?.reg_no || ''}`} onClose={() => setPmModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          await api.post(`/admin/vehicles/${pmModal.id}/scheduled-servicing`, pmForm);
          setPmModal(null);
          load();
          Swal.fire('Saved', 'Scheduled servicing updated.', 'success');
        }}>
          <div className="mb-3"><label className="form-label small fw-semibold">Servicing Duration (Months)</label><input type="number" min="1" className="form-control" value={pmForm.servicing_duration_months} onChange={(e) => setPmForm({ ...pmForm, servicing_duration_months: e.target.value })} required /></div>
          <div className="mb-3"><label className="form-label small fw-semibold">Servicing Remark</label><textarea className="form-control" rows={2} value={pmForm.servicing_remark} onChange={(e) => setPmForm({ ...pmForm, servicing_remark: e.target.value })} /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setPmModal(null)}>Cancel</button><button type="submit" className="btn btn-navy">Save</button></div>
        </form>
      </Modal>

      <Modal open={!!offboardModal} title={`Offboard / Resale — ${offboardModal?.reg_no || ''}`} onClose={() => setOffboardModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          await api.post(`/admin/non-connected-vehicles/${offboardModal.id}/offboard`, offForm);
          setOffboardModal(null);
          load();
          Swal.fire('Offboarded', 'Vehicle offboarded.', 'success');
        }}>
          <div className="row g-2 mb-3">
            <div className="col-6"><label className="form-label small fw-semibold">Offboard Date *</label><input type="date" className="form-control form-control-sm" value={offForm.offboard_date} onChange={(e) => setOffForm({ ...offForm, offboard_date: e.target.value })} required /></div>
            <div className="col-6"><label className="form-label small fw-semibold">Type</label><select className="form-select form-select-sm" value={offForm.offboard_type} onChange={(e) => setOffForm({ ...offForm, offboard_type: e.target.value })}><option value="Sold">Sold</option><option value="Scrapped">Scrapped</option><option value="Returned to Client">Returned to Client</option></select></div>
            <div className="col-6"><label className="form-label small fw-semibold">Resale Value</label><input type="number" step="0.01" className="form-control form-control-sm" value={offForm.resale_value} onChange={(e) => setOffForm({ ...offForm, resale_value: e.target.value })} /></div>
            <div className="col-6"><label className="form-label small fw-semibold">Resale Date</label><input type="date" className="form-control form-control-sm" value={offForm.resale_date} onChange={(e) => setOffForm({ ...offForm, resale_date: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-semibold">Reason *</label><textarea className="form-control form-control-sm" rows={2} value={offForm.offboard_reason} onChange={(e) => setOffForm({ ...offForm, offboard_reason: e.target.value })} required /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOffboardModal(null)}>Cancel</button><button type="submit" className="btn btn-danger">Confirm Offboard</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

export const VehiclesPage = () => <VehicleMasterBasePage isNonConnected={false} />;
export const NonConnectedVehiclesPage = () => <VehicleMasterBasePage isNonConnected />;
