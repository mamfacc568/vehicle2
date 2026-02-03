import React, { useState, useRef } from 'react';
import { VehicleEntry, VehicleStatus, ExtractedSlipData } from '../types';
import { extractSlipData, AIError } from '../services/geminiService';
import { 
  TrashIcon, 
  XMarkIcon, 
  PhotoIcon,
  CheckBadgeIcon,
  CameraIcon
} from '@heroicons/react/24/outline';

interface AdminDashboardProps {
  entries: VehicleEntry[];
  companies: string[];
  onUpdateStatus: (id: string, status: VehicleStatus, slipPhotos?: string[], weighbridgePhoto?: string, extractedData?: ExtractedSlipData) => void;
  onDelete: (id: string) => void;
  onAddCompany: (name: string) => void;
  onRemoveCompany: (name: string) => void;
  onFetchCompanies: () => Promise<void>;
  onSetSheetUrl: (url: string) => void;
}

const statusColors: Record<VehicleStatus, string> = {
  'Queued': 'bg-amber-100 text-amber-700 border-amber-200',
  'Loading/Unloading': 'bg-indigo-100 text-indigo-700 border-indigo-200',
  'Completed': 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  entries, 
  onUpdateStatus, 
  onDelete
}) => {
  const [filter, setFilter] = useState('');
  const [pendingCompleteId, setPendingCompleteId] = useState<string | null>(null);
  const [tempSlips, setTempSlips] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const slipInputRef = useRef<HTMLInputElement>(null);

  const filteredEntries = entries.filter(e => 
    e.vehicleNumber.toLowerCase().includes(filter.toLowerCase()) || 
    e.companyName.toLowerCase().includes(filter.toLowerCase())
  );

  const handleFinishCompletion = async () => {
    if (!pendingCompleteId) return;
    setIsProcessing(true);
    try {
      const extracted = await extractSlipData(tempSlips);
      onUpdateStatus(pendingCompleteId, 'Completed', tempSlips, undefined, extracted);
      setPendingCompleteId(null);
    } catch (err) {
      alert("AI Scan failed. Using default data.");
      onUpdateStatus(pendingCompleteId, 'Completed', tempSlips, undefined, { coilNumbers: [], totalWeight: '0' });
      setPendingCompleteId(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 pb-32">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Ops Dashboard</h2>
          <p className="text-slate-500 font-bold text-[10px] tracking-widest uppercase mt-1">Live Queue Management</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center gap-4 shadow-sm">
          <div className="text-right">
            <p className="text-[9px] font-bold text-slate-400 uppercase leading-none mb-1">Total in Yard</p>
            <p className="text-xl font-black text-blue-600 leading-none">{entries.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <input 
            type="text" 
            placeholder="Search vehicle or party..." 
            className="w-full md:max-w-sm px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-sm" 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)} 
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-slate-400 text-[9px] font-black uppercase tracking-widest bg-slate-50/50">
                <th className="py-5 px-8">Vehicle</th>
                <th className="py-5 px-4">Party</th>
                <th className="py-5 px-4">Status</th>
                <th className="py-5 px-8 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.map(entry => (
                <tr key={entry.id} className="hover:bg-slate-50/30 transition-all">
                  <td className="py-6 px-8">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-black text-slate-500 text-xs">{entry.queueNumber}</div>
                      <div className="font-bold text-slate-900 font-mono tracking-widest">{entry.vehicleNumber}</div>
                    </div>
                  </td>
                  <td className="py-6 px-4 font-bold text-[10px] uppercase text-slate-500">{entry.companyName}</td>
                  <td className="py-6 px-4">
                    <select 
                      value={entry.status} 
                      onChange={(e) => {
                        const next = e.target.value as VehicleStatus;
                        if (next === 'Completed') {
                          setPendingCompleteId(entry.id);
                          setTempSlips([]);
                        } else {
                          onUpdateStatus(entry.id, next);
                        }
                      }} 
                      className={`px-4 py-2 rounded-xl text-[9px] font-bold border-2 uppercase outline-none cursor-pointer transition-colors ${statusColors[entry.status]}`}
                    >
                      <option value="Queued">Queued</option>
                      <option value="Loading/Unloading">Loading</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td className="py-6 px-8 text-right">
                    <button onClick={() => onDelete(entry.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><TrashIcon className="w-5 h-5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Modal */}
      {pendingCompleteId && (
        <div className="fixed inset-0 z-[120] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-10 max-w-lg w-full shadow-2xl animate-in zoom-in duration-300">
            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">Final Documentation</h3>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-8">Capture Weight Slips to Finish</p>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {tempSlips.map((s, i) => (
                  <div key={i} className="relative aspect-video rounded-2xl overflow-hidden border-2 border-slate-100"><img src={s} className="w-full h-full object-cover" /></div>
                ))}
                <button 
                  onClick={() => slipInputRef.current?.click()}
                  className="aspect-video border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2 bg-slate-50 text-slate-400 hover:bg-slate-100 transition-all"
                >
                  <CameraIcon className="w-6 h-6" />
                  <span className="text-[8px] font-bold uppercase tracking-widest">Add Slip</span>
                </button>
              </div>

              <input type="file" accept="image/*" capture="environment" ref={slipInputRef} className="hidden" onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const r = new FileReader();
                  r.onload = () => setTempSlips(p => [...p, r.result as string]);
                  r.readAsDataURL(f);
                }
              }} />

              <div className="flex gap-4">
                <button onClick={() => setPendingCompleteId(null)} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-bold uppercase text-[10px] tracking-widest">Cancel</button>
                <button onClick={handleFinishCompletion} disabled={isProcessing || tempSlips.length === 0} className="flex-[2] py-5 bg-blue-600 text-white rounded-2xl font-bold uppercase text-[10px] tracking-widest shadow-lg">
                  {isProcessing ? 'Analysing...' : 'Save & Complete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;