import React, { useEffect, useState } from 'react';
import api, { downloadBlob } from '../api/client';
import DataTable from '../components/DataTable';
import Layout from '../components/Layout';

const REPORT_CONFIG = {
  'vehicle-service': {
    title: 'Vehicle Service Report',
    endpoint: '/admin/reports/vehicle-service',
    exportUrl: '/admin/reports/vehicle-service/export',
    filename: 'vehicle-service-report.xlsx',
    columns: [
      { header: 'Job Card', accessor: 'job_card_no' },
      { header: 'Truck No', accessor: 'truck_no' },
      { header: 'Model', accessor: 'make_model' },
      { header: 'Level', accessor: 'level' },
      { header: 'Status', accessor: 'status' },
      { header: 'Parts Cost', accessor: 'parts_cost', render: (r) => `₹${r.parts_cost}` },
      { header: 'Labour Cost', accessor: 'labour_cost', render: (r) => `₹${r.labour_cost}` },
      { header: 'Total', accessor: 'total_cost', render: (r) => <strong>₹{r.total_cost}</strong> },
    ],
  },
  'parts-history': {
    title: 'Parts History Report',
    endpoint: '/admin/reports/parts-history',
    exportUrl: '/admin/reports/parts-history/export',
    filename: 'parts-history.xlsx',
    columns: [
      { header: 'Job Card', accessor: 'job_card_no' },
      { header: 'Truck No', accessor: 'truck_no' },
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Qty', accessor: 'qty' },
      { header: 'Status', accessor: 'status' },
      { header: 'Sale Value', accessor: 'sale_value', render: (r) => `₹${r.sale_value || 0}` },
      { header: 'GST', accessor: 'gst_amount', render: (r) => `₹${r.gst_amount || 0}` },
    ],
  },
  'mechanic-monthly': {
    title: 'Mechanic Monthly Report',
    endpoint: '/admin/reports/mechanic-monthly',
    exportUrl: '/admin/reports/mechanic-monthly/export',
    filename: 'mechanic-monthly.xlsx',
    columns: [
      { header: 'Code', accessor: 'mechanic_id' },
      { header: 'Mechanic', accessor: 'name' },
      { header: 'Skill', accessor: 'primary_skill' },
      { header: 'Shift', accessor: 'shift' },
      { header: 'Tasks', accessor: 'tasks_count' },
      { header: 'Total Hours', accessor: 'total_hrs' },
      { header: 'Earned (INR)', accessor: 'earned', render: (r) => <strong>₹{r.earned || 0}</strong> },
    ],
  },
  inventory: {
    title: 'Inventory Report',
    endpoint: '/admin/reports/inventory',
    exportUrl: '/admin/reports/inventory/export',
    filename: 'inventory-report.xlsx',
    columns: [
      { header: 'Code', accessor: 'item_id' },
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Category', accessor: 'category' },
      { header: 'Brand', accessor: 'brand' },
      { header: 'Stock Qty', accessor: 'stock_qty' },
      { header: 'Rate', accessor: 'std_purchase_rate', render: (r) => `₹${r.std_purchase_rate}` },
      { header: 'Stock Value', accessor: 'stock_value', render: (r) => <strong>₹{r.stock_value}</strong> },
    ],
  },
  'inward-grn': {
    title: 'Inward GRN Transaction Report',
    endpoint: '/admin/reports/inward-grn',
    exportUrl: '/admin/reports/inward-grn/export',
    filename: 'inward-grn-report.xlsx',
    columns: [
      { header: 'Txn No', accessor: 'transaction_no' },
      { header: 'Date', accessor: 'transaction_date' },
      { header: 'GRN No', accessor: 'source_no' },
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Qty', accessor: 'quantity' },
      { header: 'Balance', accessor: 'balance_quantity' },
    ],
  },
  issuance: {
    title: 'Issuance Transaction Report',
    endpoint: '/admin/reports/issuance',
    exportUrl: '/admin/reports/issuance/export',
    filename: 'issuance-report.xlsx',
    columns: [
      { header: 'Txn No', accessor: 'transaction_no' },
      { header: 'Date', accessor: 'transaction_date' },
      { header: 'Source Type', accessor: 'source_type' },
      { header: 'Source No', accessor: 'source_no' },
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Qty', accessor: 'quantity' },
    ],
  },
  'workshop-consumables': {
    title: 'Workshop Consumables Usage',
    endpoint: '/admin/reports/workshop-consumables',
    exportUrl: '/admin/reports/workshop-consumables/export',
    filename: 'workshop-consumables.xlsx',
    columns: [
      { header: 'Item Name', accessor: 'item_name' },
      { header: 'Category', accessor: 'category' },
      { header: 'UOM', accessor: 'uom' },
      { header: 'Total Issued', accessor: 'total_issued' },
      { header: 'Transactions', accessor: 'txns_count' },
    ],
  },
  'profit-loss': {
    title: 'Profit & Loss Report',
    endpoint: '/admin/reports/profit-loss',
    exportUrl: '/admin/reports/profit-loss/export',
    filename: 'profit-loss-report.xlsx',
    columns: [
      { header: 'Job Card', accessor: 'ref_no' },
      { header: 'Truck', accessor: 'asset_ref' },
      { header: 'Status', accessor: 'status' },
      { header: 'Parts Rev', accessor: 'parts_revenue', render: (r) => `₹${r.parts_revenue}` },
      { header: 'Labour Rev', accessor: 'labour_revenue', render: (r) => `₹${r.labour_revenue}` },
      { header: 'Total Rev', accessor: 'revenue', render: (r) => `₹${r.revenue}` },
      { header: 'Total Cost', accessor: 'cost', render: (r) => `₹${r.cost}` },
      { header: 'Net Profit', accessor: 'profit', render: (r) => <strong className={Number(r.profit) >= 0 ? 'text-success' : 'text-danger'}>₹{r.profit}</strong> },
    ],
  },
};

export default function ReportsPage({ reportKey }) {
  const cfg = REPORT_CONFIG[reportKey] || REPORT_CONFIG['vehicle-service'];
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(cfg.endpoint)
      .then((res) => {
        setRows(res.data.data || []);
        setSummary(res.data.summary || null);
      })
      .finally(() => setLoading(false));
  }, [reportKey]);

  return (
    <Layout title={cfg.title} category="Reports & Analytics">
      {summary && (
        <div className="row g-3 mb-3">
          {Object.entries(summary).map(([k, v]) => (
            <div key={k} className="col-md-4">
              <div className="sm-card p-3">
                <div className="text-muted text-uppercase small fw-semibold">{k.replace(/_/g, ' ')}</div>
                <div className="fs-4 fw-bold text-primary">₹{v}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <DataTable
        columns={cfg.columns}
        data={rows}
        loading={loading}
        onExport={() => downloadBlob(cfg.exportUrl, cfg.filename)}
      />
    </Layout>
  );
}
