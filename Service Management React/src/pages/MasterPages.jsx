import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

const MASTER_CONFIGS = {
  vehicles: {
    title: 'Connected Vehicles',
    category: 'Vehicle Masters',
    endpoint: '/admin/vehicles',
    exportUrl: '/admin/vehicles/export',
    statusCol: 'admin_status',
    columns: [
      { header: 'Reg No', accessor: 'reg_no', render: (r) => <strong>{r.reg_no}</strong> },
      { header: 'VIN No', accessor: 'vin_no' },
      { header: 'Make', accessor: 'make' },
      { header: 'Model', accessor: 'vehicle_model' },
      { header: 'Branch', accessor: 'branch' },
      { header: 'Odometer', accessor: 'odometer_reading' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.admin_status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.admin_status || 'active'}</span> },
    ],
    fields: [
      { name: 'reg_no', label: 'Registration No', required: true },
      { name: 'vin_no', label: 'VIN No', required: true },
      { name: 'make', label: 'Make' },
      { name: 'vehicle_model', label: 'Model' },
      { name: 'branch', label: 'Branch' },
      { name: 'fuel_type', label: 'Fuel Type' },
      { name: 'odometer_reading', label: 'Odometer (km)', type: 'number' },
      { name: 'owner_name', label: 'Owner Name' },
    ],
  },
  'non-connected-vehicles': {
    title: 'Non-Connected Vehicles',
    category: 'Vehicle Masters',
    endpoint: '/admin/non-connected-vehicles',
    exportUrl: '/admin/non-connected-vehicles/export',
    statusCol: 'status',
    columns: [
      { header: 'Reg No', accessor: 'reg_no', render: (r) => <strong>{r.reg_no}</strong> },
      { header: 'VIN No', accessor: 'vin_no' },
      { header: 'Make', accessor: 'make' },
      { header: 'Model', accessor: 'vehicle_model' },
      { header: 'Odometer', accessor: 'odometer_reading' },
      { header: 'Subscribed', render: (r) => r.is_subscribed ? <span className="sm-badge sm-badge-ok">Yes</span> : 'No' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'reg_no', label: 'Registration No', required: true },
      { name: 'vin_no', label: 'VIN No', required: true },
      { name: 'make', label: 'Make' },
      { name: 'vehicle_model', label: 'Model' },
      { name: 'branch', label: 'Branch' },
      { name: 'odometer_reading', label: 'Odometer (km)', type: 'number' },
      { name: 'remark', label: 'Remark' },
    ],
  },
  'make-masters': {
    title: 'Make Master',
    category: 'Masters',
    endpoint: '/admin/make-masters',
    statusCol: 'status',
    columns: [
      { header: 'Make Name', accessor: 'make_name', render: (r) => <strong>{r.make_name}</strong> },
      { header: 'Remark', accessor: 'remark' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'make_name', label: 'Make Name', required: true },
      { name: 'remark', label: 'Remark' },
    ],
  },
  'model-masters': {
    title: 'Model Master',
    category: 'Masters',
    endpoint: '/admin/model-masters',
    statusCol: 'status',
    columns: [
      { header: 'Make', accessor: 'make_name' },
      { header: 'Model Name', accessor: 'model_name', render: (r) => <strong>{r.model_name}</strong> },
      { header: 'Remark', accessor: 'remark' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'make_id', label: 'Make ID', type: 'number', required: true },
      { name: 'model_name', label: 'Model Name', required: true },
      { name: 'remark', label: 'Remark' },
    ],
  },
  'mechanic-masters': {
    title: 'Mechanic Master',
    category: 'Masters',
    endpoint: '/admin/mechanic-masters',
    exportUrl: '/admin/mechanic-masters/export',
    statusCol: 'status',
    columns: [
      { header: 'Code', accessor: 'mechanic_id' },
      { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
      { header: 'Designation', accessor: 'designation' },
      { header: 'Primary Skill', accessor: 'primary_skill' },
      { header: 'Shift', accessor: 'shift' },
      { header: 'Mobile', accessor: 'mobile' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'name', label: 'Mechanic Name', required: true },
      { name: 'mobile', label: 'Mobile (10 digits)', required: true },
      { name: 'designation', label: 'Designation' },
      { name: 'primary_skill', label: 'Primary Skill' },
      { name: 'specialisation', label: 'Specialisation' },
      { name: 'experience_years', label: 'Experience (Years)', type: 'number' },
      { name: 'shift', label: 'Shift' },
      { name: 'password', label: 'Mobile App Password', type: 'password' },
    ],
  },
  'mechanic-skill-masters': {
    title: 'Mechanic Skill Master',
    category: 'Masters',
    endpoint: '/admin/mechanic-skill-masters',
    exportUrl: '/admin/mechanic-skill-masters/export',
    statusCol: 'status',
    columns: [
      { header: 'Skill Name', accessor: 'skill_name', render: (r) => <strong>{r.skill_name}</strong> },
      { header: 'Remark', accessor: 'remark' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'skill_name', label: 'Skill Name', required: true },
      { name: 'remark', label: 'Remark' },
    ],
  },
  'workshop-machines': {
    title: 'Workshop Machine Master',
    category: 'Masters',
    endpoint: '/admin/workshop-machines',
    columns: [
      { header: 'Asset Code', accessor: 'asset_code', render: (r) => <strong>{r.asset_code}</strong> },
      { header: 'Machine / Tool', accessor: 'machine_tool' },
      { header: 'Category', accessor: 'category' },
      { header: 'Location', accessor: 'location' },
      { header: 'Next Due', accessor: 'next_due' },
      { header: 'Condition', accessor: 'condition', render: (r) => <span className="sm-badge sm-badge-info">{r.condition}</span> },
      { header: 'Maint Status', accessor: 'maintenance_status' },
    ],
    fields: [
      { name: 'machine_tool', label: 'Machine / Tool Name', required: true },
      { name: 'category', label: 'Category' },
      { name: 'make', label: 'Make' },
      { name: 'model', label: 'Model' },
      { name: 'location', label: 'Location' },
      { name: 'maintenance_frequency', label: 'Frequency' },
      { name: 'frequency_days', label: 'Frequency Days', type: 'number' },
      { name: 'last_maintenance', label: 'Last Maintenance', type: 'date' },
      { name: 'next_due', label: 'Next Due', type: 'date' },
    ],
  },
  'machine-maintenance-records': {
    title: 'Machine Maintenance Record',
    category: 'Service & Maintenance',
    endpoint: '/admin/machine-maintenance-records',
    readOnly: true,
    columns: [
      { header: 'Asset Code', accessor: 'asset_code' },
      { header: 'Machine', accessor: 'machine_tool' },
      { header: 'Transaction', accessor: 'transaction_type' },
      { header: 'Serviced By', accessor: 'serviced_by' },
      { header: 'Condition', accessor: 'condition' },
      { header: 'Status', accessor: 'maintenance_status' },
      { header: 'Next Due', accessor: 'next_due' },
    ],
    fields: [],
  },
  categories: {
    title: 'Machine Category',
    category: 'Masters',
    endpoint: '/admin/categories',
    statusCol: 'status',
    columns: [
      { header: 'Category Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [{ name: 'name', label: 'Category Name', required: true }],
  },
  'store-locations': {
    title: 'Machine Store Location',
    category: 'Masters',
    endpoint: '/admin/store-locations',
    statusCol: 'status',
    columns: [
      { header: 'Location Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [{ name: 'name', label: 'Location Name', required: true }],
  },
  'labour-task-masters': {
    title: 'Labour Task Master',
    category: 'Masters',
    endpoint: '/admin/labour-task-masters',
    statusCol: 'status',
    columns: [
      { header: 'Labour Code', accessor: 'labour_code', render: (r) => <strong>{r.labour_code}</strong> },
      { header: 'Type', accessor: 'task_type' },
      { header: 'Task Name', accessor: 'task' },
      { header: 'Skill Required', accessor: 'skill_required' },
      { header: 'Std Hours', accessor: 'standard_hours' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'task', label: 'Task Name', required: true },
      { name: 'task_type', label: 'Task Type (job_card / machine_maintenance)' },
      { name: 'skill_required', label: 'Skill Required' },
      { name: 'standard_hours', label: 'Standard Hours', type: 'number' },
    ],
  },
  'checklist-masters': {
    title: 'Checklist Master',
    category: 'Masters',
    endpoint: '/admin/checklist-masters',
    statusCol: 'status',
    columns: [
      { header: 'Code', accessor: 'checklist_code' },
      { header: 'Type', accessor: 'checklist_type' },
      { header: 'Group', accessor: 'group' },
      { header: 'Check Point', accessor: 'check_point', render: (r) => <strong>{r.check_point}</strong> },
      { header: 'Method', accessor: 'method' },
      { header: 'Spec', accessor: 'standard_spec' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'checklist_code', label: 'Checklist Code (e.g. CHK-PM-A)', required: true },
      { name: 'group', label: 'Group' },
      { name: 'check_point', label: 'Check Point', required: true },
      { name: 'method', label: 'Method' },
      { name: 'standard_spec', label: 'Standard Spec' },
      { name: 'remark', label: 'Remark' },
    ],
  },
  'pm-level-masters': {
    title: 'Service Type Master',
    category: 'Masters',
    endpoint: '/admin/pm-level-masters',
    exportUrl: '/admin/pm-level-masters/export',
    statusCol: 'status',
    columns: [
      { header: 'Code', accessor: 'pm_code', render: (r) => <strong>{r.pm_code}</strong> },
      { header: 'Name', accessor: 'pm_name' },
      { header: 'Service Type', accessor: 'service_type' },
      { header: 'Every Nth', accessor: 'every_nth_service' },
      { header: 'Every KM', accessor: 'every_km' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'pm_code', label: 'Service Code (e.g. PM-A)', required: true },
      { name: 'pm_name', label: 'Service Name', required: true },
      { name: 'service_type', label: 'Type (preventive/breakdown/accident/tyre/qc)' },
      { name: 'every_nth_service', label: 'Every Nth Service', type: 'number' },
      { name: 'every_km', label: 'Every KM', type: 'number' },
    ],
  },
  'pm-parts-kit-masters': {
    title: 'PM Parts Kit Master',
    category: 'Masters',
    endpoint: '/admin/pm-parts-kit-masters',
    statusCol: 'status',
    columns: [
      { header: 'Plan Code', accessor: 'pm_plan', render: (r) => <strong>{r.pm_plan}</strong> },
      { header: 'Model', accessor: 'model' },
      { header: 'Service Level', accessor: 'service_level' },
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Qty', accessor: 'qty' },
      { header: 'UOM', accessor: 'uom' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'model', label: 'Vehicle Model', required: true },
      { name: 'service_level', label: 'Service Level (PM-A/PM-B/PM-C)', required: true },
      { name: 'item_name', label: 'Item Name', required: true },
      { name: 'qty', label: 'Qty', type: 'number', required: true },
      { name: 'uom', label: 'UOM' },
    ],
  },
  'preventive-maintenance-plans': {
    title: 'Preventive Maintenance Plans',
    category: 'Masters',
    endpoint: '/admin/preventive-maintenance-plans',
    columns: [
      { header: 'Applicable Models', accessor: 'applicable_models' },
      { header: 'Interval KM', accessor: 'interval_km' },
      { header: 'Interval Days', accessor: 'interval_days' },
      { header: 'PM-B Every Nth', accessor: 'pm_b_every_nth_service' },
      { header: 'PM-C Every Nth', accessor: 'pm_c_every_nth_service' },
      { header: 'Status', accessor: 'status' },
    ],
    fields: [
      { name: 'applicable_models', label: 'Applicable Models (JSON or name)', required: true },
      { name: 'interval_km', label: 'Interval KM', type: 'number', required: true },
      { name: 'interval_days', label: 'Interval Days', type: 'number', required: true },
    ],
  },
  'vendor-masters': {
    title: 'Vendor Master',
    category: 'Masters',
    endpoint: '/admin/vendor-masters',
    statusCol: 'status',
    columns: [
      { header: 'Vendor ID', accessor: 'vendor_id' },
      { header: 'Vendor Name', accessor: 'vendor_name', render: (r) => <strong>{r.vendor_name}</strong> },
      { header: 'Supplies', accessor: 'supplies' },
      { header: 'City', accessor: 'city' },
      { header: 'GSTIN', accessor: 'gstin' },
      { header: 'Mobile', accessor: 'mobile_no' },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'vendor_name', label: 'Vendor Name', required: true },
      { name: 'supplies', label: 'Supplies' },
      { name: 'city', label: 'City' },
      { name: 'state', label: 'State' },
      { name: 'gstin', label: 'GSTIN' },
      { name: 'mobile_no', label: 'Mobile No' },
      { name: 'credit_days', label: 'Credit Days', type: 'number' },
      { name: 'lead_time_days', label: 'Lead Time (Days)', type: 'number' },
    ],
  },
  'item-masters': {
    title: 'Item Master',
    category: 'Masters',
    endpoint: '/admin/item-masters',
    exportUrl: '/admin/item-masters/export',
    statusCol: 'status',
    columns: [
      { header: 'Item Code', accessor: 'item_id' },
      { header: 'Item Name', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
      { header: 'Category', accessor: 'category' },
      { header: 'Brand', accessor: 'brand' },
      { header: 'OEM Part No', accessor: 'oem_part_no' },
      { header: 'UOM', accessor: 'uom' },
      { header: 'Purchase Rate', accessor: 'std_purchase_rate', render: (r) => `₹${r.std_purchase_rate || 0}` },
      { header: 'Sale Price', accessor: 'sale_price', render: (r) => `₹${r.sale_price || 0}` },
      { header: 'Status', render: (r) => <span className={`sm-badge ${r.status === 'active' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.status}</span> },
    ],
    fields: [
      { name: 'item_name', label: 'Item Name', required: true },
      { name: 'item_type', label: 'Item Type' },
      { name: 'category', label: 'Category' },
      { name: 'brand', label: 'Brand' },
      { name: 'oem_part_no', label: 'OEM Part No' },
      { name: 'uom', label: 'UOM' },
      { name: 'hsn_code', label: 'HSN Code' },
      { name: 'gst_percentage', label: 'GST %', type: 'number' },
      { name: 'std_purchase_rate', label: 'Purchase Rate', type: 'number' },
      { name: 'margin_pct', label: 'Margin %', type: 'number' },
      { name: 'reorder_level', label: 'Reorder Level', type: 'number' },
      { name: 'max_stock', label: 'Max Stock', type: 'number' },
    ],
  },
};

export function MasterCrudPage({ masterKey }) {
  const cfg = MASTER_CONFIGS[masterKey];
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const load = () => {
    setLoading(true);
    api.get(cfg.endpoint)
      .then((r) => setRows(r.data.data || []))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [masterKey]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`${cfg.endpoint}/${editing.id}`, form);
      else await api.post(cfg.endpoint, form);
      setOpen(false);
      setEditing(null);
      load();
      Swal.fire('Saved', `${cfg.title} record saved.`, 'success');
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const toggleStatus = async (r) => {
    const curr = r[cfg.statusCol];
    const act = curr === 'active' ? 'inactivate' : 'activate';
    await api.post(`${cfg.endpoint}/${r.id}/${act}`);
    load();
  };

  const cols = [
    ...cfg.columns,
    ...(!cfg.readOnly
      ? [{
          header: 'Actions',
          render: (r) => (
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => { setEditing(r); setForm(r); setOpen(true); }}>Edit</button>
              {cfg.statusCol && (
                <button type="button" className={`btn btn-xs py-0 ${r[cfg.statusCol] === 'active' ? 'btn-outline-danger' : 'btn-outline-success'}`} onClick={() => toggleStatus(r)}>
                  {r[cfg.statusCol] === 'active' ? 'Inactivate' : 'Activate'}
                </button>
              )}
            </div>
          ),
        }]
      : []),
  ];

  return (
    <Layout title={cfg.title} category={cfg.category}>
      {!cfg.readOnly && (
        <div className="d-flex justify-content-end mb-3">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => { setEditing(null); setForm({}); setOpen(true); }}>
            <i className="bi bi-plus-lg me-1" /> Add {cfg.title}
          </button>
        </div>
      )}
      <DataTable
        columns={cols}
        data={rows}
        loading={loading}
        onExport={cfg.exportUrl ? () => downloadBlob(cfg.exportUrl, `${masterKey}.xlsx`) : undefined}
      />
      <Modal open={open} title={editing ? `Edit ${cfg.title}` : `Add ${cfg.title}`} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="row g-3">
            {cfg.fields.map((f) => (
              <div key={f.name} className="col-md-6">
                <label className="form-label small fw-semibold">{f.label} {f.required ? '*' : ''}</label>
                <input
                  type={f.type || 'text'}
                  step="any"
                  className="form-control"
                  value={form[f.name] ?? ''}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  required={f.required && !(f.type === 'password' && editing)}
                />
              </div>
            ))}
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

export function CostMasterPage() {
  const [labour, setLabour] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [tab, setTab] = useState('labour');

  const load = () => {
    api.get('/admin/cost-masters').then((r) => {
      setLabour(r.data.labourCosts || []);
      setChecklists(r.data.checklistCosts || []);
    });
  };
  useEffect(() => { load(); }, []);

  const updateCost = async (url, current) => {
    const { value } = await Swal.fire({ title: 'Update Cost (INR)', input: 'number', inputValue: current, showCancelButton: true });
    if (value !== undefined) {
      await api.put(url, { cost: value });
      load();
    }
  };

  return (
    <Layout title="Cost Master" category="Masters">
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'labour' ? 'active fw-bold' : ''}`} onClick={() => setTab('labour')}>Labour Task Cost Assignment</button></li>
        <li className="nav-item"><button type="button" className={`nav-link ${tab === 'checklist' ? 'active fw-bold' : ''}`} onClick={() => setTab('checklist')}>Checklist Item Cost Assignment</button></li>
      </ul>
      {tab === 'labour' ? (
        <DataTable
          data={labour}
          columns={[
            { header: 'Code', accessor: 'labour_code' },
            { header: 'Type', accessor: 'task_type' },
            { header: 'Task', accessor: 'task' },
            { header: 'Std Hours', accessor: 'standard_hours' },
            { header: 'Cost (INR)', accessor: 'cost', render: (r) => <strong>₹{r.cost}</strong> },
            { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => updateCost(`/admin/cost-masters/${r.labour_task_master_id}`, r.cost)}>Edit Cost</button> },
          ]}
        />
      ) : (
        <DataTable
          data={checklists}
          columns={[
            { header: 'Code', accessor: 'checklist_code' },
            { header: 'Group', accessor: 'group' },
            { header: 'Check Point', accessor: 'check_point' },
            { header: 'Cost (INR)', accessor: 'cost', render: (r) => <strong>₹{r.cost}</strong> },
            { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => updateCost(`/admin/cost-masters/checklist/${r.checklist_master_id}`, r.cost)}>Edit Cost</button> },
          ]}
        />
      )}
    </Layout>
  );
}

export function MechanicPmWorkMasterPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/mechanic-pm-work-masters').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Mechanic PM Work Master" category="Masters">
      <DataTable
        data={rows}
        columns={[
          { header: 'Code', accessor: 'mechanic_id' },
          { header: 'Mechanic', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
          { header: 'Primary Skill', accessor: 'primary_skill' },
          { header: 'JC Tasks', accessor: 'total_jc_tasks' },
          { header: 'MWO Tasks', accessor: 'total_mwo_tasks' },
          { header: 'Status', accessor: 'status' },
        ]}
      />
    </Layout>
  );
}
