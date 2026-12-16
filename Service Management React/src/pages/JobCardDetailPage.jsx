import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export default function JobCardDetailPage() {
  const { id } = useParams();
  const [jc, setJc] = useState(null);
  const [lookups, setLookups] = useState({ labourTasks: [], mechanics: [], machines: [], items: [] });
  const [tab, setTab] = useState('tasks');
  const [newTask, setNewTask] = useState({ complaint_task: '', labour_code: '', std_hrs: '1', lead_mechanic_id: '', helper_mechanic_id: '', workshop_machine_id: '' });
  const [addPart, setAddPart] = useState({ item_id: '', qty: '1' });
  const [wdModal, setWdModal] = useState(null);
  const [wdForm, setWdForm] = useState({ work_done: '', odometer_out: '', remark: '' });
  const [qcItems, setQcItems] = useState({});

  const load = async () => {
    const res = await api.get(`/admin/job-cards/${id}`);
    setJc(res.data);
    const map = {};
    (res.data.checklists || []).forEach((c) => {
      map[c.checklist_master_id] = c.qc_status || 'Pass';
    });
    setQcItems(map);
  };

  useEffect(() => {
    load();
    api.get('/admin/job-cards/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, [id]);

  if (!jc) return <Layout title="Job Card Detail" category="Service & Maintenance"><div className="p-5 text-center">Loading Job Card...</div></Layout>;

  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/job-cards/${id}/tasks`, newTask);
      setNewTask({ complaint_task: '', labour_code: '', std_hrs: '1', lead_mechanic_id: '', helper_mechanic_id: '', workshop_machine_id: '' });
      await load();
      Swal.fire('Added', 'Task added to Job Card.', 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to add task', 'error');
    }
  };

  const taskAction = async (taskId, action) => {
    try {
      await api.post(`/admin/job-cards/${id}/tasks/${taskId}/${action}`);
      await load();
    } catch (err) {
      Swal.fire('Blocked', err.response?.data?.message || 'Action failed', 'warning');
    }
  };

  const handleRequestPart = async (e) => {
    e.preventDefault();
    if (!addPart.item_id) return;
    await api.post(`/admin/job-cards/${id}/additional-parts`, addPart);
    setAddPart({ item_id: '', qty: '1' });
    await load();
  };

  const handleIssuePart = async (partId, stockType = 'new') => {
    try {
      await api.post(`/admin/job-cards/${id}/issue-parts`, { part_id: partId, stock_type: stockType });
      await load();
      Swal.fire('Issued', 'Part issued and stock ledger updated.', 'success');
    } catch (err) {
      Swal.fire('Stock Error', err.response?.data?.message || 'Cannot issue part', 'error');
    }
  };

  const handleSaveQc = async (qcResult) => {
    const items = Object.entries(qcItems).map(([checklist_master_id, status]) => ({ checklist_master_id, status }));
    await api.post(`/admin/job-cards/${id}/quality-check`, { items, qc_result: qcResult });
    await load();
    Swal.fire('Saved', `Quality Check marked ${qcResult}`, 'success');
  };

  const handleChangeStatus = async (status) => {
    const { value: remark } = await Swal.fire({
      title: `Change status to ${status}?`,
      input: 'text',
      inputPlaceholder: 'Optional remark...',
      showCancelButton: true,
    });
    if (remark !== undefined) {
      await api.post(`/admin/job-cards/${id}/change-status`, { status, status_remark: remark });
      await load();
    }
  };

  const saveWorkDetail = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('work_done', wdForm.work_done);
    fd.append('odometer_out', wdForm.odometer_out);
    fd.append('remark', wdForm.remark);
    await api.post(`/admin/job-cards/${id}/tasks/${wdModal.id}/work-detail`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setWdModal(null);
    await load();
    Swal.fire('Saved', 'Work detail updated.', 'success');
  };

  return (
    <Layout title={`Job Card ${jc.job_card_no}`} category="Job Cards">
      <div className="sm-card p-3 mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div className="d-flex align-items-center gap-2">
              <Link to="/job-cards" className="btn btn-sm btn-light border"><i className="bi bi-arrow-left" /></Link>
              <h4 className="fw-bold mb-0">{jc.job_card_no}</h4>
              <span className="sm-badge sm-badge-info">{jc.status}</span>
            </div>
            <div className="text-muted small mt-1">
              Truck: <strong>{jc.truck_no}</strong> ({jc.make_model}) &bull; Level: <strong>{jc.level}</strong> &bull; Odometer In: <strong>{jc.odometer_in || '-'} km</strong>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => downloadBlob(`/admin/job-cards/${id}/download-bill`, `job-card-${jc.job_card_no}.pdf`)}>
              <i className="bi bi-file-pdf me-1" /> Download Bill PDF
            </button>
            {jc.status !== 'Closed' && (
              <>
                <button type="button" className="btn btn-sm btn-outline-warning" onClick={() => handleChangeStatus('On Hold')}>Hold</button>
                <button type="button" className="btn btn-sm btn-outline-success" onClick={() => handleChangeStatus('Completed')}>Mark Completed</button>
                <button type="button" className="btn btn-sm btn-dark" onClick={() => handleChangeStatus('Closed')}>Close Job Card</button>
              </>
            )}
          </div>
        </div>

        <div className="row g-2 mt-3">
          {[
            { label: 'Parts Total (incl. GST)', val: `₹${jc.totals?.parts_total || '0.00'}` },
            { label: 'Labour Total', val: `₹${jc.totals?.labour_total || '0.00'}` },
            { label: 'Checklist Total', val: `₹${jc.totals?.checklist_total || '0.00'}` },
            { label: 'Grand Total', val: `₹${jc.totals?.grand_total || '0.00'}` },
          ].map((c) => (
            <div key={c.label} className="col-md-3">
              <div className="p-2 rounded bg-light border">
                <div className="text-muted" style={{ fontSize: 11 }}>{c.label}</div>
                <div className="fw-bold fs-6 text-dark">{c.val}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ul className="nav nav-tabs mb-3">
        {[
          { k: 'tasks', label: `Tasks & Mechanics (${jc.tasks?.length || 0})` },
          { k: 'parts', label: `Parts & Issuance (${jc.parts?.length || 0})` },
          { k: 'qc', label: `Checklist & QC (${jc.checklists?.length || 0})` },
          { k: 'timeline', label: `Timeline (${jc.timelines?.length || 0})` },
        ].map((t) => (
          <li key={t.k} className="nav-item">
            <button type="button" className={`nav-link ${tab === t.k ? 'active fw-bold' : ''}`} onClick={() => setTab(t.k)}>
              {t.label}
            </button>
          </li>
        ))}
      </ul>

      {tab === 'tasks' && (
        <div className="sm-card p-3">
          <form onSubmit={handleAddTask} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Labour Task</label>
              <select
                className="form-select form-select-sm"
                value={newTask.labour_code}
                onChange={(e) => {
                  const lt = lookups.labourTasks?.find((x) => x.labour_code === e.target.value);
                  setNewTask({ ...newTask, labour_code: e.target.value, complaint_task: lt?.task || newTask.complaint_task, std_hrs: lt?.standard_hours || '1' });
                }}
              >
                <option value="">-- Custom / Select --</option>
                {(lookups.labourTasks || []).map((lt) => (
                  <option key={lt.id} value={lt.labour_code}>{lt.labour_code} - {lt.task}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Task Description *</label>
              <input className="form-control form-control-sm" value={newTask.complaint_task} onChange={(e) => setNewTask({ ...newTask, complaint_task: e.target.value })} required />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Lead Mechanic</label>
              <select className="form-select form-select-sm" value={newTask.lead_mechanic_id} onChange={(e) => setNewTask({ ...newTask, lead_mechanic_id: e.target.value })}>
                <option value="">-- Select --</option>
                {(lookups.mechanics || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Helper</label>
              <select className="form-select form-select-sm" value={newTask.helper_mechanic_id} onChange={(e) => setNewTask({ ...newTask, helper_mechanic_id: e.target.value })}>
                <option value="">-- None --</option>
                {(lookups.mechanics || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <button type="submit" className="btn btn-sm btn-primary w-100">Add Task</button>
            </div>
          </form>

          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead className="table-light">
                <tr>
                  <th>Code</th><th>Task</th><th>Lead</th><th>Helper</th><th>Std/Actual Hrs</th><th>Amount</th><th>Status</th><th>Timer &amp; Actions</th>
                </tr>
              </thead>
              <tbody>
                {(jc.tasks || []).map((t) => (
                  <tr key={t.id}>
                    <td className="small text-muted">{t.labour_code || '-'}</td>
                    <td className="fw-semibold">{t.complaint_task}</td>
                    <td>{t.lead_mechanic || '-'}</td>
                    <td>{t.helper_mechanic || '-'}</td>
                    <td>{t.std_hrs} / {t.actual_hrs || 0}</td>
                    <td>₹{t.task_amount || '0.00'}</td>
                    <td><span className="sm-badge sm-badge-info">{t.status}</span></td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap">
                        {t.status !== 'In Progress' && t.status !== 'Completed' && (
                          <button type="button" className="btn btn-xs btn-success py-0 px-2" onClick={() => taskAction(t.id, 'start')}>Start</button>
                        )}
                        {t.status === 'In Progress' && (
                          <>
                            <button type="button" className="btn btn-xs btn-warning py-0 px-2" onClick={() => taskAction(t.id, 'stop')}>Pause</button>
                            <button type="button" className="btn btn-xs btn-primary py-0 px-2" onClick={() => taskAction(t.id, 'end')}>Complete</button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-xs btn-outline-secondary py-0 px-2"
                          onClick={() => {
                            setWdModal(t);
                            setWdForm({ work_done: t.work_detail?.work_done || '', odometer_out: t.work_detail?.odometer_out || '', remark: t.work_detail?.remark || '' });
                          }}
                        >
                          Work Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'parts' && (
        <div className="sm-card p-3">
          <form onSubmit={handleRequestPart} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Add Spare Part</label>
              <select className="form-select form-select-sm" value={addPart.item_id} onChange={(e) => setAddPart({ ...addPart, item_id: e.target.value })} required>
                <option value="">-- Select Item (In Stock) --</option>
                {(lookups.items || []).map((it) => (
                  <option key={it.id} value={it.id}>{it.item_name} ({it.oem_part_no || '-'}) — Stock: {it.in_stock} {it.uom}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Qty</label>
              <input type="number" step="0.01" className="form-control form-control-sm" value={addPart.qty} onChange={(e) => setAddPart({ ...addPart, qty: e.target.value })} required />
            </div>
            <div className="col-md-2">
              <button type="submit" className="btn btn-sm btn-primary w-100">Add Part</button>
            </div>
          </form>

          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead className="table-light">
                <tr><th>Item</th><th>Qty</th><th>In Stock</th><th>Sale Rate</th><th>GST</th><th>Total</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {(jc.parts || []).map((p) => (
                  <tr key={p.id}>
                    <td className="fw-semibold">{p.item_name} <div className="text-muted small">{p.oem_part_no}</div></td>
                    <td>{p.qty} {p.uom}</td>
                    <td>{p.in_stock ?? 0}</td>
                    <td>₹{p.sale_rate || '0.00'}</td>
                    <td>₹{p.gst_amount || '0.00'}</td>
                    <td>₹{p.sale_value || '0.00'}</td>
                    <td><span className={`sm-badge ${p.status === 'Issued' ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{p.status}</span></td>
                    <td>
                      {p.status !== 'Issued' && (
                        <button type="button" className="btn btn-sm btn-success py-0" onClick={() => handleIssuePart(p.id, 'new')}>
                          Issue New
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'qc' && (
        <div className="sm-card p-3">
          <div className="table-responsive mb-3">
            <table className="table table-sm align-middle">
              <thead className="table-light">
                <tr><th>Code</th><th>Group</th><th>Check Point</th><th>Standard</th><th>Result</th></tr>
              </thead>
              <tbody>
                {(jc.checklists || []).map((c) => (
                  <tr key={c.checklist_master_id}>
                    <td>{c.checklist_code}</td>
                    <td>{c.group}</td>
                    <td>{c.check_point}</td>
                    <td>{c.standard_spec}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ width: 120 }}
                        value={qcItems[c.checklist_master_id] || 'Pass'}
                        onChange={(e) => setQcItems({ ...qcItems, [c.checklist_master_id]: e.target.value })}
                      >
                        <option value="Pass">Pass</option>
                        <option value="Fail">Fail</option>
                        <option value="NA">N/A</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="d-flex gap-2 justify-content-end">
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleSaveQc('Fail')}>Save QC Failed</button>
            <button type="button" className="btn btn-success btn-sm" onClick={() => handleSaveQc('Pass')}>Approve Final Quality Check</button>
          </div>
        </div>
      )}

      {tab === 'timeline' && (
        <div className="sm-card p-3">
          {(jc.timelines || []).map((tl) => (
            <div key={tl.id} className="border-bottom py-2 d-flex justify-content-between">
              <div>{tl.event_text}</div>
              <small className="text-muted">{tl.logged_at}</small>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(wdModal)} title={`Task Work Detail: ${wdModal?.complaint_task || ''}`} onClose={() => setWdModal(null)}>
        <form onSubmit={saveWorkDetail}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Work Done *</label>
            <textarea className="form-control" rows={3} value={wdForm.work_done} onChange={(e) => setWdForm({ ...wdForm, work_done: e.target.value })} required />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Odometer Out (km)</label>
            <input type="number" className="form-control" value={wdForm.odometer_out} onChange={(e) => setWdForm({ ...wdForm, odometer_out: e.target.value })} />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Remark</label>
            <input className="form-control" value={wdForm.remark} onChange={(e) => setWdForm({ ...wdForm, remark: e.target.value })} />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setWdModal(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Work Detail</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
