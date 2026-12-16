import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import api from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function JobCardsPage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [lookups, setLookups] = useState({ trucks: [], levels: [] });
  const [form, setForm] = useState({
    truck_no: '', make_model: '', vehicle_type: 'Connected', level: 'PM-A', job_type: 'preventive',
    odometer_in: '', driver_name: '', bay: '', supervisor: '', remarks: '',
  });

  const load = async (st = statusFilter) => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/job-cards${st ? `?status=${encodeURIComponent(st)}` : ''}`);
      setRows(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
    api.get('/admin/job-cards/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, []);

  const handleTruckSelect = (reg) => {
    const t = lookups.trucks?.find((x) => x.reg_no === reg);
    setForm((f) => ({
      ...f,
      truck_no: reg,
      make_model: t ? `${t.make || ''} ${t.vehicle_model || ''}`.trim() : f.make_model,
      vehicle_type: t?.vehicle_type || f.vehicle_type,
      odometer_in: t?.odometer_reading || f.odometer_in,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/job-cards', form);
      setCreateOpen(false);
      Swal.fire('Success', `Job Card ${res.data.job_card_no} created`, 'success');
      navigate(`/job-cards/${res.data.id}/edit`);
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to create job card', 'error');
    }
  };

  const columns = [
    {
      header: 'Job Card No',
      accessor: 'job_card_no',
      render: (r) => <Link to={`/job-cards/${r.id}/edit`} className="fw-bold text-primary text-decoration-none">{r.job_card_no}</Link>,
    },
    { header: 'Truck No', accessor: 'truck_no' },
    { header: 'Model', accessor: 'make_model' },
    { header: 'Level', accessor: 'level', render: (r) => <span className="badge bg-info-subtle text-info">{r.level}</span> },
    { header: 'Time In', accessor: 'time_in' },
    { header: 'Tasks', accessor: 'tasks_count' },
    { header: 'Parts', accessor: 'parts_count' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => {
        const cls = r.status === 'Completed' || r.status === 'Closed' ? 'sm-badge-ok'
          : r.status === 'On Hold' ? 'sm-badge-warn'
          : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-info';
        return <span className={`sm-badge ${cls}`}>{r.status}</span>;
      },
    },
    {
      header: 'Actions',
      render: (r) => (
        <div className="d-flex gap-1">
          <Link to={`/job-cards/${r.id}/edit`} className="btn btn-sm btn-outline-primary">Manage</Link>
        </div>
      ),
    },
  ];

  return (
    <Layout title="Job Cards" category="Service & Maintenance">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div className="d-flex gap-2">
          {['', 'In Progress', 'On Hold', 'Completed', 'Closed', 'Rejected'].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => { setStatusFilter(st); load(st); }}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
        {can('JobCard-create') && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            <i className="bi bi-plus-lg me-1" /> New Job Card
          </button>
        )}
      </div>

      <DataTable columns={columns} data={rows} loading={loading} searchPlaceholder="Search Job Card, Truck No, Level..." />

      <Modal open={createOpen} title="Create New Job Card" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Vehicle / Truck *</label>
              <select className="form-select" value={form.truck_no} onChange={(e) => handleTruckSelect(e.target.value)} required>
                <option value="">-- Select Vehicle --</option>
                {(lookups.trucks || []).map((t) => (
                  <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make} {t.vehicle_model})</option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Service Type / Level *</label>
              <select className="form-select" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} required>
                {(lookups.levels || []).map((l) => (
                  <option key={l.id} value={l.pm_code}>{l.pm_code} - {l.pm_name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold small">Make / Model</label>
              <input className="form-control" value={form.make_model} onChange={(e) => setForm({ ...form, make_model: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold small">Odometer In (km)</label>
              <input type="number" className="form-control" value={form.odometer_in} onChange={(e) => setForm({ ...form, odometer_in: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold small">Bay / Supervisor</label>
              <input className="form-control" placeholder="Bay No" value={form.bay} onChange={(e) => setForm({ ...form, bay: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Driver Name</label>
              <input className="form-control" value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Supervisor</label>
              <input className="form-control" value={form.supervisor} onChange={(e) => setForm({ ...form, supervisor: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label fw-semibold small">Remarks</label>
              <textarea className="form-control" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
            </div>
          </div>
          <div className="mt-4 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Job Card</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
