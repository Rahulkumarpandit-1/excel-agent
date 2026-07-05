import React from 'react';
import { FiSettings, FiLock } from 'react-icons/fi';

const SettingsPlaceholder = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
          Settings Configurations
        </h1>
        <p className="text-slate-400 mt-1.5 text-sm">
          Fine-tune SMTP connections, email signatures, and campaign rules.
        </p>
      </div>

      <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-6 shadow-md shadow-indigo-500/5">
          <FiSettings size={28} />
        </div>
        <h3 className="font-bold text-slate-200 text-lg">System Configurations Locked</h3>
        <p className="text-slate-500 text-sm mt-2 max-w-sm">
          SMTP details, AI API integrations, follow-up settings, and customizable campaign rules will be enabled in <strong>Phase 8 (Settings)</strong>.
        </p>
        <div className="mt-8 flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-850 border border-slate-800/60 px-3.5 py-1.5 rounded-full">
          <FiLock size={12} />
          <span>Requires Phase 8 Implementation</span>
        </div>
      </div>
    </div>
  );
};

export default SettingsPlaceholder;
