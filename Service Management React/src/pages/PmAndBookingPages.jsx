import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function PmSchedulerPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, overdue: 0, due_soon: 0, ok: 0, available: 0 });
  const [trucks, setTrucks] = useState([]);
  const [levels, setLevels] = useState([]);
  const [filterLevels, setFilterLevels] = useState([]);
  const [filterAvailabilities, setFilterAvailabilities] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    service_type_filter: '', level_filter: '', status_filter: '', availability_filter: '', vehicle_type_filter: '',
  });

  const [open, setOpen] = useState(false);
  const [modalMode, setModalMode] = useState('pm'); // 'pm' | 'event'
  const [vehicleCategory, setVehicleCategory] = useState('Connected');
  const [pmTracker, setPmTracker] = useState(null);
  const [dueHint, setDueHint] = useState('');
  const [form, setForm] = useState({
    truck_no: '', service_type: 'preventive', service_job_type: '', level: 'PM-A', make_model: '',
    vehicle_type: 'Connected', odometer: '', next_due_km: '', next_due_date: '', availability: 'Idle at yard', remarks: '',
  });

  const load = async (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    const res = await api.get(`/admin/pm-schedulers?${qs.toString()}`);
    setRows(res.data.data || []);
    setSummary(res.data.summary || { total: 0, overdue: 0, due_soon: 0, ok: 0, available: 0 });
    setTrucks(res.data.trucks || []);
    setLevels(res.data.levels || []);
    setFilterLevels(res.data.filterLevels || []);
    setFilterAvailabilities(res.data.filterAvailabilities || []);
  };

  useEffect(() => { load(filters); }, []);

  const openScheduleModal = (mode) => {
    setModalMode(mode);
    setVehicleCategory('Connected');
    setPmTracker(null);
    setDueHint('');
    setForm({
      truck_no: '',
      service_type: mode === 'pm' ? 'preventive' : '',
      service_job_type: '',
      level: levels[0]?.pm_code || 'PM-A',
      make_model: '',
      vehicle_type: 'Connected',
      odometer: '',
      next_due_km: '',
      next_due_date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      availability: 'Idle at yard',
      remarks: '',
    });
    setOpen(true);
  };

  const fetchDueAndTracking = async (truckNo, levelCode, odomOverride) => {
    if (!truckNo) return;
    try {
      const odoRes = await api.get(`/admin/pm-schedulers/latest-odometer?truck_no=${encodeURIComponent(truckNo)}`);
      const latestOdo = odomOverride ?? odoRes.data.odometer ?? 0;

      if (modalMode === 'pm') {
        const dueRes = await api.get(`/admin/pm-schedulers/due-suggestion?truck_no=${encodeURIComponent(truckNo)}&level=${encodeURIComponent(levelCode || '')}`);
        const suggestedLevel = levelCode || dueRes.data.upcoming_level || 'PM-A';
        const trkRes = await api.get(`/admin/job-cards/pm-tracking-check?truck_no=${encodeURIComponent(truckNo)}&odometer=${encodeURIComponent(latestOdo)}`);
        setPmTracker(trkRes.data);
        setDueHint(dueRes.data.hint || '');
        setForm((f) => ({
          ...f,
          odometer: latestOdo,
          level: trkRes.data.due_pm || suggestedLevel,
          next_due_km: dueRes.data.next_due_km ?? f.next_due_km,
          next_due_date: dueRes.data.next_due_date ?? f.next_due_date,
        }));
      } else {
        setForm((f) => ({ ...f, odometer: latestOdo }));
      }
    } catch { /* ignore */ }
  };

  const handleTruckSelect = (reg) => {
    const t = trucks.find((x) => x.reg_no === reg);
    const makeModel = t ? `${t.make || ''} ${t.vehicle_model || ''}`.trim() : '';
    setForm((f) => ({
      ...f,
      truck_no: reg,
      make_model: makeModel,
      vehicle_type: vehicleCategory,
      odometer: t?.odometer_reading || 0,
    }));
    if (reg) fetchDueAndTracking(reg, modalMode === 'pm' ? '' : '', t?.odometer_reading);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (modalMode === 'event' && !form.service_type) {
      Swal.fire('Select service type', 'Choose Breakdown, Accident, or Tyre.', 'warning');
      return;
    }
    await api.post('/admin/pm-schedulers', form);
    setOpen(false);
    await load(filters);
    Swal.fire('Saved', modalMode === 'pm' ? 'PM schedule and booking created.' : 'Service request saved.', 'success');
  };

  const handleBookSlot = async (row) => {
    const ok = await Swal.fire({
      title: 'Book service slot?',
      text: `Book a workshop slot for ${row.truck_no}? It will appear in Book Service, pending approval.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1a233a',
      confirmButtonText: 'Yes, book it',
    });
    if (!ok.isConfirmed) return;

    const res = await api.post('/admin/book-services', {
      trucks: [{
        pm_scheduler_id: row.id,
        truck_no: row.truck_no,
        service_type: row.service_type || 'preventive',
        make_model: row.make_model,
        vehicle_type: row.vehicle_type,
        odometer: row.odometer,
        level: row.level,
        next_due_km: row.next_due_km,
        next_due_date: row.next_due_date,
      }],
    });
    if (res.data.duplicates?.length) {
      Swal.fire('Already Booked', `${row.truck_no} already has an open booking in Book Service.`, 'info');
      return;
    }
    const go = await Swal.fire({
      icon: 'success',
      title: 'Slot Booked',
      text: `${row.truck_no} added to Book Service, pending approval.`,
      showCancelButton: true,
      confirmButtonText: 'Go to Book Service',
      cancelButtonText: 'Stay here',
    });
    if (go.isConfirmed) navigate('/book-services');
  };

  const categoryTrucks = trucks.filter((t) => (t.vehicle_type || 'Connected') === vehicleCategory);

  const columns = [
    { header: 'Vehicle Number', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
    { header: 'Make', accessor: 'make_name' },
    { header: 'Model', accessor: 'model_name', render: (r) => (<div><div className="fw-semibold">{r.model_name || r.make_model}</div><small className="text-muted">{r.vehicle_type || 'Connected'}</small></div>) },
    { header: 'Odometer', accessor: 'odometer', render: (r) => <span className="fw-semibold">{Number(r.odometer || 0).toLocaleString()}</span> },
    { header: 'Last PM', accessor: 'last_pm_date', render: (r) => r.last_pm_date || '-' },
    { header: 'Next due km', accessor: 'next_due_km', render: (r) => r.next_due_km != null ? Number(r.next_due_km).toLocaleString() : '-' },
    { header: 'Next due date', accessor: 'next_due_date' },
    { header: 'km to due', accessor: 'km_to_due', render: (r) => <span className={Number(r.km_to_due) <= 0 ? 'text-danger fw-bold' : ''}>{r.km_to_due != null ? Number(r.km_to_due).toLocaleString() : '-'}</span> },
    { header: 'Level', accessor: 'level', render: (r) => <span className="sm-badge sm-badge-info">{r.level}</span> },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <span className={`sm-badge ${r.status === 'Overdue' || r.status === 'Breakdown' || r.status === 'Accident' ? 'sm-badge-danger' : r.status === 'Due Soon' ? 'sm-badge-warn' : r.status === 'Cancelled' ? 'sm-badge-neutral' : 'sm-badge-ok'}`}>{r.status}</span>,
    },
    { header: 'Availability', accessor: 'availability' },
    {
      header: 'Action',
      render: (r) => (
        <div className="d-flex gap-1">
          {r.status !== 'Cancelled' && (
            <>
              <button type="button" className="btn btn-xs btn-navy py-0" onClick={() => handleBookSlot(r)}>Book Slot</button>
              <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={async () => { await api.post(`/admin/pm-schedulers/${r.id}/cancel-request`); await load(filters); }}>Cancel</button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout title="PM Scheduler" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Monitored Fleet Units</div><div className="kpi-value">{summary.total}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">PM Overdue</div><div className="kpi-value text-danger">{summary.overdue}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Due Soon (&lt; 2,000 km)</div><div className="kpi-value text-warning">{summary.due_soon}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">In Good Standing</div><div className="kpi-value text-success">{summary.ok}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Available for Service</div><div className="kpi-value text-primary">{summary.available}</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h6 className="fw-bold mb-0">Trucks (latest schedule first)</h6>
            <small className="text-muted">Odometer from GPS &bull; whichever comes first: km or days</small>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="btn btn-sm btn-navy" onClick={() => openScheduleModal('pm')}>+ Add PM Schedule</button>
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}>
              <i className="fa-solid fa-filter me-1" /> Filter
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={() => openScheduleModal('event')}>+ Add Service Request</button>
          </div>
        </div>

        {showFilters && (
          <div className="row g-2 pt-3 mt-2 border-top align-items-end">
            <div className="col-md-2">
              <label className="form-label small mb-1">Service Type</label>
              <select className="form-select form-select-sm" value={filters.service_type_filter} onChange={(e) => { const n = { ...filters, service_type_filter: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Service Types</option>
                <option value="preventive">Preventive</option>
                <option value="breakdown">Breakdown</option>
                <option value="accident">Accident</option>
                <option value="tyre">Tyre</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small mb-1">Level</label>
              <select className="form-select form-select-sm" value={filters.level_filter} onChange={(e) => { const n = { ...filters, level_filter: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Levels</option>
                {filterLevels.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small mb-1">Status</label>
              <select className="form-select form-select-sm" value={filters.status_filter} onChange={(e) => { const n = { ...filters, status_filter: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Statuses</option>
                {['Pending', 'Approved', 'Overdue', 'Due Soon', 'OK', 'Breakdown', 'Accident', 'Tyre', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small mb-1">Availability</label>
              <select className="form-select form-select-sm" value={filters.availability_filter} onChange={(e) => { const n = { ...filters, availability_filter: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Availability</option>
                {filterAvailabilities.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small mb-1">Vehicle Type</label>
              <select className="form-select form-select-sm" value={filters.vehicle_type_filter} onChange={(e) => { const n = { ...filters, vehicle_type_filter: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Vehicle Types</option>
                <option value="Connected">Connected</option>
                <option value="Non-Connected">Non-Connected</option>
              </select>
            </div>
            <div className="col-md-2">
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { service_type_filter: '', level_filter: '', status_filter: '', availability_filter: '', vehicle_type_filter: '' }; setFilters(r); load(r); }}>
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      <DataTable columns={columns} data={rows} />

      <Modal open={open} title={modalMode === 'pm' ? 'Create PM Schedule' : 'Add Service Request'} onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="p-3 rounded bg-light border mb-3">
            <label className="form-label fw-bold small d-block mb-2">Select Vehicle Category *</label>
            <div className="d-flex gap-4">
              <div className="form-check">
                <input className="form-check-input" type="radio" id="vtConn" checked={vehicleCategory === 'Connected'} onChange={() => { setVehicleCategory('Connected'); setForm((f) => ({ ...f, truck_no: '', make_model: '', vehicle_type: 'Connected' })); }} />
                <label className="form-check-label fw-semibold text-primary" htmlFor="vtConn">Connected Vehicle</label>
              </div>
              <div className="form-check">
                <input className="form-check-input" type="radio" id="vtNonConn" checked={vehicleCategory === 'Non-Connected'} onChange={() => { setVehicleCategory('Non-Connected'); setForm((f) => ({ ...f, truck_no: '', make_model: '', vehicle_type: 'Non-Connected' })); }} />
                <label className="form-check-label fw-semibold text-secondary" htmlFor="vtNonConn">Non-Connected Vehicle</label>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold">Truck / Vehicle Registration No. *</label>
              <select className="form-select" value={form.truck_no} onChange={(e) => handleTruckSelect(e.target.value)} required>
                <option value="">-- Choose Registration No. --</option>
                {categoryTrucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make} {t.vehicle_model})</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Make &amp; Model *</label>
              <input className="form-control bg-light" value={form.make_model} onChange={(e) => setForm({ ...form, make_model: e.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Current Odometer (KM) *</label>
              <input type="number" step="0.01" className="form-control" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} required />
            </div>

            {modalMode === 'pm' ? (
              <>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">PM Level *</label>
                  <select className="form-select" value={form.level} onChange={(e) => { setForm({ ...form, level: e.target.value }); if (form.truck_no) fetchDueAndTracking(form.truck_no, e.target.value, form.odometer); }} required>
                    {levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code} ({l.pm_name})</option>)}
                  </select>
                  {pmTracker && (
                    <div className="small mt-1">
                      Due PM: <strong className="text-primary">{pmTracker.due_pm}</strong> &bull; Odometer: {Number(pmTracker.effective_odometer || 0).toLocaleString()} km
                      {pmTracker.has_pending_warning && <div className="text-danger fw-bold mt-1">{pmTracker.warning_message}</div>}
                    </div>
                  )}
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Target Due (KM) *</label>
                  <input type="number" className="form-control" value={form.next_due_km} onChange={(e) => setForm({ ...form, next_due_km: e.target.value })} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-bold">Target Due Date *</label>
                  <input type="date" className="form-control" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} required />
                  {dueHint && <small className="text-muted">{dueHint}</small>}
                </div>
              </>
            ) : (
              <div className="col-md-6">
                <label className="form-label small fw-bold">Select Job Type *</label>
                <div className="d-flex gap-3 pt-2">
                  {['breakdown', 'accident', 'tyre'].map((ev) => (
                    <div key={ev} className="form-check">
                      <input className="form-check-input" type="radio" name="evType" id={`ev-${ev}`} checked={form.service_type === ev} onChange={() => setForm({ ...form, service_type: ev, level: ev.charAt(0).toUpperCase() + ev.slice(1) })} />
                      <label className="form-check-label text-capitalize" htmlFor={`ev-${ev}`}>{ev}</label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="col-md-6">
              <label className="form-label small fw-bold">Availability Status</label>
              <select className="form-select" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                <option value="Idle at yard">Idle at yard</option>
                <option value="On trip">On trip</option>
                <option value="In Workshop">In Workshop</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-bold">Scope / Remarks</label>
              <input className="form-control" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional service notes..." />
            </div>
          </div>

          <div className="mt-4 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-navy-outline" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save Schedule</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function BookServicePage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, with_job_cards: 0 });
  const [trucks, setTrucks] = useState([]);
  const [levels, setLevels] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ status_filter: '', level_filter: '', vehicle_type_filter: '', date_from: '', date_to: '' });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ truck_no: '', service_type: 'preventive', level: 'PM-A', odometer: '', next_due_date: '', remarks: '' });

  const load = async (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    const res = await api.get(`/admin/book-services?${qs.toString()}`);
    setRows(res.data.data || []);
    setSummary(res.data.summary || { total: 0, pending: 0, approved: 0, rejected: 0, with_job_cards: 0 });
    setTrucks(res.data.trucks || []);
    setLevels(res.data.levels || []);
  };
  useEffect(() => { load(filters); }, []);

  const act = async (id, action) => {
    if (action === 'reject') {
      const { value: reason } = await Swal.fire({ title: 'Reject Booking?', input: 'text', inputPlaceholder: 'Rejection reason...', showCancelButton: true });
      if (reason === undefined) return;
      await api.post(`/admin/book-services/${id}/reject`, { rejection_reason: reason || 'Rejected by admin' });
      await load(filters);
      return;
    }
    const res = await api.post(`/admin/book-services/${id}/${action}`, {});
    await load(filters);
    if (action === 'create-job-card' && res.data.job_card_id) {
      Swal.fire('Job Card Created', `Opened ${res.data.job_card_no}`, 'success');
      navigate(`/job-cards/${res.data.job_card_id}/edit`);
    }
  };

  const columns = [
    { header: 'Vehicle Number', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
    { header: 'Make', accessor: 'make_name' },
    { header: 'Model', accessor: 'model_name', render: (r) => (<div><div className="fw-semibold">{r.model_name || r.make_model}</div><small className="text-muted">{r.vehicle_type || 'Connected'}</small></div>) },
    { header: 'Deployment', accessor: 'deployment' },
    { header: 'Odometer', accessor: 'odometer', render: (r) => Number(r.odometer || 0).toLocaleString() },
    { header: 'Level', accessor: 'level', render: (r) => <span className="sm-badge sm-badge-info">{r.level}</span> },
    { header: 'Booked On', accessor: 'created_at' },
    { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Approved' ? 'sm-badge-ok' : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.status}</span> },
    {
      header: 'Actions',
      render: (r) => (
        <div className="d-flex gap-1 flex-wrap">
          {r.status === 'Pending' && (
            <>
              <button type="button" className="btn btn-xs btn-success py-0" onClick={() => act(r.id, 'approve')}>Approve</button>
              <button type="button" className="btn btn-xs btn-danger py-0" onClick={() => act(r.id, 'reject')}>Reject</button>
            </>
          )}
          {r.status === 'Approved' && !r.job_card_id && (
            <>
              <Link to={`/job-cards/create?booking_id=${r.id}`} className="btn btn-xs btn-navy py-0">Open Form</Link>
              <button type="button" className="btn btn-xs btn-primary py-0" onClick={() => act(r.id, 'create-job-card')}>Quick Create JC</button>
            </>
          )}
          {r.job_card_id && (
            <Link to={`/job-cards/${r.job_card_id}/edit`} className="btn btn-xs btn-outline-primary py-0">{r.job_card_no || 'View JC'}</Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout title="Book Service" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Service Bookings</div><div className="kpi-value">{summary.total}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Pending Approval</div><div className="kpi-value text-warning">{summary.pending}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Approved Bookings</div><div className="kpi-value text-success">{summary.approved}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Rejected</div><div className="kpi-value text-danger">{summary.rejected}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Job Cards Initiated</div><div className="kpi-value text-primary">{summary.with_job_cards}</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h6 className="fw-bold mb-0">Vehicles Booked For Workshop Service</h6>
            <small className="text-muted">Approve bookings to initiate job card creation</small>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}><i className="fa-solid fa-filter me-1" /> Filter</button>
            <Link to="/job-cards" className="btn btn-sm btn-navy">Go to Job Cards</Link>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>+ New Booking</button>
          </div>
        </div>
        {showFilters && (
          <div className="row g-2 pt-3 mt-2 border-top align-items-end">
            <div className="col-md-2"><label className="form-label small mb-1">Status</label><select className="form-select form-select-sm" value={filters.status_filter} onChange={(e) => { const n = { ...filters, status_filter: e.target.value }; setFilters(n); load(n); }}><option value="">All Statuses</option>{['Pending', 'Approved', 'Rejected', 'Job Card Created', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Level</label><select className="form-select form-select-sm" value={filters.level_filter} onChange={(e) => { const n = { ...filters, level_filter: e.target.value }; setFilters(n); load(n); }}><option value="">All Levels</option>{levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Vehicle Type</label><select className="form-select form-select-sm" value={filters.vehicle_type_filter} onChange={(e) => { const n = { ...filters, vehicle_type_filter: e.target.value }; setFilters(n); load(n); }}><option value="">All</option><option value="Connected">Connected</option><option value="Non-Connected">Non-Connected</option></select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Booked From</label><input type="date" className="form-control form-control-sm" value={filters.date_from} onChange={(e) => { const n = { ...filters, date_from: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><label className="form-label small mb-1">Booked To</label><input type="date" className="form-control form-control-sm" value={filters.date_to} onChange={(e) => { const n = { ...filters, date_to: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { status_filter: '', level_filter: '', vehicle_type_filter: '', date_from: '', date_to: '' }; setFilters(r); load(r); }}>Reset</button></div>
          </div>
        )}
      </div>

      <DataTable columns={columns} data={rows} />
      <Modal open={open} title="New Service Booking" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/book-services', form); setOpen(false); await load(filters); }}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label small fw-semibold">Truck *</label><select className="form-select" value={form.truck_no} onChange={(e) => setForm({ ...form, truck_no: e.target.value })} required><option value="">-- Select Truck --</option>{trucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make})</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Service Level *</label><select className="form-select" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} required>{levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code} - {l.pm_name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Odometer</label><input type="number" className="form-control" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Scheduled Date</label><input type="date" className="form-control" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-semibold">Remarks</label><textarea className="form-control" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Book Service</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function VehicleServiceHistoryPage() {
  const [rows, setRows] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [filters, setFilters] = useState({ truck_no: '', job_type: '', status: '' });

  const load = (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    api.get(`/admin/vehicle-service-history?${qs.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setTrucks(r.data.trucks || []);
    });
  };
  useEffect(() => { load(filters); }, []);

  return (
    <Layout title="Vehicle Service History" category="Workshop">
      <div className="sm-card p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3"><label className="form-label small mb-1">Truck No</label><select className="form-select form-select-sm" value={filters.truck_no} onChange={(e) => { const n = { ...filters, truck_no: e.target.value }; setFilters(n); load(n); }}><option value="">All Trucks</option>{trucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no}</option>)}</select></div>
          <div className="col-md-3"><label className="form-label small mb-1">Job Type</label><select className="form-select form-select-sm" value={filters.job_type} onChange={(e) => { const n = { ...filters, job_type: e.target.value }; setFilters(n); load(n); }}><option value="">All Job Types</option>{['Preventive', 'Breakdown', 'Accident', 'Tyre'].map((j) => <option key={j} value={j}>{j}</option>)}</select></div>
          <div className="col-md-3"><label className="form-label small mb-1">Status</label><select className="form-select form-select-sm" value={filters.status} onChange={(e) => { const n = { ...filters, status: e.target.value }; setFilters(n); load(n); }}><option value="">All Statuses</option>{['In Progress', 'On Hold', 'QC Requested', 'Completed', 'Closed', 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="col-md-3"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { truck_no: '', job_type: '', status: '' }; setFilters(r); load(r); }}>Reset Filters</button></div>
        </div>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Job Card', accessor: 'job_card_no', render: (r) => <Link to={`/job-cards/${r.id}/edit?view=1`} className="jc-badge text-decoration-none">{r.job_card_no}</Link> },
          { header: 'Truck No', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
          { header: 'Model', accessor: 'make_model' },
          { header: 'Job Type', accessor: 'job_type' },
          { header: 'Level', accessor: 'level' },
          { header: 'Time In', accessor: 'time_in' },
          { header: 'Odometer In', accessor: 'odometer_in' },
          { header: 'Tasks Done', render: (r) => `${r.tasks_done ?? 0} / ${r.tasks_count ?? 0}` },
          { header: 'Parts Cost', accessor: 'parts_total', render: (r) => `₹${r.parts_total || 0}` },
          { header: 'Labour Cost', accessor: 'labour_total', render: (r) => `₹${r.labour_total || 0}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
        ]}
      />
    </Layout>
  );
}

export function MechanicWorkDetailsPage() {
  const [rows, setRows] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [summary, setSummary] = useState({ total_tasks: 0, pending: 0, in_progress: 0, completed: 0, recorded: 0, total_earned: 0 });
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ mechanic_id: '', status: '', from_date: '', to_date: '' });
  const [wdModal, setWdModal] = useState(null);
  const [wdForm, setWdForm] = useState({ work_done: '', odometer_out: '', remark: '' });
  const [wdFiles, setWdFiles] = useState([]);

  const load = (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    api.get(`/admin/mechanic-work-details?${qs.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || { total_tasks: 0, pending: 0, in_progress: 0, completed: 0, recorded: 0, total_earned: 0 });
      setMechanics(r.data.mechanics || []);
    });
  };
  useEffect(() => { load(filters); }, []);

  const saveWorkDetail = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('work_done', wdForm.work_done);
    if (wdForm.odometer_out !== '') fd.append('odometer_out', wdForm.odometer_out);
    fd.append('remark', wdForm.remark);
    wdFiles.forEach((f) => fd.append('attachments', f));
    await api.post(`/admin/job-cards/${wdModal.job_card_id}/tasks/${wdModal.id}/work-detail`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setWdModal(null);
    setWdFiles([]);
    load(filters);
    Swal.fire('Saved', 'Work detail updated.', 'success');
  };

  return (
    <Layout title="Mechanic Work Details" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Task Transactions</div><div className="kpi-value">{summary.total_tasks}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Pending</div><div className="kpi-value text-warning">{summary.pending}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">In Progress</div><div className="kpi-value text-primary">{summary.in_progress}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value text-success">{summary.completed}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Work Details Recorded</div><div className="kpi-value text-success">{summary.recorded}</div></div>
      </div>

      <div className="alert alert-info d-flex align-items-center justify-content-between py-2 px-3 mb-3 border shadow-sm">
        <div><strong>Total Earned:</strong> <span className="fs-5 fw-bold text-dark ms-1">₹{Number(summary.total_earned || 0).toFixed(2)}</span></div>
        <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}><i className="fa-solid fa-filter me-1" /> Filter</button>
      </div>

      {showFilters && (
        <div className="sm-card p-3 mb-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-3">
              <label className="form-label small mb-1">Mechanic</label>
              <select className="form-select form-select-sm" value={filters.mechanic_id} onChange={(e) => { const n = { ...filters, mechanic_id: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Mechanics</option>
                {mechanics.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.mechanic_id})</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small mb-1">Status</label>
              <select className="form-select form-select-sm" value={filters.status} onChange={(e) => { const n = { ...filters, status: e.target.value }; setFilters(n); load(n); }}>
                <option value="">All Statuses</option>
                {['Pending', 'In Progress', 'Completed', 'Rejected', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-2"><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => { const n = { ...filters, from_date: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => { const n = { ...filters, to_date: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-3"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { mechanic_id: '', status: '', from_date: '', to_date: '' }; setFilters(r); load(r); }}>Reset</button></div>
          </div>
        </div>
      )}

      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/mechanic-work-details/export', 'mechanic-work-details.xlsx')}
        columns={[
          { header: 'Job Card No', accessor: 'job_card_no', render: (r) => <Link to={`/job-cards/${r.job_card_id}/edit`} className="jc-badge text-decoration-none">{r.job_card_no}</Link> },
          { header: 'Vehicle Number', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
          { header: 'Complaint / Task', accessor: 'complaint_task' },
          { header: 'Labour Code', accessor: 'labour_code' },
          { header: 'Std Hrs', accessor: 'std_hrs' },
          { header: 'Mechanics', render: (r) => <div><div>{r.lead_mechanic || '-'}</div>{r.helper_mechanic && <small className="text-muted">Helper: {r.helper_mechanic}</small>}</div> },
          { header: 'Role', accessor: 'role' },
          { header: 'Task Amount', accessor: 'task_amount', render: (r) => `₹${r.task_amount || 0}` },
          { header: 'Mechanic Earning', accessor: 'mechanic_earning', render: (r) => <strong className="text-success">₹{r.mechanic_earning || '0.00'}</strong> },
          { header: 'Actual Hrs', accessor: 'actual_hrs' },
          { header: 'Work Detail', accessor: 'work_done', render: (r) => <span className="small">{r.work_done || '-'}</span> },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
          {
            header: 'Action',
            render: (r) => (
              <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => { setWdModal(r); setWdForm({ work_done: r.work_done || '', odometer_out: r.odometer_out || '', remark: r.wd_remark || '' }); }}>
                Work Detail
              </button>
            ),
          },
        ]}
      />

      <Modal open={Boolean(wdModal)} title={`Work Detail — ${wdModal?.complaint_task || ''}`} onClose={() => setWdModal(null)}>
        <form onSubmit={saveWorkDetail}>
          <div className="mb-3"><label className="form-label fw-semibold">Work Done *</label><textarea className="form-control" rows={4} value={wdForm.work_done} onChange={(e) => setWdForm({ ...wdForm, work_done: e.target.value })} required /></div>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label fw-semibold">Odometer Out (km)</label><input type="number" className="form-control" value={wdForm.odometer_out} onChange={(e) => setWdForm({ ...wdForm, odometer_out: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Remark</label><input className="form-control" value={wdForm.remark} onChange={(e) => setWdForm({ ...wdForm, remark: e.target.value })} /></div>
          </div>
          <div className="mb-3"><label className="form-label fw-semibold">Attachments</label><input type="file" multiple className="form-control form-control-sm" onChange={(e) => setWdFiles(Array.from(e.target.files || []))} /></div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setWdModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save Work Detail</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function MechanicAvailabilityPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/mechanic-availability').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Mechanic Availability" category="Workshop">
      <DataTable
        data={rows}
        columns={[
          { header: 'Code', accessor: 'mechanic_id' },
          { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Primary Skill', accessor: 'primary_skill' },
          { header: 'Shift', accessor: 'shift' },
          { header: 'Availability', render: (r) => <span className={`sm-badge ${r.available ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{r.available ? 'Available' : 'Busy on Task'}</span> },
        ]}
      />
    </Layout>
  );
}

export function MechanicTimerWatchPage() {
  const [data, setData] = useState({ rows: [] });
  const [minHours, setMinHours] = useState('1');
  const [stopModal, setStopModal] = useState(null);
  const [reason, setReason] = useState('');

  const load = (mh = minHours) => api.get(`/admin/mechanic-timer-watch?min_hours=${mh}`).then((r) => setData(r.data));
  useEffect(() => { load('1'); }, []);

  const submitForceStop = async (e) => {
    e.preventDefault();
    const url = stopModal.task_type === 'jc'
      ? `/admin/job-cards/tasks/${stopModal.task_id}/force-stop`
      : `/admin/machine-work-orders/tasks/${stopModal.task_id}/force-stop`;
    await api.post(url, { reason });
    setStopModal(null);
    setReason('');
    load(minHours);
    Swal.fire('Stopped', 'Timer force-stopped successfully.', 'success');
  };

  return (
    <Layout title="Mechanic Timer Watch" category="Workshop">
      <div className="sm-card p-3 mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h6 className="fw-bold mb-0">Mechanic Timer Watch</h6>
          <small className="text-muted">Monitor long-running and forgotten mechanic task timers</small>
        </div>
        <div className="d-flex align-items-center gap-2">
          <label className="small fw-semibold mb-0">Running &gt;=</label>
          <select className="form-select form-select-sm" style={{ width: 130 }} value={minHours} onChange={(e) => { setMinHours(e.target.value); load(e.target.value); }}>
            <option value="0">All Active</option>
            <option value="1">1 hour</option>
            <option value="2">2 hours</option>
            <option value="4">4 hours</option>
            <option value="8">8 hours</option>
            <option value="24">24 hours</option>
          </select>
        </div>
      </div>

      <DataTable
        data={data.rows || []}
        columns={[
          { header: 'Mechanic', accessor: 'mechanic_name', render: (r) => <strong>{r.mechanic_name}</strong> },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${String(r.status).toLowerCase() === 'active' ? 'sm-badge-ok' : 'sm-badge-neutral'}`}>{r.status}</span> },
          { header: 'Shift', accessor: 'shift' },
          { header: 'Place', accessor: 'place_label', render: (r) => <span className="badge bg-primary">{r.place_label}</span> },
          { header: 'Task', accessor: 'task_name' },
          { header: 'Timer State', render: (r) => r.is_running ? <span className="badge bg-danger">Running</span> : <span className="badge bg-warning text-dark">Engaged (Paused)</span> },
          { header: 'Started At', accessor: 'started_at' },
          { header: 'Duration', accessor: 'duration_hours', render: (r) => <strong className="text-danger">{r.duration_hours} hrs</strong> },
          {
            header: 'Action',
            render: (r) => r.is_running ? (
              <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={() => { setStopModal(r); setReason(''); }}>Force Stop</button>
            ) : '-',
          },
        ]}
      />

      <Modal open={Boolean(stopModal)} title="Force Stop Timer" onClose={() => setStopModal(null)}>
        <form onSubmit={submitForceStop}>
          <p className="small text-muted mb-3">
            Are you sure you want to force-stop the running timer on <strong>{stopModal?.task_name}</strong> ({stopModal?.place_label})?
          </p>
          <div className="mb-3">
            <label className="form-label small fw-bold">Reason for stopping *</label>
            <textarea className="form-control" rows={3} placeholder="e.g. Mechanic forgot to pause before leaving shift" value={reason} onChange={(e) => setReason(e.target.value)} required />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setStopModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-danger">Confirm Stop</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
