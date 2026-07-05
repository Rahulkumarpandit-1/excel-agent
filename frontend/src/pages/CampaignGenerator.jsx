import React, { useState, useEffect } from 'react';
import API from '../services/api';
import {
  FiZap, FiEdit3, FiSend, FiRefreshCw, FiCheck, FiX,
  FiCheckSquare, FiSquare, FiAlertCircle, FiLoader
} from 'react-icons/fi';

const CampaignGenerator = () => {
  const [leads, setLeads] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [queueing, setQueueing] = useState(false);
  const [generatingFor, setGeneratingFor] = useState(null);
  const [step, setStep] = useState('select'); // 'select' | 'review' | 'queued'
  const [error, setError] = useState('');
  const [successCount, setSuccessCount] = useState(0);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await API.get('/leads', { params: { limit: 100, status: 'New' } });
        if (res.data?.leads) setLeads(res.data.leads);
      } catch (e) {
        setError('Could not load leads.');
      }
    };
    fetchLeads();
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === leads.length) setSelectedIds([]);
    else setSelectedIds(leads.map((l) => l.id));
  };

  const handleGenerate = async () => {
    if (selectedIds.length === 0) {
      setError('Please select at least one lead.');
      return;
    }
    setError('');
    setGenerating(true);
    setDrafts([]);

    try {
      const res = await API.post('/emails/generate', { leadIds: selectedIds });
      if (res.data?.drafts) {
        setDrafts(res.data.drafts.map((d) => ({ ...d, edited: false })));
        setStep('review');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'AI generation failed. Check your API keys in Settings.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async (leadId) => {
    setGeneratingFor(leadId);
    try {
      const res = await API.post('/emails/generate', { leadIds: [leadId] });
      if (res.data?.drafts?.[0]) {
        const newDraft = res.data.drafts[0];
        setDrafts((prev) =>
          prev.map((d) => (d.leadId === leadId ? { ...d, ...newDraft, edited: false } : d))
        );
      }
    } catch (err) {
      setError('Regeneration failed for this lead.');
    } finally {
      setGeneratingFor(null);
    }
  };

  const handleEditField = (leadId, field, value) => {
    setDrafts((prev) =>
      prev.map((d) => (d.leadId === leadId ? { ...d, [field]: value, edited: true } : d))
    );
  };

  const handleQueueAll = async () => {
    const successDrafts = drafts.filter((d) => d.success);
    if (successDrafts.length === 0) return;
    setQueueing(true);
    setError('');

    try {
      const emails = successDrafts.map((d) => ({
        leadId: d.leadId,
        subject: d.subject,
        body: d.body
      }));
      const res = await API.post('/emails/queue', { emails });
      if (res.data?.success) {
        const queued = res.data.queued.filter((q) => q.queued).length;
        setSuccessCount(queued);
        setStep('queued');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add to queue.');
    } finally {
      setQueueing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
          AI Campaign Generator
        </h1>
        <p className="text-slate-400 mt-1.5 text-sm">
          Select leads, generate personalized emails with AI, review & queue for sending.
        </p>
      </div>

      {/* Step Tracker */}
      <div className="flex items-center gap-3">
        {['Select Leads', 'Review Drafts', 'Queued'].map((label, i) => {
          const stepKeys = ['select', 'review', 'queued'];
          const isActive = step === stepKeys[i];
          const isDone = stepKeys.indexOf(step) > i;
          return (
            <React.Fragment key={label}>
              <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                isActive ? 'bg-indigo-600 border-indigo-500 text-white' :
                isDone ? 'bg-emerald-950 border-emerald-700 text-emerald-400' :
                'bg-slate-900 border-slate-800 text-slate-500'
              }`}>
                {isDone && <FiCheck size={12} />}
                {label}
              </div>
              {i < 2 && <div className="w-8 h-px bg-slate-800" />}
            </React.Fragment>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-3 bg-red-950/40 border border-red-500/20 text-red-300 text-xs px-4 py-3 rounded-xl">
          <FiAlertCircle className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Lead Selection */}
      {step === 'select' && (
        <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-200">Select Leads to Target</p>
              <p className="text-xs text-slate-500 mt-0.5">Showing leads with "New" status</p>
            </div>
            <button onClick={toggleAll} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer">
              {selectedIds.length === leads.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="divide-y divide-slate-800/60">
            {leads.length === 0 ? (
              <div className="px-6 py-10 text-center text-slate-500 text-xs">
                No new leads found. Import contacts first via the Upload Leads page.
              </div>
            ) : (
              leads.map((lead) => {
                const isSelected = selectedIds.includes(lead.id);
                return (
                  <div
                    key={lead.id}
                    onClick={() => toggleSelect(lead.id)}
                    className={`flex items-center gap-4 px-6 py-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-950/30' : 'hover:bg-slate-900/40'
                    }`}
                  >
                    <div className={`text-lg transition-colors ${isSelected ? 'text-indigo-400' : 'text-slate-600'}`}>
                      {isSelected ? <FiCheckSquare /> : <FiSquare />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-200">{lead.name}</p>
                      <p className="text-xs text-slate-500">{lead.email} · {lead.company}</p>
                    </div>
                    {lead.website && (
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                        Has Website
                      </span>
                    )}
                    {lead.industry && (
                      <span className="text-[10px] text-slate-400 bg-slate-800/60 border border-slate-700/50 px-2 py-0.5 rounded-full">
                        {lead.industry}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {leads.length > 0 && (
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">{selectedIds.length} of {leads.length} selected</span>
              <button
                onClick={handleGenerate}
                disabled={generating || selectedIds.length === 0}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 disabled:opacity-50 transition-all cursor-pointer"
              >
                {generating ? <FiLoader className="animate-spin" size={14} /> : <FiZap size={14} />}
                {generating ? 'Generating...' : 'Generate AI Emails'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Review Drafts */}
      {step === 'review' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">{drafts.filter(d => d.success).length} drafts ready · Review and edit before sending</p>
            <button
              onClick={handleQueueAll}
              disabled={queueing || drafts.filter(d => d.success).length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              {queueing ? <FiLoader className="animate-spin" size={14} /> : <FiSend size={14} />}
              {queueing ? 'Queuing...' : 'Queue All for Sending'}
            </button>
          </div>

          {drafts.map((draft) => (
            <div key={draft.leadId} className={`bg-slate-900/20 border rounded-2xl overflow-hidden ${draft.success ? 'border-slate-800/60' : 'border-red-800/40'}`}>
              <div className="px-5 py-3 border-b border-slate-800/60 flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-slate-200">{draft.name}</span>
                  <span className="text-xs text-slate-500 ml-2">· {draft.email}</span>
                  {draft.edited && <span className="ml-2 text-[10px] text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-700/40">Edited</span>}
                </div>
                {draft.success && (
                  <button
                    onClick={() => handleRegenerate(draft.leadId)}
                    disabled={generatingFor === draft.leadId}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    <FiRefreshCw size={12} className={generatingFor === draft.leadId ? 'animate-spin' : ''} />
                    Regenerate
                  </button>
                )}
              </div>

              {draft.success ? (
                <div className="p-5 space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Subject</label>
                    <input
                      type="text"
                      value={draft.subject}
                      onChange={(e) => handleEditField(draft.leadId, 'subject', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Email Body</label>
                    <textarea
                      value={draft.body}
                      onChange={(e) => handleEditField(draft.leadId, 'body', e.target.value)}
                      rows={8}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl py-2 px-3.5 text-xs text-slate-200 outline-none resize-y font-mono leading-relaxed"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-5 flex items-center gap-3 text-xs text-red-400">
                  <FiX />
                  <span>Generation failed: {draft.error}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Step 3: Queued Confirmation */}
      {step === 'queued' && (
        <div className="bg-emerald-950/20 border border-emerald-800/40 rounded-3xl p-10 text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-emerald-600/20 rounded-full flex items-center justify-center">
            <FiCheck className="text-emerald-400" size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-200">{successCount} Email{successCount !== 1 ? 's' : ''} Queued!</h2>
          <p className="text-sm text-slate-400">
            Your emails are in the sending queue. The background worker will send them within 20 seconds and automatically schedule follow-ups.
          </p>
          <div className="flex gap-3 justify-center mt-4">
            <button
              onClick={() => { setStep('select'); setDrafts([]); setSelectedIds([]); }}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 cursor-pointer transition-colors"
            >
              Generate More
            </button>
            <a
              href="/dashboard"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 cursor-pointer transition-colors"
            >
              View Dashboard →
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignGenerator;
