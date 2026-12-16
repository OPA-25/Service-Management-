import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export function UsersPage() {
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', user_type: 'internal_user', roles: [] });

  const load = () => {
    api.get('/admin/users').then((r) => setRows(r.data.data || []));
    api.get('/admin/roles').then((r) => setRoles(r.data.data || []));
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/users/${editing.id}`, form);
    else await api.post('/admin/users', form);
    setOpen(false);
    setEditing(null);
    load();
    Swal.fire('Saved', 'User saved successfully.', 'success');
  };

  return (
    <Layout title="Users" category="Administration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => { setEditing(null); setForm({ name: '', email: '', password: '', user_type: 'internal_user', roles: [] }); setOpen(true); }}>
          <i className="bi bi-plus-lg me-1" /> Add User
        </button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Email', accessor: 'email' },
          { header: 'Type', accessor: 'user_type' },
          { header: 'Roles', render: (r) => (r.roles || []).map((rn) => <span key={rn} className="badge bg-light text-primary border me-1">{rn}</span>) },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => { setEditing(r); setForm({ name: r.name, email: r.email, password: '', user_type: r.user_type || 'internal_user', roles: r.roles || [] }); setOpen(true); }}>Edit</button>
                <button type="button" className={`btn btn-xs py-0 ${r.status === 'active' ? 'btn-outline-danger' : 'btn-outline-success'}`} onClick={async () => { await api.post(`/admin/users/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`); load(); }}>
                  {r.status === 'active' ? 'Inactivate' : 'Activate'}
                </button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title={editing ? 'Edit User' : 'Add User'} onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label small fw-semibold">Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Email *</label><input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Password {editing ? '(optional)' : '*'}</label><input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} /></div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Role *</label>
              <select className="form-select" value={form.roles[0] || ''} onChange={(e) => setForm({ ...form, roles: e.target.value ? [e.target.value] : [] })} required>
                <option value="">-- Select Role --</option>
                {roles.filter((r) => r.status === 'active').map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function RolesPage() {
  const [rows, setRows] = useState([]);
  const [grouped, setGrouped] = useState({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', permissions: [] });

  const load = () => {
    api.get('/admin/roles').then((r) => setRows(r.data.data || []));
    api.get('/admin/permissions').then((r) => setGrouped(r.data.grouped || {}));
  };
  useEffect(() => { load(); }, []);

  const togglePerm = (pName) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(pName) ? f.permissions.filter((x) => x !== pName) : [...f.permissions, pName],
    }));
  };

  return (
    <Layout title="Roles & Permissions" category="Administration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => { setEditing(null); setForm({ name: '', permissions: [] }); setOpen(true); }}>
          <i className="bi bi-plus-lg me-1" /> Create Role
        </button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Role Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Permissions Count', accessor: 'permissions_count' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => { setEditing(r); setForm({ name: r.name, permissions: r.permissions || [] }); setOpen(true); }}>
                Edit Permissions
              </button>
            ),
          },
        ]}
      />
      <Modal open={open} size="xl" title={editing ? `Edit Role: ${editing.name}` : 'Create Role'} onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (editing) await api.put(`/admin/roles/${editing.id}`, form);
          else await api.post('/admin/roles', form);
          setOpen(false);
          load();
          Swal.fire('Saved', 'Role permissions updated.', 'success');
        }}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Role Name *</label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="row g-2">
            {Object.entries(grouped).map(([grp, perms]) => (
              <div key={grp} className="col-md-4">
                <div className="border rounded p-2 h-100 bg-light">
                  <div className="fw-bold small mb-2 text-primary">{grp}</div>
                  {perms.map((p) => (
                    <div key={p.id} className="form-check form-check-inline">
                      <input className="form-check-input" type="checkbox" id={`p-${p.id}`} checked={form.permissions.includes(p.name)} onChange={() => togglePerm(p.name)} />
                      <label className="form-check-label small" htmlFor={`p-${p.id}`}>{p.name.split('-')[1] || p.name}</label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Role</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function CompanySettingsPage() {
  const { refreshBranding } = useAuth();
  const [form, setForm] = useState({});
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [logoFile, setLogoFile] = useState(null);

  useEffect(() => {
    api.get('/admin/company-settings').then((r) => {
      const d = r.data.data || {};
      setForm(d);
      setStates(r.data.states || []);
      if (d.state) api.get(`/admin/cities?state=${encodeURIComponent(d.state)}`).then((cr) => setCities(cr.data || []));
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v !== null && v !== undefined) fd.append(k, v); });
    if (logoFile) fd.append('logo', logoFile);
    try {
      await api.post('/admin/company-settings', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshBranding();
      Swal.fire('Saved', 'Company settings updated successfully.', 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to save settings', 'error');
    }
  };

  return (
    <Layout title="Company Settings" category="Settings">
      <div className="sm-card p-4">
        <form onSubmit={handleSave}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label small fw-semibold">Company Name *</label><input className="form-control" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Email</label><input className="form-control" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Phone Number</label><input className="form-control" value={form.phone_number || ''} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Mobile Number</label><input className="form-control" value={form.mobile_number || ''} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">GSTIN</label><input className="form-control" value={form.gst_no || ''} onChange={(e) => setForm({ ...form, gst_no: e.target.value })} /></div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">State</label>
              <select className="form-select" value={form.state || ''} onChange={(e) => {
                setForm({ ...form, state: e.target.value, city: '' });
                api.get(`/admin/cities?state=${encodeURIComponent(e.target.value)}`).then((cr) => setCities(cr.data || []));
              }}>
                <option value="">-- Select State --</option>
                {states.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">City</label>
              <select className="form-select" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                <option value="">-- Select City --</option>
                {cities.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
              </select>
            </div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Pincode</label><input className="form-control" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Solo Mechanic Share %</label><input type="number" step="0.01" className="form-control" value={form.mechanic_share_pct ?? 45} onChange={(e) => setForm({ ...form, mechanic_share_pct: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Lead Mechanic Share %</label><input type="number" step="0.01" className="form-control" value={form.lead_share_pct ?? 30} onChange={(e) => setForm({ ...form, lead_share_pct: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Helper Mechanic Share %</label><input type="number" step="0.01" className="form-control" value={form.helper_share_pct ?? 15} onChange={(e) => setForm({ ...form, helper_share_pct: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Company Logo</label><input type="file" className="form-control" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Address</label><input className="form-control" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="col-12"><label className="form-label small fw-semibold">Terms &amp; Conditions</label><textarea className="form-control" rows={2} value={form.term_condition || ''} onChange={(e) => setForm({ ...form, term_condition: e.target.value })} /></div>
          </div>
          <div className="mt-4 d-flex justify-content-end">
            <button type="submit" className="btn btn-primary px-4">Save Company Settings</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}

export function AuditLogsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/audit-logs').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Audit Logs" category="Administration">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/audit-logs/export', 'audit-logs.xlsx')}
        columns={[
          { header: 'ID', accessor: 'id' },
          { header: 'Event', accessor: 'event', render: (r) => <span className="sm-badge sm-badge-info">{r.event}</span> },
          { header: 'Module', accessor: 'auditable_type', render: (r) => String(r.auditable_type || '').split('\\').pop() },
          { header: 'User', accessor: 'user_name' },
          { header: 'Summary', accessor: 'summary' },
          { header: 'Timestamp', accessor: 'created_at' },
        ]}
      />
    </Layout>
  );
}
