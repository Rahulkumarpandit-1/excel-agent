import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  FiSearch, 
  FiEdit2, 
  FiTrash2, 
  FiChevronLeft, 
  FiChevronRight, 
  FiExternalLink, 
  FiPlus
} from 'react-icons/fi';

const LeadManagement = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Pagination States
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);

  // Edit Modal States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [currentLead, setCurrentLead] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    company: '',
    email: '',
    website: '',
    industry: '',
    status: ''
  });
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  // Add Lead Modal States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: '',
    company: '',
    email: '',
    website: '',
    industry: ''
  });
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  // Fetch leads on filter/page change
  const fetchLeads = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page,
        limit,
        search: search.trim(),
        status: statusFilter
      };
      
      const res = await API.get('/leads', { params });
      if (res.data && res.data.success) {
        setLeads(res.data.leads);
        setTotalPages(res.data.totalPages || 1);
        setTotalLeads(res.data.total || 0);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
      setError('Failed to retrieve leads. Please check backend connections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchLeads();
    }, 300);
    
    return () => clearTimeout(delayDebounce);
  }, [page, search, statusFilter]);

  // Handle lead deletion
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you absolutely sure you want to delete lead "${name}"?`)) {
      return;
    }
    try {
      const res = await API.delete(`/leads/${id}`);
      if (res.data && res.data.success) {
        fetchLeads();
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.error || 'Failed to delete lead');
    }
  };

  // Open Edit Modal
  const openEditModal = (lead) => {
    setCurrentLead(lead);
    setEditForm({
      name: lead.name,
      company: lead.company,
      email: lead.email,
      website: lead.website || '',
      industry: lead.industry || '',
      status: lead.status
    });
    setEditError('');
    setIsEditOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError('');
    setSaving(true);

    try {
      const res = await API.put(`/leads/${currentLead.id}`, editForm);
      if (res.data && res.data.success) {
        setIsEditOpen(false);
        fetchLeads();
      }
    } catch (err) {
      console.error('Update error:', err);
      setEditError(err.response?.data?.error || 'Failed to update lead details.');
    } finally {
      setSaving(false);
    }
  };

  // Handle Add Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError('');
    setAdding(true);

    try {
      const res = await API.post('/leads', addForm);
      if (res.data && res.data.success) {
        setIsAddOpen(false);
        setAddForm({ name: '', company: '', email: '', website: '', industry: '' });
        fetchLeads();
      }
    } catch (err) {
      console.error('Add error:', err);
      setAddError(err.response?.data?.error || 'Failed to add lead.');
    } finally {
      setAdding(false);
    }
  };

  const statusOptions = ['New', 'Ready', 'Sent', 'Failed', 'Replied'];

  const getStatusBadge = (status) => {
    const styles = {
      New: 'bg-indigo-950 text-indigo-400 border-indigo-900/50',
      Ready: 'bg-blue-950 text-blue-400 border-blue-900/50',
      Sent: 'bg-purple-950 text-purple-400 border-purple-900/50',
      Failed: 'bg-rose-950 text-rose-400 border-rose-900/50',
      Replied: 'bg-emerald-950 text-emerald-400 border-emerald-900/50'
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${styles[status] || styles.New}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
            Leads Directory
          </h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Manage your campaign contacts, manually add leads, and filter by statuses.
          </p>
        </div>
        <button
          onClick={() => { setAddError(''); setIsAddOpen(true); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all cursor-pointer w-fit"
        >
          <FiPlus size={14} />
          Add Lead
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-900/20 border border-slate-800/60 p-4 rounded-2xl">
        {/* Search Input */}
        <div className="relative w-full md:max-w-xs">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, email..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl py-2 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-600 outline-none transition-all"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto justify-start md:justify-end">
          <button
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              statusFilter === '' 
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10' 
                : 'bg-slate-900 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
            }`}
          >
            All Leads
          </button>
          {statusOptions.map((opt) => (
            <button
              key={opt}
              onClick={() => setStatusFilter(opt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                statusFilter === opt 
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10' 
                  : 'bg-slate-900 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-950/40 border border-red-500/20 text-red-300 text-xs px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Main Leads Table */}
      <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Company</th>
                <th className="px-6 py-4">Website</th>
                <th className="px-6 py-4">Industry</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-850 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="relative w-8 h-8 mx-auto">
                      <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20"></div>
                      <div className="absolute inset-0 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                    </div>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500 text-xs">
                    No leads found matching your filters. Click "Add Lead" or import contacts from the Upload tab.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-200">{lead.name}</td>
                    <td className="px-6 py-4 font-mono">{lead.email}</td>
                    <td className="px-6 py-4">{lead.company}</td>
                    <td className="px-6 py-4">
                      {lead.website ? (
                        <a 
                          href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-indigo-400 hover:underline inline-flex items-center gap-1"
                        >
                          <span className="truncate max-w-[120px]">{lead.website}</span>
                          <FiExternalLink size={10} />
                        </a>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {lead.industry ? (
                        <span className="px-2 py-0.5 rounded bg-slate-850 border border-slate-800 text-slate-400 text-[10px] font-medium">
                          {lead.industry}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {getStatusBadge(lead.status)}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(lead)}
                        className="text-slate-400 hover:text-indigo-400 p-1.5 rounded-lg hover:bg-slate-800/60 transition-colors cursor-pointer"
                        title="Edit Details"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(lead.id, lead.name)}
                        className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800/60 transition-colors cursor-pointer"
                        title="Delete Lead"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {!loading && leads.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-850 flex items-center justify-between text-xs text-slate-450 bg-slate-900/10">
            <span className="text-slate-500">
              Showing <span className="font-semibold text-slate-300">{((page - 1) * limit) + 1}</span> to{' '}
              <span className="font-semibold text-slate-300">
                {Math.min(page * limit, totalLeads)}
              </span>{' '}
              of <span className="font-semibold text-slate-300">{totalLeads}</span> leads
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-1.5 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-slate-400"
              >
                <FiChevronLeft size={16} />
              </button>
              <span className="text-slate-400 font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="p-1.5 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-slate-400"
              >
                <FiChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Lead Form Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6 animate-scaleIn">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-200">Add New Lead</h3>
            </div>

            {addError && (
              <div className="bg-red-950/40 border border-red-500/20 text-red-300 text-xs px-4 py-2.5 rounded-xl">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none placeholder-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. john@domain.com"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none placeholder-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Company</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corp"
                    value={addForm.company}
                    onChange={(e) => setAddForm({ ...addForm, company: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none placeholder-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Industry (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Technology"
                    value={addForm.industry}
                    onChange={(e) => setAddForm({ ...addForm, industry: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none placeholder-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Website (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. www.acme.com"
                  value={addForm.website}
                  onChange={(e) => setAddForm({ ...addForm, website: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none placeholder-slate-700"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/25 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {adding ? 'Adding...' : 'Add Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Form Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6 animate-scaleIn">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-200">Modify Lead Details</h3>
              <span className="text-[10px] text-slate-500 font-mono">ID: {currentLead?.id}</span>
            </div>

            {editError && (
              <div className="bg-red-950/40 border border-red-500/20 text-red-300 text-xs px-4 py-2.5 rounded-xl">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Company</label>
                  <input
                    type="text"
                    required
                    value={editForm.company}
                    onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Outreach Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3 text-xs text-slate-200 outline-none cursor-pointer"
                  >
                    {statusOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Website (Optional)</label>
                <input
                  type="text"
                  value={editForm.website}
                  placeholder="e.g. www.company.com"
                  onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Industry (Optional)</label>
                <input
                  type="text"
                  value={editForm.industry}
                  placeholder="e.g. Healthcare, Technology"
                  onChange={(e) => setEditForm({ ...editForm, industry: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/25 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadManagement;
