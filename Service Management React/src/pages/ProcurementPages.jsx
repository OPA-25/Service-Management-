import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function PurchaseOrdersPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vendor_id: '', po_date: new Date().toISOString().slice(0, 10), remark: '', items: [{ item_id: '', quantity: 1, rate: 0, gst_percent: 18 }] });

  const load = () => api.get('/admin/purchase-orders').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/procurement/lookups').then((r) => setLookups(r.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/admin/purchase-orders', form);
    setOpen(false);
    await load();
    Swal.fire('Created', 'Purchase Order created successfully.', 'success');
  };

  return (
    <Layout title="Purchase Orders" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> New Purchase Order
        </button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/purchase-orders/export', 'purchase-orders.xlsx')}
        columns={[
          { header: 'PO Number', accessor: 'po_number', render: (r) => <strong>{r.po_number}</strong> },
          { header: 'PO Date', accessor: 'po_date' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Taxable', accessor: 'taxable_amount', render: (r) => `₹${r.taxable_amount}` },
          { header: 'Total', accessor: 'total_amount', render: (r) => <strong>₹{r.total_amount}</strong> },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                {r.status === 'New' && (
                  <button type="button" className="btn btn-xs btn-success py-0" onClick={async () => { await api.post(`/admin/purchase-orders/${r.id}/status`, { status: 'Accepted' }); load(); }}>
                    Accept
                  </button>
                )}
                {r.status !== 'Closed' && r.status !== 'Cancelled' && (
                  <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={async () => { await api.post(`/admin/purchase-orders/${r.id}/status`, { status: 'Closed' }); load(); }}>
                    Close
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title="Create Purchase Order" onClose={() => setOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Vendor *</label>
              <select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required>
                <option value="">-- Select Vendor --</option>
                {lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">PO Date *</label>
              <input type="date" className="form-control" value={form.po_date} onChange={(e) => setForm({ ...form, po_date: e.target.value })} required />
            </div>
          </div>
          <h6 className="fw-bold small">Line Items</h6>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2 align-items-center">
              <div className="col-md-5">
                <select
                  className="form-select form-select-sm"
                  value={line.item_id}
                  onChange={(e) => {
                    const it = lookups.items.find((x) => String(x.id) === e.target.value);
                    const next = [...form.items];
                    next[idx] = { ...next[idx], item_id: e.target.value, rate: it?.std_purchase_rate || 0, gst_percent: it?.gst_percentage || 18 };
                    setForm({ ...form, items: next });
                  }}
                  required
                >
                  <option value="">-- Item --</option>
                  {lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name}</option>)}
                </select>
              </div>
              <div className="col-md-2"><input type="number" className="form-control form-control-sm" placeholder="Qty" value={line.quantity} onChange={(e) => { const next = [...form.items]; next[idx].quantity = e.target.value; setForm({ ...form, items: next }); }} required /></div>
              <div className="col-md-2"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Rate" value={line.rate} onChange={(e) => { const next = [...form.items]; next[idx].rate = e.target.value; setForm({ ...form, items: next }); }} required /></div>
              <div className="col-md-2"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="GST%" value={line.gst_percent} onChange={(e) => { const next = [...form.items]; next[idx].gst_percent = e.target.value; setForm({ ...form, items: next }); }} /></div>
              <div className="col-md-1">
                {form.items.length > 1 && <button type="button" className="btn btn-sm btn-outline-danger py-0" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>&times;</button>}
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, { item_id: '', quantity: 1, rate: 0, gst_percent: 18 }] })}>
            + Add Line
          </button>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create PO</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function PurchaseOrderItemsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/purchase-order-items').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Purchase Order Items" category="Procurement">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/purchase-order-items/export', 'purchase-order-items.xlsx')}
        columns={[
          { header: 'PO No', accessor: 'po_number' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Item', accessor: 'item_name' },
          { header: 'Qty', accessor: 'quantity' },
          { header: 'Received', accessor: 'received_quantity' },
          { header: 'Rate', accessor: 'rate', render: (r) => `₹${r.rate}` },
          { header: 'Total', accessor: 'total_value', render: (r) => `₹${r.total_value}` },
          { header: 'PO Status', accessor: 'po_status' },
        ]}
      />
    </Layout>
  );
}

export function GrnPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vendor_id: '', grn_date: new Date().toISOString().slice(0, 10), vendor_invoice_no: '', items: [{ item_id: '', received_qty: 1, accepted_qty: 1, rate: 0, gst_percent: 18 }] });

  const load = () => api.get('/admin/grn').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/procurement/lookups').then((r) => setLookups(r.data)); }, []);

  return (
    <Layout title="Inward (GRN)" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> New Inward (GRN)
        </button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/grn/export', 'inward-grn.xlsx')}
        columns={[
          { header: 'Inward No', accessor: 'grn_number', render: (r) => <strong>{r.grn_number}</strong> },
          { header: 'Date', accessor: 'grn_date' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Vendor Invoice', accessor: 'vendor_invoice_no' },
          { header: 'Invoice Value', accessor: 'invoice_value', render: (r) => `₹${r.invoice_value}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Approved' ? 'sm-badge-ok' : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => r.status === 'Pending' && (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-success py-0" onClick={async () => { await api.post(`/admin/grn/${r.id}/approve`); load(); Swal.fire('Approved', 'Stock added to ledger.', 'success'); }}>Approve</button>
                <button type="button" className="btn btn-xs btn-danger py-0" onClick={async () => { await api.post(`/admin/grn/${r.id}/reject`, {}); load(); }}>Reject</button>
              </div>
            ),
          },
        ]}
      />
      <Modal open={open} title="Create Inward (GRN)" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/grn', form); setOpen(false); load(); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-4"><label className="form-label small fw-semibold">Vendor *</label><select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required><option value="">-- Vendor --</option>{lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">GRN Date *</label><input type="date" className="form-control" value={form.grn_date} onChange={(e) => setForm({ ...form, grn_date: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Vendor Invoice No</label><input className="form-control" value={form.vendor_invoice_no} onChange={(e) => setForm({ ...form, vendor_invoice_no: e.target.value })} /></div>
          </div>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-5"><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const it = lookups.items.find((x) => String(x.id) === e.target.value); const next = [...form.items]; next[idx] = { ...next[idx], item_id: e.target.value, rate: it?.std_purchase_rate || 0 }; setForm({ ...form, items: next }); }} required><option value="">-- Item --</option>{lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name}</option>)}</select></div>
              <div className="col-md-2"><input type="number" className="form-control form-control-sm" placeholder="Recv" value={line.received_qty} onChange={(e) => { const next = [...form.items]; next[idx].received_qty = e.target.value; next[idx].accepted_qty = e.target.value; setForm({ ...form, items: next }); }} required /></div>
              <div className="col-md-2"><input type="number" className="form-control form-control-sm" placeholder="Acc" value={line.accepted_qty} onChange={(e) => { const next = [...form.items]; next[idx].accepted_qty = e.target.value; setForm({ ...form, items: next }); }} required /></div>
              <div className="col-md-3"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Rate" value={line.rate} onChange={(e) => { const next = [...form.items]; next[idx].rate = e.target.value; setForm({ ...form, items: next }); }} required /></div>
            </div>
          ))}
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save GRN</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function InwardItemsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/inward-items').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Inward Items" category="Procurement">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/inward-items/export', 'inward-items.xlsx')}
        columns={[
          { header: 'GRN No', accessor: 'grn_number' },
          { header: 'Date', accessor: 'grn_date' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Item', accessor: 'item_name' },
          { header: 'Received', accessor: 'received_qty' },
          { header: 'Accepted', accessor: 'accepted_qty' },
          { header: 'Rejected', accessor: 'rejected_qty' },
          { header: 'Rate', accessor: 'rate', render: (r) => `₹${r.rate}` },
        ]}
      />
    </Layout>
  );
}

export function PurchaseInvoicesPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vendor_id: '', invoice_number: '', invoice_date: new Date().toISOString().slice(0, 10), items: [{ item_id: '', invoiced_quantity: 1, rate: 0, gst_percent: 18 }] });

  const load = () => api.get('/admin/purchase-invoices').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/procurement/lookups').then((r) => setLookups(r.data)); }, []);

  return (
    <Layout title="Purchase Invoices" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> New Purchase Invoice
        </button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'System Inv No', accessor: 'system_invoice_no', render: (r) => <strong>{r.system_invoice_no}</strong> },
          { header: 'Vendor Inv No', accessor: 'invoice_number' },
          { header: 'Date', accessor: 'invoice_date' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Total', accessor: 'total_amount', render: (r) => `₹${r.total_amount}` },
          { header: 'Paid', accessor: 'paid_amount', render: (r) => `₹${r.paid_amount}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
          {
            header: 'Action',
            render: (r) => r.status !== 'Cancelled' && (
              <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={async () => { await api.post(`/admin/purchase-invoices/${r.id}/cancel`); load(); }}>Cancel</button>
            ),
          },
        ]}
      />
      <Modal open={open} title="New Purchase Invoice" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/purchase-invoices', form); setOpen(false); load(); }}>
          <div className="row g-3 mb-3">
            <div className="col-md-4"><label className="form-label small fw-semibold">Vendor *</label><select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required><option value="">-- Vendor --</option>{lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Vendor Invoice No *</label><input className="form-control" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Invoice Date *</label><input type="date" className="form-control" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} required /></div>
          </div>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-6"><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const it = lookups.items.find((x) => String(x.id) === e.target.value); const next = [...form.items]; next[idx] = { ...next[idx], item_id: e.target.value, rate: it?.std_purchase_rate || 0 }; setForm({ ...form, items: next }); }} required><option value="">-- Item --</option>{lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name}</option>)}</select></div>
              <div className="col-md-3"><input type="number" className="form-control form-control-sm" placeholder="Qty" value={line.invoiced_quantity} onChange={(e) => { const next = [...form.items]; next[idx].invoiced_quantity = e.target.value; setForm({ ...form, items: next }); }} required /></div>
              <div className="col-md-3"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Rate" value={line.rate} onChange={(e) => { const next = [...form.items]; next[idx].rate = e.target.value; setForm({ ...form, items: next }); }} required /></div>
            </div>
          ))}
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Invoice</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function PaymentRegisterPage() {
  const [rows, setRows] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vendor_id: '', amount: '', payment_date: new Date().toISOString().slice(0, 10), remarks: '' });

  const load = () => api.get('/admin/payments').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/procurement/lookups').then((r) => setVendors(r.data.vendors || [])); }, []);

  return (
    <Layout title="Payment Register" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-plus-lg me-1" /> Record Payment
        </button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/payments/export', 'vendor-payments.xlsx')}
        columns={[
          { header: 'ID', accessor: 'id' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Invoice No', accessor: 'invoice_number' },
          { header: 'Date', accessor: 'payment_date' },
          { header: 'Amount', accessor: 'amount', render: (r) => <strong>₹{r.amount}</strong> },
          { header: 'Remarks', accessor: 'remarks' },
        ]}
      />
      <Modal open={open} title="Record Vendor Payment" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/admin/payments/on-account', form); setOpen(false); load(); }}>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label small fw-semibold">Vendor *</label><select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required><option value="">-- Vendor --</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Amount (INR) *</label><input type="number" step="0.01" className="form-control" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Payment Date *</label><input type="date" className="form-control" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-semibold">Remarks</label><input className="form-control" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
          </div>
          <div className="mt-3 d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Payment</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
