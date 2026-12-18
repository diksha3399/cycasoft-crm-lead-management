import { useEffect, useState, useCallback } from 'react';
import {
  Home,
  ShoppingCart,
  FileText,
  Package,
  Briefcase,
  Users,
  UserCheck,
  BookOpen,
  FolderKanban,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Plus,
  Download,
  RefreshCw,
  ArrowRight,
  Search,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  Handshake,
  Target,
  XCircle,
  Eye,
  Pencil,
  Trash2
} from 'lucide-react';
import './App.css';

const API_URL = 'http://localhost:5000/api';

const EMPTY_LEAD = {
  lead_name: '',
  company_name: '',
  mobile: '',
  email: '',
  source_id: '',
  status_id: '',
  priority_id: '',
  assigned_to: '',
  expected_value: '',
  remarks: '',
  lost_reason_id: '',
  lost_reason_text: ''
};

const KPI_CARDS = [
  { key: 'totalLeads', label: 'Total Leads', statusName: '', colorClass: 'card-blue', Icon: Users },
  { key: 'newCount', label: 'New', statusName: 'New', colorClass: 'card-amber', Icon: Sparkles },
  { key: 'contactedCount', label: 'Contacted', statusName: 'Contacted', colorClass: 'card-sky', Icon: PhoneCall },
  { key: 'qualifiedCount', label: 'Qualified', statusName: 'Qualified', colorClass: 'card-green', Icon: CheckCircle2 },
  { key: 'proposalSentCount', label: 'Proposal Sent', statusName: 'Proposal Sent', colorClass: 'card-violet', Icon: FileText },
  { key: 'negotiationCount', label: 'Negotiation', statusName: 'Negotiation', colorClass: 'card-orange', Icon: Handshake },
  { key: 'convertedCount', label: 'Converted', statusName: 'Converted', colorClass: 'card-teal', Icon: Target },
  { key: 'lostCount', label: 'Lost', statusName: 'Lost', colorClass: 'card-rose', Icon: XCircle }
];

const TOP_MENU = [
  { id: 'dashboard', label: 'Home', Icon: Home },
  { id: 'purchase', label: 'Purchase', Icon: ShoppingCart },
  { id: 'sales', label: 'Sales', Icon: FileText },
  { id: 'inventory', label: 'Inventory', Icon: Package },
  { id: 'finance', label: 'Finance', Icon: Briefcase }
];

const BOTTOM_MENU = [
  { id: 'hr', label: 'HR', Icon: UserCheck },
  { id: 'accounts', label: 'Accounts', Icon: BookOpen },
  { id: 'masters', label: 'Masters', Icon: FolderKanban },
  { id: 'settings', label: 'Settings', Icon: Settings }
];

function getAvatarText(assignedTo) {
  if (!assignedTo) return 'NA';
  return `E${String(assignedTo).slice(-1)}`;
}

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const dateObj = new Date(dateValue);
  if (Number.isNaN(dateObj.getTime())) return String(dateValue).slice(0, 10);
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function App() {
  const [userRole, setUserRole] = useState('Admin');
  const [currentTab, setCurrentTab] = useState('leads');
  const [showCrmMenu, setShowCrmMenu] = useState(true);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);

  const [masters, setMasters] = useState({
    sources: [],
    statuses: [],
    priorities: [],
    lostReasons: [],
    employees: []
  });

  const [stats, setStats] = useState({
    totalLeads: 0,
    newCount: 0,
    contactedCount: 0,
    qualifiedCount: 0,
    proposalSentCount: 0,
    negotiationCount: 0,
    convertedCount: 0,
    lostCount: 0
  });

  const [leads, setLeads] = useState([]);
  const [totalLeadsCount, setTotalLeadsCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const [filters, setFilters] = useState({
    search: '',
    fromDate: '',
    toDate: '',
    sourceId: '',
    statusId: '',
    priorityId: '',
    assignedTo: '',
    sortBy: 'id',
    sortOrder: 'DESC'
  });
  const [filterDraft, setFilterDraft] = useState(filters);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Add / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [leadForm, setLeadForm] = useState(EMPTY_LEAD);

  // View / Follow-up modal state
  const [leadDetails, setLeadDetails] = useState(null);
  const [followupForm, setFollowupForm] = useState({
    followup_type: 'Call',
    followup_date: new Date().toISOString().slice(0, 10),
    next_followup_date: '',
    remarks: ''
  });

  // Settings state
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState('0');
  const [exportFileName, setExportFileName] = useState('crm_leads.csv');
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  function authHeaders(includeJson = false) {
    const headers = { 'x-user-role': userRole };
    if (includeJson) headers['Content-Type'] = 'application/json';
    return headers;
  }

  async function loadMasters() {
    try {
      const response = await fetch(`${API_URL}/leads/masters`);
      const data = await response.json();
      if (response.ok) {
        setMasters({
          sources: data.sources || [],
          statuses: data.statuses || [],
          priorities: data.priorities || [],
          lostReasons: data.lostReasons || [],
          employees: data.employees || []
        });
      }
    } catch (err) {
      console.error('Masters load error:', err);
    }
  }

  async function loadStats() {
    try {
      const response = await fetch(`${API_URL}/leads/stats`);
      const data = await response.json();
      if (response.ok && data) {
        setStats({
          totalLeads: data.totalLeads ?? 0,
          newCount: data.newCount ?? 0,
          contactedCount: data.contactedCount ?? 0,
          qualifiedCount: data.qualifiedCount ?? 0,
          proposalSentCount: data.proposalSentCount ?? 0,
          negotiationCount: data.negotiationCount ?? 0,
          convertedCount: data.convertedCount ?? 0,
          lostCount: data.lostCount ?? 0
        });
      }
    } catch (err) {
      console.error('Stats load error:', err);
    }
  }

  const loadLeads = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(rowsPerPage),
        search: filters.search,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        sourceId: filters.sourceId,
        statusId: filters.statusId,
        priorityId: filters.priorityId,
        assignedTo: filters.assignedTo,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      });
      const response = await fetch(`${API_URL}/leads?${query.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Leads load झाले नाहीत');
      setLeads(data.data || []);
      setTotalLeadsCount(data.total || 0);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, rowsPerPage, filters]);

  useEffect(() => {
    loadMasters();
    loadStats();
  }, []);

  useEffect(() => {
    if (currentTab === 'leads' || currentTab === 'customers' || currentTab === 'followups') {
      loadLeads();
    }
  }, [currentTab, loadLeads]);

  useEffect(() => {
    const seconds = Number(autoRefreshSeconds);
    if (!seconds || seconds <= 0) return;
    const timer = setInterval(() => {
      loadStats();
      if (currentTab === 'leads') loadLeads();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [autoRefreshSeconds, currentTab, loadLeads]);

  function applyFilterDraft(event) {
    event?.preventDefault();
    setCurrentPage(1);
    setFilters(filterDraft);
  }

  function resetAllFilters() {
    const emptyFilters = {
      search: '',
      fromDate: '',
      toDate: '',
      sourceId: '',
      statusId: '',
      priorityId: '',
      assignedTo: '',
      sortBy: 'id',
      sortOrder: 'DESC'
    };
    setCurrentPage(1);
    setFilterDraft(emptyFilters);
    setFilters(emptyFilters);
    setSelectedLeadIds([]);
  }

  function filterByCardStatus(statusName) {
    setCurrentTab('leads');
    setCurrentPage(1);
    if (!statusName) {
      setFilters((prev) => ({ ...prev, statusId: '' }));
      setFilterDraft((prev) => ({ ...prev, statusId: '' }));
      return;
    }
    const matched = masters.statuses.find(
      (st) => st.name.toLowerCase() === statusName.toLowerCase()
    );
    const idValue = matched ? String(matched.id) : '';
    setFilters((prev) => ({ ...prev, statusId: idValue }));
    setFilterDraft((prev) => ({ ...prev, statusId: idValue }));
  }

  function toggleAllRows() {
    if (leads.length > 0 && selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((item) => item.id));
    }
  }

  function toggleSingleRow(id) {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function openAddModal() {
    const defaultStatus = masters.statuses.find((s) => s.name === 'New') || masters.statuses[0];
    const defaultPriority = masters.priorities.find((p) => p.name === 'Medium') || masters.priorities[0];
    const defaultSource = masters.sources[0];

    setEditingId(null);
    setLeadForm({
      ...EMPTY_LEAD,
      status_id: defaultStatus ? String(defaultStatus.id) : '',
      priority_id: defaultPriority ? String(defaultPriority.id) : '',
      source_id: defaultSource ? String(defaultSource.id) : ''
    });
    setIsFormOpen(true);
  }

  async function openEditModal(leadId) {
    try {
      const response = await fetch(`${API_URL}/leads/${leadId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Lead माहिती मिळाली नाही');
      const lead = data.lead;
      setEditingId(lead.id);
      setLeadForm({
        lead_name: lead.lead_name || '',
        company_name: lead.company_name || '',
        mobile: lead.mobile || '',
        email: lead.email || '',
        source_id: lead.source_id ? String(lead.source_id) : '',
        status_id: lead.status_id ? String(lead.status_id) : '',
        priority_id: lead.priority_id ? String(lead.priority_id) : '',
        assigned_to: lead.assigned_to ? String(lead.assigned_to) : '',
        expected_value: lead.expected_value ?? '',
        remarks: lead.remarks || '',
        lost_reason_id: lead.lost_reason_id ? String(lead.lost_reason_id) : '',
        lost_reason_text: lead.lost_reason_text || ''
      });
      setIsFormOpen(true);
    } catch (err) {
      alert(err.message);
    }
  }

  async function saveLead(event) {
    event.preventDefault();
    try {
      const payload = {
        ...leadForm,
        source_id: leadForm.source_id ? Number(leadForm.source_id) : null,
        status_id: leadForm.status_id ? Number(leadForm.status_id) : null,
        priority_id: leadForm.priority_id ? Number(leadForm.priority_id) : null,
        assigned_to: leadForm.assigned_to ? Number(leadForm.assigned_to) : null,
        lost_reason_id: leadForm.lost_reason_id ? Number(leadForm.lost_reason_id) : null
      };

      const url = editingId ? `${API_URL}/leads/${editingId}` : `${API_URL}/leads`;
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: authHeaders(true),
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Lead सेव्ह झाला नाही');

      setIsFormOpen(false);
      await Promise.all([loadLeads(), loadStats()]);
    } catch (err) {
      alert(err.message);
    }
  }

  async function changeLeadStatusQuick(lead, newStatusId) {
    const statusItem = masters.statuses.find((s) => String(s.id) === String(newStatusId));
    if (statusItem && statusItem.name === 'Lost') {
      await openEditModal(lead.id);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/leads/${lead.id}`, {
        method: 'PUT',
        headers: authHeaders(true),
        body: JSON.stringify({
          lead_name: lead.lead_name,
          company_name: lead.company_name,
          mobile: lead.mobile,
          email: lead.email,
          source_id: lead.source_id,
          status_id: Number(newStatusId),
          priority_id: lead.priority_id,
          assigned_to: lead.assigned_to,
          remarks: lead.remarks
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Status बदलला नाही');
      await Promise.all([loadLeads(), loadStats()]);
    } catch (err) {
      alert(err.message);
    }
  }

  async function deleteLead(leadId) {
    if (userRole !== 'Admin') return;
    if (!window.confirm('हा lead delete करायचा का?')) return;
    try {
      const response = await fetch(`${API_URL}/leads/${leadId}`, {
        method: 'DELETE',
        headers: authHeaders(false)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Delete झाला नाही');
      await Promise.all([loadLeads(), loadStats()]);
    } catch (err) {
      alert(err.message);
    }
  }

  async function openViewModal(leadId) {
    try {
      const response = await fetch(`${API_URL}/leads/${leadId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Details मिळाली नाहीत');
      setLeadDetails(data);
    } catch (err) {
      alert(err.message);
    }
  }

  async function saveFollowup(event) {
    event.preventDefault();
    if (!leadDetails?.lead?.id) return;
    try {
      const response = await fetch(`${API_URL}/leads/${leadDetails.lead.id}/followups`, {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify(followupForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Follow-up सेव्ह झाला नाही');

      setFollowupForm((prev) => ({ ...prev, next_followup_date: '', remarks: '' }));
      await openViewModal(leadDetails.lead.id);
    } catch (err) {
      alert(err.message);
    }
  }

  function exportLeadsCsv() {
    const query = new URLSearchParams({
      search: filters.search,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      sourceId: filters.sourceId,
      statusId: filters.statusId,
      priorityId: filters.priorityId,
      assignedTo: filters.assignedTo
    });
    window.open(`${API_URL}/leads/export?${query.toString()}`, '_blank');
  }

  function getBannerSection() {
    if (['leads', 'customers', 'followups', 'reports'].includes(currentTab)) return 'CRM';
    return currentTab.charAt(0).toUpperCase() + currentTab.slice(1);
  }

  function getBannerPage() {
    const titles = {
      leads: 'Lead Management',
      dashboard: 'Dashboard',
      customers: 'Customers',
      followups: 'Follow-ups',
      reports: 'Reports',
      settings: 'General Settings'
    };
    return titles[currentTab] || currentTab.charAt(0).toUpperCase() + currentTab.slice(1);
  }

  const chosenStatus = masters.statuses.find((s) => String(s.id) === String(leadForm.status_id));
  const showLostFields = chosenStatus?.name === 'Lost';
  const totalPages = Math.max(1, Math.ceil(totalLeadsCount / rowsPerPage));
  const startRow = totalLeadsCount === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endRow = Math.min(totalLeadsCount, currentPage * rowsPerPage);
  const convertedLeads = leads.filter((l) => (l.status_name || '').toLowerCase() === 'converted');

  return (
    <div className="erp-page">
      <header className="top-bar">
        <div className="company-name">CycaSoft India Pvt. Ltd.</div>
        <div className="top-controls">
          <span className="office-badge">Pune Head Office</span>
          <select
            className="role-dropdown"
            value={userRole}
            onChange={(e) => setUserRole(e.target.value)}
            aria-label="Role"
          >
            <option value="Admin">PP · Admin</option>
            <option value="Sales Executive">PP · Sales Exec</option>
          </select>
        </div>
      </header>

      <div className="erp-container">
        <aside className="left-sidebar">
          {TOP_MENU.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`menu-btn ${currentTab === id ? 'active' : ''}`}
              onClick={() => setCurrentTab(id)}
            >
              <span className="menu-left">
                <Icon size={16} strokeWidth={1.8} />
                <span>{label}</span>
              </span>
              <ChevronRight size={14} className="menu-arrow" />
            </button>
          ))}

          <button
            type="button"
            className={`menu-btn ${
              ['leads', 'customers', 'followups', 'reports'].includes(currentTab) ? 'open' : ''
            }`}
            onClick={() => setShowCrmMenu((prev) => !prev)}
          >
            <span className="menu-left">
              <Users size={16} strokeWidth={1.8} />
              <span>CRM</span>
            </span>
            {showCrmMenu ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>

          {showCrmMenu && (
            <div className="submenu">
              <button
                type="button"
                className={`submenu-btn ${currentTab === 'leads' ? 'active' : ''}`}
                onClick={() => setCurrentTab('leads')}
              >
                Lead Management
              </button>
              <button
                type="button"
                className={`submenu-btn ${currentTab === 'customers' ? 'active' : ''}`}
                onClick={() => setCurrentTab('customers')}
              >
                Customers
              </button>
              <button
                type="button"
                className={`submenu-btn ${currentTab === 'followups' ? 'active' : ''}`}
                onClick={() => setCurrentTab('followups')}
              >
                Follow-ups
              </button>
              <button
                type="button"
                className={`submenu-btn ${currentTab === 'reports' ? 'active' : ''}`}
                onClick={() => setCurrentTab('reports')}
              >
                Reports
              </button>
            </div>
          )}

          {BOTTOM_MENU.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`menu-btn ${currentTab === id ? 'active' : ''}`}
              onClick={() => setCurrentTab(id)}
            >
              <span className="menu-left">
                <Icon size={16} strokeWidth={1.8} />
                <span>{label}</span>
              </span>
              {id !== 'settings' && <ChevronRight size={14} className="menu-arrow" />}
            </button>
          ))}
        </aside>

        <main className="main-content">
          <div className="page-banner">
            <div className="banner-left">
              <strong>{getBannerSection()}</strong>
              <span>|</span>
              <span>{getBannerPage()}</span>
            </div>
            <div className="banner-right">
              <button type="button" className="banner-action primary" onClick={openAddModal}>
                <Plus size={14} />
                <span>Add Lead</span>
              </button>
              <button type="button" className="banner-action" onClick={exportLeadsCsv}>
                <Download size={14} />
                <span>Export</span>
              </button>
              <button
                type="button"
                className="banner-action"
                onClick={() => {
                  loadMasters();
                  loadStats();
                  if (currentTab === 'leads') loadLeads();
                }}
                title="Refresh"
              >
                <RefreshCw size={14} />
              </button>
              <button
                type="button"
                className="banner-action ghost"
                onClick={() => setCurrentTab('dashboard')}
              >
                <span>Go to Dashboard</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {currentTab === 'leads' && (
            <>
              <section className="kpi-grid">
                {KPI_CARDS.map(({ key, label, statusName, colorClass, Icon }) => {
                  const matchedId = statusName
                    ? masters.statuses.find((s) => s.name.toLowerCase() === statusName.toLowerCase())?.id
                    : '';
                  const isSelected =
                    statusName === '' ? filters.statusId === '' : String(matchedId || '') === String(filters.statusId);

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`kpi-box ${colorClass} ${isSelected ? 'selected' : ''}`}
                      onClick={() => filterByCardStatus(statusName)}
                    >
                      <div className="kpi-header">
                        <Icon size={14} strokeWidth={2} />
                        <span>{label}</span>
                      </div>
                      <div className="kpi-count">{stats[key] ?? 0}</div>
                    </button>
                  );
                })}
              </section>

              <form className="filters-box" onSubmit={applyFilterDraft}>
                <div className="field grow search-box">
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search Lead..."
                    value={filterDraft.search}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterDraft((p) => ({ ...p, search: val }));
                      setCurrentPage(1);
                      setFilters((p) => ({ ...p, search: val }));
                    }}
                  />
                </div>

                <div className="field dates">
                  <input
                    type="date"
                    value={filterDraft.fromDate}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, fromDate: e.target.value }))}
                  />
                  <span>→</span>
                  <input
                    type="date"
                    value={filterDraft.toDate}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, toDate: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label>Lead Source</label>
                  <select
                    value={filterDraft.sourceId}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, sourceId: e.target.value }))}
                  >
                    <option value="">All</option>
                    {masters.sources.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Lead Status</label>
                  <select
                    value={filterDraft.statusId}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, statusId: e.target.value }))}
                  >
                    <option value="">All</option>
                    {masters.statuses.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Priority</label>
                  <select
                    value={filterDraft.priorityId}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, priorityId: e.target.value }))}
                  >
                    <option value="">All</option>
                    {masters.priorities.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Assigned To</label>
                  <input
                    type="text"
                    placeholder="User ID / All"
                    value={filterDraft.assignedTo}
                    onChange={(e) => setFilterDraft((p) => ({ ...p, assignedTo: e.target.value }))}
                  />
                </div>

                <button type="submit" className="btn-blue">
                  <Plus size={14} />
                  <span>Apply</span>
                </button>
                <button type="button" className="btn-light" onClick={resetAllFilters}>
                  <RefreshCw size={13} />
                  <span>Reset</span>
                </button>
              </form>

              {errorMessage && <div className="error-alert">{errorMessage}</div>}

              <section className="card-box">
                <div className="table-wrap">
                  <table className="leads-table">
                    <thead>
                      <tr>
                        <th className="check-col">
                          <input
                            type="checkbox"
                            checked={leads.length > 0 && selectedLeadIds.length === leads.length}
                            onChange={toggleAllRows}
                          />
                        </th>
                        <th>Lead No</th>
                        <th>Lead Name</th>
                        <th>Company</th>
                        <th>Contact</th>
                        <th>Source</th>
                        <th>Assigned To</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Next Follow-up</th>
                        <th>Created Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan="12" className="empty-msg">Loading leads...</td></tr>
                      ) : leads.length === 0 ? (
                        <tr><td colSpan="12" className="empty-msg">No leads found.</td></tr>
                      ) : (
                        leads.map((lead) => {
                          const priorityClass = (lead.priority_name || 'medium').toLowerCase();
                          return (
                            <tr key={lead.id}>
                              <td className="check-col">
                                <input
                                  type="checkbox"
                                  checked={selectedLeadIds.includes(lead.id)}
                                  onChange={() => toggleSingleRow(lead.id)}
                                />
                              </td>
                              <td className="lead-link" onClick={() => openViewModal(lead.id)}>
                                {lead.lead_no}
                              </td>
                              <td className="bold-text">{lead.lead_name}</td>
                              <td>{lead.company_name || '-'}</td>
                              <td>{lead.mobile}</td>
                              <td><span className="tag-source">{lead.source_name || '-'}</span></td>
                              <td>
                                <span className="user-cell">
                                  <span className="user-avatar">{getAvatarText(lead.assigned_to)}</span>
                                  <span>{lead.assigned_to ? `ID ${lead.assigned_to}` : 'Unassigned'}</span>
                                </span>
                              </td>
                              <td>
                                <span className={`tag-priority p-${priorityClass}`}>
                                  {lead.priority_name || 'Medium'}
                                </span>
                              </td>
                              <td>
                                <select
                                  className="row-status"
                                  value={lead.status_id || ''}
                                  onChange={(e) => changeLeadStatusQuick(lead, e.target.value)}
                                >
                                  {masters.statuses.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="date-blue">{formatDate(lead.next_followup_date)}</td>
                              <td>{formatDate(lead.created_at)}</td>
                              <td className="row-actions">
                                <button type="button" className="act-btn" title="View" onClick={() => openViewModal(lead.id)}>
                                  <Eye size={14} />
                                </button>
                                <button type="button" className="act-btn" title="Edit" onClick={() => openEditModal(lead.id)}>
                                  <Pencil size={14} />
                                </button>
                                {userRole === 'Admin' && (
                                  <button type="button" className="act-btn danger" title="Delete" onClick={() => deleteLead(lead.id)}>
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="table-bottom">
                  <span className="showing-text">
                    Showing {startRow} to {endRow} of {totalLeadsCount} entries
                  </span>
                  <div className="page-buttons">
                    <button type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                      <ChevronLeft size={14} />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={pageNum === currentPage ? 'active' : ''}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button type="button" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {currentTab === 'dashboard' && (
            <section className="card-box">
              <h3 className="section-heading">Dashboard Overview</h3>
              <p className="section-sub">Quick summary of your CRM pipeline.</p>
              <div className="info-grid">
                <div className="info-card"><span>Total Leads</span><strong>{stats.totalLeads}</strong></div>
                <div className="info-card"><span>New</span><strong>{stats.newCount}</strong></div>
                <div className="info-card"><span>Converted</span><strong>{stats.convertedCount}</strong></div>
                <div className="info-card"><span>Lost</span><strong>{stats.lostCount}</strong></div>
              </div>
              <button type="button" className="btn-blue" onClick={() => setCurrentTab('leads')}>
                Open Lead Management
              </button>
            </section>
          )}

          {currentTab === 'customers' && (
            <section className="card-box">
              <h3 className="section-heading">Customers (Converted Leads)</h3>
              <p className="section-sub">Leads marked as Converted appear here.</p>
              <div className="table-wrap">
                <table className="leads-table">
                  <thead>
                    <tr><th>Lead No</th><th>Name</th><th>Company</th><th>Mobile</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {convertedLeads.length === 0 ? (
                      <tr><td colSpan="5" className="empty-msg">No converted leads on current page.</td></tr>
                    ) : (
                      convertedLeads.map((c) => (
                        <tr key={c.id}>
                          <td>{c.lead_no}</td><td>{c.lead_name}</td><td>{c.company_name || '-'}</td><td>{c.mobile}</td><td>{c.status_name}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {currentTab === 'followups' && (
            <section className="card-box">
              <h3 className="section-heading">Follow-ups</h3>
              <p className="section-sub">Select any lead below to add or view follow-up history.</p>
              <div className="table-wrap">
                <table className="leads-table">
                  <thead>
                    <tr><th>Lead No</th><th>Name</th><th>Next Follow-up</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {leads.map((l) => (
                      <tr key={l.id}>
                        <td>{l.lead_no}</td>
                        <td>{l.lead_name}</td>
                        <td className="date-blue">{formatDate(l.next_followup_date)}</td>
                        <td><button type="button" className="btn-light" onClick={() => openViewModal(l.id)}>Manage Follow-ups</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {currentTab === 'reports' && (
            <section className="card-box">
              <h3 className="section-heading">Reports &amp; Export</h3>
              <p className="section-sub">Download filtered leads report as CSV.</p>
              <button type="button" className="btn-blue" onClick={exportLeadsCsv}>
                <Download size={14} />
                <span>Export CSV Report</span>
              </button>
            </section>
          )}

          {currentTab === 'settings' && (
            <section className="card-box">
              <h3 className="section-heading">CRM &amp; ERP Settings</h3>
              <p className="section-sub">Configure role permissions, export file name, and auto-refresh.</p>

              <div className="settings-form">
                <div className="field">
                  <label>Active Role</label>
                  <select value={userRole} onChange={(e) => setUserRole(e.target.value)}>
                    <option value="Admin">Admin (Delete enabled)</option>
                    <option value="Sales Executive">Sales Executive (Delete hidden)</option>
                  </select>
                </div>

                <div className="field">
                  <label>CSV File Name</label>
                  <input
                    type="text"
                    value={exportFileName}
                    onChange={(e) => setExportFileName(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Auto Refresh</label>
                  <select
                    value={autoRefreshSeconds}
                    onChange={(e) => setAutoRefreshSeconds(e.target.value)}
                  >
                    <option value="0">Off</option>
                    <option value="30">Every 30 seconds</option>
                    <option value="60">Every 60 seconds</option>
                  </select>
                </div>
              </div>

              <div className="settings-footer">
                <button
                  type="button"
                  className="btn-blue"
                  onClick={() => setSettingsSavedMsg('Settings updated for this session.')}
                >
                  Save Settings
                </button>
                {settingsSavedMsg && <span className="saved-msg">{settingsSavedMsg}</span>}
              </div>
            </section>
          )}

          {!['leads', 'dashboard', 'customers', 'followups', 'reports', 'settings'].includes(currentTab) && (
            <section className="card-box">
              <h3 className="section-heading">{getBannerPage()} Module</h3>
              <p className="section-sub">This module is not connected yet in the CRM Lead Management build.</p>
              <button type="button" className="btn-blue" onClick={() => setCurrentTab('leads')}>
                Back to Lead Management
              </button>
            </section>
          )}
        </main>
      </div>

      <footer className="bottom-bar">
        Copyright © 2026 CycaSoft India Private Limited. All Rights Reserved.
      </footer>

      {isFormOpen && (
        <div className="modal-bg" onClick={() => setIsFormOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>{editingId ? 'Edit Lead' : 'Add New Lead'}</h3>
            <form className="modal-stack" onSubmit={saveLead}>
              <input
                type="text"
                placeholder="Lead Name *"
                value={leadForm.lead_name}
                onChange={(e) => setLeadForm({ ...leadForm, lead_name: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Company Name"
                value={leadForm.company_name}
                onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Mobile *"
                value={leadForm.mobile}
                onChange={(e) => setLeadForm({ ...leadForm, mobile: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
              />
              <select
                value={leadForm.source_id}
                onChange={(e) => setLeadForm({ ...leadForm, source_id: e.target.value })}
              >
                <option value="">Select Source</option>
                {masters.sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                value={leadForm.status_id}
                onChange={(e) => setLeadForm({ ...leadForm, status_id: e.target.value })}
                required
              >
                <option value="">Select Status *</option>
                {masters.statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                value={leadForm.priority_id}
                onChange={(e) => setLeadForm({ ...leadForm, priority_id: e.target.value })}
                required
              >
                <option value="">Select Priority *</option>
                {masters.priorities.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input
                type="number"
                min="1"
                placeholder="Assigned To (Employee/User ID)"
                value={leadForm.assigned_to}
                onChange={(e) => setLeadForm({ ...leadForm, assigned_to: e.target.value })}
              />
              <input
                type="number"
                step="0.01"
                placeholder="Expected Value"
                value={leadForm.expected_value}
                onChange={(e) => setLeadForm({ ...leadForm, expected_value: e.target.value })}
              />

              {showLostFields && (
                <>
                  <select
                    value={leadForm.lost_reason_id}
                    onChange={(e) => setLeadForm({ ...leadForm, lost_reason_id: e.target.value })}
                  >
                    <option value="">Select Lost Reason</option>
                    {masters.lostReasons.map((lr) => <option key={lr.id} value={lr.id}>{lr.name}</option>)}
                  </select>
                  <input
                    type="text"
                    placeholder="Lost Reason Details"
                    value={leadForm.lost_reason_text}
                    onChange={(e) => setLeadForm({ ...leadForm, lost_reason_text: e.target.value })}
                  />
                </>
              )}

              <textarea
                rows="3"
                placeholder="Remarks / Notes"
                value={leadForm.remarks}
                onChange={(e) => setLeadForm({ ...leadForm, remarks: e.target.value })}
              />

              <div className="modal-btns">
                <button type="button" className="btn-light" onClick={() => setIsFormOpen(false)}>Cancel</button>
                <button type="submit" className="btn-blue">Save Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {leadDetails && (
        <div className="modal-bg" onClick={() => setLeadDetails(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <h3>{leadDetails.lead.lead_no} — {leadDetails.lead.lead_name}</h3>
            <p className="section-sub">
              Mobile: {leadDetails.lead.mobile} | Status: {leadDetails.lead.status_name}
            </p>

            <div className="modal-columns">
              <div>
                <h4>Add Follow-up</h4>
                <form className="modal-stack" onSubmit={saveFollowup}>
                  <select
                    value={followupForm.followup_type}
                    onChange={(e) => setFollowupForm({ ...followupForm, followup_type: e.target.value })}
                  >
                    <option value="Call">Call</option>
                    <option value="Email">Email</option>
                    <option value="Meeting">Meeting</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Demo">Demo</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    type="date"
                    value={followupForm.followup_date}
                    onChange={(e) => setFollowupForm({ ...followupForm, followup_date: e.target.value })}
                    required
                  />
                  <input
                    type="date"
                    value={followupForm.next_followup_date}
                    onChange={(e) => setFollowupForm({ ...followupForm, next_followup_date: e.target.value })}
                  />
                  <textarea
                    rows="2"
                    placeholder="Follow-up remarks"
                    value={followupForm.remarks}
                    onChange={(e) => setFollowupForm({ ...followupForm, remarks: e.target.value })}
                  />
                  <button type="submit" className="btn-blue">Save Follow-up</button>
                </form>

                <h4>Follow-up History</h4>
                <ul className="history-ul">
                  {leadDetails.followups.length === 0 ? (
                    <li>No follow-ups yet.</li>
                  ) : (
                    leadDetails.followups.map((f) => (
                      <li key={f.id}><strong>{f.followup_type}:</strong> {f.remarks || '-'}</li>
                    ))
                  )}
                </ul>
              </div>

              <div>
                <h4>Activity History</h4>
                <ul className="history-ul">
                  {leadDetails.activities.length === 0 ? (
                    <li>No activities recorded.</li>
                  ) : (
                    leadDetails.activities.map((a) => <li key={a.id}>{a.description}</li>)
                  )}
                </ul>
              </div>
            </div>

            <div className="modal-btns">
              <button type="button" className="btn-light" onClick={() => setLeadDetails(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}