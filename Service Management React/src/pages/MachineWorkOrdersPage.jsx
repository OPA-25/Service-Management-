import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

export function MachineWorkOrdersPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ machines: [], vendors: [] });
  const [statusFilter, setStatusFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    workshop_machine_id: '', maintenance_type: 'Preventive', priority: 'Medium',
    reported_issue: '', scheduled_date: new Date().toISOString().slice(0, 10),
    serviced_by_type: 'Internal', vendor_id: '',
  });
  const [vcModal, setVcModal] = useState(null);
  const [vcForm, setVcForm] = useState({
    completed_at: new Date().toISOString().slice(0, 16),
    vendor_completion_remark: '',
    task_items: [{ task_name: '', amount: '' }],
    part_items: [{ part_name: '', amount: '' }],
  });

  const load = async (st = statusFilter) => {
    const res = await api.get(`/admin/machine-work-orders${st ? `?status=${encodeURIComponent(st)}` : ''}`);
    setRows(res.data.data || []);
  };

  useEffect(() => {
    load('');
    api.get('/admin/machine-work-orders/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await api.post('/admin/machine-work-orders', form);
    setOpen(false);
    Swal.fire('Created', `MWO ${res.data.mwo_no} created.`, 'success');
    navigate(`/machine-work-orders/${res.data.id}`);
  };

  const handleVendorComplete = async (e) => {
    e.preventDefault();
    await api.post(`/admin/machine-work-orders/${vcModal.id}/vendor-maintenance-complete`, vcForm);
    setVcModal(null);
    await load(statusFilter);
    Swal.fire('Completed', 'Vendor maintenance completed.', 'success');
  };

  const columns = [
    { header: 'MWO No', accessor: 'mwo_no', render: (r) => <Link to={`/machine-work-orders/${r.id}`} className="jc-badge text-decoration-none">{r.mwo_no}</Link> },
    { header: 'Asset Code', accessor: 'asset_code' },
    { header: 'Machine / Tool', accessor: 'machine_tool' },
    { header: 'Type', accessor: 'maintenance_type' },
    { header: 'Priority', accessor: 'priority', render: (r) => <span className={`sm-badge ${r.priority === 'High' || r.priority === 'Critical' ? 'sm-badge-danger' : r.priority === 'Medium' ? 'sm-badge-warn' : 'sm-badge-neutral'}`}>{r.priority}</span> },
    { header: 'Service By', render: (r) => r.serviced_by_type === 'Vendor' ? (r.vendor_name || 'Vendor') : 'Internal' },
    { header: 'Scheduled', accessor: 'scheduled_date' },
    { header: 'Total Cost', accessor: 'total_cost', render: (r) => <strong>₹{r.total_cost || '0.00'}</strong> },
    { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
    {
      header: 'Action',
      render: (r) => (
        <div className="d-flex gap-1 flex-wrap">
          <Link to={`/machine-work-orders/${r.id}?view=1`} className="btn btn-xs btn-outline-secondary py-0">View</Link>
          {!['Completed', 'Cancelled', 'Closed with Condition'].includes(r.status) && (
            <Link to={`/machine-work-orders/${r.id}`} className="btn btn-xs btn-outline-primary py-0">Manage</Link>
          )}
          {r.serviced_by_type === 'Vendor' && !['Completed', 'Cancelled'].includes(r.status) && (
            <button type="button" className="btn btn-xs btn-success py-0" onClick={() => setVcModal(r)}>Complete Vendor</button>
          )}
          <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={() => downloadBlob(`/admin/machine-work-orders/${r.id}/download-bill`, `mwo-${r.mwo_no}.pdf`)}>PDF</button>
        </div>
      ),
    },
  ];

  return (
    <Layout title="Machine Work Orders (MWO)" category="Workshop">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex gap-1 flex-wrap">
          {['', 'Draft', 'Approved', 'In Progress', 'On Hold', 'QC Pending', 'Completed', 'Cancelled'].map((st) => (
            <button key={st || 'all'} type="button" className={`btn btn-sm ${statusFilter === st ? 'btn-navy' : 'btn-outline-secondary'}`} onClick={() => { setStatusFilter(st); load(st); }}>
              {st || 'All'}
            </button>
          ))}
        </div>
        <div className="d-flex gap-2">
          <Link to="/machine-work-orders/reports" className="btn btn-sm btn-navy-outline">Maintenance Reports</Link>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => setOpen(true)}>+ New Machine Work Order</button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        onExport={() => downloadBlob('/admin/machine-work-orders/export', 'machine-work-orders.xlsx')}
      />

      <Modal open={open} title="Create Machine Work Order" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold">Workshop Machine *</label>
              <select className="form-select" value={form.workshop_machine_id} onChange={(e) => setForm({ ...form, workshop_machine_id: e.target.value })} required>
                <option value="">-- Select Machine --</option>
                {(lookups.machines || []).map((m) => <option key={m.id} value={m.id}>{m.asset_code} - {m.machine_tool}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold">Maintenance Type *</label>
              <select className="form-select" value={form.maintenance_type} onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })}>
                <option value="Preventive">Preventive</option>
                <option value="Breakdown">Breakdown</option>
                <option value="Inspection">Inspection</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold">Priority *</label>
              <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-bold">Scheduled Date</label>
              <input type="date" className="form-control" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-bold">Service Assignment</label>
              <select className="form-select" value={form.serviced_by_type} onChange={(e) => setForm({ ...form, serviced_by_type: e.target.value })}>
                <option value="Internal">Internal (Workshop)</option>
                <option value="Vendor">Vendor / Third Party</option>
              </select>
            </div>
            {form.serviced_by_type === 'Vendor' && (
              <div className="col-md-4">
                <label className="form-label small fw-bold">Vendor *</label>
                <select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required>
                  <option value="">-- Choose Vendor --</option>
                  {(lookups.vendors || []).map((v) => <option key={v.id} value={v.id}>{v.vendor_id} — {v.vendor_name}</option>)}
                </select>
              </div>
            )}
            <div className="col-12">
              <label className="form-label small fw-bold">Reported Issue / Scope *</label>
              <textarea className="form-control" rows={2} value={form.reported_issue} onChange={(e) => setForm({ ...form, reported_issue: e.target.value })} required />
            </div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Create MWO</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(vcModal)} size="lg" title={`Complete Vendor Maintenance • ${vcModal?.mwo_no || ''}`} onClose={() => setVcModal(null)}>
        <form onSubmit={handleVendorComplete}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Completed At *</label><input type="datetime-local" className="form-control" value={vcForm.completed_at} onChange={(e) => setVcForm({ ...vcForm, completed_at: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Completion Remark</label><input className="form-control" value={vcForm.vendor_completion_remark} onChange={(e) => setVcForm({ ...vcForm, vendor_completion_remark: e.target.value })} /></div>
          </div>
          <h6 className="small fw-bold">Vendor Tasks Billed</h6>
          {vcForm.task_items.map((t, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-7"><input className="form-control form-control-sm" placeholder="Task description" value={t.task_name} onChange={(e) => { const n = [...vcForm.task_items]; n[idx].task_name = e.target.value; setVcForm({ ...vcForm, task_items: n }); }} /></div>
              <div className="col-md-4"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Amount ₹" value={t.amount} onChange={(e) => { const n = [...vcForm.task_items]; n[idx].amount = e.target.value; setVcForm({ ...vcForm, task_items: n }); }} /></div>
              <div className="col-md-1"><button type="button" className="btn btn-sm btn-outline-danger py-0" onClick={() => setVcForm({ ...vcForm, task_items: vcForm.task_items.filter((_, i) => i !== idx) })}>&times;</button></div>
            </div>
          ))}
          <button type="button" className="btn btn-xs btn-outline-primary mb-3" onClick={() => setVcForm({ ...vcForm, task_items: [...vcForm.task_items, { task_name: '', amount: '' }] })}>+ Add Task</button>

          <h6 className="small fw-bold">Vendor Parts Replaced</h6>
          {vcForm.part_items.map((p, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-7"><input className="form-control form-control-sm" placeholder="Part name" value={p.part_name} onChange={(e) => { const n = [...vcForm.part_items]; n[idx].part_name = e.target.value; setVcForm({ ...vcForm, part_items: n }); }} /></div>
              <div className="col-md-4"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Amount ₹" value={p.amount} onChange={(e) => { const n = [...vcForm.part_items]; n[idx].amount = e.target.value; setVcForm({ ...vcForm, part_items: n }); }} /></div>
              <div className="col-md-1"><button type="button" className="btn btn-sm btn-outline-danger py-0" onClick={() => setVcForm({ ...vcForm, part_items: vcForm.part_items.filter((_, i) => i !== idx) })}>&times;</button></div>
            </div>
          ))}
          <button type="button" className="btn btn-xs btn-outline-primary mb-3" onClick={() => setVcForm({ ...vcForm, part_items: [...vcForm.part_items, { part_name: '', amount: '' }] })}>+ Add Part</button>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setVcModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-success">Complete Vendor Maintenance</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function MachineWorkOrderDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isViewOnly = searchParams.get('view') === '1';
  const [mwo, setMwo] = useState(null);
  const [lookups, setLookups] = useState({ labourTasks: [], taskCosts: {}, mechanics: [], vendors: [], conditions: [], items: [] });
  const [editOpen, setEditOpen] = useState(false);
  const [detailsForm, setDetailsForm] = useState({ reported_issue: '', vendor_id: '', priority: '', scheduled_date: '', serviced_by_type: '' });
  const [tick, setTick] = useState(0);

  // Modals
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({ labour_task_master_id: '', task_name: '', labour_code: '', lead_mechanic_id: '', helper_mechanic_id: '', std_hrs: '1', actual_hrs: '0', labour_cost: '0', remarks: '' });
  const [addPartOpen, setAddPartOpen] = useState(false);
  const [partForm, setPartForm] = useState({ item_id: '', qty: '1', remarks: '' });
  const [addExpOpen, setAddExpOpen] = useState(false);
  const [expForm, setExpForm] = useState({ expense_type: 'External Calibration', bill_no: '', bill_date: '', amount: '', description: '' });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeForm, setCompleteForm] = useState({ work_done: '', completion_remark: '' });
  const [returnModal, setReturnModal] = useState(null);
  const [returnForm, setReturnForm] = useState({ qty_returned: '', condition: 'Sealed', remark: '' });
  const [qcItems, setQcItems] = useState([]);

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  const load = async () => {
    const res = await api.get(`/admin/machine-work-orders/${id}`);
    setMwo(res.data);
    setDetailsForm({
      reported_issue: res.data.reported_issue || '',
      vendor_id: res.data.vendor_id || '',
      priority: res.data.priority || 'Medium',
      scheduled_date: (res.data.scheduled_date || '').slice(0, 10),
      serviced_by_type: res.data.serviced_by_type || 'Internal',
    });
    setQcItems((res.data.qc || []).map((q) => ({ id: q.id, status: q.status || '', remarks: q.remarks || '' })));
  };

  useEffect(() => {
    load();
    api.get('/admin/machine-work-orders/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, [id]);

  if (!mwo) return <Layout title="MWO Detail" category="Workshop"><div className="p-5 text-center">Loading MWO...</div></Layout>;

  const isLocked = isViewOnly || ['Completed', 'Cancelled', 'Closed with Condition'].includes(mwo.status);
  const isQcStage = mwo.status === 'QC Pending' || mwo.status === 'Completed';
  const allTasksCompleted = (mwo.tasks || []).length > 0 && mwo.tasks.every((t) => t.status === 'Completed');
  const allQcOk = (mwo.qc || []).length > 0 && mwo.qc.every((q) => q.status === 'ok');

  const transition = async (endpoint, payload = {}) => {
    await api.post(`/admin/machine-work-orders/${id}/${endpoint}`, payload);
    await load();
  };

  return (
    <Layout title={`MWO ${mwo.mwo_no}`} category="Machine Work Orders">
      {/* Header Card */}
      <div className="sm-card p-3 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Link to="/machine-work-orders" className="btn btn-sm btn-light border"><i className="bi bi-arrow-left" /> Back</Link>
            <h5 className="fw-bold mb-0">{mwo.mwo_no}</h5>
            <span className="sm-badge sm-badge-info">{mwo.status}</span>
            <span className="sm-badge sm-badge-warn">{mwo.priority} Priority</span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {!isLocked && (
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditOpen((e) => !e)}>Edit Details</button>
            )}
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => downloadBlob(`/admin/machine-work-orders/${id}/download-bill`, `mwo-${mwo.mwo_no}.pdf`)}>Bill PDF</button>
            {!isLocked && mwo.status === 'Draft' && <button type="button" className="btn btn-sm btn-primary" onClick={() => transition('approve')}>Approve</button>}
            {!isLocked && mwo.status === 'Approved' && <button type="button" className="btn btn-sm btn-success" onClick={() => transition('start')}>Start Work</button>}
            {!isLocked && mwo.status === 'In Progress' && (
              <>
                <button type="button" className="btn btn-sm btn-warning" onClick={() => transition('hold')}>Hold</button>
                <button type="button" className="btn btn-sm btn-info text-white" onClick={() => transition('send-to-qc')}>Send to QC Check</button>
              </>
            )}
            {!isLocked && mwo.status === 'On Hold' && <button type="button" className="btn btn-sm btn-primary" onClick={() => transition('resume')}>Resume</button>}
          </div>
        </div>

        <div className="small text-muted d-flex flex-wrap gap-3">
          <span><strong>{mwo.asset_code} • {mwo.machine_tool}</strong> ({mwo.make} {mwo.model} · {mwo.category})</span>
          <span>Location: <strong>{mwo.location || '-'}</strong></span>
          <span>Scheduled: <strong>{mwo.scheduled_date || '-'}</strong></span>
          <span>Service By: <strong>{mwo.serviced_by_type === 'Vendor' ? (mwo.vendor_name || 'Vendor') : 'Internal'}</strong></span>
        </div>
        {mwo.reported_issue && <div className="mt-2 p-2 bg-light rounded border small"><strong>Scope / Issue:</strong> {mwo.reported_issue}</div>}

        {editOpen && !isLocked && (
          <form className="row g-2 pt-3 mt-3 border-top" onSubmit={async (e) => { e.preventDefault(); await api.put(`/admin/machine-work-orders/${id}`, { ...mwo, ...detailsForm }); setEditOpen(false); load(); }}>
            {detailsForm.serviced_by_type === 'Vendor' && (
              <div className="col-md-4"><label className="form-label small fw-bold">Vendor</label><select className="form-select form-select-sm" value={detailsForm.vendor_id} onChange={(e) => setDetailsForm({ ...detailsForm, vendor_id: e.target.value })}><option value="">-- Vendor --</option>{lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            )}
            <div className="col-12"><label className="form-label small fw-bold">Reported Issue / Scope</label><textarea className="form-control form-control-sm" rows={2} value={detailsForm.reported_issue} onChange={(e) => setDetailsForm({ ...detailsForm, reported_issue: e.target.value })} /></div>
            <div className="col-12 d-flex justify-content-end"><button type="submit" className="btn btn-sm btn-primary">Save Changes</button></div>
          </form>
        )}
      </div>

      {/* SECTION 2: TASKS & MECHANICS */}
      <div className="sm-card mb-3">
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">Labour &amp; Maintenance Tasks ({(mwo.tasks || []).length})</h6>
          {!isLocked && !isQcStage && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setAddTaskOpen(true)}>+ Add Task</button>
          )}
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light"><tr><th>#</th><th>Complaint / Task</th><th>Code</th><th>Lead</th><th>Helper</th><th className="text-end">Std Hrs</th><th className="text-center">Timer / Actual</th><th className="text-end">Labour Cost</th><th className="text-center">Status</th><th className="text-center">Action</th></tr></thead>
            <tbody>
              {(mwo.tasks || []).length === 0 ? (
                <tr><td colSpan={10} className="text-center py-3 text-muted">No tasks added yet.</td></tr>
              ) : mwo.tasks.map((t, idx) => {
                const isRunning = t.status === 'In Progress' && t.started_at && !t.ended_at;
                const priorSec = Math.round(Number(t.actual_hrs || 0) * 3600);
                const runAge = isRunning ? Math.max(0, Math.floor((Date.now() - new Date(t.started_at).getTime()) / 1000)) : 0;
                return (
                  <tr key={t.id} data-tick={tick}>
                    <td>{idx + 1}</td>
                    <td><strong>{t.task_name}</strong>{t.remarks && <div className="small text-muted">{t.remarks}</div>}</td>
                    <td className="font-monospace small">{t.labour_code || '-'}</td>
                    <td>{t.lead_mechanic || '-'}</td>
                    <td>{t.helper_mechanic || '-'}</td>
                    <td className="text-end">{Number(t.std_hrs || 0).toFixed(1)}</td>
                    <td className="text-center font-monospace fw-bold">{formatTimer(priorSec + runAge)}</td>
                    <td className="text-end">₹{Number(t.labour_cost || 0).toFixed(2)}</td>
                    <td className="text-center"><span className="sm-badge sm-badge-info">{t.status}</span></td>
                    <td className="text-center">
                      {!isLocked && !isQcStage && t.status !== 'Completed' && (
                        <div className="d-flex justify-content-center gap-1">
                          {!isRunning ? <button type="button" className="btn btn-xs btn-outline-success" onClick={() => transition(`tasks/${t.id}/start`)}><i className="fa-solid fa-play" /></button> : (
                            <>
                              <button type="button" className="btn btn-xs btn-outline-warning" onClick={() => transition(`tasks/${t.id}/stop`)}><i className="fa-solid fa-pause" /></button>
                              <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => transition(`tasks/${t.id}/end`)}><i className="fa-solid fa-stop" /></button>
                            </>
                          )}
                          <button type="button" className="btn btn-xs btn-outline-danger" onClick={async () => { await api.delete(`/admin/machine-work-orders/${id}/tasks/${t.id}`); load(); }}><i className="fa-solid fa-trash" /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!isLocked && allTasksCompleted && !isQcStage && (
          <div className="p-3 bg-light border-top d-flex justify-content-between align-items-center">
            <span className="text-success fw-semibold">All tasks finished! Submit for Quality Control check.</span>
            <button type="button" className="btn btn-sm text-white fw-semibold" style={{ background: '#9333ea' }} onClick={() => transition('send-to-qc')}>Send to QC Check</button>
          </div>
        )}
      </div>

      {/* SECTION 3: PARTS & CONSUMABLES */}
      <div className="sm-card mb-3">
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">Parts &amp; Consumables ({(mwo.parts || []).length})</h6>
          {!isLocked && <button type="button" className="btn btn-sm btn-outline-success" onClick={() => setAddPartOpen(true)}>+ Request Part</button>}
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light"><tr><th>Item</th><th>OEM</th><th className="text-end">Qty</th><th className="text-end">In Stock</th><th className="text-end">Rate</th><th className="text-end">Amount</th><th className="text-center">Status</th><th className="text-center">Action</th></tr></thead>
            <tbody>
              {(mwo.parts || []).length === 0 ? (
                <tr><td colSpan={8} className="text-center py-3 text-muted">No parts requested yet.</td></tr>
              ) : mwo.parts.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.item_name}</strong></td>
                  <td>{p.oem_part_no || '-'}</td>
                  <td className="text-end">{p.qty} {p.uom}</td>
                  <td className="text-end">{p.in_stock ?? 0}</td>
                  <td className="text-end">₹{p.rate || 0}</td>
                  <td className="text-end">₹{p.amount || 0}</td>
                  <td className="text-center"><span className={`sm-badge ${p.status === 'Issued' ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{p.status}</span></td>
                  <td className="text-center">
                    {!isLocked && p.status !== 'Issued' && (
                      <div className="d-flex justify-content-center gap-1">
                        <button type="button" className="btn btn-xs btn-success" onClick={() => transition(`parts/${p.id}/issue`)}>Issue</button>
                        <button type="button" className="btn btn-xs btn-outline-danger" onClick={async () => { await api.delete(`/admin/machine-work-orders/${id}/parts/${p.id}`); load(); }}>&times;</button>
                      </div>
                    )}
                    {!isLocked && p.status === 'Issued' && (
                      <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => { setReturnModal(p); setReturnForm({ qty_returned: String(p.qty), condition: 'Sealed', remark: '' }); }}>Return Unused</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 4: QUALITY CONTROL (WHEN QC STAGE) */}
      {isQcStage && (
        <div className="sm-card p-3 mb-3">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Quality Control &amp; Safety Checks</h6>
            {!isLocked && allQcOk && mwo.status === 'QC Pending' && (
              <button type="button" className="btn btn-sm btn-success" onClick={() => setCompleteOpen(true)}>Complete Maintenance</button>
            )}
          </div>
          <div className="table-responsive mb-3">
            <table className="table table-bordered align-middle mb-0">
              <thead className="table-light"><tr><th>#</th><th>Check Point</th><th className="text-center">Result</th><th>Remarks</th><th>Inspected By</th></tr></thead>
              <tbody>
                {(mwo.qc || []).map((q, idx) => {
                  const st = qcItems[idx]?.status ?? q.status ?? '';
                  return (
                    <tr key={q.id}>
                      <td>{idx + 1}</td>
                      <td className="fw-semibold">{q.check_point}</td>
                      <td className="text-center">
                        <div className="btn-group btn-group-sm">
                          {['ok', 'notok', 'na'].map((opt) => (
                            <button key={opt} type="button" disabled={isLocked} className={`btn ${st === opt ? (opt === 'ok' ? 'btn-success' : opt === 'notok' ? 'btn-danger' : 'btn-secondary') : 'btn-outline-secondary'}`} onClick={() => {
                              const next = [...qcItems]; next[idx] = { id: q.id, status: opt, remarks: next[idx]?.remarks || '' }; setQcItems(next);
                            }}>{opt.toUpperCase()}</button>
                          ))}
                        </div>
                      </td>
                      <td><input className="form-control form-control-sm" disabled={isLocked} value={qcItems[idx]?.remarks || ''} onChange={(e) => { const next = [...qcItems]; next[idx] = { id: q.id, status: next[idx]?.status || '', remarks: e.target.value }; setQcItems(next); }} /></td>
                      <td className="small text-muted">{q.marked_by_name || 'Pending'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!isLocked && (
            <button type="button" className="btn btn-sm btn-primary" onClick={async () => { await transition('qc', { items: qcItems }); Swal.fire('Saved', 'QC checks saved.', 'success'); }}>Save QC Inspection</button>
          )}
        </div>
      )}

      {/* SECTION 5: OTHER EXPENSES & COST SUMMARY */}
      <div className="row g-3 mb-3">
        <div className="col-lg-6">
          <div className="sm-card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold mb-0">Other Expenses</h6>
              {!isLocked && <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => setAddExpOpen(true)}>+ Add Expense</button>}
            </div>
            {(mwo.expenses || []).length === 0 ? <div className="small text-muted">No other expenses recorded.</div> : (
              <table className="table table-sm mb-0">
                <thead className="table-light"><tr><th>Type</th><th>Bill No</th><th className="text-end">Amount</th></tr></thead>
                <tbody>{(mwo.expenses || []).map((ex) => <tr key={ex.id}><td>{ex.expense_type}</td><td>{ex.bill_no || '-'}</td><td className="text-end">₹{ex.amount}</td></tr>)}</tbody>
              </table>
            )}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="sm-card p-3 h-100">
            <h6 className="fw-bold mb-2">Cost Summary</h6>
            <div className="d-flex justify-content-between small mb-1"><span>Labour Cost</span><strong>₹{mwo.labour_cost || '0.00'}</strong></div>
            <div className="d-flex justify-content-between small mb-1"><span>Parts &amp; Consumables</span><strong>₹{mwo.parts_cost || '0.00'}</strong></div>
            <div className="d-flex justify-content-between small mb-1"><span>Other Expenses</span><strong>₹{mwo.other_cost || '0.00'}</strong></div>
            {mwo.serviced_by_type === 'Vendor' && <div className="d-flex justify-content-between small mb-1"><span>Vendor Cost</span><strong>₹{mwo.vendor_cost || '0.00'}</strong></div>}
            <div className="d-flex justify-content-between border-top pt-2 mt-2"><strong>Total Maintenance Cost</strong><strong className="text-success fs-5">₹{mwo.total_cost || '0.00'}</strong></div>
          </div>
        </div>
      </div>

      {/* SECTION 6: TIMELINE */}
      <div className="sm-card p-3">
        <h6 className="fw-bold mb-2">Activity &amp; Timeline History</h6>
        <table className="table table-sm mb-0">
          <thead className="table-light"><tr><th>Date &amp; Time</th><th>Status</th><th>Event</th><th>Logged By</th></tr></thead>
          <tbody>{(mwo.timelines || []).map((tl) => <tr key={tl.id}><td>{tl.logged_at}</td><td>{tl.status}</td><td>{tl.event_text}</td><td>{tl.logged_by_name || 'System'}</td></tr>)}</tbody>
        </table>
      </div>

      {/* Modal: Add Labour Task */}
      <Modal open={addTaskOpen} title="Add Labour Task" onClose={() => setAddTaskOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await transition('tasks', taskForm); setAddTaskOpen(false); }}>
          <div className="mb-3">
            <label className="form-label small fw-bold">Select Standard Labour Task *</label>
            <select className="form-select" value={taskForm.labour_task_master_id} onChange={(e) => {
              const lt = lookups.labourTasks.find((x) => String(x.id) === e.target.value);
              const cost = lookups.taskCosts?.[e.target.value] ?? 0;
              setTaskForm({ ...taskForm, labour_task_master_id: e.target.value, labour_code: lt?.labour_code || '', task_name: lt?.task || '', std_hrs: lt?.standard_hours || '1', labour_cost: String(cost) });
            }}>
              <option value="">-- Choose Labour Task Master --</option>
              {lookups.labourTasks.map((lt) => <option key={lt.id} value={lt.id}>{lt.task} ({lt.labour_code}) — Std Cost ₹{lookups.taskCosts?.[lt.id] ?? 0}</option>)}
            </select>
          </div>
          <div className="row g-3 mb-3">
            <div className="col-md-12"><label className="form-label small fw-bold">Task Description *</label><input className="form-control" value={taskForm.task_name} onChange={(e) => setTaskForm({ ...taskForm, task_name: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Lead Mechanic</label><select className="form-select" value={taskForm.lead_mechanic_id} onChange={(e) => setTaskForm({ ...taskForm, lead_mechanic_id: e.target.value })}><option value="">-- Select --</option>{lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Helper Mechanic</label><select className="form-select" value={taskForm.helper_mechanic_id} onChange={(e) => setTaskForm({ ...taskForm, helper_mechanic_id: e.target.value })}><option value="">-- None --</option>{lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Std Hours</label><input type="number" step="0.1" className="form-control" value={taskForm.std_hrs} onChange={(e) => setTaskForm({ ...taskForm, std_hrs: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Initial Hours</label><input type="number" step="0.1" className="form-control" value={taskForm.actual_hrs} onChange={(e) => setTaskForm({ ...taskForm, actual_hrs: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Labour Cost (₹)</label><input type="number" step="0.01" className="form-control" value={taskForm.labour_cost} onChange={(e) => setTaskForm({ ...taskForm, labour_cost: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setAddTaskOpen(false)}>Close</button><button type="submit" className="btn btn-primary">Save Task</button></div>
        </form>
      </Modal>

      {/* Modal: Request Spare Part */}
      <Modal open={addPartOpen} title="Request Spare Part / Item" onClose={() => setAddPartOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await transition('parts', partForm); setAddPartOpen(false); }}>
          <div className="mb-3"><label className="form-label small fw-bold">Select Item *</label><select className="form-select" value={partForm.item_id} onChange={(e) => setPartForm({ ...partForm, item_id: e.target.value })} required><option value="">-- Select Item --</option>{lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name} (Stock: {it.in_stock})</option>)}</select></div>
          <div className="row g-3 mb-3">
            <div className="col-md-4"><label className="form-label small fw-bold">Quantity *</label><input type="number" step="0.01" min="0.01" className="form-control" value={partForm.qty} onChange={(e) => setPartForm({ ...partForm, qty: e.target.value })} required /></div>
            <div className="col-md-8"><label className="form-label small fw-bold">Remarks</label><input className="form-control" value={partForm.remarks} onChange={(e) => setPartForm({ ...partForm, remarks: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setAddPartOpen(false)}>Close</button><button type="submit" className="btn btn-primary">Add Part Request</button></div>
        </form>
      </Modal>

      {/* Modal: Add Other Expense */}
      <Modal open={addExpOpen} title="Add Other Expense" onClose={() => setAddExpOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await transition('expenses', expForm); setAddExpOpen(false); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Expense Type *</label><select className="form-select" value={expForm.expense_type} onChange={(e) => setExpForm({ ...expForm, expense_type: e.target.value })}><option value="External Calibration">External Calibration</option><option value="Vendor Labour">Vendor Labour</option><option value="Freight / Transport">Freight / Transport</option><option value="Consumables">Consumables</option><option value="Other">Other</option></select></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Amount (₹) *</label><input type="number" step="0.01" className="form-control" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Bill / Invoice No</label><input className="form-control" value={expForm.bill_no} onChange={(e) => setExpForm({ ...expForm, bill_no: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Bill Date</label><input type="date" className="form-control" value={expForm.bill_date} onChange={(e) => setExpForm({ ...expForm, bill_date: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-bold">Description</label><textarea className="form-control" rows={2} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setAddExpOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save Expense</button></div>
        </form>
      </Modal>

      {/* Modal: Complete MWO */}
      <Modal open={completeOpen} title="Complete Machine Maintenance" onClose={() => setCompleteOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await transition('complete', completeForm); setCompleteOpen(false); }}>
          <div className="mb-3"><label className="form-label small fw-bold">Work Done Summary *</label><textarea className="form-control" rows={3} value={completeForm.work_done} onChange={(e) => setCompleteForm({ ...completeForm, work_done: e.target.value })} required /></div>
          <div className="mb-3"><label className="form-label small fw-bold">Completion Remark</label><input className="form-control" value={completeForm.completion_remark} onChange={(e) => setCompleteForm({ ...completeForm, completion_remark: e.target.value })} /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setCompleteOpen(false)}>Cancel</button><button type="submit" className="btn btn-success">Complete MWO</button></div>
        </form>
      </Modal>

      {/* Modal: Return Unused Part */}
      <Modal open={Boolean(returnModal)} title="Return Unused Part" onClose={() => setReturnModal(null)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/part-returns', { source_type: 'machine_work_order', source_id: id, part_id: returnModal.id, ...returnForm }); setReturnModal(null); Swal.fire('Submitted', 'Return submitted for verification.', 'success'); }}>
          <div className="mb-2"><strong>{returnModal?.item_name}</strong></div>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Qty Returned *</label><input type="number" step="0.01" min="0.01" className="form-control" value={returnForm.qty_returned} onChange={(e) => setReturnForm({ ...returnForm, qty_returned: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Condition *</label><select className="form-select" value={returnForm.condition} onChange={(e) => setReturnForm({ ...returnForm, condition: e.target.value })}><option value="Sealed">Sealed</option><option value="Opened-Usable">Opened-Usable</option><option value="Damaged">Damaged</option></select></div>
            <div className="col-12"><label className="form-label small fw-bold">Remark</label><textarea className="form-control" rows={2} value={returnForm.remark} onChange={(e) => setReturnForm({ ...returnForm, remark: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setReturnModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Submit Return</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

export function MachineWorkOrderReportsPage() {
  const [rep, setRep] = useState({ costPerMachine: [], partsSummary: [], downtimeReport: [], machines: [], summary: {} });
  const [tab, setTab] = useState('cost');
  const [filters, setFilters] = useState({ workshop_machine_id: '', from_date: '', to_date: '', status: '', maintenance_type: '' });

  const load = (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    api.get(`/admin/machine-work-orders-reports?${qs.toString()}`).then((r) => setRep(r.data));
  };
  useEffect(() => { load(filters); }, []);

  return (
    <Layout title="Machine Maintenance Reports" category="Workshop">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Work Orders</div><div className="kpi-value">{rep.summary.total ?? 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Spend</div><div className="kpi-value text-success">₹{Number(rep.summary.total_cost || 0).toFixed(2)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Labour Cost</div><div className="kpi-value text-primary">₹{Number(rep.summary.total_labour || 0).toFixed(2)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Parts Consumed</div><div className="kpi-value text-warning">₹{Number(rep.summary.total_parts || 0).toFixed(2)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Vendor Cost</div><div className="kpi-value">₹{Number(rep.summary.total_vendor || 0).toFixed(2)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Downtime</div><div className="kpi-value text-danger">{rep.summary.total_downtime ?? 0} mins</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3"><label className="form-label small mb-1">Machine</label><select className="form-select form-select-sm" value={filters.workshop_machine_id} onChange={(e) => { const n = { ...filters, workshop_machine_id: e.target.value }; setFilters(n); load(n); }}><option value="">All Machines</option>{(rep.machines || []).map((m) => <option key={m.id} value={m.id}>{m.asset_code} - {m.machine_tool}</option>)}</select></div>
          <div className="col-md-2"><label className="form-label small mb-1">From Date</label><input type="date" className="form-control form-control-sm" value={filters.from_date} onChange={(e) => { const n = { ...filters, from_date: e.target.value }; setFilters(n); load(n); }} /></div>
          <div className="col-md-2"><label className="form-label small mb-1">To Date</label><input type="date" className="form-control form-control-sm" value={filters.to_date} onChange={(e) => { const n = { ...filters, to_date: e.target.value }; setFilters(n); load(n); }} /></div>
          <div className="col-md-2"><label className="form-label small mb-1">Type</label><select className="form-select form-select-sm" value={filters.maintenance_type} onChange={(e) => { const n = { ...filters, maintenance_type: e.target.value }; setFilters(n); load(n); }}><option value="">All</option><option value="Preventive">Preventive</option><option value="Breakdown">Breakdown</option><option value="Inspection">Inspection</option></select></div>
          <div className="col-md-3 d-flex gap-2">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { workshop_machine_id: '', from_date: '', to_date: '', status: '', maintenance_type: '' }; setFilters(r); load(r); }}>Reset</button>
            <Link to="/machine-work-orders" className="btn btn-sm btn-navy-outline">Back to MWOs</Link>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'cost' ? 'active fw-bold' : ''}`} onClick={() => setTab('cost')}>Cost Per Machine ({rep.costPerMachine.length})</button></li>
        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'parts' ? 'active fw-bold' : ''}`} onClick={() => setTab('parts')}>Parts Consumed ({rep.partsSummary.length})</button></li>
        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'downtime' ? 'active fw-bold' : ''}`} onClick={() => setTab('downtime')}>Downtime &amp; Reliability ({rep.downtimeReport.length})</button></li>
      </ul>

      {tab === 'cost' && (
        <DataTable data={rep.costPerMachine} onExport={() => downloadBlob('/admin/machine-work-orders-reports/export', 'mwo-reports.xlsx')} columns={[
          { header: 'Asset Code', accessor: 'asset_code' }, { header: 'Machine Tool', accessor: 'machine_tool' }, { header: 'Orders', accessor: 'orders_count' },
          { header: 'Labour', accessor: 'total_labour', render: (r) => `₹${r.total_labour}` }, { header: 'Parts', accessor: 'total_parts', render: (r) => `₹${r.total_parts}` },
          { header: 'Vendor', accessor: 'total_vendor', render: (r) => `₹${r.total_vendor}` }, { header: 'Other', accessor: 'total_other', render: (r) => `₹${r.total_other}` },
          { header: 'Total Cost', accessor: 'grand_total_cost', render: (r) => <strong className="text-success">₹{r.grand_total_cost}</strong> },
          { header: 'Downtime (m)', accessor: 'total_downtime' },
        ]} />
      )}
      {tab === 'parts' && (
        <DataTable data={rep.partsSummary} columns={[
          { header: 'Item Name', accessor: 'item_name' }, { header: 'OEM Part No', accessor: 'oem_part_no' }, { header: 'UOM', accessor: 'uom' },
          { header: 'Times Used', accessor: 'usage_count' }, { header: 'Total Qty', accessor: 'total_qty' },
          { header: 'Total Amount', accessor: 'total_amount', render: (r) => <strong>₹{r.total_amount}</strong> },
        ]} />
      )}
      {tab === 'downtime' && (
        <DataTable data={rep.downtimeReport} columns={[
          { header: 'Asset Code', accessor: 'asset_code' }, { header: 'Machine Tool', accessor: 'machine_tool' }, { header: 'Type', accessor: 'maintenance_type' },
          { header: 'Runs', accessor: 'total_runs' }, { header: 'Total Downtime (mins)', accessor: 'total_downtime_mins' },
        ]} />
      )}
    </Layout>
  );
}
