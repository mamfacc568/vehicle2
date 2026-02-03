
import React, { useState } from 'react';
import { VehicleEntry } from '../types';
import { 
  MagnifyingGlassIcon,
  TableCellsIcon,
  ArrowDownTrayIcon,
  PhotoIcon,
  XMarkIcon,
  InformationCircleIcon,
  ClockIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  TagIcon,
  ScaleIcon
} from '@heroicons/react/24/outline';

interface HistoryPageProps {
  history: VehicleEntry[];
}

const HistoryPage: React.FC<HistoryPageProps> = ({ history }) => {
  const [search, setSearch] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredHistory = history.filter(e => 
    e.vehicleNumber.toLowerCase().includes(search.toLowerCase()) ||
    e.companyName.toLowerCase().includes(search.toLowerCase())
  );

  const formatTime = (iso?: string) => {
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString();
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const exportCSV = () => {
    const headers = ["Date", "Queue", "Vehicle", "Party", "Contact", "Entry", "Load Start", "Load End", "Bill Issue", "Coils", "Weight", "Status"];
    const rows = filteredHistory.map(e => [
      formatDate(e.entryTime),
      e.queueNumber,
      e.vehicleNumber,
      e.companyName,
      e.driverContact,
      formatTime(e.entryTime),
      formatTime(e.loadingTime),
      formatTime(e.completedTime),
      formatTime(e.finalizedTime),
      e.extractedData?.coilNumbers?.join(', ') || '',
      e.extractedData?.totalWeight || '0',
      e.status
    ]);

    const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mahesh_Fabrinox_History_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6 pb-32">
      {/* Image Preview Overlay */}
      {previewPhoto && (
        <div className="fixed inset-0 z-[200] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setPreviewPhoto(null)}>
          <div className="relative max-w-4xl w-full bg-white rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <img src={previewPhoto} className="w-full h-auto max-h-[85vh] object-contain" />
            <button onClick={() => setPreviewPhoto(null)} className="absolute top-6 right-6 bg-black/50 text-white p-3 rounded-2xl hover:bg-black/70 transition-all">
              <XMarkIcon className="w-7 h-7 stroke-[3]" />
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Master History Logs</h2>
          <p className="text-slate-500 font-bold text-[10px] tracking-widest uppercase mt-1 italic">V2.0 • Data points synced to Cloud automatically</p>
        </div>
        <button 
          onClick={exportCSV}
          className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-lg"
        >
          <ArrowDownTrayIcon className="w-4 h-4" />
          Export All Records
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/20 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search history by vehicle or party name..." 
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-blue-600 outline-none font-bold text-slate-800 text-sm shadow-inner" 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
            />
          </div>
          <div className="flex gap-2">
            <div className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase flex items-center gap-2">
              <TableCellsIcon className="w-4 h-4" />
              {filteredHistory.length} Permanent Logs
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] border-b border-slate-100">
                <th className="py-5 px-6">Date</th>
                <th className="py-5 px-4">Q#</th>
                <th className="py-5 px-4">Vehicle No</th>
                <th className="py-5 px-4">Party</th>
                <th className="py-5 px-4">Arrival</th>
                <th className="py-5 px-4">Load Start</th>
                <th className="py-5 px-4">Load End</th>
                <th className="py-5 px-4 text-green-600">Bill Issued</th>
                <th className="py-5 px-4">Net Wt</th>
                <th className="py-5 px-6 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredHistory.map(e => (
                <React.Fragment key={e.id}>
                  <tr className={`hover:bg-slate-50/30 transition-colors cursor-pointer ${expandedId === e.id ? 'bg-slate-50/50' : ''}`} onClick={() => toggleExpand(e.id)}>
                    <td className="py-5 px-6 font-bold text-slate-500 whitespace-nowrap">{formatDate(e.entryTime)}</td>
                    <td className="py-5 px-4"><span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-black text-xs text-slate-600 border border-slate-200">{e.queueNumber}</span></td>
                    <td className="py-5 px-4 font-black text-slate-900 font-mono tracking-tighter text-lg">{e.vehicleNumber}</td>
                    <td className="py-5 px-4 font-bold text-[10px] uppercase text-slate-600 max-w-[150px] truncate">{e.companyName}</td>
                    <td className="py-5 px-4 text-xs font-bold text-blue-600">{formatTime(e.entryTime)}</td>
                    <td className="py-5 px-4 text-xs font-bold text-slate-500">{formatTime(e.loadingTime)}</td>
                    <td className="py-5 px-4 text-xs font-bold text-slate-500">{formatTime(e.completedTime)}</td>
                    <td className="py-5 px-4 text-xs font-black text-green-600">{formatTime(e.finalizedTime)}</td>
                    <td className="py-5 px-4 font-black text-slate-900">{e.extractedData?.totalWeight || '0'} <span className="text-[9px] text-slate-400">KG</span></td>
                    <td className="py-5 px-6 text-right">
                      {expandedId === e.id ? <ChevronUpIcon className="w-5 h-5 ml-auto text-blue-600" /> : <ChevronDownIcon className="w-5 h-5 ml-auto text-slate-300" />}
                    </td>
                  </tr>
                  
                  {/* Expanded Detail View */}
                  {expandedId === e.id && (
                    <tr className="bg-slate-50/50">
                      <td colSpan={10} className="px-8 py-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                          {/* Left Side: Text Info */}
                          <div className="space-y-6">
                            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                              <h4 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 mb-4">
                                <TagIcon className="w-4 h-4" /> Scanned Coil Numbers
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {e.extractedData?.coilNumbers?.map((n, i) => (
                                  <span key={i} className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 shadow-sm">
                                    {n}
                                  </span>
                                )) || <span className="text-slate-400 italic text-xs">No coils scanned</span>}
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
                                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><ScaleIcon className="w-5 h-5" /></div>
                                <div>
                                  <p className="text-[9px] font-black text-slate-400 uppercase">Total Loaded Weight</p>
                                  <p className="font-black text-slate-900 text-lg">{e.extractedData?.totalWeight || '0'} KGS</p>
                                </div>
                              </div>
                              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
                                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><ClockIcon className="w-5 h-5" /></div>
                                <div>
                                  <p className="text-[9px] font-black text-slate-400 uppercase">Total Dock Time</p>
                                  <p className="font-black text-slate-900 text-lg">
                                    {e.loadingTime && e.completedTime 
                                      ? `${Math.round((new Date(e.completedTime).getTime() - new Date(e.loadingTime).getTime()) / 60000)} mins`
                                      : 'N/A'
                                    }
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Right Side: Photo Log */}
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-2">Visual Documentation</h4>
                            <div className="flex flex-wrap gap-4">
                              {/* Main Vehicle Photo */}
                              <div className="flex flex-col gap-2">
                                <p className="text-[9px] font-bold text-slate-400 uppercase text-center">Entry</p>
                                <button onClick={() => setPreviewPhoto(e.photoUrl)} className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-white shadow-md hover:scale-105 transition-all">
                                  <img src={e.photoUrl} className="w-full h-full object-cover" />
                                </button>
                              </div>
                              {/* Weighbridge Slip */}
                              {e.weighbridgePhotoUrl && (
                                <div className="flex flex-col gap-2">
                                  <p className="text-[9px] font-bold text-amber-500 uppercase text-center">Weighbridge</p>
                                  <button onClick={() => setPreviewPhoto(e.weighbridgePhotoUrl!)} className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-amber-200 shadow-md hover:scale-105 transition-all bg-amber-50 p-0.5">
                                    <img src={e.weighbridgePhotoUrl} className="w-full h-full object-cover rounded-xl" />
                                  </button>
                                </div>
                              )}
                              {/* Loading Slips */}
                              {e.loadingSlipPhotos?.map((img, idx) => (
                                <div key={idx} className="flex flex-col gap-2">
                                  <p className="text-[9px] font-bold text-blue-500 uppercase text-center">Slip {idx+1}</p>
                                  <button onClick={() => setPreviewPhoto(img)} className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-blue-200 shadow-md hover:scale-105 transition-all bg-blue-50 p-0.5">
                                    <img src={img} className="w-full h-full object-cover rounded-xl" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          {filteredHistory.length === 0 && (
            <div className="py-40 text-center">
              <ClockIcon className="w-20 h-20 text-slate-100 mx-auto mb-6" />
              <p className="text-slate-300 font-black uppercase tracking-[0.3em] text-sm">No historical records in database</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;
