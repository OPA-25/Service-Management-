import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function UsersPage() {
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [stats, setStats] = useState({});
  const [open, setOpen] = useState(false);
  const [viewUser, setViewUser] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm_password: '', user_type: 'internal_user', roles: [] });

  const load = () => api.get('/admin/users').then((r) => { setRows(r.data.data || []); setStats(r.data.stats || {}); });
  useEffect(() => { load(); api.get('/admin/roles').then((r) => setRoles(r.data.data || [])); }, []);

  const toggleRole = (roleName) => {
    setForm((prev) => ({
      ...prev,
      roles: prev.roles.includes(roleName) ? prev.roles.filter((x) => x !== roleName) : [...prev.roles, roleName],
    }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (form.password && form.password !== form.confirm_password) {
      return Swal.fire('Mismatch', 'Password and Confirm Password do not match.', 'warning');
    }
    try {
      if (editing) await api.put(`/admin/users/${editing.id}`, form);
      else await api.post('/admin/users', form);
      setOpen(false);
      await load();
      Swal.fire('Saved', 'User saved successfully.', 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const toggleStatus = async (r) => {
    await api.post(`/admin/users/${r.id}/${r.status === 'active' ? 'inactivate' : 'activate'}`);
    load();
  };

  return (
    <Layout title="User Management" category="Administration">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Users</div><div className="kpi-value">{stats.total || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Active</div><div className="kpi-value text-success">{stats.active || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Inactive</div><div className="kpi-value text-danger">{stats.inactive || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Roles Defined</div><div className="kpi-value text-primary">{stats.rolesCount || 0}</div></div>
      </div>
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setForm({ name: '', email: '', password: '', confirm_password: '', user_type: 'internal_user', roles: [] }); setOpen(true); }}>
          + Create User
        </button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Name', accessor: 'name', render: (r) => <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none" onClick={() => setViewUser(r)}>{r.name}</button> },
          { header: 'Email', accessor: 'email' },
          { header: 'User Type', accessor: 'user_type', render: (r) => <span className="badge bg-light text-dark border">{r.user_type}</span> },
          { header: 'Roles', render: (r) => (r.roles || []).map((rn) => <span key={rn} className="sm-badge sm-badge-info me-1">{rn}</span>) },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-info" onClick={() => setViewUser(r)}>View</button>
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setForm({ name: r.name, email: r.email, password: '', confirm_password: '', user_type: r.user_type || 'internal_user', roles: r.roles || [] }); setOpen(true); }}>Edit</button>
                <button type="button" className="btn btn-xs btn-outline-secondary" onClick={() => toggleStatus(r)}>{r.status === 'active' ? 'Inactivate' : 'Activate'}</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="lg" title={editing ? `Edit User — ${editing.name}` : 'Create New User'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="row g-3">
          <div className="col-md-6"><label className="form-label small fw-semibold">Full Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div className="col-md-6"><label className="form-label small fw-semibold">Email *</label><input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">User Type</label><select className="form-select" value={form.user_type} onChange={(e) => setForm({ ...form, user_type: e.target.value })}><option value="internal_user">Internal User</option><option value="supervisor">Supervisor</option><option value="store_keeper">Store Keeper</option></select></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">{editing ? 'New Password (optional)' : 'Password * (min 8 chars)'}</label><input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Confirm Password</label><input type="password" className="form-control" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} required={!editing || !!form.password} /></div>
          <div className="col-12">
            <label className="form-label small fw-semibold">Assign Roles *</label>
            <div className="d-flex flex-wrap gap-3 p-2 border rounded bg-light">
              {roles.filter((r) => r.status === 'active').map((r) => (
                <label key={r.id} className="form-check m-0">
                  <input type="checkbox" className="form-check-input" checked={form.roles.includes(r.name)} onChange={() => toggleRole(r.name)} />
                  <span className="form-check-label small fw-semibold">{r.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-12 d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save User</button></div>
        </form>
      </Modal>
      <Modal open={!!viewUser} title={`User Details — ${viewUser?.name || ''}`} onClose={() => setViewUser(null)}>
        {viewUser && (
          <div className="small row g-2">
            <div className="col-6"><span className="text-muted">Name:</span><div className="fw-bold">{viewUser.name}</div></div>
            <div className="col-6"><span className="text-muted">Email:</span><div className="fw-bold">{viewUser.email}</div></div>
            <div className="col-6"><span className="text-muted">User Type:</span><div>{viewUser.user_type}</div></div>
            <div className="col-6"><span className="text-muted">Status:</span><div>{viewUser.status}</div></div>
            <div className="col-12"><span className="text-muted">Roles:</span><div>{(viewUser.roles || []).join(', ') || '-'}</div></div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export function RolesPage() {
  const [rows, setRows] = useState([]);
  const [groupedPerms, setGroupedPerms] = useState({});
  const [open, setOpen] = useState(false);
  const [viewRole, setViewRole] = useState(null);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [selectedPerms, setSelectedPerms] = useState([]);

  const load = () => api.get('/admin/roles').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/permissions').then((r) => setGroupedPerms(r.data.grouped || {})); }, []);

  const allPermNames = Object.values(groupedPerms).flat().map((p) => p.name);

  const togglePerm = (pName) => {
    setSelectedPerms((prev) => (prev.includes(pName) ? prev.filter((x) => x !== pName) : [...prev, pName]));
  };

  const toggleGroup = (list) => {
    const names = list.map((p) => p.name);
    const allIn = names.every((n) => selectedPerms.includes(n));
    setSelectedPerms((prev) => allIn ? prev.filter((x) => !names.includes(x)) : [...new Set([...prev, ...names])]);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/admin/roles/${editing.id}`, { name, permissions: selectedPerms });
      else await api.post('/admin/roles', { name, permissions: selectedPerms });
      setOpen(false);
      await load();
      Swal.fire('Saved', 'Role permissions updated.', 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  return (
    <Layout title="Role & Permission Management" category="Administration">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={() => { setEditing(null); setName(''); setSelectedPerms([]); setOpen(true); }}>+ Create Role</button>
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
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-info" onClick={() => setViewRole(r)}>View</button>
                <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => { setEditing(r); setName(r.name); setSelectedPerms(r.permissions || []); setOpen(true); }}>Edit Permissions</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} size="xl" title={editing ? `Edit Role: ${editing.name}` : 'Create New Role'} onClose={() => setOpen(false)}>
        <form onSubmit={save}>
          <div className="d-flex justify-content-between align-items-end gap-3 mb-3">
            <div className="flex-grow-1"><label className="form-label small fw-semibold">Role Name *</label><input className="form-control" value={name} onChange={(e) => setName(e.target.value)} required /></div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setSelectedPerms(allPermNames)}>Select All ({allPermNames.length})</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedPerms([])}>Clear All</button>
            </div>
          </div>
          <div style={{ maxHeight: 420, overflowY: 'auto' }} className="row g-3">
            {Object.entries(groupedPerms).map(([grp, list]) => {
              const allChecked = list.every((p) => selectedPerms.includes(p.name));
              return (
                <div key={grp} className="col-md-6">
                  <div className="border rounded p-2 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-1 pb-1 border-bottom">
                      <strong className="small text-primary">{grp}</strong>
                      <label className="form-check m-0 small">
                        <input type="checkbox" className="form-check-input" checked={allChecked} onChange={() => toggleGroup(list)} />
                        <span className="form-check-label">All</span>
                      </label>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      {list.map((p) => (
                        <label key={p.id} className="form-check form-check-inline m-0" style={{ fontSize: 12 }}>
                          <input type="checkbox" className="form-check-input" checked={selectedPerms.includes(p.name)} onChange={() => togglePerm(p.name)} />
                          <span className="form-check-label">{p.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Role</button></div>
        </form>
      </Modal>
      <Modal open={!!viewRole} size="lg" title={`Role Permissions — ${viewRole?.name || ''}`} onClose={() => setViewRole(null)}>
        {viewRole && (
          <div className="d-flex flex-wrap gap-1">
            {(viewRole.permissions || []).map((p) => <span key={p} className="badge bg-light text-dark border">{p}</span>)}
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export function AuditLogsPage() {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ event: '', module: '', search: '' });
  const [detail, setDetail] = useState(null);

  const load = (f = filters) => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.append(k, v); });
    api.get(`/admin/audit-logs?${p.toString()}`).then((r) => setRows(r.data.data || []));
  };
  useEffect(() => { load(); }, []);

  const parseJson = (v) => { try { return typeof v === 'string' ? JSON.stringify(JSON.parse(v), null, 2) : JSON.stringify(v, null, 2); } catch { return String(v || ''); } };

  return (
    <Layout title="Audit Logs" category="Administration">
      <div className="card p-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-end">
          <div><label className="form-label small mb-1">Event</label><select className="form-select form-select-sm" value={filters.event} onChange={(e) => setFilters({ ...filters, event: e.target.value })}><option value="">All Events</option>{['created', 'updated', 'deleted', 'activated', 'inactivated'].map((ev) => <option key={ev} value={ev}>{ev}</option>)}</select></div>
          <div><label className="form-label small mb-1">Module</label><input className="form-control form-control-sm" placeholder="e.g. JobCard, Vehicle" value={filters.module} onChange={(e) => setFilters({ ...filters, module: e.target.value })} /></div>
          <div><label className="form-label small mb-1">Search Summary / User</label><input className="form-control form-control-sm" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
          <button type="button" className="btn btn-sm btn-navy" onClick={() => load()}>Filter</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const f = { event: '', module: '', search: '' }; setFilters(f); load(f); }}>Reset</button>
        </div>
      </div>

      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/audit-logs/export', 'audit-logs.xlsx')}
        columns={[
          { header: 'ID', accessor: 'id' },
          { header: 'Event', accessor: 'event', render: (r) => <span className="sm-badge sm-badge-info">{r.event}</span> },
          { header: 'Module', accessor: 'auditable_type', render: (r) => String(r.auditable_type || '').split('\\').pop() },
          { header: 'Record ID', accessor: 'auditable_id' },
          { header: 'User', accessor: 'user_name' },
          { header: 'Summary', accessor: 'summary' },
          { header: 'Timestamp', accessor: 'created_at' },
          { header: 'Diff', render: (r) => <button type="button" className="btn btn-xs btn-navy-outline" onClick={() => setDetail(r)}>View Diff</button> },
        ]}
      />

      <Modal open={!!detail} size="xl" title={`Audit Log #${detail?.id || ''} (${detail?.event || ''})`} onClose={() => setDetail(null)}>
        {detail && (
          <div>
            <div className="alert alert-light border small mb-3">
              <strong>User:</strong> {detail.user_name} ({detail.user_role || '-'}) · <strong>IP:</strong> {detail.ip_address || '-'} · <strong>Time:</strong> {detail.created_at}<br />
              <strong>Summary:</strong> {detail.summary}
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <h6 className="small fw-bold text-danger">Old Values</h6>
                <pre className="p-2 bg-light border rounded small" style={{ maxHeight: 300, overflow: 'auto' }}>{parseJson(detail.old_values) || '—'}</pre>
              </div>
              <div className="col-md-6">
                <h6 className="small fw-bold text-success">New Values</h6>
                <pre className="p-2 bg-light border rounded small" style={{ maxHeight: 300, overflow: 'auto' }}>{parseJson(detail.new_values) || '—'}</pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export function CompanySettingsPage() {
  const [form, setForm] = useState({});
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);

  useEffect(() => {
    api.get('/admin/company-settings').then((r) => {
      const d = r.data.data || {};
      setForm(d);
      setStates(r.data.states || []);
      if (d.state) {
        api.get(`/admin/vehicles/geo/cities?state=${encodeURIComponent(d.state)}`).then((cr) => setCities(cr.data.data || []));
      }
    });
  }, []);

  const loadCities = (st) => api.get(`/admin/vehicles/geo/cities${st ? `?state=${encodeURIComponent(st)}` : ''}`).then((r) => setCities(r.data.data || []));

  const save = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v !== null && v !== undefined) fd.append(k, v); });
    if (removeLogo) fd.append('remove_logo', '1');
    if (logoFile) fd.append('logo', logoFile);
    try {
      const res = await api.post('/admin/company-settings', fd);
      setForm(res.data.data || form);
      setRemoveLogo(false);
      setLogoFile(null);
      Swal.fire('Saved', 'Company settings updated successfully.', 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  return (
    <Layout title="Company Details & Settings" category="Settings">
      <form onSubmit={save}>
        <div className="sm-card p-4 mb-3">
          <h6 className="fw-bold mb-3 border-bottom pb-2">Company Profile &amp; Tax Details</h6>
          <div className="row g-3">
            <div className="col-md-4"><label className="form-label small fw-semibold">Company Name *</label><input className="form-control form-control-sm" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Email *</label><input type="email" className="form-control form-control-sm" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Phone Number *</label><input className="form-control form-control-sm" value={form.phone_number || ''} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Mobile Number</label><input className="form-control form-control-sm" value={form.mobile_number || ''} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Country</label><input className="form-control form-control-sm bg-light" value={form.country || 'India'} readOnly /></div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">State *</label>
              <select className="form-select form-select-sm" value={form.state || ''} onChange={(e) => { setForm({ ...form, state: e.target.value, city: '' }); loadCities(e.target.value); }} required>
                <option value="">Select State</option>
                {states.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">City *</label>
              <select className="form-select form-select-sm" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} required>
                <option value="">{form.city || 'Select City'}</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Pincode *</label><input className="form-control form-control-sm" maxLength={6} value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">GST No *</label><input className="form-control form-control-sm" maxLength={15} value={form.gst_no || ''} onChange={(e) => setForm({ ...form, gst_no: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">PAN Number</label><input className="form-control form-control-sm" maxLength={10} value={form.pan || ''} onChange={(e) => setForm({ ...form, pan: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">TAN Number</label><input className="form-control form-control-sm" maxLength={10} value={form.tan || ''} onChange={(e) => setForm({ ...form, tan: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">CIN No</label><input className="form-control form-control-sm" value={form.cin_no || ''} onChange={(e) => setForm({ ...form, cin_no: e.target.value })} /></div>
            <div className="col-md-8"><label className="form-label small fw-semibold">Registered Address *</label><input className="form-control form-control-sm" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Secondary / Workshop Address</label><input className="form-control form-control-sm" value={form.address_2 || ''} onChange={(e) => setForm({ ...form, address_2: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Default Delivery Address (PO Ship To)</label><input className="form-control form-control-sm" value={form.delivery_address || ''} onChange={(e) => setForm({ ...form, delivery_address: e.target.value })} /></div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Company Logo (PNG / JPG / WEBP / SVG)</label>
              <input type="file" className="form-control form-control-sm" accept=".png,.jpg,.jpeg,.webp,.svg" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
              {form.logo_path && (
                <div className="form-check mt-2">
                  <input type="checkbox" className="form-check-input" id="remove_logo" checked={removeLogo} onChange={(e) => setRemoveLogo(e.target.checked)} />
                  <label className="form-check-label small" htmlFor="remove_logo">Remove uploaded logo ({form.logo_path})</label>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="sm-card p-4 mb-3">
          <h6 className="fw-bold mb-2">Mechanic Task Share &amp; Thresholds</h6>
          <p className="text-muted small mb-3">Lead Mechanic % + Helper Mechanic % must add up to the Solo Mechanic Share %.</p>
          <div className="row g-3">
            <div className="col-md-3"><label className="form-label small fw-semibold">Solo Mechanic Share (%) *</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.mechanic_share_pct ?? 45} onChange={(e) => setForm({ ...form, mechanic_share_pct: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Lead Mechanic Share (%) *</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.lead_share_pct ?? 30} onChange={(e) => setForm({ ...form, lead_share_pct: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Helper Mechanic Share (%) *</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.helper_share_pct ?? 15} onChange={(e) => setForm({ ...form, helper_share_pct: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Threshold / Shortage Value</label><input type="number" step="0.01" className="form-control form-control-sm" value={form.threshold_value ?? ''} onChange={(e) => setForm({ ...form, threshold_value: e.target.value })} /></div>
          </div>
        </div>

        <div className="sm-card p-4 mb-3">
          <h6 className="fw-bold mb-3 border-bottom pb-2">Bank &amp; PO Terms Details</h6>
          <div className="row g-3">
            <div className="col-md-3"><label className="form-label small fw-semibold">Account Number *</label><input className="form-control form-control-sm" value={form.ac_number || ''} onChange={(e) => setForm({ ...form, ac_number: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">IFSC Code *</label><input className="form-control form-control-sm" value={form.ifsc_code || ''} onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Bank Name *</label><input className="form-control form-control-sm" value={form.bank_name || ''} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-semibold">Branch Name *</label><input className="form-control form-control-sm" value={form.branch || ''} onChange={(e) => setForm({ ...form, branch: e.target.value })} required /></div>
            <div className="col-12"><label className="form-label small fw-semibold">Default Purchase Order Terms &amp; Conditions</label><textarea className="form-control form-control-sm" rows={3} value={form.term_condition || ''} onChange={(e) => setForm({ ...form, term_condition: e.target.value })} /></div>
          </div>
          <div className="mt-4 d-flex justify-content-end"><button type="submit" className="btn btn-navy">Save Company Settings</button></div>
        </div>
      </form>
    </Layout>
  );
}
