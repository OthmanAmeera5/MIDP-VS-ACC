
import React, { useState, useMemo, useEffect } from 'react';
import { FileUp, Search, Download, CheckCircle, AlertCircle, Trash2, Zap, LayoutDashboard, Database, ClipboardCheck, PackageCheck, Info } from 'lucide-react';
import { parseExcelFile, compareData } from './services/excelService';
import { analyzeDifferences } from './services/geminiService';
import { ExcelData, ComparisonResult, AIAnalysis } from './types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';

const App: React.FC = () => {
  const [fileMIDP, setFileMIDP] = useState<ExcelData | null>(null);
  const [fileACC, setFileACC] = useState<ExcelData | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<AIAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<'matches' | 'missingACC' | 'missingMIDP'>('matches');

  const commonHeaders = useMemo(() => {
    if (!fileMIDP || !fileACC) return [];
    return fileMIDP.headers.filter(h => fileACC.headers.includes(h));
  }, [fileMIDP, fileACC]);

  // Auto-detect matching keys: Prioritize first two columns (File Name + File Type)
  useEffect(() => {
    if (commonHeaders.length > 0 && selectedKeys.length === 0) {
      // If headers are precisely Column A and B or have name/type in them, select them
      const topTwo = commonHeaders.slice(0, 2);
      setSelectedKeys(topTwo);
    }
  }, [commonHeaders, selectedKeys]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'MIDP' | 'ACC') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const parsed = await parseExcelFile(file);
      if (type === 'MIDP') setFileMIDP(parsed);
      else setFileACC(parsed);
    } catch (err) {
      alert("Error parsing file: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const runComparison = () => {
    if (!fileMIDP || !fileACC || selectedKeys.length === 0) return;
    const result = compareData(fileMIDP, fileACC, selectedKeys);
    setComparison(result);
  };

  const getAIInsight = async () => {
    if (!comparison || !fileMIDP || !fileACC) return;
    setAiLoading(true);
    try {
      const insight = await analyzeDifferences(comparison.summary, fileMIDP.fileName, fileACC.fileName, selectedKeys);
      setAiInsight(insight);
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const reset = () => {
    setFileMIDP(null);
    setFileACC(null);
    setComparison(null);
    setSelectedKeys([]);
    setAiInsight(null);
  };

  const toggleKey = (header: string) => {
    setSelectedKeys(prev => 
      prev.includes(header) ? prev.filter(k => k !== header) : [...prev, header]
    );
  };

  // Fixed property names to match ComparisonResult summary type (Lines 84, 85)
  const chartData = comparison ? [
    { name: 'Compliant', value: comparison.summary.matchCount, color: '#22c55e' },
    { name: 'Missing in ACC', value: comparison.summary.missingInBCount, color: '#ef4444' },
    { name: 'Not in MIDP', value: comparison.summary.missingInACount, color: '#f59e0b' },
  ] : [];

  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-lg shadow-blue-200">
            <ClipboardCheck size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-tight">MIDP vs ACC Auditor</h1>
            <p className="text-slate-500 text-sm">Cross-referencing File Name & Type</p>
          </div>
        </div>
        { (fileMIDP || fileACC) && (
          <button onClick={reset} className="flex items-center gap-2 text-slate-500 hover:text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg transition-all border border-transparent hover:border-red-100">
            <Trash2 size={18} />
            <span className="font-medium text-sm">Reset Audit</span>
          </button>
        )}
      </header>

      <main className="max-w-7xl mx-auto">
        {!comparison ? (
          <div className="grid md:grid-cols-2 gap-8">
            {/* MIDP Section */}
            <div className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all ${fileMIDP ? 'ring-2 ring-blue-500/20' : ''}`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">1. MIDP (Plan)</h2>
                  <p className="text-xs text-slate-500">Master Information Delivery Plan</p>
                </div>
                {fileMIDP && <CheckCircle className="text-green-500" size={20} />}
              </div>
              
              {!fileMIDP ? (
                <label className="flex flex-col items-center justify-center h-44 cursor-pointer hover:bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl transition-all group">
                  <FileUp className="text-slate-400 group-hover:text-blue-500 mb-3 transition-colors" size={32} />
                  <span className="text-slate-600 font-semibold text-sm">Upload MIDP Excel</span>
                  <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={(e) => handleFileUpload(e, 'MIDP')} />
                </label>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-600 shrink-0">
                      <Database size={20} />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-semibold text-sm truncate text-slate-700">{fileMIDP.fileName}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{fileMIDP.rows.length} records</p>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">Detected Columns:</div>
                  <div className="flex flex-wrap gap-2">
                    {fileMIDP.headers.map((h, i) => (
                      <span key={h} className={`px-2 py-1 rounded border text-[10px] ${i < 2 ? 'bg-blue-50 border-blue-200 text-blue-700 font-bold' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                        {h} {i === 0 ? '(Name)' : i === 1 ? '(Type)' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ACC Section */}
            <div className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all ${fileACC ? 'ring-2 ring-indigo-500/20' : ''}`}>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">2. ACC (Container)</h2>
                  <p className="text-xs text-slate-500">Actual Uploaded Files Container</p>
                </div>
                {fileACC && <CheckCircle className="text-green-500" size={20} />}
              </div>
              
              {!fileACC ? (
                <label className="flex flex-col items-center justify-center h-44 cursor-pointer hover:bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl transition-all group">
                  <PackageCheck className="text-slate-400 group-hover:text-indigo-500 mb-3 transition-colors" size={32} />
                  <span className="text-slate-600 font-semibold text-sm">Upload ACC Export</span>
                  <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={(e) => handleFileUpload(e, 'ACC')} />
                </label>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600 shrink-0">
                      <PackageCheck size={20} />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-semibold text-sm truncate text-slate-700">{fileACC.fileName}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{fileACC.rows.length} records</p>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">Detected Columns:</div>
                  <div className="flex flex-wrap gap-2">
                    {fileACC.headers.map((h, i) => (
                      <span key={h} className={`px-2 py-1 rounded border text-[10px] ${i < 2 ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                        {h} {i === 0 ? '(Name)' : i === 1 ? '(Type)' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Comparison Setup */}
            <div className={`col-span-full bg-white p-8 rounded-2xl shadow-xl border border-slate-200 transition-all ${(!fileMIDP || !fileACC) ? 'opacity-40 grayscale pointer-events-none' : 'opacity-100'}`}>
              <div className="flex items-start gap-4 mb-6">
                <div className="bg-blue-50 p-3 rounded-2xl text-blue-600">
                  <Info size={24} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Matching Configuration</h3>
                  <p className="text-sm text-slate-500">Matching Column A (File Name) and Column B (File Type) between both sheets.</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2 mb-8">
                {commonHeaders.map((h, i) => (
                  <button
                    key={h}
                    onClick={() => toggleKey(h)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
                      selectedKeys.includes(h)
                        ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    {selectedKeys.includes(h) && <CheckCircle size={14} />}
                    {h} {i === 0 && selectedKeys.includes(h) ? '(Primary Identifier)' : ''}
                  </button>
                ))}
              </div>

              <button 
                onClick={runComparison}
                disabled={selectedKeys.length === 0 || loading}
                className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-xl flex items-center justify-center gap-3 transition-all disabled:opacity-50 group"
              >
                <Zap size={20} className="group-hover:scale-125 transition-transform" fill="currentColor" />
                EXECUTE COMPLIANCE AUDIT
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-700">
            {/* Dashboard Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="bg-blue-50 p-3 rounded-xl text-blue-600"><Database size={24} /></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">MIDP Plan</p>
                  <p className="text-xl font-bold text-slate-800">{comparison.summary.totalA} Files</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600"><PackageCheck size={24} /></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ACC Container</p>
                  <p className="text-xl font-bold text-slate-800">{comparison.summary.totalB} Files</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 md:col-span-2">
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Audit Compliance Score</p>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                    <div className="bg-green-500 h-full" style={{ width: `${(comparison.summary.matchCount / (comparison.summary.totalA || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-green-600">{Math.round((comparison.summary.matchCount / (comparison.summary.totalA || 1)) * 100)}%</p>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Chart Visual */}
              <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                <h3 className="text-base font-bold text-slate-800 mb-6">Audit Status Distribution</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 11, fill: '#64748b'}} width={130} />
                      <Tooltip cursor={{fill: '#f8fafc'}} />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={40}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* AI Expert Insight */}
              <div className="bg-slate-900 rounded-3xl p-6 shadow-2xl text-white relative overflow-hidden flex flex-col min-h-[400px]">
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2">
                      <div className="bg-blue-500 p-1.5 rounded-lg">
                        <Zap size={18} fill="white" />
                      </div>
                      <h3 className="font-bold">BIM Compliance Expert</h3>
                    </div>
                    {!aiInsight && !aiLoading && (
                      <button onClick={getAIInsight} className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-all border border-white/10">
                        Audit Analysis
                      </button>
                    )}
                  </div>

                  {aiLoading ? (
                    <div className="flex flex-col items-center justify-center flex-1 space-y-4">
                      <div className="w-10 h-10 border-4 border-white/20 border-t-blue-500 rounded-full animate-spin"></div>
                      <p className="text-xs font-medium opacity-60 uppercase tracking-widest">Generating Audit Insight...</p>
                    </div>
                  ) : aiInsight ? (
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6">
                      <p className="text-sm leading-relaxed text-blue-100 font-medium italic">
                        "{aiInsight.observation}"
                      </p>
                      
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-bold text-blue-400 uppercase mb-2">Recommended Actions</p>
                          <ul className="space-y-2">
                            {aiInsight.recommendations.map((r, i) => (
                              <li key={i} className="text-xs flex gap-2 leading-relaxed opacity-90">
                                <CheckCircle size={12} className="text-blue-500 shrink-0 mt-0.5" />
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-amber-400 uppercase mb-2">Potential Risks</p>
                          <div className="flex flex-wrap gap-1.5">
                            {aiInsight.potentialCauses.map((c, i) => (
                              <span key={i} className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] opacity-80">{c}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-4 opacity-40">
                      <Search size={48} strokeWidth={1} className="mb-4" />
                      <p className="text-sm">Click Audit Analysis for a professional risk assessment of your delivery status.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Results Table Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="flex bg-slate-50/50 p-1 border-b border-slate-100">
                {[
                  { id: 'matches', label: 'Compliant Files', count: comparison.summary.matchCount, color: 'bg-green-500' },
                  { id: 'missingACC', label: 'Missing in ACC', count: comparison.summary.missingInBCount, color: 'bg-red-500' },
                  { id: 'missingMIDP', label: 'Extra in ACC', count: comparison.summary.missingInACount, color: 'bg-amber-500' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      activeTab === tab.id 
                        ? 'bg-white shadow-sm text-slate-900 border border-slate-200' 
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <div className={`w-1.5 h-1.5 rounded-full ${tab.color}`}></div>
                    {tab.label}
                    <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px]">{tab.count}</span>
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-white border-b border-slate-100 z-10">
                    <tr>
                      <th className="px-6 py-4 font-bold text-slate-500 uppercase tracking-wider">Audit Status</th>
                      {(activeTab === 'missingMIDP' ? fileACC : fileMIDP)?.headers.map((h, i) => (
                        <th key={h} className={`px-6 py-4 font-bold border-l border-slate-50 ${selectedKeys.includes(h) ? 'text-blue-600 bg-blue-50/30' : 'text-slate-800'}`}>
                          {h}
                          {i === 0 && <span className="block text-[8px] opacity-50 uppercase tracking-tighter">Col A: Name</span>}
                          {i === 1 && <span className="block text-[8px] opacity-50 uppercase tracking-tighter">Col B: Type</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {(activeTab === 'matches' ? comparison.matches : activeTab === 'missingACC' ? comparison.missingInB : comparison.missingInA).slice(0, 500).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-3 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-md font-bold text-[10px] ${row._statusColor}`}>
                            {row._status}
                          </span>
                        </td>
                        {(activeTab === 'missingMIDP' ? fileACC : fileMIDP)?.headers.map((h) => (
                          <td key={h} className={`px-6 py-3 font-medium border-l border-slate-50/50 ${selectedKeys.includes(h) ? 'text-blue-900 bg-blue-50/10' : 'text-slate-600'}`}>
                            {row[h] !== undefined ? String(row[h]) : <span className="text-slate-300 italic">n/a</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 flex justify-between">
                <p>Matching by: {selectedKeys.join(' + ')}</p>
                <p>Data audit limited to first 500 rows for performance</p>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto mt-12 mb-8 flex justify-between items-center opacity-30 text-[10px] font-bold uppercase tracking-widest text-slate-500">
        <p>BIM Quality Control Portal</p>
        <div className="flex gap-4">
          <span>Excel Column A & B Validation</span>
          <span>Project Management Compliant</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
