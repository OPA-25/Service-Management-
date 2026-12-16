import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function PmSchedulerPage() {
  const [rows, setRows] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [levels, setLevels] = useState([]);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState('');
  const [form, setForm] = useState({
    truck_no: '', service_type: 'preventive', level: 'PM-A', odometer: '', next_due_km: '', next_due_date: '', remarks: '',
  });

  const load = async () => {
    const res = await api.get('/admin/pm-schedulers');
    setRows(res.data.data || []);
    setTrucks(res.data.trucks || []);
    setLevels(res.data.levels || []);
  };
  useEffect(() => { load(); }, []);

  const fetchSuggestion = async (truckNo, level) => {
    if (!truckNo) return;
    try {
      const res = await api.get(`/admin/pm-schedulers/due-suggestion?truck_no=${encodeURIComponent(truckNo)}&level=${encodeURIComponent(level || 'PM-A')}`);
      setForm((f) => ({
        ...f,
        odometer: res.data.current_odometer ?? f.odometer,
        next_due_km: res.data.next_due_km ?? f.next_due_km,
        next_due_date: res.data.next_due_date ?? f.next_due_date,
      }));
      setHint(res.data.hint || '');
    } catch { /* ignore */ }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/admin/pm-schedulers', form);
    setOpen(false);
    await load();
    Swal.fire('Scheduled', 'PM schedule and service booking created.', 'success');
  };

  const columns = [
    { header: 'Truck No', accessor: 'truck_no', render: (r) => <strong>{r.truck_no}</strong> },
    { header: 'Model', accessor: 'make_model' },
    { header: 'Level', accessor: 'level', render: (r) => <span className="badge bg-info-subtle text-info">{r.level}</span> },
    { header: 'Odometer', accessor: 'odometer' },
    { header: 'Next Due KM', accessor: 'next_due_km' },
    { header: 'KM to Due', accessor: 'km_to_due' },
    { header: 'Next Due Date', accessor: 'next_due_date' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <span className={`sm-badge ${r.status === 'Overdue' ? 'sm-badge-danger' : r.status === 'Due Soon' ? 'sm-badge-warn' : 'sm-badge-ok'}`}>{r.status}</span>,
    },
    {
      header: 'Action',
      render: (r) => r.status !== 'Cancelled' && (
        <button type="button" className="btn btn-sm btn-outline-danger py-0" onClick={async () => { await api.post(`/admin/pm-schedulers/${r.id}/cancel-request`); await load(); }}>
          Cancel
        </button>
      ),
    },
  ];

  return (
    <Layout title="PM Scheduler" category="Service & Maintenance">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> Schedule PM / Service
        </button>
      </div>
      <DataTable columns={columns} data={rows} />
      <Modal open={open} title="Schedule Service / PM" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Truck *</label>
              <select className="form-select" value={form.truck_no} onChange={(e) => { setForm({ ...form, truck_no: e.target.value }); fetchSuggestion(e.target.value, form.level); }} required>
                <option value="">-- Select Truck --</option>
                {trucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make} {t.vehicle_model})</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Service Level *</label>
              <select className="form-select" value={form.level} onChange={(e) => { setForm({ ...form, level: e.target.value }); fetchSuggestion(form.truck_no, e.target.value); }} required>
                {levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code} - {l.pm_name}</option>)}
              </select>
            </div>
            {hint && <div className="col-12"><div className="alert alert-info py-2 small mb-0">{hint}</div></div>}
            <div className="col-md-4"><label className="form-label small fw-semibold">Odometer (km)</label><input type="number" className="form-control" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Next Due KM</label><input type="number" className="form-control" value={form.next_due_km} onChange={(e) => setForm({ ...form, next_due_km: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Next Due Date</label><input type="date" className="form-control" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-semibold">Remarks</label><textarea className="form-control" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Schedule</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function BookServicePage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [levels, setLevels] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ truck_no: '', service_type: 'preventive', level: 'PM-A', odometer: '', next_due_date: '', remarks: '' });

  const load = async () => {
    const res = await api.get('/admin/book-services');
    setRows(res.data.data || []);
    setTrucks(res.data.trucks || []);
    setLevels(res.data.levels || []);
  };
  useEffect(() => { load(); }, []);

  const act = async (id, action) => {
    const res = await api.post(`/admin/book-services/${id}/${action}`, {});
    await load();
    if (action === 'create-job-card' && res.data.job_card_id) {
      Swal.fire('Job Card Created', `Opened ${res.data.job_card_no}`, 'success');
      navigate(`/job-cards/${res.data.job_card_id}/edit`);
    }
  };

  const columns = [
    { header: 'Truck No', accessor: 'truck_no', render: (r) => <strong>{r.truck_no}</strong> },
    { header: 'Model', accessor: 'make_model' },
    { header: 'Level', accessor: 'level' },
    { header: 'Odometer', accessor: 'odometer' },
    { header: 'Due Date', accessor: 'next_due_date' },
    { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
    { header: 'Job Card', accessor: 'job_card_no' },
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
            <button type="button" className="btn btn-xs btn-primary py-0" onClick={() => act(r.id, 'create-job-card')}>Create Job Card</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout title="Book Service" category="Service & Maintenance">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> New Service Booking
        </button>
      </div>
      <DataTable columns={columns} data={rows} />
      <Modal open={open} title="New Service Booking" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/book-services', form); setOpen(false); await load(); }}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Truck *</label>
              <select className="form-select" value={form.truck_no} onChange={(e) => setForm({ ...form, truck_no: e.target.value })} required>
                <option value="">-- Select Truck --</option>
                {trucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make})</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Service Level *</label>
              <select className="form-select" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} required>
                {levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code} - {l.pm_name}</option>)}
              </select>
            </div>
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
  useEffect(() => { api.get('/admin/vehicle-service-history').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Vehicle Service History" category="Service & Maintenance">
      <DataTable
        data={rows}
        columns={[
          { header: 'Job Card', accessor: 'job_card_no' },
          { header: 'Truck No', accessor: 'truck_no' },
          { header: 'Model', accessor: 'make_model' },
          { header: 'Level', accessor: 'level' },
          { header: 'Time In', accessor: 'time_in' },
          { header: 'Odometer In', accessor: 'odometer_in' },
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
  useEffect(() => { api.get('/admin/mechanic-work-details').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Mechanic Work Details" category="Service & Maintenance">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/mechanic-work-details/export', 'mechanic-work-details.xlsx')}
        columns={[
          { header: 'Job Card', accessor: 'job_card_no' },
          { header: 'Truck No', accessor: 'truck_no' },
          { header: 'Task', accessor: 'complaint_task' },
          { header: 'Lead Mechanic', accessor: 'lead_mechanic' },
          { header: 'Helper', accessor: 'helper_mechanic' },
          { header: 'Std/Actual Hrs', render: (r) => `${r.std_hrs || 0} / ${r.actual_hrs || 0}` },
          { header: 'Work Done', accessor: 'work_done' },
          { header: 'Amount', accessor: 'task_amount', render: (r) => `₹${r.task_amount || 0}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
        ]}
      />
    </Layout>
  );
}

export function MechanicAvailabilityPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/mechanic-availability').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Mechanic Availability" category="Service & Maintenance">
      <DataTable
        data={rows}
        columns={[
          { header: 'Code', accessor: 'mechanic_id' },
          { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Primary Skill', accessor: 'primary_skill' },
          { header: 'Shift', accessor: 'shift' },
          {
            header: 'Availability',
            render: (r) => <span className={`sm-badge ${r.available ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{r.available ? 'Available' : 'Busy on Task'}</span>,
          },
        ]}
      />
    </Layout>
  );
}

export function MechanicTimerWatchPage() {
  const [timers, setTimers] = useState({ jcTimers: [], mwoTimers: [] });
  const load = () => api.get('/admin/mechanic-timer-watch').then((r) => setTimers(r.data));
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Mechanic Timer Watch" category="Service & Maintenance">
      <div className="sm-card p-3 mb-4">
        <h6 className="fw-bold mb-3">Active Job Card Timers ({timers.jcTimers.length})</h6>
        <DataTable
          data={timers.jcTimers}
          columns={[
            { header: 'Job Card', accessor: 'job_card_no' },
            { header: 'Truck', accessor: 'truck_no' },
            { header: 'Task', accessor: 'complaint_task' },
            { header: 'Lead Mechanic', accessor: 'lead_mechanic' },
            { header: 'Started At', accessor: 'started_at' },
            {
              header: 'Action',
              render: (r) => (
                <button type="button" className="btn btn-sm btn-danger py-0" onClick={async () => { await api.post(`/admin/job-cards/tasks/${r.id}/force-stop`); load(); }}>
                  Force Stop
                </button>
              ),
            },
          ]}
        />
      </div>
      <div className="sm-card p-3">
        <h6 className="fw-bold mb-3">Active Machine Work Order Timers ({timers.mwoTimers.length})</h6>
        <DataTable
          data={timers.mwoTimers}
          columns={[
            { header: 'MWO No', accessor: 'mwo_no' },
            { header: 'Asset Code', accessor: 'asset_code' },
            { header: 'Task', accessor: 'task_name' },
            { header: 'Lead Mechanic', accessor: 'lead_mechanic' },
            { header: 'Started At', accessor: 'started_at' },
            {
              header: 'Action',
              render: (r) => (
                <button type="button" className="btn btn-sm btn-danger py-0" onClick={async () => { await api.post(`/admin/machine-work-orders/tasks/${r.id}/force-stop`); load(); }}>
                  Force Stop
                </button>
              ),
            },
          ]}
        />
      </div>
    </Layout>
  );
}
