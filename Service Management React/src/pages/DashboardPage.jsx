import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async (p = period, f = fromDate, t = toDate) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (p) params.set('period', p);
      if (f) params.set('from_date', f);
      if (t) params.set('to_date', t);
      const res = await api.get(`/admin/dashboard?${params.toString()}`);
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard('', '', '');
  }, []);

  const kpis = data
    ? [
        { label: 'Total Vehicles (PM)', val: data.totalVehicles, sub: 'Active tracked fleet', color: 'primary', icon: 'fa-solid fa-truck' },
        { label: 'PM Overdue', val: data.pmOverdue, sub: 'Immediate service required', color: 'danger', icon: 'fa-solid fa-triangle-exclamation' },
        { label: 'PM Due Soon', val: data.pmDueSoon, sub: 'Approaching due threshold', color: 'warning', icon: 'fa-solid fa-clock' },
        { label: 'In Workshop', val: data.inWorkshop, sub: `On Road: ${data.onRoad}`, color: 'info', icon: 'fa-solid fa-screwdriver-wrench' },
        { label: 'Open Job Cards', val: data.openJobCards, sub: `Pending Bookings: ${data.pendingServiceBookings}`, color: 'success', icon: 'fa-solid fa-id-card' },
        { label: 'Workshop Machines', val: data.workshopMachines, sub: `Overdue: ${data.machinesOverdue} | Due 7d: ${data.machinesDueThisWeek}`, color: 'secondary', icon: 'fa-solid fa-gears' },
        { label: 'Open MWOs', val: data.openMwos, sub: 'Machine work orders active', color: 'dark', icon: 'fa-solid fa-industry' },
        { label: 'Pending Part Requests', val: data.pendingPartRequests, sub: 'Awaiting store issue', color: 'warning', icon: 'fa-solid fa-boxes-packing' },
      ]
    : [];

  return (
    <Layout title="Dashboard" category="Admin Portal">
      <div className="sm-card p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <h4 className="fw-bold mb-1 text-dark">Workshop &amp; Fleet Overview</h4>
          <div className="text-muted small">
            Live snapshot across PM Scheduler, Job Cards, Machine Maintenance, and Inventory
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <select
            className="form-select form-select-sm"
            style={{ width: 150 }}
            value={period}
            onChange={(e) => {
              const p = e.target.value;
              setPeriod(p);
              if (p !== 'custom') fetchDashboard(p, '', '');
            }}
          >
            <option value="">All Time (Live)</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="custom">Custom Range</option>
          </select>
          {period === 'custom' && (
            <>
              <input type="date" className="form-control form-control-sm" style={{ width: 145 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <input type="date" className="form-control form-control-sm" style={{ width: 145 }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
              <button type="button" className="btn btn-sm btn-primary" onClick={() => fetchDashboard('custom', fromDate, toDate)}>
                Apply
              </button>
            </>
          )}
        </div>
      </div>

      {loading && !data ? (
        <div className="text-center py-5 text-muted">Loading dashboard metrics...</div>
      ) : (
        <>
          <div className="sm-kpi-grid mb-4">
            {kpis.map((k) => (
              <div key={k.label} className="sm-kpi-card">
                <div className="d-flex justify-content-between align-items-start">
                  <span className="text-muted fw-semibold" style={{ fontSize: 13 }}>{k.label}</span>
                  <span className={`badge bg-${k.color}-subtle text-${k.color} p-2`}>
                    <i className={k.icon} />
                  </span>
                </div>
                <div className="sm-kpi-number">{k.val ?? 0}</div>
                <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="sm-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Urgent PM Vehicles</h6>
                  <Link to="/pm-schedulers" className="btn btn-sm btn-outline-primary">View All</Link>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                    <thead className="table-light">
                      <tr>
                        <th>Truck No</th>
                        <th>Model</th>
                        <th>Level</th>
                        <th>Odometer</th>
                        <th>Next Due KM</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.vehiclePmRows || []).length === 0 ? (
                        <tr><td colSpan={6} className="text-center text-muted py-3">No PM rows in this period.</td></tr>
                      ) : (
                        data.vehiclePmRows.map((r) => (
                          <tr key={r.id}>
                            <td className="fw-semibold">{r.truck_no}</td>
                            <td>{r.make_model}</td>
                            <td><span className="badge bg-info-subtle text-info">{r.level}</span></td>
                            <td>{r.odometer}</td>
                            <td>{r.next_due_km}</td>
                            <td>
                              <span className={`sm-badge ${r.status === 'Overdue' ? 'sm-badge-danger' : r.status === 'Due Soon' ? 'sm-badge-warn' : 'sm-badge-ok'}`}>
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="sm-card p-3 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Machine Maintenance Alerts</h6>
                  <Link to="/workshop-machines" className="btn btn-sm btn-outline-primary">Machines</Link>
                </div>
                {(data?.machineAlerts || []).length === 0 ? (
                  <div className="text-muted small py-2">No upcoming machine alerts.</div>
                ) : (
                  <div className="list-group list-group-flush">
                    {data.machineAlerts.map((m) => (
                      <div key={m.id} className="list-group-item px-0 d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-semibold small">{m.asset_code} - {m.machine_tool}</div>
                          <div className="text-muted" style={{ fontSize: 11.5 }}>Next Due: {m.next_due} ({m.location})</div>
                        </div>
                        <span className={`sm-badge ${m.days_to_due < 0 ? 'sm-badge-danger' : 'sm-badge-warn'}`}>
                          {m.days_to_due < 0 ? `${Math.abs(m.days_to_due)}d overdue` : `${m.days_to_due}d left`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm-card p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Recent Job Cards</h6>
                  <Link to="/job-cards" className="btn btn-sm btn-outline-primary">All Job Cards</Link>
                </div>
                {(data?.recentJobCards || []).length === 0 ? (
                  <div className="text-muted small py-2">No job cards created yet.</div>
                ) : (
                  <div className="list-group list-group-flush">
                    {data.recentJobCards.map((jc) => (
                      <Link key={jc.id} to={`/job-cards/${jc.id}/edit`} className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-semibold small text-primary">{jc.job_card_no} &bull; {jc.truck_no}</div>
                          <div className="text-muted" style={{ fontSize: 11.5 }}>{jc.level} | {jc.time_in}</div>
                        </div>
                        <span className="sm-badge sm-badge-info">{jc.status}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
