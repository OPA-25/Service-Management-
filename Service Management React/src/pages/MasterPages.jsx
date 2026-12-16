import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { NonConnectedVehiclesPage, VehiclesPage } from './VehiclePages';

export { VehiclesPage, NonConnectedVehiclesPage };

function SimpleCrudPage({ title, category, endpoint, nameField, columns, extraFields = [], exportName }) {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const initForm = () => ({ [nameField]: '', remark: '', ...Object.fromEntries(extraFields.map((f) => [f.name, ''])) });
  const [form, setForm] = useState(initForm);

  const load = () => api.get(endpoint).then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, [endpoint]);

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

  const toggle = async (r) => {
    await api.post(`${endpoint}/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`);
    load();
  };

  const remove = async (r) => {
    const res = await Swal.fire({ title: `Delete ${r[nameField] || 'record'}?`, icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) { await api.delete(`${endpoint}/${r.id}`); load(); }
  };

  return (
    <Layout title={title} category={category}>
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(initForm()); setOpen(true); }}>
          + Add {title.replace(/s$/, '')}
        </button>
      </div>
      <DataTable
        data={rows}
        onExport={exportName ? () => downloadBlob(`${endpoint}/export`, exportName) : undefined}
        columns={[
          ...columns,
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status || 'active'}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...initForm(), ...r }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={() => toggle(r)}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
                <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => remove(r)}>Delete</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title={editing ? `Edit ${title}` : `Add ${title}`} onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Name *</label>
            <input className="form-control" value={form[nameField] || ''} onChange={(e) => setForm({ ...form, [nameField]: e.target.value })} required />
          </div>
          {extraFields.map((f) => (
            <div className="mb-3" key={f.name}>
              <label className="form-label small fw-semibold">{f.label}</label>
              <input type={f.type || 'text'} className="form-control" value={form[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
            </div>
          ))}
          <div className="mb-3">
            <label className="form-label small fw-semibold">Remark</label>
            <textarea className="form-control" rows={2} value={form.remark || ''} onChange={(e) => setForm({ ...form, remark: e.target.value })} />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-navy">Save</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export const MakeMastersPage = () => (
  <SimpleCrudPage title="Make Masters" category="Fleet & Vehicle Masters" endpoint="/admin/make-masters" nameField="make_name" columns={[{ header: 'Make Name', accessor: 'make_name', render: (r) => <strong>{r.make_name}</strong> }, { header: 'Remark', accessor: 'remark' }]} />
);
export const MechanicSkillMastersPage = () => (
  <SimpleCrudPage title="Mechanic Skill Masters" category="Workshop Masters" endpoint="/admin/mechanic-skill-masters" nameField="skill_name" exportName="mechanic-skills.xlsx" columns={[{ header: 'Skill Name', accessor: 'skill_name', render: (r) => <strong>{r.skill_name}</strong> }, { header: 'Remark', accessor: 'remark' }]} />
);
export const CategoriesPage = () => (
  <SimpleCrudPage title="Categories" category="Workshop Masters" endpoint="/admin/categories" nameField="category_name" columns={[{ header: 'Category Name', accessor: 'category_name', render: (r) => <strong>{r.category_name}</strong> }, { header: 'Remark', accessor: 'remark' }]} />
);
export const StoreLocationsPage = () => (
  <SimpleCrudPage title="Store Locations" category="Workshop Masters" endpoint="/admin/store-locations" nameField="store_location_name" columns={[{ header: 'Location Name', accessor: 'store_location_name', render: (r) => <strong>{r.store_location_name}</strong> }, { header: 'Remark', accessor: 'remark' }]} />
);

// ===================== MODEL MASTER (WITH FULL SPECS) =====================
export function ModelMastersPage() {
  const emptyModel = { make_id: '', model_name: '', configuration: '', engine: '', gearbox: '', rear_axle: '', tyre_size: '', engine_oil_capacity: '', gvw_gcw: '', remark: '' };
  const [rows, setRows] = useState([]);
  const [makes, setMakes] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyModel);

  const load = () => api.get('/admin/model-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/make-masters').then((r) => setMakes(r.data.data || [])); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/model-masters/${editing.id}`, form);
    else await api.post('/admin/model-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'Model master saved.', 'success');
  };

  return (
    <Layout title="Model Masters" category="Fleet & Vehicle Masters">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyModel); setOpen(true); }}>+ Add Model</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Make', accessor: 'make_name' },
          { header: 'Model Name', accessor: 'model_name', render: (r) => <strong>{r.model_name}</strong> },
          { header: 'Config', accessor: 'configuration' },
          { header: 'Engine', accessor: 'engine' },
          { header: 'Gearbox', accessor: 'gearbox' },
          { header: 'GVW / GCW', accessor: 'gvw_gcw' },
          { header: 'Oil Cap.', accessor: 'engine_oil_capacity' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyModel, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ''])) }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/model-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title={editing ? 'Edit Model Master' : 'Add Model Master'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-md-6"><label className="form-label small fw-semibold">Make *</label><select className="form-select form-select-sm" value={form.make_id} onChange={(e) => setForm({ ...form, make_id: e.target.value })} required><option value="">-- Select Make --</option>{makes.map((m) => <option key={m.id} value={m.id}>{m.make_name}</option>)}</select></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Model Name *</label><input className="form-control form-control-sm" value={form.model_name} onChange={(e) => setForm({ ...form, model_name: e.target.value })} required /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Configuration</label><input className="form-control form-control-sm" placeholder="e.g. 6x4, 4x2" value={form.configuration} onChange={(e) => setForm({ ...form, configuration: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Engine</label><input className="form-control form-control-sm" value={form.engine} onChange={(e) => setForm({ ...form, engine: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Gearbox</label><input className="form-control form-control-sm" value={form.gearbox} onChange={(e) => setForm({ ...form, gearbox: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Rear Axle</label><input className="form-control form-control-sm" value={form.rear_axle} onChange={(e) => setForm({ ...form, rear_axle: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Tyre Size</label><input className="form-control form-control-sm" value={form.tyre_size} onChange={(e) => setForm({ ...form, tyre_size: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Engine Oil Capacity</label><input className="form-control form-control-sm" value={form.engine_oil_capacity} onChange={(e) => setForm({ ...form, engine_oil_capacity: e.target.value })} /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">GVW / GCW</label><input className="form-control form-control-sm" value={form.gvw_gcw} onChange={(e) => setForm({ ...form, gvw_gcw: e.target.value })} /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Remark</label><input className="form-control form-control-sm" value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Model</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== MECHANIC MASTER =====================
export function MechanicMastersPage() {
  const emptyMech = { name: '', designation: 'Mechanic', primary_skill: '', specialisation: '', experience_years: '', shift: 'Day', mobile: '', app_login_id: '', password: '', remark: '' };
  const [rows, setRows] = useState([]);
  const [skills, setSkills] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyMech);

  const load = () => api.get('/admin/mechanic-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/mechanic-skill-masters').then((r) => setSkills(r.data.data || [])); }, []);

  const selectedSkills = useMemo(() => String(form.primary_skill || '').split(',').map((s) => s.trim()).filter(Boolean), [form.primary_skill]);
  const toggleSkill = (sk) => {
    const next = selectedSkills.includes(sk) ? selectedSkills.filter((x) => x !== sk) : [...selectedSkills, sk];
    setForm({ ...form, primary_skill: next.join(', ') });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/admin/mechanic-masters/${editing.id}`, form);
      else await api.post('/admin/mechanic-masters', form);
      setOpen(false); load(); Swal.fire('Saved', 'Mechanic saved.', 'success');
    } catch (err) { Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error'); }
  };

  return (
    <Layout title="Mechanic Masters" category="Workshop Masters">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyMech); setOpen(true); }}>+ Add Mechanic</button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/mechanic-masters/export', 'mechanics.xlsx')}
        columns={[
          { header: 'Mechanic ID', accessor: 'mechanic_id', render: (r) => <strong>{r.mechanic_id}</strong> },
          { header: 'Name', accessor: 'name' },
          { header: 'Designation', accessor: 'designation' },
          { header: 'Skills', accessor: 'primary_skill', render: (r) => <small>{r.primary_skill || '-'}</small> },
          { header: 'Mobile', accessor: 'mobile' },
          { header: 'Shift', accessor: 'shift' },
          { header: 'Exp (Yrs)', accessor: 'experience_years' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyMech, ...r, password: '' }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/mechanic-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title={editing ? `Edit Mechanic — ${editing.mechanic_id}` : 'Add Mechanic'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-md-4"><label className="form-label small fw-semibold">Name *</label><input className="form-control form-control-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Designation</label>
            <select className="form-select form-select-sm" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })}>
              {['Mechanic', 'Senior Mechanic', 'Helper', 'Electrician', 'Welder', 'Fitter', 'Supervisor'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Mobile *</label><input className="form-control form-control-sm" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required /></div>
          <div className="col-md-12">
            <label className="form-label small fw-semibold">Primary Skills (Select multiple)</label>
            <div className="d-flex flex-wrap gap-2 p-2 border rounded bg-light">
              {skills.filter((s) => s.status === 'active').map((sk) => (
                <label key={sk.id} className="form-check form-check-inline m-0">
                  <input type="checkbox" className="form-check-input" checked={selectedSkills.includes(sk.skill_name)} onChange={() => toggleSkill(sk.skill_name)} />
                  <span className="form-check-label small">{sk.skill_name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Specialisation</label><input className="form-control form-control-sm" value={form.specialisation} onChange={(e) => setForm({ ...form, specialisation: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Experience (Years)</label><input type="number" step="0.5" className="form-control form-control-sm" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Shift</label>
            <select className="form-select form-select-sm" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
              {['Day', 'Night', 'General', 'Rotational'].map((sh) => <option key={sh} value={sh}>{sh}</option>)}
            </select>
          </div>
          <div className="col-md-4"><label className="form-label small fw-semibold">App Login ID</label><input className="form-control form-control-sm" value={form.app_login_id} onChange={(e) => setForm({ ...form, app_login_id: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">{editing ? 'New Password (optional)' : 'App Password'}</label><input type="password" className="form-control form-control-sm" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Remark</label><input className="form-control form-control-sm" value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Mechanic</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== LABOUR TASK MASTER =====================
export function LabourTaskMastersPage() {
  const emptyTask = { task_type: 'job_card', task: '', skill_required: '', standard_hours: 1, machine_ids: [] };
  const [rows, setRows] = useState([]);
  const [skills, setSkills] = useState([]);
  const [machines, setMachines] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyTask);

  const load = (tf = typeFilter) => api.get(`/admin/labour-task-masters${tf ? `?task_type=${tf}` : ''}`).then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/mechanic-skill-masters').then((r) => setSkills(r.data.data || []));
    api.get('/admin/workshop-machines').then((r) => setMachines(r.data.data || []));
  }, []);

  const toggleMachine = (id) => {
    const ids = form.machine_ids || [];
    setForm({ ...form, machine_ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  };

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/labour-task-masters/${editing.id}`, form);
    else await api.post('/admin/labour-task-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'Labour task saved.', 'success');
  };

  return (
    <Layout title="Labour Task Masters" category="Workshop Masters">
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <div className="d-flex gap-2">
          {[['', 'All Tasks'], ['job_card', 'Job Card Tasks'], ['machine_maintenance', 'Machine Maintenance Tasks']].map(([k, lbl]) => (
            <button key={k || 'all'} type="button" className={`btn btn-sm ${typeFilter === k ? 'btn-navy' : 'btn-navy-outline'}`} onClick={() => { setTypeFilter(k); load(k); }}>{lbl}</button>
          ))}
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyTask); setOpen(true); }}>+ Add Task</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Code', accessor: 'labour_code', render: (r) => <strong>{r.labour_code}</strong> },
          { header: 'Type', accessor: 'task_type', render: (r) => <span className={`badge ${r.task_type === 'machine_maintenance' ? 'bg-info text-dark' : 'bg-primary'}`}>{r.task_type === 'machine_maintenance' ? 'Machine Maint' : 'Job Card'}</span> },
          { header: 'Task Name', accessor: 'task' },
          { header: 'Skill Required', accessor: 'skill_required' },
          { header: 'Std Hours', accessor: 'standard_hours' },
          { header: 'Machines', accessor: 'machine_ids', render: (r) => (r.machine_ids || []).length ? `${r.machine_ids.length} linked` : '-' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyTask, ...r, machine_ids: r.machine_ids || [] }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/labour-task-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title={editing ? `Edit Task (${editing.labour_code})` : 'Add Labour Task'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-12">
            <label className="form-label small fw-semibold d-block">Task Type *</label>
            <div className="d-flex gap-4">
              {[['job_card', 'Job Card'], ['machine_maintenance', 'Machine Maintenance']].map(([k, lbl]) => (
                <label key={k} className="form-check">
                  <input type="radio" className="form-check-input" checked={form.task_type === k} onChange={() => setForm({ ...form, task_type: k })} />
                  <span className="form-check-label fw-semibold">{lbl}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Task Name *</label><input className="form-control form-control-sm" value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })} required /></div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Skill Required *</label>
            <select className="form-select form-select-sm" value={form.skill_required} onChange={(e) => setForm({ ...form, skill_required: e.target.value })} required>
              <option value="">-- Select Skill --</option>
              {skills.filter((s) => s.status === 'active').map((s) => <option key={s.id} value={s.skill_name}>{s.skill_name}</option>)}
            </select>
          </div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Standard Hours *</label><input type="number" step="0.25" min="0.25" className="form-control form-control-sm" value={form.standard_hours} onChange={(e) => setForm({ ...form, standard_hours: e.target.value })} required /></div>
          {form.task_type === 'machine_maintenance' && (
            <div className="col-12">
              <label className="form-label small fw-semibold">Applicable Workshop Machines</label>
              <div className="p-2 border rounded bg-light" style={{ maxHeight: 160, overflowY: 'auto' }}>
                <div className="row g-1">
                  {machines.map((m) => (
                    <div className="col-md-6" key={m.id}>
                      <label className="form-check m-0">
                        <input type="checkbox" className="form-check-input" checked={(form.machine_ids || []).includes(m.id)} onChange={() => toggleMachine(m.id)} />
                        <span className="form-check-label small">{m.asset_code} — {m.machine_tool}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Task</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== CHECKLIST MASTER (TYPES & MULTI-ROW) =====================
export function ChecklistMastersPage() {
  const types = ['PM', 'Breakdown', 'Tyre', 'Accident', 'QC'];
  const [activeType, setActiveType] = useState('PM');
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ codes: [], groups: [], methods: [] });
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(null);
  const [createForm, setCreateForm] = useState({ type: 'PM', checklist_code: '', remark: '', items: [{ group: '', check_point: '', method: '', standard_spec: '', remark: '' }] });
  const [editForm, setEditForm] = useState({ checklist_code: '', group: '', check_point: '', method: '', standard_spec: '', remark: '' });

  const load = (t = activeType) => api.get(`/admin/checklist-masters${t ? `?type=${t}` : ''}`).then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/checklist-masters/lookups').then((r) => setLookups(r.data || { codes: [], groups: [], methods: [] }));
  }, []);

  const saveCreate = async (e) => {
    e.preventDefault();
    await api.post('/admin/checklist-masters', createForm);
    setOpenCreate(false);
    load();
    api.get('/admin/checklist-masters/lookups').then((r) => setLookups(r.data || {}));
    Swal.fire('Saved', 'Checklist items added.', 'success');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await api.put(`/admin/checklist-masters/${openEdit.id}`, editForm);
    setOpenEdit(null);
    load();
    Swal.fire('Updated', 'Checklist item updated.', 'success');
  };

  return (
    <Layout title="Checklist Masters" category="Workshop Masters">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="d-flex gap-2 flex-wrap">
          {types.map((t) => (
            <button key={t} type="button" className={`btn btn-sm ${activeType === t ? 'btn-navy' : 'btn-navy-outline'}`} onClick={() => { setActiveType(t); load(t); }}>{t} Checklists</button>
          ))}
        </div>
        <button type="button" className="btn btn-sm btn-navy" onClick={() => {
          setCreateForm({ type: activeType, checklist_code: '', remark: '', items: [{ group: '', check_point: '', method: '', standard_spec: '', remark: '' }] });
          setOpenCreate(true);
        }}>+ Add Checklists</button>
      </div>

      <DataTable
        data={rows}
        columns={[
          { header: 'Checklist Code', accessor: 'checklist_code', render: (r) => <strong>{r.checklist_code}</strong> },
          { header: 'Type', accessor: 'checklist_type', render: (r) => <span className="badge bg-info text-dark">{r.checklist_type || activeType}</span> },
          { header: 'Group', accessor: 'group', render: (r) => <span className="badge bg-light text-dark border">{r.group}</span> },
          { header: 'Check Point', accessor: 'check_point', render: (r) => <strong>{r.check_point}</strong> },
          { header: 'Method', accessor: 'method' },
          { header: 'Std Spec', accessor: 'standard_spec' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setOpenEdit(r); setEditForm({ checklist_code: r.checklist_code || '', group: r.group || '', check_point: r.check_point || '', method: r.method || '', standard_spec: r.standard_spec || '', remark: r.remark || '' }); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/checklist-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={openCreate} size="xl" title="Create New Checklist Items" onClose={() => setOpenCreate(false)}>
        <form onSubmit={saveCreate}>
          <div className="row g-3 mb-3 p-2 bg-light border rounded">
            <div className="col-md-5">
              <label className="form-label small fw-semibold d-block">Checklist Type *</label>
              <div className="d-flex flex-wrap gap-3">
                {types.map((t) => (
                  <label key={t} className="form-check">
                    <input type="radio" className="form-check-input" checked={createForm.type === t} onChange={() => setCreateForm({ ...createForm, type: t })} />
                    <span className="form-check-label small">{t}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Existing Checklist Code (blank = auto)</label>
              <select className="form-select form-select-sm" value={createForm.checklist_code} onChange={(e) => setCreateForm({ ...createForm, checklist_code: e.target.value })}>
                <option value="">-- Auto Generate Code --</option>
                {(lookups.codes || []).filter((c) => !c.type || c.type === createForm.type).map((c) => <option key={c.id} value={c.checklist_code}>{c.checklist_code}</option>)}
              </select>
            </div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Header Remark</label><input className="form-control form-control-sm" value={createForm.remark} onChange={(e) => setCreateForm({ ...createForm, remark: e.target.value })} /></div>
          </div>

          <div className="table-responsive border rounded mb-2">
            <table className="table table-sm mb-0 align-middle">
              <thead className="table-light"><tr><th>Group *</th><th>Check Point *</th><th>Method</th><th>Standard Spec</th><th>Remark</th><th /></tr></thead>
              <tbody>
                {createForm.items.map((row, idx) => (
                  <tr key={idx}>
                    <td>
                      <select className="form-select form-select-sm" value={row.group} onChange={(e) => { const n = [...createForm.items]; n[idx].group = e.target.value; setCreateForm({ ...createForm, items: n }); }} required>
                        <option value="">-- Group --</option>
                        {(lookups.groups || []).map((g) => <option key={g.id} value={g.point_group}>{g.point_group}</option>)}
                      </select>
                    </td>
                    <td><input className="form-control form-control-sm" placeholder="Checklist Name *" value={row.check_point} onChange={(e) => { const n = [...createForm.items]; n[idx].check_point = e.target.value; setCreateForm({ ...createForm, items: n }); }} required /></td>
                    <td>
                      <select className="form-select form-select-sm" value={row.method} onChange={(e) => { const n = [...createForm.items]; n[idx].method = e.target.value; setCreateForm({ ...createForm, items: n }); }}>
                        <option value="">Visual</option>
                        {(lookups.methods || []).map((m) => <option key={m.id} value={m.point_method}>{m.point_method}</option>)}
                      </select>
                    </td>
                    <td><input className="form-control form-control-sm" placeholder="Spec" value={row.standard_spec} onChange={(e) => { const n = [...createForm.items]; n[idx].standard_spec = e.target.value; setCreateForm({ ...createForm, items: n }); }} /></td>
                    <td><input className="form-control form-control-sm" placeholder="Optional" value={row.remark} onChange={(e) => { const n = [...createForm.items]; n[idx].remark = e.target.value; setCreateForm({ ...createForm, items: n }); }} /></td>
                    <td>{createForm.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setCreateForm({ ...createForm, items: createForm.items.filter((_, i) => i !== idx) })}>×</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setCreateForm({ ...createForm, items: [...createForm.items, { group: '', check_point: '', method: '', standard_spec: '', remark: '' }] })}>+ Add Row</button>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpenCreate(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Checklists</button></div>
        </form>
      </Modal>

      <Modal open={!!openEdit} title="Edit Checklist Item" onClose={() => setOpenEdit(null)}>
        <form onSubmit={saveEdit} className="row g-3">
          <div className="col-6"><label className="form-label small fw-semibold">Code</label><input className="form-control form-control-sm" value={editForm.checklist_code} onChange={(e) => setEditForm({ ...editForm, checklist_code: e.target.value })} required /></div>
          <div className="col-6"><label className="form-label small fw-semibold">Group</label><select className="form-select form-select-sm" value={editForm.group} onChange={(e) => setEditForm({ ...editForm, group: e.target.value })}><option value="">-- Select --</option>{(lookups.groups || []).map((g) => <option key={g.id} value={g.point_group}>{g.point_group}</option>)}</select></div>
          <div className="col-12"><label className="form-label small fw-semibold">Check Point *</label><input className="form-control form-control-sm" value={editForm.check_point} onChange={(e) => setEditForm({ ...editForm, check_point: e.target.value })} required /></div>
          <div className="col-6"><label className="form-label small fw-semibold">Method</label><input className="form-control form-control-sm" value={editForm.method} onChange={(e) => setEditForm({ ...editForm, method: e.target.value })} /></div>
          <div className="col-6"><label className="form-label small fw-semibold">Standard Spec</label><input className="form-control form-control-sm" value={editForm.standard_spec} onChange={(e) => setEditForm({ ...editForm, standard_spec: e.target.value })} /></div>
          <div className="col-12"><label className="form-label small fw-semibold">Remark</label><input className="form-control form-control-sm" value={editForm.remark} onChange={(e) => setEditForm({ ...editForm, remark: e.target.value })} /></div>
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpenEdit(null)}>Cancel</button><button type="submit" className="btn btn-navy">Save</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== SERVICE TYPES & PM LEVEL MASTER =====================
export function PmLevelMastersPage() {
  const emptyLvl = { service_type: 'preventive', pm_code: '', pm_name: '', every_nth_service: '', every_km: '', inherited_from_id: '', badge_color: '#0d6efd', checklist_ids: [], labour_codes: [] };
  const [rows, setRows] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyLvl);
  const [tab, setTab] = useState('checklist');
  const [groupFilter, setGroupFilter] = useState('');

  const load = () => api.get('/admin/pm-level-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/checklist-masters').then((r) => setChecklists(r.data.data || []));
    api.get('/admin/labour-task-masters?task_type=job_card').then((r) => setTasks(r.data.data || []));
  }, []);

  const groups = useMemo(() => [...new Set(checklists.map((c) => c.group).filter(Boolean))], [checklists]);

  const applyInherit = (sourceId) => {
    const src = rows.find((r) => String(r.id) === String(sourceId));
    if (!src) return setForm({ ...form, inherited_from_id: sourceId });
    setForm({
      ...form,
      inherited_from_id: sourceId,
      checklist_ids: [...new Set([...(form.checklist_ids || []), ...(src.checklist_ids || [])])],
      labour_codes: [...new Set([...(form.labour_codes || []), ...(src.labour_codes || [])])],
    });
  };

  const toggleArr = (key, val) => {
    const arr = form[key] || [];
    setForm({ ...form, [key]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] });
  };

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/pm-level-masters/${editing.id}`, form);
    else await api.post('/admin/pm-level-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'Service Type / PM Level saved.', 'success');
  };

  return (
    <Layout title="Service Types & PM Levels" category="PM Configuration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyLvl); setTab('checklist'); setOpen(true); }}>+ Add Service Type / PM Level</button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/pm-level-masters/export', 'service-types.xlsx')}
        columns={[
          { header: 'Code', accessor: 'pm_code', render: (r) => <span className="badge text-white" style={{ background: r.badge_color || '#0d6efd' }}>{r.pm_code}</span> },
          { header: 'Name', accessor: 'pm_name', render: (r) => <strong>{r.pm_name}</strong> },
          { header: 'Service Type', accessor: 'service_type', render: (r) => <span className="text-capitalize">{r.service_type}</span> },
          { header: 'Every Nth', accessor: 'every_nth_service', render: (r) => r.every_nth_service || '-' },
          { header: 'Every KM', accessor: 'every_km', render: (r) => r.every_km ? `${Number(r.every_km).toLocaleString()} km` : '-' },
          { header: 'Checklists / Tasks', render: (r) => <small>{(r.checklist_ids || []).length} checks · {(r.labour_codes || []).length} tasks</small> },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyLvl, ...r, every_nth_service: r.every_nth_service || '', every_km: r.every_km || '', inherited_from_id: r.inherited_from_id || '' }); setTab('checklist'); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/pm-level-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={open} size="xl" title={editing ? `Edit Service Type (${editing.pm_code})` : 'Create Service Type / PM Level'} onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="row g-3 mb-3">
            <div className="col-12">
              <label className="form-label small fw-semibold d-block">Service Type *</label>
              <div className="d-flex flex-wrap gap-3">
                {[['preventive', 'Preventive Maintenance'], ['breakdown', 'Breakdown'], ['tyre', 'Tyre'], ['accident', 'Accident'], ['qc', 'QC']].map(([k, lbl]) => (
                  <label key={k} className="form-check">
                    <input type="radio" className="form-check-input" disabled={!!editing} checked={form.service_type === k} onChange={() => setForm({ ...form, service_type: k })} />
                    <span className="form-check-label small fw-semibold">{lbl}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Code *</label><input className="form-control form-control-sm" value={form.pm_code} onChange={(e) => setForm({ ...form, pm_code: e.target.value })} placeholder="Auto if blank" disabled={!!editing} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Name *</label><input className="form-control form-control-sm" value={form.pm_name} onChange={(e) => setForm({ ...form, pm_name: e.target.value })} required /></div>
            <div className="col-md-2"><label className="form-label small fw-semibold">Every Nth</label><input type="number" className="form-control form-control-sm" value={form.every_nth_service} onChange={(e) => setForm({ ...form, every_nth_service: e.target.value })} /></div>
            <div className="col-md-2"><label className="form-label small fw-semibold">Every KM</label><input type="number" className="form-control form-control-sm" value={form.every_km} onChange={(e) => setForm({ ...form, every_km: e.target.value })} /></div>
            <div className="col-md-1"><label className="form-label small fw-semibold">Color</label><input type="color" className="form-control form-control-color form-control-sm w-100" value={form.badge_color || '#0d6efd'} onChange={(e) => setForm({ ...form, badge_color: e.target.value })} /></div>
            {form.service_type === 'preventive' && (
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Inherit Checklist &amp; Tasks From</label>
                <select className="form-select form-select-sm" value={form.inherited_from_id} onChange={(e) => applyInherit(e.target.value)}>
                  <option value="">Do not inherit</option>
                  {rows.filter((x) => x.id !== editing?.id && x.service_type === 'preventive').map((x) => (
                    <option key={x.id} value={x.id}>{x.pm_code} · {x.pm_name} ({x.every_km || 0} km)</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <ul className="nav nav-tabs mb-2">
            <li className="nav-item"><button type="button" className={`nav-link ${tab === 'checklist' ? 'active' : ''}`} onClick={() => setTab('checklist')}>Checklist ({(form.checklist_ids || []).length})</button></li>
            {form.service_type === 'preventive' && (
              <li className="nav-item"><button type="button" className={`nav-link ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}>Labour Tasks ({(form.labour_codes || []).length})</button></li>
            )}
          </ul>

          {tab === 'checklist' ? (
            <div className="border rounded p-2 mb-3">
              <div className="d-flex justify-content-between mb-2">
                <select className="form-select form-select-sm w-auto" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                  <option value="">All Groups</option>
                  {groups.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                {checklists.filter((c) => !groupFilter || c.group === groupFilter).map((c) => (
                  <label key={c.id} className="d-flex align-items-center gap-2 py-1 border-bottom m-0 small">
                    <input type="checkbox" className="form-check-input" checked={(form.checklist_ids || []).includes(c.id)} onChange={() => toggleArr('checklist_ids', c.id)} />
                    <span className="badge bg-light text-dark border">{c.group}</span>
                    <span>{c.check_point}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="border rounded p-2 mb-3" style={{ maxHeight: 220, overflowY: 'auto' }}>
              {tasks.map((t) => (
                <label key={t.id} className="d-flex align-items-center gap-2 py-1 border-bottom m-0 small">
                  <input type="checkbox" className="form-check-input" checked={(form.labour_codes || []).includes(t.labour_code)} onChange={() => toggleArr('labour_codes', t.labour_code)} />
                  <strong>{t.labour_code}</strong>
                  <span>{t.task}</span>
                  <span className="text-muted ms-auto">{t.standard_hours} hrs</span>
                </label>
              ))}
            </div>
          )}

          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== PM PARTS KIT MASTER (MULTI-ITEM) =====================
export function PmPartsKitMastersPage() {
  const [rows, setRows] = useState([]);
  const [models, setModels] = useState([]);
  const [levels, setLevels] = useState([]);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ model: '', service_level: '', items: [{ item_name: '', uom: 'Nos', qty: 1 }] });

  const load = () => api.get('/admin/pm-parts-kit-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/model-masters').then((r) => setModels(r.data.data || []));
    api.get('/admin/pm-level-masters').then((r) => setLevels(r.data.data || []));
    api.get('/admin/item-masters').then((r) => setItems(r.data.data || []));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    await api.post('/admin/pm-parts-kit-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'PM Parts Kit saved.', 'success');
  };

  return (
    <Layout title="PM Parts Kit Masters" category="PM Configuration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setForm({ model: '', service_level: '', items: [{ item_name: '', uom: 'Nos', qty: 1 }] }); setOpen(true); }}>+ Add PM Parts Kit</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'PM Plan Code', accessor: 'pm_plan', render: (r) => <strong>{r.pm_plan}</strong> },
          { header: 'Model', accessor: 'model' },
          { header: 'Service Level', accessor: 'service_level', render: (r) => <span className="sm-badge sm-badge-info">{r.service_level}</span> },
          { header: 'Item Name', accessor: 'item_name' },
          { header: 'Qty', accessor: 'qty' },
          { header: 'UOM', accessor: 'uom' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/pm-parts-kit-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
                <button type="button" className="btn btn-xs btn-outline-danger" onClick={async () => { await api.delete(`/admin/pm-parts-kit-masters/${r.id}`); load(); }}>Delete</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title="Create PM Parts Kit (Multi-Item)" onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Model *</label>
              <select className="form-select form-select-sm" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} required>
                <option value="">-- Select Model --</option>
                {models.map((m) => <option key={m.id} value={m.model_name}>{m.model_name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Service Level *</label>
              <select className="form-select form-select-sm" value={form.service_level} onChange={(e) => setForm({ ...form, service_level: e.target.value })} required>
                <option value="">-- Select Service Level --</option>
                {levels.map((l) => <option key={l.id} value={l.pm_code}>{l.pm_code} — {l.pm_name}</option>)}
              </select>
            </div>
          </div>
          <div className="table-responsive border rounded mb-2">
            <table className="table table-sm mb-0 align-middle">
              <thead className="table-light"><tr><th>Item Name *</th><th>UOM</th><th>Qty *</th><th /></tr></thead>
              <tbody>
                {form.items.map((line, idx) => (
                  <tr key={idx}>
                    <td>
                      <select className="form-select form-select-sm" value={line.item_name} onChange={(e) => {
                        const it = items.find((x) => x.item_name === e.target.value);
                        const n = [...form.items]; n[idx].item_name = e.target.value; if (it?.uom) n[idx].uom = it.uom; setForm({ ...form, items: n });
                      }} required>
                        <option value="">-- Select Item --</option>
                        {items.map((it) => <option key={it.id} value={it.item_name}>{it.item_name} ({it.oem_part_no || it.item_id})</option>)}
                      </select>
                    </td>
                    <td style={{ width: 100 }}><input className="form-control form-control-sm" value={line.uom} onChange={(e) => { const n = [...form.items]; n[idx].uom = e.target.value; setForm({ ...form, items: n }); }} /></td>
                    <td style={{ width: 100 }}><input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={line.qty} onChange={(e) => { const n = [...form.items]; n[idx].qty = e.target.value; setForm({ ...form, items: n }); }} required /></td>
                    <td>{form.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>×</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, { item_name: '', uom: 'Nos', qty: 1 }] })}>+ Add Item Row</button>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Kit</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== PREVENTIVE MAINTENANCE PLANS =====================
export function PreventiveMaintenancePlansPage() {
  const parseArr = (v) => { try { return Array.isArray(v) ? v : JSON.parse(v || '[]'); } catch { return v ? [String(v)] : []; } };
  const [rows, setRows] = useState([]);
  const [models, setModels] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ applicable_models: [], interval_km: 15000, interval_days: 90, pm_b_every_nth_service: 3, pm_c_every_nth_service: 6, pm_a_scope: [], pm_b_scope: [], pm_c_scope: [] });

  const load = () => api.get('/admin/preventive-maintenance-plans').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/model-masters').then((r) => setModels(r.data.data || []));
    api.get('/admin/pm-scope-masters').then((r) => setScopes(r.data.data || []));
  }, []);

  const toggleArr = (key, val) => {
    const arr = form[key] || [];
    setForm({ ...form, [key]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] });
  };

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/preventive-maintenance-plans/${editing.id}`, form);
    else await api.post('/admin/preventive-maintenance-plans', form);
    setOpen(false); load(); Swal.fire('Saved', 'Preventive Maintenance Plan saved.', 'success');
  };

  return (
    <Layout title="Preventive Maintenance Plans" category="PM Configuration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm({ applicable_models: [], interval_km: 15000, interval_days: 90, pm_b_every_nth_service: 3, pm_c_every_nth_service: 6, pm_a_scope: [], pm_b_scope: [], pm_c_scope: [] }); setOpen(true); }}>+ Add PM Plan</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Applicable Models', accessor: 'applicable_models', render: (r) => parseArr(r.applicable_models).join(', ') || '-' },
          { header: 'Interval (KM)', accessor: 'interval_km' },
          { header: 'Interval (Days)', accessor: 'interval_days' },
          { header: 'PM-B Every Nth', accessor: 'pm_b_every_nth_service' },
          { header: 'PM-C Every Nth', accessor: 'pm_c_every_nth_service' },
          { header: 'Scopes Configured', render: (r) => <small>{(r.scopes || []).map((s) => `${s.pm_type}(${parseArr(s.scope_ids).length})`).join(' · ')}</small> },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => {
                  const getS = (t) => parseArr((r.scopes || []).find((x) => x.pm_type === t)?.scope_ids);
                  setEditing(r);
                  setForm({ applicable_models: parseArr(r.applicable_models), interval_km: r.interval_km, interval_days: r.interval_days, pm_b_every_nth_service: r.pm_b_every_nth_service, pm_c_every_nth_service: r.pm_c_every_nth_service, pm_a_scope: getS('PM-A'), pm_b_scope: getS('PM-B'), pm_c_scope: getS('PM-C') });
                  setOpen(true);
                }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-danger" onClick={async () => { await api.delete(`/admin/preventive-maintenance-plans/${r.id}`); load(); }}>Delete</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="xl" title={editing ? 'Edit PM Plan' : 'Create Preventive Maintenance Plan'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-12">
            <label className="form-label small fw-semibold">Applicable Models *</label>
            <div className="d-flex flex-wrap gap-2 p-2 border rounded bg-light" style={{ maxHeight: 120, overflowY: 'auto' }}>
              {models.map((m) => (
                <label key={m.id} className="form-check form-check-inline m-0">
                  <input type="checkbox" className="form-check-input" checked={form.applicable_models.includes(m.model_name)} onChange={() => toggleArr('applicable_models', m.model_name)} />
                  <span className="form-check-label small">{m.model_name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Interval (KM) *</label><input type="number" className="form-control form-control-sm" value={form.interval_km} onChange={(e) => setForm({ ...form, interval_km: e.target.value })} required /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Interval (Days) *</label><input type="number" className="form-control form-control-sm" value={form.interval_days} onChange={(e) => setForm({ ...form, interval_days: e.target.value })} required /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">PM-B Every Nth *</label><input type="number" className="form-control form-control-sm" value={form.pm_b_every_nth_service} onChange={(e) => setForm({ ...form, pm_b_every_nth_service: e.target.value })} required /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">PM-C Every Nth *</label><input type="number" className="form-control form-control-sm" value={form.pm_c_every_nth_service} onChange={(e) => setForm({ ...form, pm_c_every_nth_service: e.target.value })} required /></div>
          {[['pm_a_scope', 'PM-A Scope'], ['pm_b_scope', 'PM-B Scope'], ['pm_c_scope', 'PM-C Scope']].map(([field, lbl]) => (
            <div className="col-md-4" key={field}>
              <label className="form-label small fw-semibold">{lbl}</label>
              <div className="p-2 border rounded bg-light" style={{ maxHeight: 150, overflowY: 'auto' }}>
                {scopes.map((sc) => (
                  <label key={sc.id} className="d-flex align-items-center gap-2 small m-0 py-1">
                    <input type="checkbox" className="form-check-input" checked={(form[field] || []).includes(sc.id)} onChange={() => toggleArr(field, sc.id)} />
                    <span>{sc.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Plan</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== VENDOR MASTER (STATE->CITY CASCADE + VIEW) =====================
export function VendorMastersPage() {
  const emptyVendor = { vendor_name: '', mobile_no: '', supplies: '', state: '', city: '', gstin: '', credit_days: 30, lead_time_days: 7, remark: '' };
  const [rows, setRows] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyVendor);

  const load = () => api.get('/admin/vendor-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/procurement/lookups').then((r) => setStates(r.data.states || []));
  }, []);

  const loadCities = (st) => api.get(`/admin/vehicles/geo/cities${st ? `?state=${encodeURIComponent(st)}` : ''}`).then((r) => setCities(r.data.data || []));

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/vendor-masters/${editing.id}`, form);
    else await api.post('/admin/vendor-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'Vendor saved.', 'success');
  };

  return (
    <Layout title="Vendor Masters" category="Procurement & Inventory">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyVendor); setCities([]); setOpen(true); }}>+ Add Vendor</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Vendor ID', accessor: 'vendor_id', render: (r) => <strong>{r.vendor_id}</strong> },
          { header: 'Vendor Name', accessor: 'vendor_name' },
          { header: 'Mobile', accessor: 'mobile_no' },
          { header: 'Supplies', accessor: 'supplies' },
          { header: 'State / City', render: (r) => `${r.city || '-'}, ${r.state || '-'}` },
          { header: 'GSTIN', accessor: 'gstin' },
          { header: 'Credit Days', accessor: 'credit_days' },
          { header: 'Lead Days', accessor: 'lead_time_days' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyVendor, ...r }); if (r.state) loadCities(r.state); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/vendor-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title={editing ? `Edit Vendor (${editing.vendor_id})` : 'Add Vendor'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-md-6"><label className="form-label small fw-semibold">Vendor Name *</label><input className="form-control form-control-sm" value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} required /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Mobile No</label><input className="form-control form-control-sm" value={form.mobile_no} onChange={(e) => setForm({ ...form, mobile_no: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Supplies</label><input className="form-control form-control-sm" placeholder="Spares / Consumables / Lubricants" value={form.supplies} onChange={(e) => setForm({ ...form, supplies: e.target.value })} /></div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">State</label>
            <select className="form-select form-select-sm" value={form.state} onChange={(e) => { setForm({ ...form, state: e.target.value, city: '' }); loadCities(e.target.value); }}>
              <option value="">Select State</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">City</label>
            <select className="form-select form-select-sm" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
              <option value="">{form.city || 'Select City'}</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-md-4"><label className="form-label small fw-semibold">GSTIN</label><input className="form-control form-control-sm" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Credit Days</label><input type="number" className="form-control form-control-sm" value={form.credit_days} onChange={(e) => setForm({ ...form, credit_days: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Lead Time Days</label><input type="number" className="form-control form-control-sm" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: e.target.value })} /></div>
          <div className="col-12"><label className="form-label small fw-semibold">Remark</label><textarea className="form-control form-control-sm" rows={2} value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Vendor</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== ITEM MASTER (FULL LOOKUPS + AUTO SALE PRICE) =====================
export function ItemMastersPage() {
  const emptyItem = { item_name: '', item_type: 'Spare Part', category: '', oem_part_no: '', cross_ref_alternate: '', brand: '', applicable_models: '', uom: 'Nos', hsn_code: '', gst_percentage: 18, std_purchase_rate: 0, margin_pct: 20, sale_price: 0, replacement: 'No', bin: '', reorder_level: 0, max_stock: 0, remark: '' };
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ itemTypes: [], categories: [], brands: [], uoms: [], hsnCodes: [], models: [] });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyItem);
  const [lookupModal, setLookupModal] = useState(null);
  const [lookupVal, setLookupVal] = useState({ value: '', gst_percentage: 18 });

  const { id: routeItemId } = useParams();
  const load = () => api.get('/admin/item-masters').then((r) => setRows(r.data.data || []));
  const loadLookups = () => api.get('/admin/item-masters/lookups').then((r) => setLookups(r.data || {}));
  useEffect(() => { load(); loadLookups(); }, []);
  useEffect(() => {
    if (routeItemId) {
      api.get(`/admin/item-masters/${routeItemId}`).then((r) => {
        setEditing(r.data);
        setForm({ ...emptyItem, ...Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, v ?? ''])) });
        setOpen(true);
      }).catch(() => {});
    }
  }, [routeItemId]);

  const recalcSale = (rate, margin) => (Number(rate || 0) * (1 + Number(margin || 0) / 100)).toFixed(2);

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/item-masters/${editing.id}`, form);
    else await api.post('/admin/item-masters', form);
    setOpen(false); load(); Swal.fire('Saved', 'Item saved.', 'success');
  };

  const addLookup = async (e) => {
    e.preventDefault();
    const res = await api.post('/admin/item-masters/lookups', { type: lookupModal, value: lookupVal.value, gst_percentage: lookupVal.gst_percentage });
    setLookups(res.data || {});
    setLookupModal(null);
    setLookupVal({ value: '', gst_percentage: 18 });
  };

  return (
    <Layout title="Item Masters" category="Procurement & Inventory">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm(emptyItem); setOpen(true); }}>+ Add Item</button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/item-masters/export', 'item-masters.xlsx')}
        columns={[
          { header: 'Code', accessor: 'item_id', render: (r) => <strong>{r.item_id}</strong> },
          { header: 'Item Name', accessor: 'item_name' },
          { header: 'Type', accessor: 'item_type' },
          { header: 'Category', accessor: 'category' },
          { header: 'OEM Part No', accessor: 'oem_part_no' },
          { header: 'Brand / UOM', render: (r) => `${r.brand || '-'} · ${r.uom || '-'}` },
          { header: 'Purchase', accessor: 'std_purchase_rate', render: (r) => `₹${r.std_purchase_rate}` },
          { header: 'Sale Price', accessor: 'sale_price', render: (r) => `₹${r.sale_price}` },
          { header: 'GST %', accessor: 'gst_percentage' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ ...emptyItem, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ''])) }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post(`/admin/item-masters/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="xl" title={editing ? `Edit Item (${editing.item_id})` : 'Add New Item Master'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-2">
          <div className="col-md-4"><label className="form-label small fw-semibold">Item Name *</label><input className="form-control form-control-sm" value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} required /></div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold d-flex justify-content-between"><span>Item Type</span><button type="button" className="btn btn-link btn-sm p-0" onClick={() => setLookupModal('item_type')}>+ Add</button></label>
            <select className="form-select form-select-sm" value={form.item_type} onChange={(e) => setForm({ ...form, item_type: e.target.value })}>
              <option value="">Select</option>
              {(lookups.itemTypes || []).map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold d-flex justify-content-between"><span>Category</span><button type="button" className="btn btn-link btn-sm p-0" onClick={() => setLookupModal('category')}>+ Add</button></label>
            <select className="form-select form-select-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Select</option>
              {(lookups.categories || []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3"><label className="form-label small fw-semibold">OEM Part No</label><input className="form-control form-control-sm" value={form.oem_part_no} onChange={(e) => setForm({ ...form, oem_part_no: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Cross Ref / Alternate</label><input className="form-control form-control-sm" value={form.cross_ref_alternate} onChange={(e) => setForm({ ...form, cross_ref_alternate: e.target.value })} /></div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold d-flex justify-content-between"><span>Brand</span><button type="button" className="btn btn-link btn-sm p-0" onClick={() => setLookupModal('brand')}>+ Add</button></label>
            <select className="form-select form-select-sm" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })}><option value="">Select</option>{(lookups.brands || []).map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}</select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold d-flex justify-content-between"><span>UOM</span><button type="button" className="btn btn-link btn-sm p-0" onClick={() => setLookupModal('uom')}>+ Add</button></label>
            <select className="form-select form-select-sm" value={form.uom} onChange={(e) => setForm({ ...form, uom: e.target.value })}>{(lookups.uoms || []).map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}</select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold d-flex justify-content-between"><span>HSN Code</span><button type="button" className="btn btn-link btn-sm p-0" onClick={() => setLookupModal('hsn')}>+ Add</button></label>
            <select className="form-select form-select-sm" value={form.hsn_code} onChange={(e) => {
              const h = (lookups.hsnCodes || []).find((x) => x.hsn_code === e.target.value);
              setForm({ ...form, hsn_code: e.target.value, gst_percentage: h ? h.gst_percentage : form.gst_percentage });
            }}>
              <option value="">Select HSN</option>
              {(lookups.hsnCodes || []).map((h) => <option key={h.id} value={h.hsn_code}>{h.hsn_code} ({h.gst_percentage}%)</option>)}
            </select>
          </div>
          <div className="col-md-2"><label className="form-label small fw-semibold">GST %</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.gst_percentage} onChange={(e) => setForm({ ...form, gst_percentage: e.target.value })} /></div>
          <div className="col-md-2"><label className="form-label small fw-semibold">Purchase Rate</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.std_purchase_rate} onChange={(e) => setForm({ ...form, std_purchase_rate: e.target.value, sale_price: recalcSale(e.target.value, form.margin_pct) })} /></div>
          <div className="col-md-2"><label className="form-label small fw-semibold">Margin %</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.margin_pct} onChange={(e) => setForm({ ...form, margin_pct: e.target.value, sale_price: recalcSale(form.std_purchase_rate, e.target.value) })} /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Sale Price</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Replacement Part?</label><select className="form-select form-select-sm" value={form.replacement} onChange={(e) => setForm({ ...form, replacement: e.target.value })}><option value="No">No</option><option value="Yes">Yes (Requires Old Return)</option></select></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Bin Location</label><input className="form-control form-control-sm" value={form.bin} onChange={(e) => setForm({ ...form, bin: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Reorder Level</label><input type="number" className="form-control form-control-sm" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} /></div>
          <div className="col-md-3"><label className="form-label small fw-semibold">Max Stock</label><input type="number" className="form-control form-control-sm" value={form.max_stock} onChange={(e) => setForm({ ...form, max_stock: e.target.value })} /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Applicable Models</label><input className="form-control form-control-sm" placeholder="Comma separated model names" value={form.applicable_models} onChange={(e) => setForm({ ...form, applicable_models: e.target.value })} /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Remark</label><input className="form-control form-control-sm" value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          <div className="col-12 d-flex justify-content-end gap-2 mt-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Item</button></div>
        </form>
      </Modal>
      <Modal open={!!lookupModal} title={`Add Quick Lookup (${lookupModal})`} onClose={() => setLookupModal(null)}>
        <form onSubmit={addLookup}>
          <div className="mb-3"><label className="form-label small fw-semibold">Value *</label><input className="form-control" value={lookupVal.value} onChange={(e) => setLookupVal({ ...lookupVal, value: e.target.value })} required /></div>
          {lookupModal === 'hsn' && <div className="mb-3"><label className="form-label small fw-semibold">GST %</label><input type="number" step="0.01" className="form-control" value={lookupVal.gst_percentage} onChange={(e) => setLookupVal({ ...lookupVal, gst_percentage: e.target.value })} /></div>}
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setLookupModal(null)}>Cancel</button><button type="submit" className="btn btn-navy">Add</button></div>
        </form>
      </Modal>
    </Layout>
  );
}

// ===================== COST MASTER (FILTERABLE BY TASK TYPE + CHECKLIST) =====================
export function CostMasterPage() {
  const [data, setData] = useState({ labourCosts: [], checklistCosts: [] });
  const [tab, setTab] = useState('labour');
  const [taskType, setTaskType] = useState('ALL');
  const load = () => api.get('/admin/cost-masters').then((r) => setData(r.data));
  useEffect(() => { load(); }, []);

  const filteredLabour = useMemo(() => (data.labourCosts || []).filter((r) => taskType === 'ALL' || r.task_type === taskType), [data.labourCosts, taskType]);

  return (
    <Layout title="Cost Master" category="Workshop Masters">
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <div className="d-flex gap-2">
          <button type="button" className={`btn btn-sm ${tab === 'labour' ? 'btn-navy' : 'btn-navy-outline'}`} onClick={() => setTab('labour')}>Labour Task Costs</button>
          <button type="button" className={`btn btn-sm ${tab === 'checklist' ? 'btn-navy' : 'btn-navy-outline'}`} onClick={() => setTab('checklist')}>Checklist Costs</button>
        </div>
        {tab === 'labour' && (
          <select className="form-select form-select-sm w-auto" value={taskType} onChange={(e) => setTaskType(e.target.value)}>
            <option value="ALL">All Task Types</option>
            <option value="job_card">Job Card Tasks</option>
            <option value="machine_maintenance">Machine Maintenance Tasks</option>
          </select>
        )}
      </div>
      {tab === 'labour' ? (
        <DataTable data={filteredLabour} columns={[
          { header: 'Code', accessor: 'labour_code' },
          { header: 'Type', accessor: 'task_type' },
          { header: 'Task', accessor: 'task' },
          { header: 'Std Hours', accessor: 'standard_hours' },
          { header: 'Cost (INR)', render: (r) => <input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 120 }} defaultValue={r.cost} onBlur={async (e) => { await api.put(`/admin/cost-masters/${r.labour_task_master_id}`, { cost: e.target.value }); load(); }} /> },
        ]} />
      ) : (
        <DataTable data={data.checklistCosts || []} columns={[
          { header: 'Checklist Code', accessor: 'checklist_code' },
          { header: 'Group', accessor: 'group' },
          { header: 'Check Point', accessor: 'check_point' },
          { header: 'Cost (INR)', render: (r) => <input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 120 }} defaultValue={r.cost} onBlur={async (e) => { await api.put(`/admin/cost-masters/checklist/${r.checklist_master_id}`, { cost: e.target.value }); load(); }} /> },
        ]} />
      )}
    </Layout>
  );
}

// ===================== MECHANIC PM WORK MASTER (MONTH FILTER + DAYS + TXNS MODAL) =====================
export function MechanicPmWorkMasterPage() {
  const [rows, setRows] = useState([]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [txns, setTxns] = useState(null);

  const load = (m = month) => api.get(`/admin/mechanic-pm-work-masters?month=${m}`).then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Mechanic PM Work Master" category="PM Configuration">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Mechanics</div><div className="kpi-value">{rows.length}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">PM-A Days</div><div className="kpi-value text-primary">{rows.reduce((s, r) => s + Number(r.pma_days || 0), 0)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">PM-B Days</div><div className="kpi-value text-info">{rows.reduce((s, r) => s + Number(r.pmb_days || 0), 0)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">PM-C Days</div><div className="kpi-value text-warning">{rows.reduce((s, r) => s + Number(r.pmc_days || 0), 0)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total JC Tasks</div><div className="kpi-value text-success">{rows.reduce((s, r) => s + Number(r.total_jc_tasks || 0), 0)}</div></div>
      </div>

      <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
        <label className="small text-muted mb-0">Month:</label>
        <input type="month" className="form-control form-control-sm" style={{ width: 165 }} value={month} onChange={(e) => setMonth(e.target.value)} />
        <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>View Month</button>
      </div>

      <DataTable
        data={rows}
        columns={[
          { header: 'Mechanic ID', accessor: 'mechanic_id' },
          { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Designation', accessor: 'designation' },
          { header: 'PM-A Days', accessor: 'pma_days' },
          { header: 'PM-B Days', accessor: 'pmb_days' },
          { header: 'PM-C Days', accessor: 'pmc_days' },
          { header: 'JC Tasks', accessor: 'total_jc_tasks' },
          { header: 'MWO Tasks', accessor: 'total_mwo_tasks' },
          {
            header: 'Transactions',
            render: (r) => (
              <button type="button" className="btn btn-xs btn-navy-outline" onClick={async () => {
                const res = await api.get(`/admin/mechanic-pm-work-masters/${r.id}/transactions?month=${month}`);
                setTxns({ mechanic: r, ...res.data });
              }}>View Work</button>
            ),
          },
        ]}
      />

      <Modal open={!!txns} size="xl" title={`Mechanic Work — ${txns?.mechanic?.name || ''} (${month})`} onClose={() => setTxns(null)}>
        {txns && (
          <div className="row g-3">
            <div className="col-md-6">
              <h6 className="fw-bold">Job Card Tasks ({txns.jcTasks.length})</h6>
              <div className="table-responsive" style={{ maxHeight: 280 }}>
                <table className="table table-sm table-bordered">
                  <thead className="table-light"><tr><th>Job Card</th><th>Truck</th><th>Level</th><th>Task</th><th>Status</th></tr></thead>
                  <tbody>
                    {txns.jcTasks.map((t) => <tr key={t.id}><td>{t.job_card_no}</td><td>{t.truck_no}</td><td>{t.level}</td><td>{t.task}</td><td>{t.status}</td></tr>)}
                    {!txns.jcTasks.length && <tr><td colSpan={5} className="text-muted text-center">No JC tasks in {month}.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="col-md-6">
              <h6 className="fw-bold">Machine Work Order Tasks ({txns.mwoTasks.length})</h6>
              <div className="table-responsive" style={{ maxHeight: 280 }}>
                <table className="table table-sm table-bordered">
                  <thead className="table-light"><tr><th>MWO No</th><th>Asset</th><th>Task</th><th>Status</th></tr></thead>
                  <tbody>
                    {txns.mwoTasks.map((t) => <tr key={t.id}><td>{t.mwo_no}</td><td>{t.asset_code}</td><td>{t.task}</td><td>{t.status}</td></tr>)}
                    {!txns.mwoTasks.length && <tr><td colSpan={4} className="text-muted text-center">No MWO tasks in {month}.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export function MachineMaintenanceRecordsPage() {
  const [rows, setRows] = useState([]);
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    api.get('/admin/machine-maintenance-records').then((r) => setRows(r.data.data || []));
  }, []);
  return (
    <Layout title="Machine Maintenance Records" category="Workshop Masters">
      <DataTable
        data={rows}
        columns={[
          { header: 'Asset Code', accessor: 'asset_code', render: (r) => <strong>{r.asset_code}</strong> },
          { header: 'Machine / Tool', accessor: 'machine_tool' },
          { header: 'Transaction Type', accessor: 'transaction_type', render: (r) => <span className="badge bg-info text-dark">{r.transaction_type}</span> },
          { header: 'Provider', accessor: 'provider_type' },
          { header: 'Condition', accessor: 'condition' },
          { header: 'Maint Status', accessor: 'maintenance_status' },
          { header: 'Serviced By', accessor: 'serviced_by' },
          { header: 'Last Maint', accessor: 'last_maintenance' },
          { header: 'Next Due', accessor: 'next_due' },
          { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => setDetail(r)}>View</button> },
        ]}
      />
      <Modal open={!!detail} title={`Maintenance Record — ${detail?.asset_code || ''}`} onClose={() => setDetail(null)}>
        {detail && (
          <div className="row g-2 small">
            {Object.entries(detail).map(([k, v]) => v != null && String(v) !== '' && (
              <div className="col-6" key={k}><span className="text-muted">{k}:</span> <strong>{String(v)}</strong></div>
            ))}
          </div>
        )}
      </Modal>
    </Layout>
  );
}

const MASTER_COMPONENTS = {
  vehicles: VehiclesPage,
  'non-connected-vehicles': NonConnectedVehiclesPage,
  'machine-maintenance-records': MachineMaintenanceRecordsPage,
  'make-masters': MakeMastersPage,
  'model-masters': ModelMastersPage,
  'mechanic-masters': MechanicMastersPage,
  'mechanic-skill-masters': MechanicSkillMastersPage,
  categories: CategoriesPage,
  'store-locations': StoreLocationsPage,
  'labour-task-masters': LabourTaskMastersPage,
  'checklist-masters': ChecklistMastersPage,
  'pm-level-masters': PmLevelMastersPage,
  'pm-parts-kit-masters': PmPartsKitMastersPage,
  'preventive-maintenance-plans': PreventiveMaintenancePlansPage,
  'vendor-masters': VendorMastersPage,
  'item-masters': ItemMastersPage,
};

export function MasterCrudPage({ masterKey }) {
  const Component = MASTER_COMPONENTS[masterKey];
  if (!Component) return <Layout title="Master" category="Masters"><div className="alert alert-warning">Unknown master: {masterKey}</div></Layout>;
  return <Component />;
}
