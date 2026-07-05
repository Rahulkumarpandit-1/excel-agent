import React, { useState, useEffect } from 'react';
import API from '../services/api';
import {
  FiServer, FiKey, FiMail, FiClock, FiSave, FiCheck, FiAlertCircle, FiEye, FiEyeOff
} from 'react-icons/fi';

const Section = ({ icon: Icon, title, children }) => (
  <div className="bg-slate-900/20 border border-slate-800/60 rounded-2xl overflow-hidden">
    <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-600/30 flex items-center justify-center">
        <Icon size={15} className="text-indigo-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
    </div>
    <div className="p-6 space-y-4">{children}</div>
  </div>
);

const Field = ({ label, helper, children }) => (
  <div>
    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
    {children}
    {helper && <p className="text-[10px] text-slate-600 mt-1">{helper}</p>}
  </div>
);

const Input = ({ type = 'text', value, onChange, placeholder, revealed }) => (
  <input
    type={type}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2.5 px-4 text-xs text-slate-200 placeholder-slate-600 outline-none transition-all"
  />
);

const SecretInput = ({ value, onChange, placeholder }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2.5 px-4 pr-10 text-xs text-slate-200 placeholder-slate-600 outline-none transition-all"
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
      >
        {show ? <FiEyeOff size={14} /> : <FiEye size={14} />}
      </button>
    </div>
  );
};

const Settings = () => {
  const [form, setForm] = useState({
    smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '',
    fromEmail: '', openaiApiKey: '', geminiApiKey: '',
    signature: '', companyName: '', followUpDays: 3, theme: 'dark'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await API.get('/settings');
        if (res.data?.settings) {
          setForm((prev) => ({ ...prev, ...res.data.settings }));
        }
      } catch (e) {
        setError('Could not load settings.');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      await API.put('/settings', form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="relative w-10 h-10">
          <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20"></div>
          <div className="absolute inset-0 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
            Settings
          </h1>
          <p className="text-slate-400 mt-1.5 text-sm">Configure your SMTP, AI providers, and campaign preferences.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 disabled:opacity-50 transition-all cursor-pointer"
        >
          {saved ? <FiCheck size={14} /> : <FiSave size={14} />}
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 bg-red-950/40 border border-red-500/20 text-red-300 text-xs px-4 py-3 rounded-xl">
          <FiAlertCircle /> {error}
        </div>
      )}

      {/* SMTP Settings */}
      <Section icon={FiServer} title="SMTP Configuration">
        <p className="text-xs text-slate-500 -mt-2 mb-2">
          Connect your email provider. Leave blank to use the Ethereal test inbox during development.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="SMTP Host" helper="e.g. smtp.gmail.com or smtp.resend.com">
            <Input value={form.smtpHost} onChange={set('smtpHost')} placeholder="smtp.example.com" />
          </Field>
          <Field label="SMTP Port" helper="Usually 587 (TLS) or 465 (SSL)">
            <Input type="number" value={form.smtpPort} onChange={set('smtpPort')} placeholder="587" />
          </Field>
          <Field label="SMTP Username">
            <Input value={form.smtpUser} onChange={set('smtpUser')} placeholder="your@email.com" />
          </Field>
          <Field label="SMTP Password">
            <SecretInput value={form.smtpPass} onChange={set('smtpPass')} placeholder="App password or SMTP key" />
          </Field>
          <Field label="From Email Address">
            <Input value={form.fromEmail} onChange={set('fromEmail')} placeholder="noreply@yourdomain.com" />
          </Field>
          <Field label="Company / Sender Name">
            <Input value={form.companyName} onChange={set('companyName')} placeholder="Acme Corp" />
          </Field>
        </div>
      </Section>

      {/* AI Provider Keys */}
      <Section icon={FiKey} title="AI Provider API Keys">
        <p className="text-xs text-slate-500 -mt-2 mb-2">
          OpenAI is tried first. If it fails or is out of credits, Gemini is used automatically as a fallback.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="OpenAI API Key" helper="Starts with sk-proj-...">
            <SecretInput value={form.openaiApiKey} onChange={set('openaiApiKey')} placeholder="sk-proj-..." />
          </Field>
          <Field label="Google Gemini API Key" helper="Free tier available at ai.google.dev">
            <SecretInput value={form.geminiApiKey} onChange={set('geminiApiKey')} placeholder="AIza..." />
          </Field>
        </div>
      </Section>

      {/* Email Signature */}
      <Section icon={FiMail} title="Email Signature">
        <Field label="Signature Block" helper="Appended at the end of every email sent.">
          <textarea
            value={form.signature}
            onChange={set('signature')}
            rows={4}
            placeholder={"Best regards,\nYour Name\nYour Company | yoursite.com"}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2.5 px-4 text-xs text-slate-200 placeholder-slate-600 outline-none transition-all resize-y font-mono"
          />
        </Field>
      </Section>

      {/* Follow-up Settings */}
      <Section icon={FiClock} title="Follow-up Rules">
        <Field label={`Follow-up delay: ${form.followUpDays} day${form.followUpDays !== 1 ? 's' : ''}`} helper="Number of days between each follow-up email (1–30). Up to 3 follow-ups are sent automatically.">
          <input
            type="range"
            min="1"
            max="30"
            value={form.followUpDays}
            onChange={set('followUpDays')}
            className="w-full accent-indigo-500 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-600 mt-1">
            <span>1 day</span>
            <span>30 days</span>
          </div>
        </Field>
        <div className="mt-2 bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300">Follow-up Schedule Preview</p>
          <p>📧 Initial email → sent immediately</p>
          <p>📧 Follow-up 1 → {form.followUpDays} day{form.followUpDays !== 1 ? 's' : ''} after initial</p>
          <p>📧 Follow-up 2 → {form.followUpDays * 2} days after initial</p>
          <p>📧 Follow-up 3 → {form.followUpDays * 3} days after initial</p>
        </div>
      </Section>
    </form>
  );
};

export default Settings;
