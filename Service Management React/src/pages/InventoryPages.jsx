import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

export function CurrentStockPage() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    source_type: 'opening', stock_entry_date: new Date().toISOString().slice(0, 10), overall_remark: '',
    items: [{ item_id: '', stock_action: 'add', quantity: 1, remark: '' }],
  });

  const load = () => api.get('/admin/current-stocks').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Item / Spare Parts Inventory" category="Inventory & Store">
      <div className="d-flex justify-content-end mb-3">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(true)}>
          <i className="bi bi-sliders me-1" /> Stock Manage (Opening / Adjustment)
        </button>
      </div>
      <DataTable
        data={rows}
        columns={[
          { header: 'Code', accessor: 'item_id' },
          { header: 'Item Name', accessor: 'item_name', render: (r) => <strong>{r.item_name}</strong> },
          { header: 'Category', accessor: 'category' },
          { header: 'Brand', accessor: 'brand' },
          { header: 'UOM', accessor: 'uom' },
          { header: 'New Stock', accessor: 'current_stock', render: (r) => <span className={`sm-badge ${Number(r.current_stock) <= Number(r.reorder_level || 0) ? 'sm-badge-danger' : 'sm-badge-ok'}`}>{r.current_stock}</span> },
          { header: 'Used Stock', accessor: 'used_stock' },
          { header: 'Purchase Rate', accessor: 'std_purchase_rate', render: (r) => `₹${r.std_purchase_rate || 0}` },
        ]}
      />
      <Modal open={open} title="Stock Manage (Opening Stock / Adjustment)" onClose={() => setOpen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await api.post('/admin/current-stocks/manage', form);
            setOpen(false);
            await load();
            Swal.fire('Success', res.data.message, 'success');
          } catch (err) {
            Swal.fire('Error', err.response?.data?.message || 'Failed to update stock', 'error');
          }
        }}>
          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Entry Type</label>
              <select className="form-select" value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value })}>
                <option value="opening">Opening Stock</option>
                <option value="adjustment">Stock Adjustment</option>
              </select>
            </div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Date</label><input type="date" className="form-control" value={form.stock_entry_date} onChange={(e) => setForm({ ...form, stock_entry_date: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label small fw-semibold">Remark</label><input className="form-control" value={form.overall_remark} onChange={(e) => setForm({ ...form, overall_remark: e.target.value })} /></div>
          </div>
          {form.items.map((line, idx) => (
            <div key={idx} className="row g-2 mb-2">
              <div className="col-md-5"><select className="form-select form-select-sm" value={line.item_id} onChange={(e) => { const n = [...form.items]; n[idx].item_id = e.target.value; setForm({ ...form, items: n }); }} required><option value="">-- Item --</option>{rows.map((it) => <option key={it.id} value={it.id}>{it.item_name} (Curr: {it.current_stock})</option>)}</select></div>
              {form.source_type === 'adjustment' && (
                <div className="col-md-2"><select className="form-select form-select-sm" value={line.stock_action} onChange={(e) => { const n = [...form.items]; n[idx].stock_action = e.target.value; setForm({ ...form, items: n }); }}><option value="add">Add (+)</option><option value="deduct">Deduct (-)</option></select></div>
              )}
              <div className="col-md-2"><input type="number" step="0.01" className="form-control form-control-sm" value={line.quantity} onChange={(e) => { const n = [...form.items]; n[idx].quantity = e.target.value; setForm({ ...form, items: n }); }} required /></div>
              <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Line remark" value={line.remark} onChange={(e) => { const n = [...form.items]; n[idx].remark = e.target.value; setForm({ ...form, items: n }); }} /></div>
            </div>
          ))}
          <button type="button" className="btn btn-sm btn-outline-primary mb-3" onClick={() => setForm({ ...form, items: [...form.items, { item_id: '', stock_action: 'add', quantity: 1, remark: '' }] })}>+ Add Row</button>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Post Stock Entry</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function StockTransactionsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/stock-transactions').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Stock Movement" category="Inventory & Store">
      <DataTable
        data={rows}
        columns={[
          { header: 'Txn No', accessor: 'transaction_no' },
          { header: 'Date', accessor: 'transaction_date' },
          { header: 'Entry Type', accessor: 'entry_type' },
          { header: 'Source No', accessor: 'source_no' },
          { header: 'Item', accessor: 'item_name' },
          { header: 'Action', accessor: 'stock_action', render: (r) => <span className={`sm-badge ${r.stock_action === 'add' ? 'sm-badge-ok' : 'sm-badge-danger'}`}>{r.stock_action}</span> },
          { header: 'Qty', accessor: 'quantity' },
          { header: 'Balance', accessor: 'balance_quantity' },
        ]}
      />
    </Layout>
  );
}

export function OpeningStocksPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/opening-stocks').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Opening Stock" category="Inventory & Store">
      <DataTable
        data={rows}
        columns={[
          { header: 'Opening No', accessor: 'opening_stock_no' },
          { header: 'Date', accessor: 'stock_entry_date' },
          { header: 'Total Items', accessor: 'total_items' },
          { header: 'Total Qty', accessor: 'total_quantity' },
          { header: 'Remark', accessor: 'overall_remark' },
          { header: 'Created By', accessor: 'created_by_name' },
        ]}
      />
    </Layout>
  );
}

export function StockAdjustmentsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/stock-adjustments').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Stock Adjustment" category="Inventory & Store">
      <DataTable
        data={rows}
        columns={[
          { header: 'Adjustment No', accessor: 'adjustment_no' },
          { header: 'Date', accessor: 'stock_entry_date' },
          { header: 'Total Items', accessor: 'total_items' },
          { header: 'Added Qty', accessor: 'total_added_quantity' },
          { header: 'Deducted Qty', accessor: 'total_deducted_quantity' },
          { header: 'Remark', accessor: 'overall_remark' },
        ]}
      />
    </Layout>
  );
}

export function PartRequestsPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get('/admin/part-requests').then((r) => setRows(r.data.data || [])); }, []);
  return (
    <Layout title="Part Requests" category="Inventory & Store">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/part-requests/export', 'part-requests.xlsx')}
        columns={[
          { header: 'Job Card', accessor: 'job_card_no' },
          { header: 'Truck', accessor: 'truck_no' },
          { header: 'Item', accessor: 'item_name' },
          { header: 'Qty', accessor: 'qty' },
          { header: 'Status', accessor: 'status', render: (r) => <span className={`sm-badge ${r.status === 'Issued' ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{r.status}</span> },
          { header: 'Requested By', accessor: 'requested_by_name' },
          { header: 'Issued By', accessor: 'issued_by_name' },
        ]}
      />
    </Layout>
  );
}

export function PartReturnsPage() {
  const [rows, setRows] = useState([]);
  const load = () => api.get('/admin/part-returns').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, []);
  return (
    <Layout title="Return Parts Verification" category="Inventory & Store">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/part-returns/export', 'part-returns.xlsx')}
        columns={[
          { header: 'Return No', accessor: 'return_no' },
          { header: 'Type', accessor: 'return_type' },
          { header: 'Source No', accessor: 'source_no' },
          { header: 'Mechanic', accessor: 'mechanic_name' },
          { header: 'Status', accessor: 'status', render: (r) => <span className="sm-badge sm-badge-info">{r.status}</span> },
          {
            header: 'Actions',
            render: (r) => r.status === 'Submitted' && (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-success py-0" onClick={async () => { await api.post(`/admin/part-returns/${r.id}/receive`); load(); }}>Receive</button>
                <button type="button" className="btn btn-xs btn-danger py-0" onClick={async () => { await api.post(`/admin/part-returns/${r.id}/reject`, {}); load(); }}>Reject</button>
              </div>
            ),
          },
        ]}
      />
    </Layout>
  );
}

export function ScrapMastersPage() {
  const [rows, setRows] = useState([]);
  const load = () => api.get('/admin/scrap-masters').then((r) => setRows(r.data.data || []));
  useEffect(() => { load(); }, []);

  const dispose = async (row, mode) => {
    const { value: formValues } = await Swal.fire({
      title: mode === 'sell' ? 'Sell Scrap Item' : 'Dispose as Scrap',
      html: `<input id="sqty" class="swal2-input" placeholder="Qty" value="${row.qty - (row.disposed_qty || 0)}"><input id="srate" class="swal2-input" placeholder="Rate (INR)" value="0">`,
      showCancelButton: true,
      preConfirm: () => ({ qty: document.getElementById('sqty').value, rate: document.getElementById('srate').value }),
    });
    if (formValues) {
      await api.post(`/admin/scrap-masters/${row.id}/${mode}`, formValues);
      load();
    }
  };

  return (
    <Layout title="Scrap Management" category="Inventory & Store">
      <DataTable
        data={rows}
        onExport={() => downloadBlob('/admin/scrap-masters/export', 'scrap-masters.xlsx')}
        columns={[
          { header: 'Scrap No', accessor: 'scrap_no' },
          { header: 'Item Name', accessor: 'item_name' },
          { header: 'Qty', accessor: 'qty' },
          { header: 'Disposed', accessor: 'disposed_qty' },
          { header: 'Condition', accessor: 'condition' },
          { header: 'Status', accessor: 'status' },
          {
            header: 'Actions',
            render: (r) => (
              <div className="d-flex gap-1">
                <button type="button" className="btn btn-xs btn-success py-0" onClick={() => dispose(r, 'sell')}>Sell</button>
                <button type="button" className="btn btn-xs btn-secondary py-0" onClick={() => dispose(r, 'scrap')}>Scrap</button>
              </div>
            ),
          },
        ]}
      />
    </Layout>
  );
}
