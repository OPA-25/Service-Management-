import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const MENU_GROUPS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: 'fa-solid fa-gauge-high',
    to: '/dashboard',
    perm: 'Dashboard-index',
  },
  {
    key: 'vehicles',
    label: 'Vehicle Masters',
    icon: 'fa-solid fa-truck',
    children: [
      { label: 'Connected Vehicle', to: '/vehicles', perm: 'VehicleMaster-index' },
      { label: 'Non Connected Vehicle Master', to: '/non-connected-vehicles', perm: 'NonConnectedVehicleMaster-index' },
    ],
  },
  {
    key: 'service',
    label: 'Service & Maintenance',
    icon: 'fa-solid fa-gears',
    children: [
      { label: 'PM Scheduler', to: '/pm-schedulers', perm: 'PmScheduler-index' },
      { label: 'Book Service', to: '/book-services', perm: 'BookService-index' },
      { label: 'Job Cards', to: '/job-cards', perm: 'JobCard-index' },
      { label: 'Vehicle Service History', to: '/vehicle-service-history', perm: 'VehicleServiceHistory-index' },
      { label: 'Machine Work Orders (MWO)', to: '/machine-work-orders', perm: 'MachineWorkOrder-index' },
      { label: 'Machine Maintenance Record', to: '/machine-maintenance-records', perm: 'MachineMaintenanceRecord-index' },
      { label: 'Mechanic Work Details', to: '/mechanic-work-details', perm: 'MechanicWorkDetail-index' },
      { label: 'Mechanic Availability', to: '/mechanic-availability', perm: 'JobCard-index' },
      { label: 'Mechanic Timer Watch', to: '/mechanic-timer-watch', perm: 'JobCard-index' },
    ],
  },
  {
    key: 'procurement',
    label: 'Procurement',
    icon: 'fa-solid fa-cart-shopping',
    children: [
      { label: 'Purchase Orders', to: '/purchase-orders', perm: 'PurchaseOrder-index' },
      { label: 'Purchase Order Items', to: '/purchase-order-items', perm: 'PurchaseOrderItem-index' },
      { label: 'Inward', to: '/grn', perm: 'Grn-index' },
      { label: 'Inward Items', to: '/inward-items', perm: 'InwardItem-index' },
      { label: 'Purchase Invoices', to: '/purchase-invoices', perm: 'PurchaseInvoice-index' },
      { label: 'Payment Register', to: '/payments', perm: 'PaymentRegister-index' },
    ],
  },
  {
    key: 'inventory',
    label: 'Inventory & Store',
    icon: 'fa-solid fa-warehouse',
    children: [
      { label: 'Item / Spare Parts Inventory', to: '/current-stocks', perm: 'CurrentStock-index' },
      { label: 'Stock Movement', to: '/stock-transactions', perm: 'StockTransaction-index' },
      { label: 'Stock Adjustment', to: '/stock-adjustments', perm: 'StockAdjustment-index' },
      { label: 'Opening Stock', to: '/opening-stocks', perm: 'OpeningStock-index' },
      { label: 'Part Requests', to: '/part-requests', perm: 'PartRequest-index' },
      { label: 'Return Parts Verification', to: '/part-returns', perm: 'PartReturn-index' },
      { label: 'Scrap Management', to: '/scrap-masters', perm: 'ScrapMaster-index' },
    ],
  },
  {
    key: 'masters',
    label: 'Masters',
    icon: 'fa-solid fa-cubes',
    children: [
      { heading: 'Vehicle Masters' },
      { label: 'Make Master', to: '/make-masters', perm: 'MakeMaster-index' },
      { label: 'Model Master', to: '/model-masters', perm: 'ModelMaster-index' },
      { heading: 'Mechanic Masters' },
      { label: 'Mechanic Master', to: '/mechanic-masters', perm: 'MechanicMaster-index' },
      { label: 'Mechanic Skill Master', to: '/mechanic-skill-masters', perm: 'MechanicSkillMaster-index' },
      { heading: 'Workshop & Machine Masters' },
      { label: 'Workshop Machine Master', to: '/workshop-machines', perm: 'WorkshopMachine-index' },
      { label: 'Machine Category', to: '/categories', perm: 'Category-index' },
      { label: 'Machine Store Location', to: '/store-locations', perm: 'StoreLocation-index' },
      { heading: 'Service Masters' },
      { label: 'Labour Task Master', to: '/labour-task-masters', perm: 'LabourTaskMaster-index' },
      { label: 'Checklist Master', to: '/checklist-masters', perm: 'ChecklistMaster-index' },
      { label: 'Cost Master', to: '/cost-masters', perm: 'CostMaster-index' },
      { label: 'Service Type Master', to: '/pm-level-masters', perm: 'ServiceTypeMaster-index' },
      { label: 'PM Parts Kit Master', to: '/pm-parts-kit-masters', perm: 'PmPartsKitMaster-index' },
      { label: 'PM Plans', to: '/preventive-maintenance-plans', perm: 'PmLevelMaster-index' },
      { label: 'Mechanic PM Work Master', to: '/mechanic-pm-work-masters', perm: 'MechanicPmWorkMaster-index' },
      { heading: 'Commercial Masters' },
      { label: 'Vendor Master', to: '/vendor-masters', perm: 'VendorMaster-index' },
      { label: 'Item Master', to: '/item-masters', perm: 'ItemMaster-index' },
    ],
  },
  {
    key: 'reports',
    label: 'Reports & Analytics',
    icon: 'fa-solid fa-chart-column',
    children: [
      { label: 'Vehicle Service Report', to: '/reports/vehicle-service', perm: 'VehicleServiceReport-index' },
      { label: 'Parts History', to: '/reports/parts-history', perm: 'PartsHistory-index' },
      { label: 'Mechanic Monthly', to: '/reports/mechanic-monthly', perm: 'MechanicMonthlyReport-index' },
      { label: 'Inventory Report', to: '/reports/inventory', perm: 'InventoryReport-index' },
      { label: 'Inward Transaction Report', to: '/reports/inward-grn', perm: 'InwardTransactionReport-index' },
      { label: 'Issuance Transaction Report', to: '/reports/issuance', perm: 'IssuanceTransactionReport-index' },
      { label: 'Workshop Consumables Usage', to: '/reports/workshop-consumables', perm: 'WorkshopConsumablesUsage-index' },
      { label: 'Profit & Loss Report', to: '/reports/profit-loss', perm: 'PL-index' },
    ],
  },
  {
    key: 'admin',
    label: 'Administration',
    icon: 'fa-solid fa-user-group',
    children: [
      { label: 'Users', to: '/users', perm: 'User-index' },
      { label: 'Roles & Permissions', to: '/roles', perm: 'Role-index' },
    ],
  },
  {
    key: 'audit',
    label: 'Audit Logs',
    icon: 'fa-solid fa-clipboard-list',
    to: '/audit-logs',
    perm: 'AuditLog-index',
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: 'fa-solid fa-gear',
    children: [
      { label: 'Company Settings', to: '/company-settings', perm: 'Setting-company' },
    ],
  },
];

export default function Layout({ title = 'Dashboard', category = 'Admin Portal', children }) {
  const { user, branding, logout, can } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuFilter, setMenuFilter] = useState('');
  const [openGroups, setOpenGroups] = useState({});
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    document.title = `${title} - ${branding.companyName || 'Admin Portal'}`;
  }, [title, branding.companyName]);

  const initials = useMemo(() => {
    const name = user?.name || 'Admin';
    return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('');
  }, [user]);

  const handleGlobalSearch = async (val) => {
    setGlobalQuery(val);
    if (val.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await api.get(`/admin/global-search?q=${encodeURIComponent(val.trim())}`);
      setSearchResults(res.data);
    } catch {
      setSearchResults(null);
    }
  };

  const toggleGroup = (key) => setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const filteredMenu = useMemo(() => {
    const q = menuFilter.trim().toLowerCase();
    return MENU_GROUPS.map((g) => {
      if (g.to) {
        if (!can(g.perm)) return null;
        if (q && !g.label.toLowerCase().includes(q)) return null;
        return g;
      }
      const rawChildren = g.children || [];
      if (!q) {
        const visibleItems = rawChildren.filter((c) => !c.heading ? can(c.perm) : true);
        if (!visibleItems.some((c) => !c.heading)) return null;
        // Strip empty headings
        const cleaned = visibleItems.filter((item, idx) => {
          if (!item.heading) return true;
          const next = visibleItems[idx + 1];
          return next && !next.heading;
        });
        return { ...g, children: cleaned };
      }
      const matched = rawChildren.filter(
        (c) => !c.heading && can(c.perm) && (c.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q))
      );
      if (matched.length === 0) return null;
      return { ...g, children: matched };
    }).filter(Boolean);
  }, [menuFilter, can]);

  return (
    <div>
      {/* Header matching Laravel header.blade.php */}
      <header className={`sm-header ${sidebarCollapsed ? 'expanded' : ''}`}>
        <div className="d-flex align-items-center gap-3">
          <button
            className="sm-toggle-btn"
            type="button"
            onClick={() => {
              if (window.innerWidth < 1200) setMobileOpen((m) => !m);
              else setSidebarCollapsed((s) => !s);
            }}
            aria-label="Toggle navigation"
          >
            <i className="bi bi-list" />
          </button>
          <div className="sm-breadcrumbs d-none d-sm-flex">
            <span className="sm-bc-category">{category} /</span>
            <h1 className="sm-page-title">{title}</h1>
          </div>
        </div>

        <div className="d-flex align-items-center gap-3">
          <div className="sm-topbar-search d-none d-md-block">
            <i className="bi bi-search search-icon" />
            <input
              type="text"
              placeholder="Search truck no, job card, item code..."
              value={globalQuery}
              onChange={(e) => handleGlobalSearch(e.target.value)}
              onBlur={() => setTimeout(() => setSearchResults(null), 200)}
            />
            {searchResults && (
              <div className="sm-search-dropdown">
                {searchResults.groups?.length === 0 ? (
                  <div className="p-3 text-center text-muted small">No matches found</div>
                ) : (
                  searchResults.groups?.map((grp) => (
                    <div key={grp.category} className="mb-2">
                      <div className="px-2 py-1 text-uppercase fw-bold text-primary" style={{ fontSize: 11 }}>
                        {grp.category}
                      </div>
                      {grp.items.map((it) => (
                        <button
                          key={`${grp.category}-${it.id}`}
                          type="button"
                          className="w-100 text-start btn btn-sm btn-light border-0 d-flex justify-content-between align-items-center mb-1"
                          onMouseDown={() => {
                            setSearchResults(null);
                            setGlobalQuery('');
                            navigate(it.route);
                          }}
                        >
                          <div>
                            <div className="fw-semibold text-dark">{it.title}</div>
                            <div className="text-muted" style={{ fontSize: 11 }}>{it.subtitle}</div>
                          </div>
                          <span className="badge bg-primary-subtle text-primary">{it.badge}</span>
                        </button>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="position-relative">
            <button
              type="button"
              className="admin-profile-pill"
              onClick={() => setProfileOpen((p) => !p)}
            >
              <span className="sm-avatar-circle">{initials}</span>
              <span className="d-none d-md-inline fw-semibold" style={{ fontSize: 13.5, color: '#1e293b' }}>
                {user?.name}
              </span>
            </button>
            {profileOpen && (
              <div
                className="dropdown-menu show shadow border-0 end-0 mt-2"
                style={{ minWidth: 230, right: 0, left: 'auto', borderRadius: 10, padding: '8px 0' }}
              >
                <div className="px-3 py-2 border-bottom text-center">
                  <div className="fw-bold small text-dark">{user?.name}</div>
                  <div className="text-muted" style={{ fontSize: 12 }}>{user?.email}</div>
                </div>
                <Link
                  to="/company-settings"
                  className="dropdown-item py-2 d-flex align-items-center gap-2"
                  onClick={() => setProfileOpen(false)}
                >
                  <i className="bi bi-gear" /> Settings
                </Link>
                <div className="dropdown-divider my-1" />
                <button
                  type="button"
                  className="dropdown-item py-2 text-danger d-flex align-items-center gap-2"
                  onClick={async () => {
                    await logout();
                    navigate('/login');
                  }}
                >
                  <i className="bi bi-box-arrow-right" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar matching Laravel #161e31 full-height rail */}
      <aside className={`sm-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sm-brand-box">
          {branding.logoUrl && (
            <div
              className="d-flex align-items-center justify-content-center bg-white rounded-3 flex-shrink-0"
              style={{ width: 38, height: 38, padding: 3, boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}
            >
              <img src={branding.logoUrl} alt={branding.companyName} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            </div>
          )}
          <div className="overflow-hidden">
            <div className="sm-brand-title text-truncate">{branding.companyName || 'Admin Portal'}</div>
            <div className="sm-brand-subtitle">Admin Portal</div>
          </div>
        </div>

        <div className="sm-sidebar-search">
          <div className="position-relative">
            <i
              className="bi bi-search position-absolute"
              style={{ left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#94a3b8', opacity: 0.75 }}
            />
            <input
              type="text"
              placeholder="Search menu..."
              value={menuFilter}
              onChange={(e) => setMenuFilter(e.target.value)}
            />
            {menuFilter && (
              <button
                type="button"
                className="btn btn-sm p-0 border-0 position-absolute"
                style={{ right: 8, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 15, lineHeight: 1 }}
                onClick={() => setMenuFilter('')}
              >
                &times;
              </button>
            )}
          </div>
        </div>

        <div className="sm-sidebar-scroll">
          {filteredMenu.length === 0 ? (
            <div className="p-3 text-center text-secondary small">No menu items match</div>
          ) : (
            filteredMenu.map((g) => {
              if (g.to) {
                const active = location.pathname === g.to;
                return (
                  <Link
                    key={g.key}
                    to={g.to}
                    onClick={() => setMobileOpen(false)}
                    className={`sm-nav-group-btn mb-1 ${active ? 'active' : ''}`}
                  >
                    <i className={g.icon} style={{ width: 20, textAlign: 'center' }} />
                    <span>{g.label}</span>
                  </Link>
                );
              }
              const hasActiveChild = g.children.some((c) => c.to && (location.pathname === c.to || location.pathname.startsWith(c.to + '/')));
              const isOpen = menuFilter.trim().length > 0 || (openGroups[g.key] ?? hasActiveChild);
              return (
                <div key={g.key} className="mb-1">
                  <button
                    type="button"
                    className={`sm-nav-group-btn ${hasActiveChild ? 'active' : ''}`}
                    onClick={() => toggleGroup(g.key)}
                  >
                    <i className={g.icon} style={{ width: 20, textAlign: 'center' }} />
                    <span className="flex-grow-1">{g.label}</span>
                    <i className={`bi ${isOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} style={{ fontSize: 11 }} />
                  </button>
                  {isOpen && (
                    <ul className="sm-nav-sublist">
                      {g.children.map((c, idx) =>
                        c.heading ? (
                          <li key={`hd-${idx}`} className="sm-nav-heading">{c.heading}</li>
                        ) : (
                          (() => {
                            const active = location.pathname === c.to || (c.to !== '/dashboard' && location.pathname.startsWith(c.to + '/'));
                            return (
                              <li key={c.to}>
                                <Link
                                  to={c.to}
                                  onClick={() => setMobileOpen(false)}
                                  className={`sm-nav-sublink ${active ? 'active' : ''}`}
                                >
                                  <i className={`bi ${active ? 'bi-circle-fill' : 'bi-circle'}`} style={{ fontSize: 6.5 }} />
                                  <span>{c.label}</span>
                                </Link>
                              </li>
                            );
                          })()
                        )
                      )}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Content — Pure white background matching Laravel + user requirement */}
      <main className={`sm-main ${sidebarCollapsed ? 'expanded' : ''}`}>
        {children}
      </main>
    </div>
  );
}
