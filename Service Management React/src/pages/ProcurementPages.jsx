import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

function parseAddr(val, fallback = {}) {
  if (!val) return { name: '', address: '', state: '', city: '', pincode: '', gstin: '', phone: '', ...fallback };
  if (typeof val === 'object') return { name: '', address: '', state: '', city: '', pincode: '', gstin: '', phone: '', ...val };
  try {
    return { name: '', address: '', state: '', city: '', pincode: '', gstin: '', phone: '', ...JSON.parse(val) };
  } catch {
    return { name: '', address: String(val), state: '', city: '', pincode: '', gstin: '', phone: '' };
  }
}

export function PurchaseOrdersPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [], company: {}, states: [], categories: [], brands: [], uoms: [], hsnCodes: [] });
  const [billCities, setBillCities] = useState([]);
  const [shipCities, setShipCities] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [sameAsBill, setSameAsBill] = useState(false);
  const [viewPo, setViewPo] = useState(null);
  const [viewTab, setViewTab] = useState('vendor');

  const emptyAddr = (comp = {}) => ({
    name: comp.name || '', address: comp.address || '', state: comp.state || '', city: comp.city || '',
    pincode: comp.pincode || '', gstin: comp.gst_no || '', phone: comp.phone_number || comp.mobile_number || '',
  });

  const [form, setForm] = useState({
    po_number: '', vendor_id: '', po_date: new Date().toISOString().slice(0, 10),
    bill_to: emptyAddr(), ship_to: emptyAddr(),
    remark: '', terms_conditions: '', gst_type: 'cgst_sgst', round_off: 0,
    items: [{ item_id: '', category: '', brand: '', uom: '', hsn_code: '', quantity: 1, rate: 0, gst_percent: 18, remark: '' }],
  });

  const load = () => api.get('/admin/purchase-orders').then((r) => setRows(r.data.data || []));
  useEffect(() => {
    load();
    api.get('/admin/procurement/lookups').then((r) => setLookups(r.data)).catch(() => {});
  }, []);

  const loadCitiesFor = async (stateName, setter) => {
    if (!stateName) { setter([]); return; }
    try {
      const r = await api.get(`/admin/cities?state=${encodeURIComponent(stateName)}`);
      setter((r.data || []).map((x) => x.city));
    } catch { setter([]); }
  };

  const openCreatePo = async () => {
    const nextRes = await api.get('/admin/purchase-orders/next-number').catch(() => ({ data: { po_number: '' } }));
    const billDef = emptyAddr(lookups.company);
    const shipDef = { name: lookups.company?.name || '', address: lookups.company?.delivery_address || lookups.company?.address || '', state: lookups.company?.state || '', city: lookups.company?.city || '', pincode: lookups.company?.pincode || '', gstin: lookups.company?.gst_no || '', phone: lookups.company?.phone_number || '' };
    setEditing(null);
    setSameAsBill(false);
    if (billDef.state) loadCitiesFor(billDef.state, setBillCities);
    if (shipDef.state) loadCitiesFor(shipDef.state, setShipCities);
    setForm({
      po_number: nextRes.data.po_number || '',
      vendor_id: '',
      po_date: new Date().toISOString().slice(0, 10),
      bill_to: billDef,
      ship_to: shipDef,
      remark: '',
      terms_conditions: lookups.company?.term_condition || '',
      gst_type: 'cgst_sgst',
      round_off: 0,
      items: [{ item_id: '', category: '', brand: '', uom: '', hsn_code: '', quantity: 1, rate: 0, gst_percent: 18, remark: '' }],
    });
    setOpen(true);
  };

  const openEditPo = async (row) => {
    const res = await api.get(`/admin/purchase-orders/${row.id}`);
    const d = res.data;
    const bt = parseAddr(d.bill_to);
    const st = parseAddr(d.ship_to);
    if (bt.state) loadCitiesFor(bt.state, setBillCities);
    if (st.state) loadCitiesFor(st.state, setShipCities);
    setEditing(d);
    setSameAsBill(false);
    setForm({
      po_number: d.po_number,
      vendor_id: String(d.vendor_id || ''),
      po_date: (d.po_date || '').slice(0, 10),
      bill_to: bt,
      ship_to: st,
      remark: d.remark || '',
      terms_conditions: d.terms_conditions || '',
      gst_type: d.gst_type || 'cgst_sgst',
      round_off: d.round_off || 0,
      items: (d.items || []).map((it) => ({
        id: it.id, item_id: String(it.item_id), category: it.category || '', brand: it.brand || '', uom: it.uom || '',
        hsn_code: it.hsn_code || '', quantity: it.quantity, rate: it.rate, gst_percent: it.gst_percent || 0, remark: it.remark || '',
      })),
    });
    setOpen(true);
  };

  const selectedVendor = lookups.vendors.find((v) => String(v.id) === String(form.vendor_id));
  const totalQty = form.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  const taxableSum = form.items.reduce((s, it) => s + ((Number(it.quantity) || 0) * (Number(it.rate) || 0)), 0);
  const taxSum = form.items.reduce((s, it) => s + (((Number(it.quantity) || 0) * (Number(it.rate) || 0) * (Number(it.gst_percent) || 0)) / 100), 0);
  const grandTotal = taxableSum + taxSum + (Number(form.round_off) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing) await api.put(`/admin/purchase-orders/${editing.id}`, form);
    else await api.post('/admin/purchase-orders', form);
    setOpen(false);
    await load();
    Swal.fire('Saved', `Purchase Order ${editing ? 'updated' : 'created'} successfully.`, 'success');
  };

  const changePoStatus = async (r, newStatus) => {
    const { value: remark } = await Swal.fire({
      title: `${newStatus} PO ${r.po_number}?`,
      input: 'text',
      inputPlaceholder: 'Enter remark (optional)',
      showCancelButton: true,
    });
    if (remark !== undefined) {
      await api.post(`/admin/purchase-orders/${r.id}/status`, { status: newStatus, status_remark: remark });
      load();
    }
  };

  return (
    <Layout title="Purchase Orders" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={openCreatePo}>
          <i className="bi bi-plus-lg me-1" /> New Purchase Order
        </button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/purchase-orders/export', 'purchase-orders.xlsx')}
        columns={[
          { header: 'PO Number', accessor: 'po_number', render: (r) => <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" onClick={async () => { const res = await api.get(`/admin/purchase-orders/${r.id}`); setViewPo(res.data); setViewTab('vendor'); }}>{r.po_number}</button> },
          { header: 'PO Date', accessor: 'po_date' },
          { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Taxable', accessor: 'taxable_amount', render: (r) => `₹${r.taxable_amount}` },
          { header: 'Tax', accessor: 'tax_amount', render: (r) => `₹${r.tax_amount}` },
          { header: 'Total', accessor: 'total_amount', render: (r) => <strong>₹{r.total_amount}</strong> },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Accepted' ? 'sm-badge-ok' : r.status === 'Rejected' || r.status === 'Cancelled' ? 'sm-badge-danger' : 'sm-badge-info'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1 flex-wrap">
                <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={async () => { const res = await api.get(`/admin/purchase-orders/${r.id}`); setViewPo(res.data); setViewTab('vendor'); }}>View</button>
                {r.status === 'New' && <button type="button" className="btn btn-xs btn-outline-primary py-0" onClick={() => openEditPo(r)}>Edit</button>}
                {r.status === 'New' && <button type="button" className="btn btn-xs btn-success py-0" onClick={() => changePoStatus(r, 'Accepted')}>Accept</button>}
                {r.status === 'New' && <button type="button" className="btn btn-xs btn-danger py-0" onClick={() => changePoStatus(r, 'Rejected')}>Reject</button>}
                {!['Closed', 'Cancelled', 'Rejected'].includes(r.status) && (
                  <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={() => changePoStatus(r, 'Closed')}>Close</button>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* Full Create / Edit PO Modal */}
      <Modal open={open} size="xl" title={editing ? `Edit Purchase Order ${editing.po_number}` : 'Create Purchase Order'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSubmit}>
          <div className="row g-3 mb-3">
            <div className="col-md-4"><label className="form-label small fw-bold">PO Number *</label><input className="form-control bg-light fw-bold" value={form.po_number} readOnly /></div>
            <div className="col-md-4">
              <label className="form-label small fw-bold">Vendor *</label>
              <select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required>
                <option value="">Select Vendor...</option>
                {lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_id} — {v.vendor_name}</option>)}
              </select>
            </div>
            <div className="col-md-4"><label className="form-label small fw-bold">PO Date *</label><input type="date" className="form-control" value={form.po_date} onChange={(e) => setForm({ ...form, po_date: e.target.value })} required /></div>
          </div>

          {selectedVendor && (
            <div className="row g-2 p-2 mb-3 rounded bg-light border small">
              <div className="col-md-2"><span className="text-muted d-block">Code</span><strong>{selectedVendor.vendor_id}</strong></div>
              <div className="col-md-3"><span className="text-muted d-block">GSTIN</span><strong>{selectedVendor.gstin || '-'}</strong></div>
              <div className="col-md-3"><span className="text-muted d-block">Location</span><strong>{selectedVendor.city}, {selectedVendor.state}</strong></div>
              <div className="col-md-2"><span className="text-muted d-block">Supplies</span><strong>{selectedVendor.supplies || '-'}</strong></div>
              <div className="col-md-2"><span className="text-muted d-block">Credit Days</span><strong>{selectedVendor.credit_days ?? '-'}</strong></div>
            </div>
          )}

          {/* Bill To | Same as Bill To | Ship To */}
          <div className="row g-3 mb-3">
            {[{ k: 'bill_to', title: 'Bill To', cities: billCities, setCities: setBillCities }, { k: 'ship_to', title: 'Ship To', cities: shipCities, setCities: setShipCities }].map(({ k, title, cities, setCities }) => (
              <div key={k} className="col-md-6">
                <div className="border rounded p-3 h-100 bg-light">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h6 className="fw-bold mb-0 small text-primary">{title}</h6>
                    {k === 'ship_to' && (
                      <div className="form-check form-switch m-0">
                        <input className="form-check-input" type="checkbox" id="sameAsBill" checked={sameAsBill} onChange={(e) => {
                          setSameAsBill(e.target.checked);
                          if (e.target.checked) {
                            setForm({ ...form, ship_to: { ...form.bill_to } });
                            if (form.bill_to.state) loadCitiesFor(form.bill_to.state, setShipCities);
                          }
                        }} />
                        <label className="form-check-label small" htmlFor="sameAsBill">Same as Bill To</label>
                      </div>
                    )}
                  </div>
                  <div className="row g-2">
                    <div className="col-12"><input className="form-control form-control-sm" placeholder="Name *" value={form[k].name || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], name: e.target.value } })} required /></div>
                    <div className="col-12"><textarea className="form-control form-control-sm" rows={2} placeholder="Address *" value={form[k].address || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], address: e.target.value } })} required /></div>
                    <div className="col-6">
                      <select className="form-select form-select-sm" value={form[k].state || ''} onChange={(e) => { const st = e.target.value; setForm({ ...form, [k]: { ...form[k], state: st, city: '' } }); loadCitiesFor(st, setCities); }}>
                        <option value="">State...</option>
                        {lookups.states.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="col-6">
                      <select className="form-select form-select-sm" value={form[k].city || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], city: e.target.value } })}>
                        <option value="">City...</option>
                        {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                        {form[k].city && !cities.includes(form[k].city) && <option value={form[k].city}>{form[k].city}</option>}
                      </select>
                    </div>
                    <div className="col-4"><input className="form-control form-control-sm" placeholder="Pincode" value={form[k].pincode || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], pincode: e.target.value } })} /></div>
                    <div className="col-4"><input className="form-control form-control-sm" placeholder="GSTIN" value={form[k].gstin || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], gstin: e.target.value.toUpperCase() } })} /></div>
                    <div className="col-4"><input className="form-control form-control-sm" placeholder="Phone" value={form[k].phone || ''} onChange={(e) => setForm({ ...form, [k]: { ...form[k], phone: e.target.value } })} /></div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Overall Remark</label><textarea className="form-control form-control-sm" rows={2} value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Terms &amp; Conditions</label><textarea className="form-control form-control-sm" rows={2} value={form.terms_conditions} onChange={(e) => setForm({ ...form, terms_conditions: e.target.value })} /></div>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold mb-0 small">Select Items</h6>
            <button type="button" className="btn btn-xs btn-primary" onClick={() => setForm({ ...form, items: [...form.items, { item_id: '', category: '', brand: '', uom: '', hsn_code: '', quantity: 1, rate: 0, gst_percent: 18, remark: '' }] })}>+ Add Item</button>
          </div>
          <div className="table-responsive mb-3">
            <table className="table table-bordered table-sm align-middle mb-0" style={{ fontSize: 12.5 }}>
              <thead className="table-light"><tr><th>#</th><th>Item *</th><th>Brand</th><th>UOM</th><th>HSN</th><th>Qty *</th><th>Rate *</th><th>GST%</th><th className="text-end">Total</th><th>Remark</th><th></th></tr></thead>
              <tbody>
                {form.items.map((line, idx) => {
                  const lineTot = (Number(line.quantity) || 0) * (Number(line.rate) || 0);
                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td style={{ minWidth: 200 }}>
                        <select className="form-select form-select-sm" value={line.item_id} onChange={(e) => {
                          const it = lookups.items.find((x) => String(x.id) === e.target.value);
                          const next = [...form.items];
                          next[idx] = { ...next[idx], item_id: e.target.value, category: it?.category || '', brand: it?.brand || '', uom: it?.uom || '', hsn_code: it?.hsn_code || '', rate: it?.std_purchase_rate || 0, gst_percent: it?.gst_percentage || 18 };
                          setForm({ ...form, items: next });
                        }} required>
                          <option value="">-- Item --</option>
                          {lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name} ({it.category})</option>)}
                        </select>
                      </td>
                      <td><input className="form-control form-control-sm" value={line.brand} onChange={(e) => { const n = [...form.items]; n[idx].brand = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td><input className="form-control form-control-sm" style={{ width: 70 }} value={line.uom} onChange={(e) => { const n = [...form.items]; n[idx].uom = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td><input className="form-control form-control-sm" style={{ width: 85 }} value={line.hsn_code} onChange={(e) => { const n = [...form.items]; n[idx].hsn_code = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 75 }} value={line.quantity} onChange={(e) => { const n = [...form.items]; n[idx].quantity = e.target.value; setForm({ ...form, items: n }); }} required /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 90 }} value={line.rate} onChange={(e) => { const n = [...form.items]; n[idx].rate = e.target.value; setForm({ ...form, items: n }); }} required /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 65 }} value={line.gst_percent} onChange={(e) => { const n = [...form.items]; n[idx].gst_percent = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td className="text-end fw-semibold">₹{lineTot.toFixed(2)}</td>
                      <td><input className="form-control form-control-sm" value={line.remark} onChange={(e) => { const n = [...form.items]; n[idx].remark = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td>{form.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>&times;</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="row g-2 align-items-center p-2 border rounded bg-light mb-3 small">
            <div className="col-md-3">
              <label className="me-2 fw-semibold">GST Type:</label>
              <select className="form-select form-select-sm d-inline-block w-auto" value={form.gst_type} onChange={(e) => setForm({ ...form, gst_type: e.target.value })}>
                <option value="cgst_sgst">CGST/SGST</option>
                <option value="igst">IGST</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="me-1 fw-semibold">Round Off:</label>
              <input type="number" step="0.01" className="form-control form-control-sm d-inline-block" style={{ width: 80 }} value={form.round_off} onChange={(e) => setForm({ ...form, round_off: e.target.value })} />
            </div>
            <div className="col-md-7 text-end">
              Items: <strong>{form.items.length}</strong> &bull; Qty: <strong>{totalQty}</strong> &bull; Taxable: <strong>₹{taxableSum.toFixed(2)}</strong> &bull; GST: <strong>₹{taxSum.toFixed(2)}</strong> &bull; Grand Total: <strong className="text-success fs-6">₹{grandTotal.toFixed(2)}</strong>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">{editing ? 'Update Purchase Order' : 'Save Purchase Order'}</button></div>
        </form>
      </Modal>

      {/* View PO Modal (5 Tabs matching show.blade.php) */}
      <Modal open={Boolean(viewPo)} size="xl" title={`Purchase Order ${viewPo?.po_number || ''}`} onClose={() => setViewPo(null)}>
        {viewPo && (
          <>
            <ul className="nav nav-tabs mb-3">
              {[{ k: 'vendor', l: 'Vendor & Addresses' }, { k: 'items', l: `Items (${viewPo.items?.length || 0})` }, { k: 'invoices', l: `Invoices (${viewPo.invoices?.length || 0})` }, { k: 'inwards', l: `Inwards (${viewPo.grns?.length || 0})` }].map((t) => (
                <li key={t.k} className="nav-item"><button type="button" className={`nav-link ${viewTab === t.k ? 'active fw-bold' : ''}`} onClick={() => setViewTab(t.k)}>{t.l}</button></li>
              ))}
            </ul>
            {viewTab === 'vendor' && (
              <div className="row g-3 small">
                <div className="col-md-4"><div className="p-2 border rounded"><strong>Vendor:</strong> {viewPo.vendor_name}<br />GSTIN: {viewPo.vendor_gstin || '-'}<br />Location: {viewPo.vendor_city}, {viewPo.vendor_state}</div></div>
                <div className="col-md-4"><div className="p-2 border rounded"><strong>Bill To:</strong><br />{parseAddr(viewPo.bill_to).name}<br />{parseAddr(viewPo.bill_to).address}</div></div>
                <div className="col-md-4"><div className="p-2 border rounded"><strong>Ship To:</strong><br />{parseAddr(viewPo.ship_to).name}<br />{parseAddr(viewPo.ship_to).address}</div></div>
              </div>
            )}
            {viewTab === 'items' && (
              <table className="table table-sm"><thead className="table-light"><tr><th>Item</th><th>Qty</th><th>Received</th><th>Rate</th><th>GST%</th><th>Total</th></tr></thead>
                <tbody>{(viewPo.items || []).map((it) => <tr key={it.id}><td>{it.item_name}</td><td>{it.quantity} {it.uom}</td><td>{it.received_quantity}</td><td>₹{it.rate}</td><td>{it.gst_percent}%</td><td>₹{it.total_value}</td></tr>)}</tbody>
              </table>
            )}
            {viewTab === 'invoices' && (
              <table className="table table-sm"><thead className="table-light"><tr><th>System Ref</th><th>Invoice No</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>{(viewPo.invoices || []).map((inv) => <tr key={inv.id}><td>{inv.system_invoice_no}</td><td>{inv.invoice_number}</td><td>{inv.invoice_date}</td><td>₹{inv.total_amount}</td><td>{inv.status}</td></tr>)}</tbody>
              </table>
            )}
            {viewTab === 'inwards' && (
              <table className="table table-sm"><thead className="table-light"><tr><th>GRN No</th><th>Date</th><th>Vendor Inv</th><th>Value</th><th>Status</th></tr></thead>
                <tbody>{(viewPo.grns || []).map((g) => <tr key={g.id}><td>{g.grn_number}</td><td>{g.grn_date}</td><td>{g.vendor_invoice_no}</td><td>₹{g.invoice_value}</td><td>{g.status}</td></tr>)}</tbody>
              </table>
            )}
          </>
        )}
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
          { header: 'PO No', accessor: 'po_number' }, { header: 'Vendor', accessor: 'vendor_name' }, { header: 'Item', accessor: 'item_name' },
          { header: 'Category', accessor: 'category' }, { header: 'Brand', accessor: 'brand' }, { header: 'UOM', accessor: 'uom' },
          { header: 'Qty', accessor: 'quantity' }, { header: 'Received', accessor: 'received_quantity' },
          { header: 'Rate', accessor: 'rate', render: (r) => `₹${r.rate}` }, { header: 'Total', accessor: 'total_value', render: (r) => `₹${r.total_value}` },
          { header: 'PO Status', accessor: 'po_status' },
        ]}
      />
    </Layout>
  );
}

export function GrnPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [], purchaseOrders: [] });
  const [open, setOpen] = useState(false);
  const [viewGrn, setViewGrn] = useState(null);
  const [selectedPoIds, setSelectedPoIds] = useState([]);
  const [form, setForm] = useState({
    grn_number: '', vendor_id: '', vendor_name: '', grn_date: new Date().toISOString().slice(0, 10),
    vendor_invoice_no: '', invoice_date: new Date().toISOString().slice(0, 10), vehicle_lr_no: '', received_by: '', remark: '',
    items: [],
  });

  const load = () => api.get('/admin/grn').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/procurement/lookups').then((r) => setLookups(r.data)).catch(() => {}); }, []);

  const openCreateGrn = async () => {
    const nextRes = await api.get('/admin/grn/next-number').catch(() => ({ data: { grn_number: '' } }));
    setSelectedPoIds([]);
    setForm({
      grn_number: nextRes.data.grn_number || '', vendor_id: '', vendor_name: '',
      grn_date: new Date().toISOString().slice(0, 10), vendor_invoice_no: '',
      invoice_date: new Date().toISOString().slice(0, 10), vehicle_lr_no: '', received_by: '', remark: '',
      items: [],
    });
    setOpen(true);
  };

  const togglePoSelection = async (po) => {
    const exists = selectedPoIds.includes(po.id);
    if (!exists && form.vendor_id && String(form.vendor_id) !== String(po.vendor_id)) {
      Swal.fire('Different Vendor Not Allowed', 'All selected Purchase Orders must belong to the same vendor.', 'warning');
      return;
    }
    const nextIds = exists ? selectedPoIds.filter((x) => x !== po.id) : [...selectedPoIds, po.id];
    setSelectedPoIds(nextIds);
    if (nextIds.length === 0) {
      setForm((f) => ({ ...f, vendor_id: '', vendor_name: '', items: [] }));
      return;
    }
    const allItems = [];
    for (const pid of nextIds) {
      const r = await api.get(`/admin/purchase-orders/${pid}/po-details`);
      (r.data.items || []).forEach((it) => {
        const bal = Number(it.balance_qty ?? (Number(it.quantity) - Number(it.received_quantity || 0)));
        if (bal > 0) {
          allItems.push({
            purchase_order_item_id: it.id, item_id: it.item_id, item_name: it.item_name, oem_part_no: it.oem_part_no,
            po_qty: it.quantity, inwarded_qty: it.received_quantity || 0, balance_qty: bal,
            received_qty: bal, accepted_qty: bal, rejected_qty: 0, rejection_reason: '',
            rate: it.rate, gst_percent: it.gst_percent || 0, uom: it.uom, category: it.category, brand: it.brand, hsn_code: it.hsn_code,
          });
        }
      });
    }
    setForm((f) => ({ ...f, vendor_id: String(po.vendor_id), vendor_name: po.vendor_name, items: allItems }));
  };

  const tRecv = form.items.reduce((s, it) => s + (Number(it.received_qty) || 0), 0);
  const tAcc = form.items.reduce((s, it) => s + (Number(it.accepted_qty) || 0), 0);
  const tRej = form.items.reduce((s, it) => s + (Number(it.rejected_qty) || 0), 0);
  const tTaxable = form.items.reduce((s, it) => s + ((Number(it.accepted_qty) || 0) * (Number(it.rate) || 0)), 0);
  const tTotal = form.items.reduce((s, it) => {
    const val = (Number(it.accepted_qty) || 0) * (Number(it.rate) || 0);
    return s + val + (val * (Number(it.gst_percent) || 0)) / 100;
  }, 0);

  return (
    <Layout title="Inward (GRN)" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={openCreateGrn}>+ New Inward (GRN)</button>
      </div>
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/grn/export', 'inward-grn.xlsx')}
        columns={[
          { header: 'Inward No', accessor: 'grn_number', render: (r) => <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" onClick={async () => { const res = await api.get(`/admin/grn/${r.id}`); setViewGrn(res.data); }}>{r.grn_number}</button> },
          { header: 'Date', accessor: 'grn_date' }, { header: 'PO No', accessor: 'po_number' }, { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Vendor Invoice', accessor: 'vendor_invoice_no' }, { header: 'Invoice Value', accessor: 'invoice_value', render: (r) => `₹${r.invoice_value}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Approved' ? 'sm-badge-ok' : r.status === 'Rejected' ? 'sm-badge-danger' : 'sm-badge-warn'}`}>{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={async () => { const res = await api.get(`/admin/grn/${r.id}`); setViewGrn(res.data); }}>View</button>
                {r.status === 'Pending' && (
                  <>
                    <button type="button" className="btn btn-xs btn-success py-0" onClick={async () => { await api.post(`/admin/grn/${r.id}/approve`); load(); Swal.fire('Approved', 'Stock added to ledger.', 'success'); }}>Approve</button>
                    <button type="button" className="btn btn-xs btn-danger py-0" onClick={async () => {
                      const { value: rem } = await Swal.fire({ title: 'Reject Inward?', input: 'text', inputPlaceholder: 'Rejection remark...', showCancelButton: true });
                      if (rem !== undefined) { await api.post(`/admin/grn/${r.id}/reject`, { reject_remark: rem }); load(); }
                    }}>Reject</button>
                  </>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal open={open} size="xl" title="Create Inward (GRN)" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          await api.post('/admin/grn', { ...form, purchase_order_ids: selectedPoIds });
          setOpen(false);
          load();
          Swal.fire('Saved', 'Inward GRN created.', 'success');
        }}>
          <div className="row g-3 mb-3">
            <div className="col-md-3"><label className="form-label small fw-bold">Inward Number</label><input className="form-control bg-light fw-bold" value={form.grn_number} readOnly /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Inward Date *</label><input type="date" className="form-control" value={form.grn_date} onChange={(e) => setForm({ ...form, grn_date: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Vendor</label><input className="form-control bg-light" value={form.vendor_name} placeholder="Auto from PO" readOnly /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Vendor Invoice No *</label><input className="form-control" value={form.vendor_invoice_no} onChange={(e) => setForm({ ...form, vendor_invoice_no: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Invoice Date *</label><input type="date" className="form-control" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Vehicle / LR No.</label><input className="form-control" value={form.vehicle_lr_no} onChange={(e) => setForm({ ...form, vehicle_lr_no: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Received By</label><input className="form-control" value={form.received_by} onChange={(e) => setForm({ ...form, received_by: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Remark</label><input className="form-control" value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold">Select Purchase Order(s) (Same Vendor) *</label>
            <div className="d-flex flex-wrap gap-2 p-2 border rounded bg-light" style={{ maxHeight: 110, overflowY: 'auto' }}>
              {(lookups.purchaseOrders || []).map((po) => (
                <div key={po.id} className="form-check form-check-inline">
                  <input className="form-check-input" type="checkbox" id={`grn-po-${po.id}`} checked={selectedPoIds.includes(po.id)} onChange={() => togglePoSelection(po)} />
                  <label className="form-check-label small" htmlFor={`grn-po-${po.id}`}>{po.po_number} — {po.vendor_name}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="table-responsive mb-3">
            <table className="table table-bordered table-sm align-middle" style={{ fontSize: 12.5 }}>
              <thead className="table-light"><tr><th>#</th><th>Item</th><th className="text-end">PO Qty</th><th className="text-end">Balance</th><th>Received *</th><th>Accepted *</th><th>Rejected</th><th>Rejection Reason</th><th className="text-end">Rate</th><th className="text-end">Total</th></tr></thead>
              <tbody>
                {form.items.length === 0 ? <tr><td colSpan={10} className="text-center text-muted py-3">Select Purchase Order(s) above to load items.</td></tr> : form.items.map((line, idx) => {
                  const val = (Number(line.accepted_qty) || 0) * (Number(line.rate) || 0);
                  const tot = val + (val * (Number(line.gst_percent) || 0)) / 100;
                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>{line.item_name}</td>
                      <td className="text-end">{line.po_qty}</td>
                      <td className="text-end">{line.balance_qty}</td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 75 }} value={line.received_qty} onChange={(e) => { const n = [...form.items]; n[idx].received_qty = e.target.value; n[idx].accepted_qty = e.target.value; n[idx].rejected_qty = 0; setForm({ ...form, items: n }); }} required /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 75 }} value={line.accepted_qty} onChange={(e) => { const n = [...form.items]; n[idx].accepted_qty = e.target.value; n[idx].rejected_qty = Math.max(0, Number(n[idx].received_qty || 0) - Number(e.target.value || 0)); setForm({ ...form, items: n }); }} required /></td>
                      <td className="text-end text-danger fw-bold">{line.rejected_qty}</td>
                      <td><input className="form-control form-control-sm" placeholder="Reason if rejected" value={line.rejection_reason} onChange={(e) => { const n = [...form.items]; n[idx].rejection_reason = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td className="text-end">₹{line.rate}</td>
                      <td className="text-end fw-semibold">₹{tot.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="table-light fw-bold"><tr><td colSpan={4} className="text-end">Totals:</td><td className="text-primary">{tRecv}</td><td className="text-success">{tAcc}</td><td className="text-danger text-end">{tRej}</td><td colSpan={2} className="text-end">Taxable: ₹{tTaxable.toFixed(2)}</td><td className="text-end text-success">₹{tTotal.toFixed(2)}</td></tr></tfoot>
            </table>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Save Inward</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(viewGrn)} size="xl" title={`Inward ${viewGrn?.grn_number || ''}`} onClose={() => setViewGrn(null)}>
        {viewGrn && (
          <>
            <div className="row g-2 mb-3 small">
              <div className="col-md-3"><strong>Vendor:</strong> {viewGrn.vendor_name}</div>
              <div className="col-md-3"><strong>GRN Date:</strong> {viewGrn.grn_date}</div>
              <div className="col-md-3"><strong>Invoice No:</strong> {viewGrn.vendor_invoice_no}</div>
              <div className="col-md-3"><strong>Status:</strong> {viewGrn.status}</div>
            </div>
            <table className="table table-sm"><thead className="table-light"><tr><th>Item</th><th>Received</th><th>Accepted</th><th>Rejected</th><th>Rate</th><th>Taxable</th></tr></thead>
              <tbody>{(viewGrn.items || []).map((it) => <tr key={it.id}><td>{it.item_name}</td><td>{it.received_qty}</td><td>{it.accepted_qty}</td><td>{it.rejected_qty}</td><td>₹{it.rate}</td><td>₹{it.taxable_value}</td></tr>)}</tbody>
            </table>
          </>
        )}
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
          { header: 'GRN No', accessor: 'grn_number' }, { header: 'Date', accessor: 'grn_date' }, { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Item', accessor: 'item_name' }, { header: 'Received', accessor: 'received_qty' }, { header: 'Accepted', accessor: 'accepted_qty' },
          { header: 'Rejected', accessor: 'rejected_qty' }, { header: 'Rate', accessor: 'rate', render: (r) => `₹${r.rate}` }, { header: 'Status', accessor: 'grn_status' },
        ]}
      />
    </Layout>
  );
}

export function PurchaseInvoicesPage() {
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({ vendors: [], items: [], purchaseOrders: [] });
  const [open, setOpen] = useState(false);
  const [viewInv, setViewInv] = useState(null);
  const [roundSign, setRoundSign] = useState('-');
  const [roundVal, setRoundVal] = useState('0.00');
  const [form, setForm] = useState({
    system_invoice_no: '', vendor_id: '', purchase_order_id: '', invoice_number: '',
    invoice_date: new Date().toISOString().slice(0, 10), gst_type: 'cgst_sgst', remark: '',
    items: [{ item_id: '', invoiced_quantity: 1, po_quantity: 1, rate: 0, gst_percent: 18, category: '', brand: '', uom: '', hsn_code: '' }],
  });

  const load = () => api.get('/admin/purchase-invoices').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); api.get('/admin/procurement/lookups').then((r) => setLookups(r.data)); }, []);

  const openCreateInvoice = async () => {
    const nextRes = await api.get('/admin/purchase-invoices/next-number').catch(() => ({ data: { system_invoice_no: '' } }));
    setRoundSign('-');
    setRoundVal('0.00');
    setForm({
      system_invoice_no: nextRes.data.system_invoice_no || '',
      vendor_id: '', purchase_order_id: '', invoice_number: '',
      invoice_date: new Date().toISOString().slice(0, 10), gst_type: 'cgst_sgst', remark: '',
      items: [{ item_id: '', invoiced_quantity: 1, po_quantity: 1, rate: 0, gst_percent: 18, category: '', brand: '', uom: '', hsn_code: '' }],
    });
    setOpen(true);
  };

  const handlePoLink = async (poId) => {
    if (!poId) { setForm((f) => ({ ...f, purchase_order_id: '' })); return; }
    const res = await api.get(`/admin/purchase-orders/${poId}`);
    const po = res.data;
    setForm((f) => ({
      ...f,
      purchase_order_id: String(poId),
      vendor_id: String(po.vendor_id || f.vendor_id),
      gst_type: po.gst_type || f.gst_type,
      items: (po.items || []).map((it) => ({
        purchase_order_item_id: it.id, item_id: String(it.item_id), category: it.category || '', brand: it.brand || '',
        uom: it.uom || '', hsn_code: it.hsn_code || '', po_quantity: it.quantity, invoiced_quantity: it.quantity, rate: it.rate, gst_percent: it.gst_percent || 18,
      })),
    }));
  };

  const taxableSum = form.items.reduce((s, it) => s + ((Number(it.invoiced_quantity) || 0) * (Number(it.rate) || 0)), 0);
  const taxSum = form.items.reduce((s, it) => s + (((Number(it.invoiced_quantity) || 0) * (Number(it.rate) || 0) * (Number(it.gst_percent) || 0)) / 100), 0);
  const signedRound = (roundSign === '-' ? -1 : 1) * (Number(roundVal) || 0);
  const netTotal = taxableSum + taxSum + signedRound;

  return (
    <Layout title="Purchase Invoices" category="Procurement">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-navy" onClick={openCreateInvoice}>+ New Purchase Invoice</button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'System Inv No', accessor: 'system_invoice_no', render: (r) => <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" onClick={async () => { const res = await api.get(`/admin/purchase-invoices/${r.id}`); setViewInv(res.data); }}>{r.system_invoice_no}</button> },
          { header: 'Vendor Inv No', accessor: 'invoice_number' }, { header: 'Date', accessor: 'invoice_date' }, { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Total', accessor: 'total_amount', render: (r) => `₹${r.total_amount}` }, { header: 'Paid', accessor: 'paid_amount', render: (r) => `₹${r.paid_amount}` },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
          {
            header: 'Action',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={async () => { const res = await api.get(`/admin/purchase-invoices/${r.id}`); setViewInv(res.data); }}>View</button>
                {r.status !== 'Cancelled' && <button type="button" className="btn btn-xs btn-outline-danger py-0" onClick={async () => { await api.post(`/admin/purchase-invoices/${r.id}/cancel`); load(); }}>Cancel</button>}
              </div>
            ),
          },
        ]}
      />

      <Modal open={open} size="xl" title="Record Purchase Invoice" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          await api.post('/admin/purchase-invoices', { ...form, round_off: signedRound });
          setOpen(false);
          load();
          Swal.fire('Saved', 'Purchase invoice recorded.', 'success');
        }}>
          <div className="row g-3 mb-3">
            <div className="col-md-3"><label className="form-label small fw-bold">System Ref No.</label><input className="form-control bg-light fw-bold" value={form.system_invoice_no} readOnly /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Vendor Invoice No *</label><input className="form-control" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Invoice Date *</label><input type="date" className="form-control" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Vendor *</label><select className="form-select" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} required><option value="">-- Vendor --</option>{lookups.vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Linked Purchase Order</label><select className="form-select" value={form.purchase_order_id} onChange={(e) => handlePoLink(e.target.value)}><option value="">-- Optional PO --</option>{(lookups.purchaseOrders || []).map((p) => <option key={p.id} value={p.id}>{p.po_number} - {p.vendor_name}</option>)}</select></div>
            <div className="col-md-4"><label className="form-label small fw-bold">GST Type</label><select className="form-select" value={form.gst_type} onChange={(e) => setForm({ ...form, gst_type: e.target.value })}><option value="cgst_sgst">CGST/SGST</option><option value="igst">IGST</option></select></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Notes / Remark</label><input className="form-control" value={form.remark} onChange={(e) => setForm({ ...form, remark: e.target.value })} /></div>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold small mb-0">Items</h6>
            <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => setForm({ ...form, items: [...form.items, { item_id: '', invoiced_quantity: 1, po_quantity: 1, rate: 0, gst_percent: 18, category: '', brand: '', uom: '', hsn_code: '' }] })}>+ Add Item</button>
          </div>
          <div className="table-responsive mb-3">
            <table className="table table-bordered table-sm align-middle" style={{ fontSize: 12.5 }}>
              <thead className="table-light"><tr><th>Item *</th><th>HSN</th><th>PO Qty</th><th>Invoiced Qty *</th><th>Rate *</th><th>GST%</th><th className="text-end">Total</th><th></th></tr></thead>
              <tbody>
                {form.items.map((line, idx) => {
                  const val = (Number(line.invoiced_quantity) || 0) * (Number(line.rate) || 0);
                  const tot = val + (val * (Number(line.gst_percent) || 0)) / 100;
                  return (
                    <tr key={idx}>
                      <td><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const it = lookups.items.find((x) => String(x.id) === e.target.value); const n = [...form.items]; n[idx] = { ...n[idx], item_id: e.target.value, rate: it?.std_purchase_rate || 0, gst_percent: it?.gst_percentage || 18, hsn_code: it?.hsn_code || '', uom: it?.uom || '', brand: it?.brand || '', category: it?.category || '' }; setForm({ ...form, items: n }); }} required><option value="">-- Item --</option>{lookups.items.map((it) => <option key={it.id} value={it.id}>{it.item_name}</option>)}</select></td>
                      <td><input className="form-control form-control-sm" style={{ width: 85 }} value={line.hsn_code} onChange={(e) => { const n = [...form.items]; n[idx].hsn_code = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td className="text-end">{line.po_quantity || '-'}</td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 80 }} value={line.invoiced_quantity} onChange={(e) => { const n = [...form.items]; n[idx].invoiced_quantity = e.target.value; setForm({ ...form, items: n }); }} required /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 90 }} value={line.rate} onChange={(e) => { const n = [...form.items]; n[idx].rate = e.target.value; setForm({ ...form, items: n }); }} required /></td>
                      <td><input type="number" step="0.01" className="form-control form-control-sm" style={{ width: 70 }} value={line.gst_percent} onChange={(e) => { const n = [...form.items]; n[idx].gst_percent = e.target.value; setForm({ ...form, items: n }); }} /></td>
                      <td className="text-end fw-semibold">₹{tot.toFixed(2)}</td>
                      <td>{form.items.length > 1 && <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>&times;</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 border rounded bg-light mb-3 small">
            <div className="row g-2 align-items-center">
              <div className="col-md-3">Taxable: <strong>₹{taxableSum.toFixed(2)}</strong></div>
              <div className="col-md-3">{form.gst_type === 'igst' ? `IGST: ₹${taxSum.toFixed(2)}` : `CGST: ₹${(taxSum / 2).toFixed(2)} + SGST: ₹${(taxSum / 2).toFixed(2)}`}</div>
              <div className="col-md-3 d-flex align-items-center gap-1">
                Round Off:
                <button type="button" className={`btn btn-xs ${roundSign === '-' ? 'btn-danger' : 'btn-success'}`} onClick={() => setRoundSign(roundSign === '-' ? '+' : '-')}>{roundSign}</button>
                <input type="number" step="0.01" min="0" className="form-control form-control-sm" style={{ width: 75 }} value={roundVal} onChange={(e) => setRoundVal(e.target.value)} />
              </div>
              <div className="col-md-3 text-end">Net Total: <strong className="text-success fs-6">₹{netTotal.toFixed(2)}</strong></div>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-navy">Create Invoice</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(viewInv)} size="xl" title={`Invoice ${viewInv?.system_invoice_no || ''}`} onClose={() => setViewInv(null)}>
        {viewInv && (
          <>
            <div className="row g-2 mb-3 small">
              <div className="col-md-3"><strong>Vendor Inv:</strong> {viewInv.invoice_number}</div>
              <div className="col-md-3"><strong>Vendor:</strong> {viewInv.vendor_name}</div>
              <div className="col-md-3"><strong>PO:</strong> {viewInv.po_number || '-'}</div>
              <div className="col-md-3"><strong>Total:</strong> ₹{viewInv.total_amount}</div>
            </div>
            <table className="table table-sm mb-3"><thead className="table-light"><tr><th>Item</th><th>Qty</th><th>Rate</th><th>GST%</th><th>Total</th></tr></thead>
              <tbody>{(viewInv.items || []).map((it) => <tr key={it.id}><td>{it.item_name}</td><td>{it.invoiced_quantity}</td><td>₹{it.rate}</td><td>{it.gst_percent}%</td><td>₹{it.total_value}</td></tr>)}</tbody>
            </table>
            <h6 className="fw-bold small">Payment History</h6>
            <table className="table table-sm mb-0"><thead className="table-light"><tr><th>Date</th><th>Amount</th><th>Paid By</th><th>Remarks</th></tr></thead>
              <tbody>{(viewInv.payments || []).map((p) => <tr key={p.id}><td>{p.payment_date}</td><td>₹{p.amount}</td><td>{p.paid_by_name || '-'}</td><td>{p.remarks || '-'}</td></tr>)}</tbody>
            </table>
          </>
        )}
      </Modal>
    </Layout>
  );
}

export function PaymentRegisterPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total_payments: 0, total_paid_amount: 0, against_invoices: 0, on_account: 0, vendors_paid: 0 });
  const [vendors, setVendors] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ vendor_id: '', payment_type: '', date_from: '', date_to: '' });

  const [open, setOpen] = useState(false);
  const [openInvoices, setOpenInvoices] = useState([]);
  const [allocations, setAllocations] = useState({}); // { invId: { checked, amount } }
  const [form, setForm] = useState({ vendor_id: '', amount: '', payment_date: new Date().toISOString().slice(0, 10), remarks: '' });
  const [viewPayment, setViewPayment] = useState(null);

  const load = (f = filters) => {
    const qs = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) qs.append(k, v); });
    api.get(`/admin/payments?${qs.toString()}`).then((r) => {
      setRows(r.data.data || []);
      setSummary(r.data.summary || {});
    });
  };
  useEffect(() => { load(filters); api.get('/admin/procurement/lookups').then((r) => setVendors(r.data.vendors || [])); }, []);

  const handleVendorChange = async (vid) => {
    setForm({ ...form, vendor_id: vid, amount: '' });
    setAllocations({});
    if (!vid) { setOpenInvoices([]); return; }
    const res = await api.get(`/admin/payments/vendors/${vid}/open-invoices`);
    setOpenInvoices(res.data.data || []);
  };

  const selectedAllocatedSum = Object.values(allocations).filter((a) => a.checked).reduce((s, a) => s + (Number(a.amount) || 0), 0);

  const handleSavePayment = async (e) => {
    e.preventDefault();
    const allocList = Object.entries(allocations).filter(([, a]) => a.checked && Number(a.amount) > 0).map(([invId, a]) => ({ invoice_id: Number(invId), amount: Number(a.amount) }));
    await api.post('/admin/payments/on-account', {
      vendor_id: form.vendor_id,
      payment_date: form.payment_date,
      remarks: form.remarks,
      amount: allocList.length > 0 ? selectedAllocatedSum : form.amount,
      allocations: allocList,
    });
    setOpen(false);
    load(filters);
    Swal.fire('Recorded', 'Vendor payment saved.', 'success');
  };

  return (
    <Layout title="Payment Register" category="Procurement">
      <div className="stat-kpi-grid mb-3">
        <div className="stat-kpi-card"><div className="kpi-label">Total Payments</div><div className="kpi-value">{summary.total_payments || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Total Paid Amount</div><div className="kpi-value text-success">₹{Number(summary.total_paid_amount || 0).toFixed(2)}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Against Invoices</div><div className="kpi-value text-primary">{summary.against_invoices || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">On Account</div><div className="kpi-value text-warning">{summary.on_account || 0}</div></div>
        <div className="stat-kpi-card"><div className="kpi-label">Vendors Paid</div><div className="kpi-value text-secondary">{summary.vendors_paid || 0}</div></div>
      </div>

      <div className="sm-card p-3 mb-3">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div><h6 className="fw-bold mb-0">Payment Register</h6><small className="text-muted">Payments made to vendors against invoices or on account</small></div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-navy-outline" onClick={() => setShowFilters((s) => !s)}><i className="fa-solid fa-filter me-1" /> Filter</button>
            <button type="button" className="btn btn-sm btn-navy" onClick={() => { setForm({ vendor_id: '', amount: '', payment_date: new Date().toISOString().slice(0, 10), remarks: '' }); setOpenInvoices([]); setAllocations({}); setOpen(true); }}>+ On Account Payment</button>
          </div>
        </div>
        {showFilters && (
          <div className="row g-2 pt-3 mt-2 border-top align-items-end">
            <div className="col-md-3"><label className="form-label small mb-1">Vendor</label><select className="form-select form-select-sm" value={filters.vendor_id} onChange={(e) => { const n = { ...filters, vendor_id: e.target.value }; setFilters(n); load(n); }}><option value="">All Vendors</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-2"><label className="form-label small mb-1">Type</label><select className="form-select form-select-sm" value={filters.payment_type} onChange={(e) => { const n = { ...filters, payment_type: e.target.value }; setFilters(n); load(n); }}><option value="">All Payments</option><option value="invoice">Against Invoice</option><option value="on_account">On Account</option></select></div>
            <div className="col-md-2"><label className="form-label small mb-1">From</label><input type="date" className="form-control form-control-sm" value={filters.date_from} onChange={(e) => { const n = { ...filters, date_from: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><label className="form-label small mb-1">To</label><input type="date" className="form-control form-control-sm" value={filters.date_to} onChange={(e) => { const n = { ...filters, date_to: e.target.value }; setFilters(n); load(n); }} /></div>
            <div className="col-md-2"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { const r = { vendor_id: '', payment_type: '', date_from: '', date_to: '' }; setFilters(r); load(r); }}>Reset</button></div>
          </div>
        )}
      </div>

      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/payments/export', 'vendor-payments.xlsx')}
        columns={[
          { header: 'Date', accessor: 'payment_date' }, { header: 'Invoice', accessor: 'invoice_number', render: (r) => r.invoice_number || <span className="badge bg-warning text-dark">On Account</span> },
          { header: 'System Ref', accessor: 'system_invoice_no' }, { header: 'Vendor', accessor: 'vendor_name' },
          { header: 'Amount', accessor: 'amount', render: (r) => <strong className="text-success">₹{r.amount}</strong> },
          { header: 'Paid By', accessor: 'paid_by_name' }, { header: 'Remarks', accessor: 'remarks' },
          { header: 'Action', render: (r) => <button type="button" className="btn btn-xs btn-outline-secondary py-0" onClick={() => setViewPayment(r)}>View</button> },
        ]}
      />

      <Modal open={open} size="xl" title="Record On Account / Invoice Payment" onClose={() => setOpen(false)}>
        <form onSubmit={handleSavePayment}>
          <div className="row g-3 mb-3">
            <div className="col-md-5"><label className="form-label small fw-bold">Select Vendor *</label><select className="form-select" value={form.vendor_id} onChange={(e) => handleVendorChange(e.target.value)} required><option value="">-- Vendor --</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
            <div className="col-md-3"><label className="form-label small fw-bold">Payment Date *</label><input type="date" className="form-control" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Remarks</label><input className="form-control" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
          </div>

          {openInvoices.length > 0 && (
            <div className="table-responsive border rounded mb-3" style={{ maxHeight: 240 }}>
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light"><tr><th>Sel</th><th>Invoice No</th><th>Date</th><th className="text-end">Total</th><th className="text-end">Paid</th><th className="text-end">Balance</th><th style={{ width: 150 }}>Amount to Pay ₹</th></tr></thead>
                <tbody>
                  {openInvoices.map((inv) => {
                    const bal = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
                    const a = allocations[inv.id] || { checked: false, amount: bal.toFixed(2) };
                    return (
                      <tr key={inv.id}>
                        <td><input type="checkbox" className="form-check-input" checked={a.checked} onChange={(e) => setAllocations({ ...allocations, [inv.id]: { checked: e.target.checked, amount: a.amount || bal.toFixed(2) } })} /></td>
                        <td className="fw-semibold">{inv.invoice_number}</td><td>{inv.invoice_date}</td>
                        <td className="text-end">₹{inv.total_amount}</td><td className="text-end">₹{inv.paid_amount}</td><td className="text-end text-danger fw-bold">₹{bal.toFixed(2)}</td>
                        <td><input type="number" step="0.01" className="form-control form-control-sm" value={a.amount} disabled={!a.checked} onChange={(e) => setAllocations({ ...allocations, [inv.id]: { ...a, amount: e.target.value } })} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold">{selectedAllocatedSum > 0 ? 'Allocated Total (₹)' : 'On Account Amount (₹) *'}</label>
              <input type="number" step="0.01" className="form-control" value={selectedAllocatedSum > 0 ? selectedAllocatedSum.toFixed(2) : form.amount} readOnly={selectedAllocatedSum > 0} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Close</button><button type="submit" className="btn btn-success">Record Payment</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(viewPayment)} title="Payment Details" onClose={() => setViewPayment(null)}>
        {viewPayment && (
          <div className="row g-3 small">
            <div className="col-6"><span className="text-muted d-block">Invoice</span><strong>{viewPayment.invoice_number || 'On Account'}</strong></div>
            <div className="col-6"><span className="text-muted d-block">Invoice Date</span><strong>{viewPayment.invoice_date || '-'}</strong></div>
            <div className="col-6"><span className="text-muted d-block">System Ref</span><strong>{viewPayment.system_invoice_no || '-'}</strong></div>
            <div className="col-6"><span className="text-muted d-block">Vendor</span><strong>{viewPayment.vendor_name}</strong></div>
            <div className="col-6"><span className="text-muted d-block">Payment Date</span><strong>{viewPayment.payment_date}</strong></div>
            <div className="col-6"><span className="text-muted d-block">Amount Paid</span><strong className="text-success">₹{viewPayment.amount}</strong></div>
            <div className="col-6"><span className="text-muted d-block">Paid By</span><strong>{viewPayment.paid_by_name || '-'}</strong></div>
            <div className="col-12"><span className="text-muted d-block">Remarks</span><div className="p-2 border rounded bg-light">{viewPayment.remarks || '-'}</div></div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
