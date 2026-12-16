import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function MachineWorkOrdersPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ machines: [], vendors: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    workshop_machine_id: '', maintenance_type: 'Preventive', priority: 'Medium',
    reported_issue: '', scheduled_date: new Date().toISOString().slice(0, 10),
    serviced_by_type: 'in_house', vendor_id: '',
  });

  const load = async () => {
    const res = await api.get('/admin/machine-work-orders');
    setRows(res.data.data || []);
  };

  useEffect(() => {
    load();
    api.get('/admin/machine-work-orders/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await api.post('/admin/machine-work-orders', form);
    setOpen(false);
    Swal.fire('Created', `MWO ${res.data.mwo_no} created.`, 'success');
    navigate(`/machine-work-orders/${res.data.id}`);
  };

  const columns = [
    { header: 'MWO No', accessor: 'mwo_no', render: (r) => <Link to={`/machine-work-orders/${r.id}`} className="fw-bold text-primary text-decoration-none">{r.mwo_no}</Link> },
    { header: 'Asset Code', accessor: 'asset_code' },
    { header: 'Machine / Tool', accessor: 'machine_tool' },
    { header: 'Type', accessor: 'maintenance_type' },
    { header: 'Priority', accessor: 'priority' },
    { header: 'Total Cost', accessor: 'total_cost', render: (r) => `₹${r.total_cost || '0.00'}` },
    { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
    { header: 'Action', render: (r) => <Link to={`/machine-work-orders/${r.id}`} className="btn btn-sm btn-outline-primary">Open</Link> },
  ];

  return (
    <Layout title="Machine Work Orders (MWO)" category="Service & Maintenance">
      <div className="d-flex justify-content-end gap-2 mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> New Machine Work Order
        </button>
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
              <label className="form-label small fw-semibold">Workshop Machine *</label>
              <select className="form-select" value={form.workshop_machine_id} onChange={(e) => setForm({ ...form, workshop_machine_id: e.target.value })} required>
                <option value="">-- Select Machine --</option>
                {(lookups.machines || []).map((m) => <option key={m.id} value={m.id}>{m.asset_code} - {m.machine_tool}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Maintenance Type</label>
              <select className="form-select" value={form.maintenance_type} onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })}>
                <option value="Preventive">Preventive</option>
                <option value="Breakdown">Breakdown</option>
                <option value="Calibration">Calibration</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Priority</label>
              <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Reported Issue *</label>
              <textarea className="form-control" rows={2} value={form.reported_issue} onChange={(e) => setForm({ ...form, reported_issue: e.target.value })} required />
            </div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create MWO</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function MachineWorkOrderDetailPage() {
  const { id } = useParams();
  const [mwo, setMwo] = useState(null);
  const [lookups, setLookups] = useState({ labourTasks: [], mechanics: [], items: [] });
  const [taskForm, setTaskForm] = useState({ task_name: '', labour_code: '', lead_mechanic_id: '' });
  const [partForm, setPartForm] = useState({ item_id: '', qty: '1' });
  const [expForm, setExpForm] = useState({ expense_type: '', amount: '', description: '' });

  const load = async () => {
    const res = await api.get(`/admin/machine-work-orders/${id}`);
    setMwo(res.data);
  };

  useEffect(() => {
    load();
    api.get('/admin/machine-work-orders/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, [id]);

  if (!mwo) return <Layout title="MWO Detail" category="Service & Maintenance"><div className="p-5 text-center">Loading MWO...</div></Layout>;

  const transition = async (endpoint) => {
    await api.post(`/admin/machine-work-orders/${id}/${endpoint}`);
    await load();
  };

  return (
    <Layout title={`MWO ${mwo.mwo_no}`} category="Machine Work Orders">
      <div className="sm-card p-3 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <div className="d-flex align-items-center gap-2">
              <Link to="/machine-work-orders" className="btn btn-sm btn-light border"><i className="bi bi-arrow-left" /></Link>
              <h4 className="fw-bold mb-0">{mwo.mwo_no}</h4>
              <span className="sm-badge sm-badge-info">{mwo.status}</span>
            </div>
            <div className="text-muted small mt-1">{mwo.asset_code} - {mwo.machine_tool} | Total Cost: <strong>₹{mwo.total_cost || '0.00'}</strong></div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => downloadBlob(`/admin/machine-work-orders/${id}/download-bill`, `mwo-${mwo.mwo_no}.pdf`)}>
              Bill PDF
            </button>
            {mwo.status === 'Draft' && <button type="button" className="btn btn-sm btn-primary" onClick={() => transition('approve')}>Approve</button>}
            {mwo.status === 'Approved' && <button type="button" className="btn btn-sm btn-success" onClick={() => transition('start')}>Start Work</button>}
            {mwo.status === 'In Progress' && (
              <>
                <button type="button" className="btn btn-sm btn-warning" onClick={() => transition('hold')}>Hold</button>
                <button type="button" className="btn btn-sm btn-info text-white" onClick={() => transition('send-to-qc')}>Send to QC</button>
              </>
            )}
            {mwo.status === 'On Hold' && <button type="button" className="btn btn-sm btn-primary" onClick={() => transition('resume')}>Resume</button>}
            {mwo.status === 'QC Pending' && <button type="button" className="btn btn-sm btn-success" onClick={() => transition('complete')}>Complete MWO</button>}
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="sm-card p-3">
            <h6 className="fw-bold">Tasks</h6>
            <form
              className="d-flex gap-2 mb-3"
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post(`/admin/machine-work-orders/${id}/tasks`, taskForm);
                setTaskForm({ task_name: '', labour_code: '', lead_mechanic_id: '' });
                await load();
              }}
            >
              <input className="form-control form-control-sm" placeholder="Task name" value={taskForm.task_name} onChange={(e) => setTaskForm({ ...taskForm, task_name: e.target.value })} required />
              <select className="form-select form-select-sm" value={taskForm.lead_mechanic_id} onChange={(e) => setTaskForm({ ...taskForm, lead_mechanic_id: e.target.value })}>
                <option value="">Mechanic</option>
                {(lookups.mechanics || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <button className="btn btn-sm btn-primary" type="submit">Add</button>
            </form>
            {(mwo.tasks || []).map((t) => (
              <div key={t.id} className="border-bottom py-2 d-flex justify-content-between align-items-center small">
                <div><strong>{t.task_name}</strong> ({t.lead_mechanic || 'Unassigned'}) — {t.status}</div>
                <div className="d-flex gap-1">
                  {t.status !== 'In Progress' && t.status !== 'Completed' && <button type="button" className="btn btn-xs btn-success py-0" onClick={() => transition(`tasks/${t.id}/start`)}>Start</button>}
                  {t.status === 'In Progress' && <button type="button" className="btn btn-xs btn-primary py-0" onClick={() => transition(`tasks/${t.id}/end`)}>End</button>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="sm-card p-3 mb-3">
            <h6 className="fw-bold">Spare Parts</h6>
            <form
              className="d-flex gap-2 mb-3"
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post(`/admin/machine-work-orders/${id}/parts`, partForm);
                setPartForm({ item_id: '', qty: '1' });
                await load();
              }}
            >
              <select className="form-select form-select-sm" value={partForm.item_id} onChange={(e) => setPartForm({ ...partForm, item_id: e.target.value })} required>
                <option value="">Select item...</option>
                {(lookups.items || []).map((it) => <option key={it.id} value={it.id}>{it.item_name} (Stock: {it.in_stock})</option>)}
              </select>
              <input type="number" className="form-control form-control-sm" style={{ width: 80 }} value={partForm.qty} onChange={(e) => setPartForm({ ...partForm, qty: e.target.value })} required />
              <button className="btn btn-sm btn-primary" type="submit">Add</button>
            </form>
            {(mwo.parts || []).map((p) => (
              <div key={p.id} className="border-bottom py-2 d-flex justify-content-between align-items-center small">
                <div><strong>{p.item_name}</strong> x {p.qty} (₹{p.amount}) — {p.status}</div>
                {p.status !== 'Issued' && <button type="button" className="btn btn-xs btn-success py-0" onClick={() => transition(`parts/${p.id}/issue`)}>Issue</button>}
              </div>
            ))}
          </div>

          <div className="sm-card p-3">
            <h6 className="fw-bold">Other Expenses</h6>
            <form
              className="d-flex gap-2 mb-2"
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post(`/admin/machine-work-orders/${id}/expenses`, expForm);
                setExpForm({ expense_type: '', amount: '', description: '' });
                await load();
              }}
            >
              <input className="form-control form-control-sm" placeholder="Expense Type" value={expForm.expense_type} onChange={(e) => setExpForm({ ...expForm, expense_type: e.target.value })} required />
              <input type="number" className="form-control form-control-sm" placeholder="Amount" style={{ width: 100 }} value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} required />
              <button className="btn btn-sm btn-primary" type="submit">Add</button>
            </form>
            {(mwo.expenses || []).map((ex) => (
              <div key={ex.id} className="border-bottom py-1 small d-flex justify-content-between">
                <span>{ex.expense_type}</span><strong>₹{ex.amount}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
