import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showFilter, setShowFilter] = useState(false);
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

  const totalVehicles = Number(data?.totalVehicles || 0);
  const pmOk = Number(data?.pmOk || 0);
  const pmDueSoon = Number(data?.pmDueSoon || 0);
  const pmOverdue = Number(data?.pmOverdue || 0);
  const pct = (count) => (totalVehicles > 0 ? Math.round((count / totalVehicles) * 100) : 0);

  const splitMakeModel = (mm) => {
    const s = String(mm || '').trim();
    if (!s) return ['N/A', 'N/A'];
    const idx = s.indexOf(' ');
    return idx > 0 ? [s.slice(0, idx), s.slice(idx + 1)] : [s, 'N/A'];
  };

  const todayDisplay = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');

  return (
    <Layout title="Workshop Dashboard" category="Admin Portal">
      <div className="dashboard-wrapper">
        {/* HEADER matching Laravel dashboard.blade.php */}
        <div className="dashboard-header">
          <div className="dashboard-header-left">
            <div className="breadcrumb-text">Admin Portal / Workshop</div>
            <h1 className="dashboard-title">Workshop Dashboard</h1>
            <div className="dashboard-subtitle">
              Vehicle maintenance, preventive maintenance and workshop operations overview
            </div>
          </div>

          <div className="d-flex flex-column align-items-end gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-sm btn-navy-outline"
                onClick={() => setShowFilter((s) => !s)}
              >
                <i className="bi bi-funnel me-1" /> Filter
              </button>
              {data?.isFiltered && (
                <button
                  type="button"
                  className="btn btn-sm btn-navy-outline"
                  onClick={() => {
                    setPeriod('');
                    setFromDate('');
                    setToDate('');
                    fetchDashboard('', '', '');
                  }}
                >
                  Reset
                </button>
              )}
              <div className="dashboard-date">
                <i className="bi bi-calendar3 me-1" />
                {data?.isFiltered
                  ? `${data.fromDate || 'Start'} to ${data.toDate || 'Today'}`
                  : `Data as on ${todayDisplay}`}
              </div>
            </div>

            {showFilter && (
              <div className="p-2 rounded border bg-light d-flex align-items-end gap-2 flex-wrap">
                <div>
                  <label className="form-label small fw-semibold mb-1">Date Range</label>
                  <select
                    className="form-select form-select-sm"
                    value={period}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPeriod(v);
                      if (v !== 'custom') fetchDashboard(v, '', '');
                    }}
                  >
                    <option value="">All Time (Live)</option>
                    <option value="today">Today</option>
                    <option value="yesterday">Yesterday</option>
                    <option value="this_week">This Week</option>
                    <option value="this_month">This Month</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                {period === 'custom' && (
                  <>
                    <div>
                      <label className="form-label small fw-semibold mb-1">From</label>
                      <input type="date" className="form-control form-control-sm" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold mb-1">To</label>
                      <input type="date" className="form-control form-control-sm" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                    </div>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-sm btn-navy"
                  onClick={() => fetchDashboard(period || 'custom', fromDate, toDate)}
                >
                  <i className="bi bi-funnel me-1" /> Apply
                </button>
              </div>
            )}
          </div>
        </div>

        {loading && !data ? (
          <div className="text-center py-5 text-muted">Loading workshop dashboard...</div>
        ) : (
          <>
            {/* 5 KPI CARDS matching Laravel kpi-grid */}
            <div className="kpi-grid">
              <Link className="drill-link" to="/pm-schedulers">
                <div className="kpi-card blue">
                  <div className="kpi-top">
                    <div className="kpi-label">Total Vehicles</div>
                    <div className="kpi-icon"><i className="bi bi-truck" /></div>
                  </div>
                  <div className="kpi-number">{totalVehicles.toLocaleString()}</div>
                  <div className="kpi-description">Vehicles under service management</div>
                </div>
              </Link>

              <Link className="drill-link" to="/job-cards">
                <div className="kpi-card purple">
                  <div className="kpi-top">
                    <div className="kpi-label">In Workshop</div>
                    <div className="kpi-icon"><i className="bi bi-tools" /></div>
                  </div>
                  <div className="kpi-number">{Number(data?.inWorkshop || 0).toLocaleString()}</div>
                  <div className="kpi-description">
                    {data?.isFiltered ? 'Vehicles taken in on job cards in this period' : 'Vehicles currently under job cards'}
                  </div>
                </div>
              </Link>

              <Link className="drill-link" to="/pm-schedulers">
                <div className="kpi-card orange">
                  <div className="kpi-top">
                    <div className="kpi-label">PM Due Soon</div>
                    <div className="kpi-icon"><i className="bi bi-clock-history" /></div>
                  </div>
                  <div className="kpi-number">{pmDueSoon.toLocaleString()}</div>
                  <div className="kpi-description">Preventive maintenance approaching</div>
                </div>
              </Link>

              <Link className="drill-link" to="/pm-schedulers">
                <div className="kpi-card red">
                  <div className="kpi-top">
                    <div className="kpi-label">PM Overdue</div>
                    <div className="kpi-icon"><i className="bi bi-exclamation-triangle" /></div>
                  </div>
                  <div className="kpi-number">{pmOverdue.toLocaleString()}</div>
                  <div className="kpi-description">Immediate maintenance attention</div>
                </div>
              </Link>

              <Link className="drill-link" to="/workshop-machines">
                <div className="kpi-card navy">
                  <div className="kpi-top">
                    <div className="kpi-label">Workshop Machines</div>
                    <div className="kpi-icon"><i className="bi bi-gear-wide-connected" /></div>
                  </div>
                  <div className="kpi-number">{Number(data?.workshopMachines || 0).toLocaleString()}</div>
                  <div className="kpi-description">
                    {Number(data?.machinesOverdue || 0) > 0
                      ? `${data.machinesOverdue} overdue for maintenance`
                      : 'Machines and tools registered'}
                  </div>
                </div>
              </Link>
            </div>

            {/* ROW 2: PM HEALTH SUMMARY + WORKSHOP SUMMARY */}
            <div className="dashboard-row">
              <div className="dashboard-panel">
                <div className="panel-header">
                  <h2 className="panel-title">PM Health Summary</h2>
                  <span className="panel-subtitle">{pct(pmOk)}% of {totalVehicles} vehicles on schedule</span>
                </div>
                <div className="panel-body">
                  <Link className="drill-link" to="/pm-schedulers">
                    <div className="summary-item">
                      <div className="summary-top">
                        <span className="summary-name">PM within schedule</span>
                        <span className="summary-number">{pmOk}</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill progress-green" style={{ width: `${pct(pmOk)}%` }} />
                      </div>
                      <div className="summary-note">Vehicles currently meeting PM schedule</div>
                    </div>
                  </Link>

                  <Link className="drill-link" to="/pm-schedulers">
                    <div className="summary-item">
                      <div className="summary-top">
                        <span className="summary-name">PM due soon</span>
                        <span className="summary-number">{pmDueSoon}</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill progress-orange" style={{ width: `${pct(pmDueSoon)}%` }} />
                      </div>
                      <div className="summary-note">Plan workshop capacity in advance</div>
                    </div>
                  </Link>

                  <Link className="drill-link" to="/pm-schedulers">
                    <div className="summary-item">
                      <div className="summary-top">
                        <span className="summary-name">PM overdue</span>
                        <span className="summary-number">{pmOverdue}</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill progress-red" style={{ width: `${pct(pmOverdue)}%` }} />
                      </div>
                      <div className="summary-note">
                        {pmOverdue > 0 ? 'Requires immediate attention' : 'Nothing overdue right now'}
                      </div>
                    </div>
                  </Link>

                  <div className="quick-grid mt-2">
                    <Link className="drill-link" to="/preventive-maintenance-plans">
                      <div className="quick-box">
                        <div className="quick-label">Average PM Interval</div>
                        <div className="quick-value">
                          {data?.avgIntervalKm ? `${(Number(data.avgIntervalKm) / 1000).toFixed(1)}K` : 'N/A'}
                        </div>
                        <div className="quick-small">kilometres</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/preventive-maintenance-plans">
                      <div className="quick-box">
                        <div className="quick-label">PM Plans</div>
                        <div className="quick-value">{(data?.activePlans || []).length}</div>
                        <div className="quick-small">active plans</div>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>

              <div className="dashboard-panel">
                <div className="panel-header">
                  <h2 className="panel-title">Workshop Summary</h2>
                  <span className="panel-subtitle">Overview</span>
                </div>
                <div className="panel-body">
                  <div className="quick-grid">
                    <Link className="drill-link" to="/pm-schedulers">
                      <div className="quick-box">
                        <div className="quick-label">Total Assets</div>
                        <div className="quick-value">{totalVehicles.toLocaleString()}</div>
                        <div className="quick-small">Scheduled vehicles</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/pm-schedulers">
                      <div className="quick-box">
                        <div className="quick-label">On Road</div>
                        <div className="quick-value">{Number(data?.onRoad || 0).toLocaleString()}</div>
                        <div className="quick-small">Not under a job card</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/job-cards">
                      <div className="quick-box">
                        <div className="quick-label">Workshop</div>
                        <div className="quick-value">{Number(data?.inWorkshop || 0).toLocaleString()}</div>
                        <div className="quick-small">Vehicles under job cards</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/pm-schedulers">
                      <div className="quick-box">
                        <div className="quick-label">PM Due</div>
                        <div className="quick-value">{(pmDueSoon + pmOverdue).toLocaleString()}</div>
                        <div className="quick-small">Due + overdue</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/workshop-machines">
                      <div className="quick-box">
                        <div className="quick-label">Machines</div>
                        <div className="quick-value">{Number(data?.workshopMachines || 0).toLocaleString()}</div>
                        <div className="quick-small">Workshop equipment</div>
                      </div>
                    </Link>
                    <Link className="drill-link" to="/machine-maintenance-records">
                      <div className="quick-box">
                        <div className="quick-label">Machine Alerts</div>
                        <div className="quick-value">
                          {(Number(data?.machinesOverdue || 0) + Number(data?.machinesDueThisWeek || 0)).toLocaleString()}
                        </div>
                        <div className="quick-small">Overdue + due this week</div>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* ROW 3: VEHICLE PM OVERVIEW TABLE (exact 12 Laravel columns) */}
            <div className="dashboard-panel mb-3">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Vehicle PM Overview</h2>
                  <div className="panel-subtitle">Most urgent first &bull; km to next service</div>
                </div>
                <Link className="panel-link" to="/pm-schedulers">
                  View all {totalVehicles} vehicles <i className="bi bi-arrow-right-short" />
                </Link>
              </div>
              <div className="table-responsive">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Registration No</th>
                      <th>Make</th>
                      <th>Model</th>
                      <th>Deployment</th>
                      <th>Level</th>
                      <th>Odometer (km)</th>
                      <th>Last PM</th>
                      <th>Next PM Due</th>
                      <th>Km to Due</th>
                      <th>Days to Due</th>
                      <th>PM Status</th>
                      <th>Availability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.vehiclePmRows || []).length === 0 ? (
                      <tr>
                        <td colSpan={12} className="text-center text-muted py-4">
                          No PM schedules yet &mdash; add one from the <Link to="/pm-schedulers">PM Scheduler</Link>.
                        </td>
                      </tr>
                    ) : (
                      data.vehiclePmRows.map((truck) => {
                        const [mk, md] = splitMakeModel(truck.make_model);
                        const inShop = String(truck.availability || '').toLowerCase().includes('workshop');
                        return (
                          <tr key={truck.id}>
                            <td>
                              <Link to="/job-cards" className="text-decoration-none">
                                <span className="registration">{truck.truck_no}</span>
                              </Link>
                            </td>
                            <td>{mk}</td>
                            <td>{md}</td>
                            <td>{truck.deployment || 'N/A'}</td>
                            <td>{truck.level || 'N/A'}</td>
                            <td>{Number(truck.odometer || 0).toLocaleString()}</td>
                            <td>{truck.last_pm_date || 'N/A'}</td>
                            <td>{truck.next_due_date || 'N/A'}</td>
                            <td>{Number(truck.km_to_due || 0).toLocaleString()}</td>
                            <td>{truck.days_to_due != null ? truck.days_to_due : 'N/A'}</td>
                            <td>
                              <span
                                className={`status-badge ${
                                  truck.status === 'Overdue'
                                    ? 'status-overdue'
                                    : truck.status === 'Due Soon'
                                    ? 'status-due'
                                    : 'status-ok'
                                }`}
                              >
                                {truck.status || 'OK'}
                              </span>
                            </td>
                            <td>
                              <span className={`status-badge ${inShop ? 'status-workshop' : 'status-road'}`}>
                                {truck.availability || 'N/A'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ROW 4: BOTTOM 2-COLUMN GRID */}
            <div className="bottom-grid">
              <div className="dashboard-panel">
                <div className="panel-header">
                  <h2 className="panel-title">Workshop Machine Alerts</h2>
                  <span className="panel-subtitle">{data?.workshopMachines || 0} machines</span>
                </div>
                <div className="panel-body p-0">
                  <table className="machine-table">
                    <thead>
                      <tr>
                        <th>Asset</th>
                        <th>Machine / Tool</th>
                        <th>Next Due</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.machineAlerts || []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center text-muted py-4">No machine alerts right now.</td>
                        </tr>
                      ) : (
                        data.machineAlerts.map((m) => (
                          <tr key={m.id}>
                            <td><strong style={{ color: '#173b70' }}>{m.asset_code}</strong></td>
                            <td>{m.machine_tool}</td>
                            <td>{m.next_due || 'N/A'}</td>
                            <td>
                              <span
                                className={`status-badge ${
                                  m.maintenance_status === 'Overdue'
                                    ? 'status-overdue'
                                    : m.maintenance_status === 'Due this week'
                                    ? 'status-due'
                                    : 'status-ok'
                                }`}
                              >
                                {m.maintenance_status || 'Scheduled'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="dashboard-panel">
                <div className="panel-header">
                  <h2 className="panel-title">Preventive Maintenance Plans</h2>
                  <span className="panel-subtitle">
                    {(data?.activePlans || []).length} {(data?.activePlans || []).length === 1 ? 'plan' : 'plans'}
                  </span>
                </div>
                <div className="panel-body">
                  {(data?.activePlans || []).length === 0 ? (
                    <div className="text-center text-muted py-4">
                      No active plans. Add one in <Link to="/preventive-maintenance-plans">Preventive Maintenance Plan</Link>.
                    </div>
                  ) : (
                    data.activePlans.map((plan) => {
                      let mods = [];
                      try {
                        mods = Array.isArray(plan.applicable_models) ? plan.applicable_models : JSON.parse(plan.applicable_models || '[]');
                      } catch {
                        mods = plan.applicable_models ? [plan.applicable_models] : [];
                      }
                      return (
                        <div key={plan.id} className="plan-box">
                          <div className="plan-code">PM Plan #{plan.id}</div>
                          <div className="plan-model">{mods.length ? mods.join(' / ') : 'All models'}</div>
                          <div className="plan-info">
                            <div className="plan-info-item">
                              Interval
                              <strong>{Number(plan.interval_km || 0).toLocaleString()} km</strong>
                            </div>
                            <div className="plan-info-item">
                              Time
                              <strong>{plan.interval_days || 0} days</strong>
                            </div>
                            <div className="plan-info-item">
                              Levels
                              <strong>
                                A / B (every {plan.pm_b_every_nth_service}) / C (every {plan.pm_c_every_nth_service})
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
