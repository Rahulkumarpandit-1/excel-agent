import React, { useState } from 'react';
import API from '../services/api';
import { 
  FiUploadCloud, 
  FiFileText, 
  FiInfo, 
  FiAlertCircle, 
  FiCheckCircle, 
  FiUsers, 
  FiXCircle, 
  FiDatabase,
  FiCornerDownRight
} from 'react-icons/fi';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [previewLeads, setPreviewLeads] = useState([]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const validateFile = (selectedFile) => {
    setError('');
    setUploadSummary(null);
    setPreviewLeads([]);
    
    if (!selectedFile) return false;

    const fileType = selectedFile.name.split('.').pop().toLowerCase();
    if (fileType !== 'xlsx' && fileType !== 'xls') {
      setError('Invalid file format. Please upload an Excel sheet (.xlsx or .xls)');
      return false;
    }
    return true;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        setFile(droppedFile);
      }
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setIsUploading(true);
    setError('');
    setUploadSummary(null);
    setPreviewLeads([]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await API.post('/leads/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data && res.data.success) {
        setUploadSummary(res.data.summary);
        setPreviewLeads(res.data.insertedLeads || []);
        setFile(null); // Clear selected file on success
      } else {
        setError(res.data.error || 'Failed to process leads.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(
        err.response?.data?.error || 
        'An error occurred while uploading the file. Please verify backend connections.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
          Import Leads
        </h1>
        <p className="text-slate-400 mt-1.5 text-sm">
          Upload your target spreadsheet to generate personalized AI emails.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Drop Zone Box */}
        <div className="lg:col-span-2 space-y-6">
          <form 
            onSubmit={handleUpload}
            onDragEnter={handleDrag}
            className="w-full"
          >
            <div
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[320px] transition-all relative overflow-hidden ${
                isDragActive 
                  ? 'border-indigo-500 bg-indigo-500/5' 
                  : file 
                    ? 'border-indigo-500/50 bg-indigo-500/5'
                    : 'border-slate-800 bg-slate-900/10 hover:border-slate-700/60 hover:bg-slate-900/20'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                multiple={false}
                onChange={handleChange}
                accept=".xlsx, .xls"
                className="hidden"
                disabled={isUploading}
              />

              {isUploading ? (
                <div className="space-y-4">
                  <div className="relative w-12 h-12 mx-auto">
                    <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
                  </div>
                  <h3 className="font-bold text-slate-300 text-base">Processing spreadsheet...</h3>
                  <p className="text-slate-500 text-xs">Parsing worksheets and running database duplicate scans.</p>
                </div>
              ) : !file ? (
                <>
                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-750 text-slate-400 group-hover:text-slate-300 mb-4 shadow-md">
                    <FiUploadCloud size={32} className="text-indigo-400" />
                  </div>
                  <h3 className="font-bold text-slate-200 text-lg">Drag & drop your Excel file here</h3>
                  <p className="text-slate-500 text-xs mt-1.5">Only Excel files (.xlsx, .xls) are supported</p>
                  
                  <label 
                    htmlFor="file-upload"
                    className="mt-6 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 cursor-pointer transition-colors shadow-sm"
                  >
                    Browse Files
                  </label>
                </>
              ) : (
                <>
                  <div className="p-4 bg-indigo-950/30 text-indigo-400 rounded-2xl border border-indigo-500/20 mb-4 shadow-md">
                    <FiFileText size={32} />
                  </div>
                  <h3 className="font-bold text-slate-200 text-lg truncate max-w-sm">{file.name}</h3>
                  <p className="text-slate-500 text-xs mt-1.5">
                    File size: {(file.size / 1024).toFixed(1)} KB
                  </p>
                  
                  <div className="flex gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="px-4 py-2.5 bg-slate-850 hover:bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 cursor-pointer transition-colors"
                    >
                      Remove File
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20 cursor-pointer transition-colors"
                    >
                      Process Leads
                    </button>
                  </div>
                </>
              )}
            </div>
          </form>

          {error && (
            <div className="bg-red-950/50 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-xl flex items-center gap-2.5 shadow-sm">
              <FiAlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Instructions Panel */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
            <FiInfo className="text-indigo-400" size={18} />
            <h2 className="text-lg font-bold text-slate-200">Required File Format</h2>
          </div>

          <p className="text-slate-400 text-xs leading-relaxed">
            Ensure your spreadsheet contains the following column headings. Headers are case-insensitive.
          </p>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs py-2 border-b border-slate-850">
              <span className="font-semibold text-slate-300">Name</span>
              <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded">Required</span>
            </div>
            <div className="flex items-center justify-between text-xs py-2 border-b border-slate-850">
              <span className="font-semibold text-slate-300">Company</span>
              <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded">Required</span>
            </div>
            <div className="flex items-center justify-between text-xs py-2 border-b border-slate-850">
              <span className="font-semibold text-slate-300">Email</span>
              <span className="text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded">Required</span>
            </div>
            <div className="flex items-center justify-between text-xs py-2 border-b border-slate-850">
              <span className="font-semibold text-slate-300">Website</span>
              <span className="text-slate-500 bg-slate-800 px-2 py-0.5 rounded font-medium">Optional</span>
            </div>
            <div className="flex items-center justify-between text-xs py-2">
              <span className="font-semibold text-slate-300">Industry</span>
              <span className="text-slate-500 bg-slate-800 px-2 py-0.5 rounded font-medium">Optional</span>
            </div>
          </div>

          <div className="bg-indigo-950/20 border border-indigo-500/10 rounded-2xl p-4 text-xs text-indigo-300/90 leading-relaxed shadow-sm">
            <strong>Pro Tip:</strong> Removing empty rows and checking emails for typos beforehand ensures maximum deliverability and cost-efficiency.
          </div>
        </div>
      </div>

      {/* Upload Summary & Preview Table */}
      {uploadSummary && (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 space-y-8 animate-fadeIn">
          {/* Summary Header */}
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <FiCheckCircle className="text-emerald-400" size={24} />
            <div>
              <h2 className="text-xl font-bold text-slate-200">Import Campaign Complete</h2>
              <p className="text-slate-400 text-xs mt-0.5">Spreadsheet parsed successfully. Database synced.</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-xs">Total Rows Scanned</p>
                <h4 className="text-2xl font-extrabold text-slate-200 mt-1">{uploadSummary.totalRows}</h4>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-850 text-slate-400"><FiFileText size={18} /></div>
            </div>
            <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-xs">Imported (New Leads)</p>
                <h4 className="text-2xl font-extrabold text-emerald-400 mt-1">{uploadSummary.inserted}</h4>
              </div>
              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-550/10 text-emerald-400"><FiUsers size={18} /></div>
            </div>
            <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-xs">Duplicates Skipped</p>
                <h4 className="text-2xl font-extrabold text-amber-400 mt-1">{uploadSummary.duplicates}</h4>
              </div>
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-550/10 text-amber-400"><FiDatabase size={18} /></div>
            </div>
            <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-xs">Format Errors</p>
                <h4 className="text-2xl font-extrabold text-rose-400 mt-1">{uploadSummary.errors}</h4>
              </div>
              <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-550/10 text-rose-400"><FiXCircle size={18} /></div>
            </div>
          </div>

          {/* Skipped Rows Information */}
          {uploadSummary.skippedRows && uploadSummary.skippedRows.length > 0 && (
            <div className="bg-rose-950/10 border border-rose-500/10 rounded-2xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                <FiAlertCircle size={14} />
                Skipped Rows Details ({uploadSummary.skippedRows.length})
              </h4>
              <div className="max-h-24 overflow-y-auto space-y-1.5 text-xs text-slate-400">
                {uploadSummary.skippedRows.map((err, idx) => (
                  <div key={idx} className="flex gap-2">
                    <FiCornerDownRight size={12} className="shrink-0 text-slate-600 mt-0.5" />
                    <span><strong>Row {err.row}:</strong> {err.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Preview Table */}
          {previewLeads.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-350 text-sm">Previewing Newly Added Contacts ({previewLeads.length})</h3>
              <div className="border border-slate-850 rounded-2xl overflow-hidden bg-slate-950/20">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="px-6 py-4">Name</th>
                        <th className="px-6 py-4">Email</th>
                        <th className="px-6 py-4">Company</th>
                        <th className="px-6 py-4">Website</th>
                        <th className="px-6 py-4">Industry</th>
                        <th className="px-6 py-4 text-center">Result</th>
                        <th className="px-6 py-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-slate-350">
                      {previewLeads.map((lead, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/30 transition-colors">
                          <td className="px-6 py-3.5 font-medium text-slate-200">{lead.name}</td>
                          <td className="px-6 py-3.5 font-mono">{lead.email}</td>
                          <td className="px-6 py-3.5">{lead.company}</td>
                          <td className="px-6 py-3.5 truncate max-w-[150px]">
                            {lead.website ? (
                              <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
                                {lead.website}
                              </a>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="px-6 py-3.5">
                            {lead.industry ? (
                              <span className="px-2 py-0.5 rounded bg-slate-850 text-slate-400 font-medium text-[10px]">
                                {lead.industry}
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-center">
                            {lead.importStatus === 'Imported' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-900/50">
                                Imported
                              </span>
                            )}
                            {lead.importStatus === 'Duplicate' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-900/50">
                                Duplicate
                              </span>
                            )}
                            {lead.importStatus === 'Error' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-400 border border-rose-900/50">
                                Error
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-500 font-medium">{lead.reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/20 border border-slate-800/60 rounded-2xl p-6 text-center text-xs text-slate-500">
              No new contacts were added. All records in the sheet already existed in your leads database.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Upload;
