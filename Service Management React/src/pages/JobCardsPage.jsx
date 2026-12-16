import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function JobCardsPage() {
  const { can } = useAuth();
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, in_progress: 0, on_hold: 0, qc_requested: 0, completed: 0 });
  const [qcChecklists, setQcChecklists] = useState([]);
  const [filterOpts, setFilterOpts] = useState({ statuses: [], jobTypes: [], levels: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ status: '', job_type: '', level: '', time_in_from: '', time_in_to: '' });
  const [loading, setLoading] = useState(true);

  // Final Quality Check Modal state
  const [qcModal, setQcModal] = useState(null);
  const [qcStatusMap, setQcStatusMap] = useState({});

  // Change Status Modal state
  const [statusModal, setStatusModal] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'Completed', status_date: new Date().toISOString().slice(0, 10), status_remark: '' });

  const load = async (f = filters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
      const res = await api.get(`/admin/job-cards?${qs.toString()}`);
      setRows(res.data.data || []);
      setSummary(res.data.summary || { total: 0, in_progress: 0, on_hold: 0, qc_requested: 0, completed: 0 });
      setQcChecklists(res.data.qcChecklists || []);
      setFilterOpts({
        statuses: res.data.filterStatuses || [],
        jobTypes: res.data.filterJobTypes || [],
        levels: res.data.filterLevels || [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, []);

  const openQcModal = async (row) => {
    const full = await api.get(`/admin/job-cards/${row.id}`);
    const init = {};
    (full.data.qc_checklists || qcChecklists).forEach((item) => {
      init[item.checklist_master_id || item.id] = item.qc_status || '';
    });
    setQcStatusMap(init);
    setQcModal(row);
  };

  const handleSaveQc = async (e) => {
    e.preventDefault();
    const res = await api.post(`/admin/job-cards/${qcModal.id}/quality-check`, { qc_status: qcStatusMap });
    setQcModal(null);
    await load(filters);
    const st = res.data.status;
    Swal.fire(
      st === 'Completed' ? 'QC Passed' : 'QC Saved',
      st === 'Completed' ? `Job Card ${qcModal.job_card_no} is now Completed.` : `Quality Check saved. Remains in ${st} because Not OK points exist.`,
      st === 'Completed' ? 'success' : 'warning'
    );
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    await api.post(`/admin/job-cards/${statusModal.id}/change-status`, statusForm);
    setStatusModal(null);
    await load(filters);
    Swal.fire('Updated', `Job Card ${statusModal.job_card_no} marked ${statusForm.status}.`, 'success');
  };

  const columns = [
    {
      header: 'Job Card No',
      accessor: 'job_card_no',
      render: (r) => (
        <div>
          <Link to={`/job-cards/${r.id}/edit`} className="jc-badge text-decoration-none">{r.job_card_no}</Link>
          {r.status === 'QC Requested' && (
            <div className="mt-1"><span className="badge bg-warning-subtle text-warning-emphasis border border-warning" style={{ fontSize: 10 }}>QC Requested</span></div>
          )}
          {r.is_timer_exceeded && (
            <div className="mt-1"><span className="badge bg-danger text-white" style={{ fontSize: 10 }}>Over Std Hrs</span></div>
          )}
        </div>
      ),
    },
    { header: 'Vehicle Number', accessor: 'truck_no', render: (r) => <span className="truck-plate">{r.truck_no}</span> },
    { header: 'Make', accessor: 'make_name' },
    { header: 'Model', accessor: 'model_name', render: (r) => (<div><div className="fw-semibold">{r.model_name || r.make_model}</div><small className="text-muted">{r.vehicle_type || 'Connected'}</small></div>) },
    { header: 'Job Type', accessor: 'job_type' },
    { header: 'Service Level', accessor: 'level', render: (r) => <span className="sm-badge sm-badge-info">{r.level}</span> },
    { header: 'Time In', accessor: 'time_in' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => {
        const cls = r.status === 'Completed' || r.status === 'Closed' ? 'sm-badge-ok'
          : r.status === 'On Hold' || r.status === 'QC Requested' ? 'sm-badge-warn'
          : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-info';
        return <span className={`sm-badge ${cls}`}>{r.status}</span>;
      },
    },
    {
      header: 'Action',
      render: (r) => {
        const locked = ['Completed', 'Closed', 'Rejected'].includes(r.status);
        return (
          <div className="d-flex gap-1 flex-wrap">
            <Link to={`/job-cards/${r.id}/edit?view=1`} className="btn btn-xs btn-outline-secondary py-0">View</Link>
            {!locked && <Link to={`/job-cards/${r.id}/edit`} className="btn btn-xs btn-outline-primary py-0">Edit</Link>}
            {!locked && r.status === 'QC Requested' && (
              <button type="button" className="btn btn-xs btn-warning py-0" onClick={() => openQcModal(r)}>Perform QC</button>
            )}
            {!locked && (
              <>
                <button type="button" className="btn btn-xs btn-outline-success py-0" onClick={() => { setStatusModal(r); setStatusForm({ status: 'Completed', status_date: new Date().toISOString().slice(0, 10), status_remark: '' }); }}>Complete</button>
                <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={() => { setStatusModal(r); setStatusForm({ status: 'Rejected', status_date: new Date().toISOString().slice(0, 10), status_remark: '' }); }}>Reject</button>
              </>
            )}
            <button type="button" className="btn btn-xs btn-outline-dark py-0" title="Download Bill PDF" onClick={() => downloadBlob(`/admin/job-cards/${r.id}/download-bill`, `job-card-${r.job_card_no}.pdf`)}>PDF</button>
          </div>
        );
      },
    },
  ];

  return (
    <Layout title="Job Cards" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Job Cards</div><div className="kpi-value">{summary.total}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">In Progress</div><div className="kpi-value text-warning">{summary.in_progress}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">On Hold</div><div className="kpi-value text-danger">{summary.on_hold}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">QC Inspection</div><div className="kpi-value text-primary">{summary.qc_requested}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value text-success">{summary.completed}</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h6 className="fw-bold mb-0">Workshop Job Cards</h6>
            <small className="text-muted">Service operations, task allocations &amp; parts issuance &bull; Total: {summary.total} job cards</small>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}><i className="fa-solid fa-filter me-1" /> Filter</button>
            <Link to="/vehicle-service-history" className="btn btn-sm btn-navy-outline">Vehicle Service History</Link>
            {can('JobCard-create') && (
              <Link to="/job-cards/create" className="btn btn-sm btn-navy">+ Create Job Card</Link>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="row g-2 pt-3 mt-2 border-top align-items-end">
            <div className="col-md-2"><label className="form-label small mb-1">Status</label><select className="form-select form-select-sm" value={filters.status} onChange={(e) => { const n = { ...filters, status: e.target.value }; setFilters(n); load(n); }}><option value="">All Statuses</option>{filterOpts.statuses.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Job Type</label><select className="form-select form-select-sm" value={filters.job_type} onChange={(e) => { const n = { ...filters, job_type: e.target.value }; setFilters(n); load(n); }}><option value="">All Job Types</option>{filterOpts.jobTypes.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Service Level</label><select className="form-select form-select-sm" value={filters.level} onChange={(e) => { const n = { ...filters, level: e.target.value }; setFilters(n); load(n); }}><option value="">All Levels</option>{filterOpts.levels.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Time In From</label><input type="date" className="form-control form-control-sm" value={filters.time_in_from} onChange={(e) => { const n = { ...filters, time_in_from: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><label className="form-label small mb-1">Time In To</label><input type="date" className="form-control form-control-sm" value={filters.time_in_to} onChange={(e) => { const n = { ...filters, time_in_to: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { status: '', job_type: '', level: '', time_in_from: '', time_in_to: '' }; setFilters(r); load(r); }}>Reset</button></div>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        rowClassName={(r) => `${r.is_timer_exceeded ? 'timer-exceeded-row' : ''} ${r.status === 'QC Requested' ? 'qc-requested-row' : ''}`}
        searchPlaceholder="Search Job Card, Truck No, Level..."
      />

      {/* Final Quality Check Modal */}
      <Modal open={Boolean(qcModal)} size="xl" title={`Quality Check • ${qcModal?.job_card_no || ''}`} onClose={() => setQcModal(null)}>
        <form onSubmit={handleSaveQc}>
          <div className="table-responsive mb-3">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr><th>#</th><th>Group</th><th>Check Point</th><th>Method</th><th>Standard / Spec</th><th className="text-center">Status</th></tr>
              </thead>
              <tbody>
                {qcChecklists.map((pt, idx) => (
                  <tr key={pt.id}>
                    <td>{idx + 1}</td>
                    <td>{pt.group || '-'}</td>
                    <td className="fw-semibold">{pt.check_point}</td>
                    <td>{pt.method || '-'}</td>
                    <td>{pt.standard_spec || '-'}</td>
                    <td className="text-center">
                      <div className="status-mark-group">
                        {[
                          { val: 'ok', cls: 'is-ok', lbl: 'OK', icon: 'fa-check' },
                          { val: 'notok', cls: 'is-notok', lbl: 'Not OK', icon: 'fa-xmark' },
                          { val: 'na', cls: 'is-na', lbl: 'N/A', icon: 'fa-minus' },
                        ].map((opt) => (
                          <div key={opt.val} className={`status-mark-option ${opt.cls}`}>
                            <span className={`status-mark-label ${qcStatusMap[pt.id] === opt.val ? 'active' : ''}`}>{opt.lbl}</span>
                            <button type="button" className={`status-mark-btn ${qcStatusMap[pt.id] === opt.val ? 'active' : ''}`} onClick={() => setQcStatusMap({ ...qcStatusMap, [pt.id]: opt.val })}>
                              <i className={`fa-solid ${opt.icon}`} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setQcModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save Quality Check</button>
          </div>
        </form>
      </Modal>

      {/* Change Status Modal */}
      <Modal open={Boolean(statusModal)} title={`Change Status • ${statusModal?.job_card_no || ''}`} onClose={() => setStatusModal(null)}>
        <form onSubmit={handleSaveStatus}>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">Status *</label>
              <select className="form-select" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })} required>
                <option value="Completed">Completed</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold">Date *</label>
              <input type="date" className="form-control" value={statusForm.status_date} onChange={(e) => setStatusForm({ ...statusForm, status_date: e.target.value })} required />
            </div>
            <div className="col-12">
              <label className="form-label fw-semibold">Remark</label>
              <textarea className="form-control" rows={3} placeholder="Reason / remark for this status" value={statusForm.status_remark} onChange={(e) => setStatusForm({ ...statusForm, status_remark: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setStatusModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save Status</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
