
import React, { useState } from 'react';
import { VehicleEntry, Company } from '../types';
import {
  MagnifyingGlassIcon,
  TableCellsIcon,
  ArrowDownTrayIcon,
  PhotoIcon,
  XMarkIcon,
  ClockIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  TagIcon,
  ScaleIcon,
  PaperAirplaneIcon,
  ExclamationTriangleIcon,
  CheckIcon
} from '@heroicons/react/24/outline';

interface HistoryPageProps {
  history: VehicleEntry[];
  companies: Company[];
}

const HistoryPage: React.FC<HistoryPageProps> = ({ history, companies }) => {
  const [search, setSearch] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<string>('all');

  const formatTime = (iso?: string) => {
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString();
  };

  // Get unique dates from history
  const uniqueDates = Array.from(new Set(history.map(e => formatDate(e.entryTime)))).sort().reverse();

  const filteredHistory = history.filter(e => {
    const matchesSearch = e.vehicleNumber.toLowerCase().includes(search.toLowerCase()) ||
      (e.companyName?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesDate = dateFilter === 'all' || formatDate(e.entryTime) === dateFilter;
    return matchesSearch && matchesDate;
  }).sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()); // Sort by entry time descending (latest first)


  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const renderExpandedDetails = (e: VehicleEntry) => (
    <div className="flex flex-col gap-6">
      {e.status === 'Emergency Bypass' && e.bypassReason && (
        <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-center gap-4">
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600 shrink-0">
            <ExclamationTriangleIcon className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-[9px] font-black uppercase tracking-widest text-red-600">Bypass Reason</h4>
            <p className="font-bold text-slate-800 text-sm">"{e.bypassReason}"</p>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        {/* Visual Log in a compact row */}
        <div className="flex flex-wrap gap-4 flex-1">
          {e.photoUrl && (
            <div className="shrink-0">
              <p className="text-[8px] font-black text-slate-400 uppercase mb-1 ml-1 tracking-tighter">1. Entry</p>
              <button onClick={() => setPreviewPhoto(e.photoUrl!)} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:scale-105 transition-all">
                <img src={e.photoUrl} className="w-full h-full object-cover" />
              </button>
            </div>
          )}

          {/* Slit/Material Images (Slips) */}
          {e.slits?.map((slit, idx) => (
            <React.Fragment key={slit.id}>
              <div className="shrink-0">
                <p className="text-[8px] font-black text-blue-500 uppercase mb-1 ml-1 tracking-tighter">Entry {idx + 1} Mat</p>
                <button onClick={() => setPreviewPhoto(slit.goodsPhotoUrl)} className="w-16 h-16 rounded-xl overflow-hidden border border-blue-100 shadow-sm hover:scale-105 transition-all bg-blue-50/30">
                  <img src={slit.goodsPhotoUrl} className="w-full h-full object-cover" />
                </button>
              </div>
              <div className="shrink-0">
                <p className="text-[8px] font-black text-blue-500 uppercase mb-1 ml-1 tracking-tighter">Entry {idx + 1} Wt</p>
                <button onClick={() => setPreviewPhoto(slit.weightPhotoUrl)} className="w-16 h-16 rounded-xl overflow-hidden border border-blue-100 shadow-sm hover:scale-105 transition-all bg-blue-50/30">
                  <img src={slit.weightPhotoUrl} className="w-full h-full object-cover" />
                </button>
              </div>
            </React.Fragment>
          ))}

          {e.weighbridgePhotoUrl && (
            <div className="shrink-0">
              <p className="text-[8px] font-black text-amber-500 uppercase mb-1 ml-1 tracking-tighter">Weighbridge</p>
              <button onClick={() => setPreviewPhoto(e.weighbridgePhotoUrl!)} className="w-16 h-16 rounded-xl overflow-hidden border border-amber-200 shadow-sm hover:scale-105 transition-all">
                <img src={e.weighbridgePhotoUrl} className="w-full h-full object-cover" />
              </button>
            </div>
          )}
          {e.vehicleFrontPhotoUrl && (
            <div className="shrink-0">
              <p className="text-[8px] font-black text-slate-400 uppercase mb-1 ml-1 tracking-tighter">Vehicle Front</p>
              <button onClick={() => setPreviewPhoto(e.vehicleFrontPhotoUrl!)} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:scale-105 transition-all">
                <img src={e.vehicleFrontPhotoUrl} className="w-full h-full object-cover" />
              </button>
            </div>
          )}
          {e.materialLoadingPhotos?.map((photo, i) => (
            <div key={i} className="shrink-0">
              <p className="text-[8px] font-black text-slate-400 uppercase mb-1 ml-1 tracking-tighter">Load {i + 1}</p>
              <button onClick={() => setPreviewPhoto(photo)} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:scale-105 transition-all">
                <img src={photo} className="w-full h-full object-cover" />
              </button>
            </div>
          ))}
          {e.billPhotoUrls?.map((url, i) => (
            <div key={i} className="shrink-0">
              <p className="text-[8px] font-black text-blue-600 uppercase mb-1 ml-1 tracking-tighter">Bill SS {i + 1}</p>
              <button onClick={() => setPreviewPhoto(url)} className="w-16 h-16 rounded-xl overflow-hidden border border-blue-200 shadow-sm hover:scale-105 transition-all">
                <img src={url} className="w-full h-full object-cover" />
              </button>
            </div>
          ))}
          {e.billPhotoUrl && (!e.billPhotoUrls || e.billPhotoUrls.length === 0) && (
            <div className="shrink-0">
              <p className="text-[8px] font-black text-blue-600 uppercase mb-1 ml-1 tracking-tighter">Bill</p>
              <button onClick={() => setPreviewPhoto(e.billPhotoUrl!)} className="w-16 h-16 rounded-xl overflow-hidden border border-blue-200 shadow-sm hover:scale-105 transition-all">
                <img src={e.billPhotoUrl} className="w-full h-full object-cover" />
              </button>
            </div>
          )}
        </div>

        {/* Action Button & Summary - Right Aligned */}
        <div className="shrink-0 flex flex-col items-end gap-3">
          <div className="text-right mb-1">
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{e.companyName || 'SELF'}</p>
            <div className="flex items-center gap-1 justify-end">
              <span className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{e.extractedData?.totalWeight || '0'}</span>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">KG</span>
            </div>
            <div className="text-[7px] font-black text-slate-300 uppercase tracking-widest mt-0.5">Final Net Weight</div>
          </div>

          <button
            onClick={(event) => {
              event.stopPropagation();
              const companyData = companies.find(c => c.name === e.companyName);
              const targetPhone = companyData?.phone || e.driverContact;
              if (!targetPhone) return alert('Company ka phone number nahi mila!');
              const message = `*MAHESH FABRINOX PVT LTD*\n\n📋 *Vehicle Details*\n\n🚛 Vehicle: *${e.vehicleNumber}*\n🏢 Party: *${e.companyName || 'Self'}*\n📞 Driver: ${e.driverContact}\n\n⏰ *Timings*\n• Entry: ${formatTime(e.entryTime)}\n• Load Start: ${formatTime(e.loadingTime)}\n• Load End: ${formatTime(e.completedTime)}\n\n📦 *Load Details*\n• Weight: ${e.extractedData?.totalWeight || '0'} KG\n• Coils: ${e.extractedData?.coilNumbers?.join(', ') || 'N/A'}\n\n✅ Status: ${e.status}`;
              const encodedMessage = encodeURIComponent(message);
              window.open(`https://wa.me/91${targetPhone}?text=${encodedMessage}`, '_blank');
            }}
            className="px-6 py-3 bg-green-500 text-white rounded-xl font-black flex items-center justify-center gap-2 hover:bg-green-600 transition-all shadow-md text-[10px] uppercase tracking-widest whitespace-nowrap"
          >
            <PaperAirplaneIcon className="w-4 h-4 rotate-[-10deg]" />
            WhatsApp
          </button>
        </div>
      </div>
    </div>
  );

  const exportCSV = () => {
    const headers = ["Date", "Queue", "Vehicle", "Party", "Contact", "Entry", "Load Start", "Load End", "Verified By", "Net Wt", "Coils", "Status"];
    const rows = filteredHistory.map(e => [
      formatDate(e.entryTime),
      e.queueNumber,
      e.vehicleNumber,
      e.companyName,
      e.driverContact,
      formatTime(e.entryTime),
      formatTime(e.loadingTime),
      formatTime(e.completedTime),
      e.finalizedBy?.name || '',
      e.extractedData?.totalWeight || '0',
      e.extractedData?.coilNumbers?.join(', ') || '',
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
    <div className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6 pb-32">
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
          <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">History Logs</h2>
          <p className="text-slate-500 font-bold text-[10px] tracking-widest uppercase mt-1 italic">Realtime Data Storage</p>
        </div>
        <button
          onClick={exportCSV}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-lg"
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
              placeholder="Search history..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-blue-600 outline-none font-bold text-slate-800 text-sm shadow-inner"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full md:w-auto">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:border-blue-600 outline-none font-bold text-slate-800 text-sm shadow-inner cursor-pointer"
            >
              <option value="all">All Dates</option>
              {uniqueDates.map(date => (
                <option key={date} value={date}>{date}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="flex-1 text-center px-4 py-3 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase flex items-center justify-center gap-2">
              <TableCellsIcon className="w-4 h-4" />
              {filteredHistory.length} Logs
            </div>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-[9px] font-black uppercase tracking-[0.2em] border-b border-slate-100">
                <th className="py-5 px-6">#</th>
                <th className="py-5 px-6">Date</th>
                <th className="py-5 px-4 font-black">Daily Tag</th>
                <th className="py-5 px-4">Vehicle No</th>
                <th className="py-5 px-4">Party</th>
                <th className="py-5 px-4">Arrival</th>
                <th className="py-5 px-4">Load Start</th>
                <th className="py-5 px-4">Load End</th>
                <th className="py-5 px-4 text-green-600">Verified By</th>
                <th className="py-5 px-4">Net Wt</th>
                <th className="py-5 px-6 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredHistory.map((e, idx) => {
                const isFinalized = e.status === 'Finalized';
                return (
                  <React.Fragment key={e.id}>
                    <tr className={`hover:bg-slate-50/30 transition-colors cursor-pointer ${expandedId === e.id ? 'bg-slate-50/50' : ''} ${isFinalized ? 'bg-slate-50/40' : ''}`} onClick={() => toggleExpand(e.id)}>
                      <td className="py-3 px-6">
                        <div className="text-xs font-black text-slate-400">{(filteredHistory.length - idx).toString().padStart(3, '0')}</div>
                      </td>
                      <td className="py-3 px-6">
                        <div className="font-bold text-slate-500 whitespace-nowrap">{formatDate(e.entryTime)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-center">
                          <span className="text-[7px] font-black uppercase text-slate-400 mb-0.5 leading-none">Token</span>
                          <span className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center font-black text-xs text-white shadow-lg border border-slate-700">{e.queueNumber}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-black text-slate-900 font-mono tracking-tighter text-lg">{e.vehicleNumber}</div>
                        {e.createdBy && <div className="text-[9px] text-slate-400 font-bold mt-0.5">{e.createdBy.name}</div>}
                      </td>
                      <td className="py-3 px-4 font-bold text-[10px] uppercase text-slate-600 max-w-[150px] truncate">{e.companyName}</td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-bold text-blue-600">{formatTime(e.entryTime)}</div>
                        {e.createdBy && <div className="text-[9px] text-slate-400 font-bold mt-0.5">{e.createdBy.name}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-bold text-slate-500">{formatTime(e.loadingTime)}</div>
                        {e.loadingStartedBy && <div className="text-[9px] text-slate-400 font-bold mt-0.5">{e.loadingStartedBy.name}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-bold text-slate-500">{formatTime(e.completedTime)}</div>
                        {e.completedBy && <div className="text-[9px] text-slate-400 font-bold mt-0.5">{e.completedBy.name}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {isFinalized && e.finalizedBy ? (
                          <div className="flex flex-col">
                            <div className="text-xs font-black text-green-600 uppercase tracking-tighter truncate max-w-[100px]">
                              {e.finalizedBy.name}
                            </div>
                            <div className="text-[8px] text-slate-400 font-bold leading-none mt-0.5 uppercase tracking-widest">Verified</div>
                          </div>
                        ) : (
                          <div className="text-xs font-bold text-slate-300">--</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-black text-slate-900">{e.extractedData?.totalWeight || '0'}</div>
                        <div className="text-[8px] text-slate-400 font-bold leading-none mt-0.5 uppercase">KG</div>
                      </td>
                      <td className="py-3 px-6 text-right">
                        {expandedId === e.id ? <ChevronUpIcon className="w-5 h-5 ml-auto text-blue-600" /> : <ChevronDownIcon className="w-5 h-5 ml-auto text-slate-300" />}
                      </td>
                    </tr>

                    {expandedId === e.id && (
                      <tr className="bg-slate-50/50">
                        <td colSpan={11} className="px-8 py-8">
                          {renderExpandedDetails(e)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="md:hidden divide-y divide-slate-100">
          {filteredHistory.map((e, idx) => {
            const isFinalized = e.status === 'Finalized';
            return (
              <div key={e.id} className={`${isFinalized ? 'bg-slate-50/60' : 'bg-white'} relative overflow-hidden transition-colors`}>
                {isFinalized && e.finalizedBy && (
                  <div className="absolute bottom-2 right-4 flex flex-col items-end">
                    <div className="text-[8px] font-black text-green-600 uppercase tracking-widest flex items-center gap-1">
                      <CheckIcon className="w-2.5 h-2.5" /> Checked by {e.finalizedBy.name}
                    </div>
                  </div>
                )}
                <button
                  onClick={() => toggleExpand(e.id)}
                  className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-50/50 transition-colors relative z-10"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center">
                      <span className="text-[7px] font-black text-slate-400 mb-0.5 leading-none">#{e.serialNumber?.toString().padStart(3, '0') || e.queueNumber?.toString().padStart(3, '0') || '000'}</span>
                      <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center shadow-lg border border-slate-700">
                        <span className="text-[6px] font-black uppercase leading-none opacity-50 mb-0.5">Tag</span>
                        <span className="font-black text-sm">{e.queueNumber}</span>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-black text-lg text-slate-900 font-mono tracking-tighter">{e.vehicleNumber}</h4>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mt-1">
                        {formatDate(e.entryTime)} • {e.companyName || 'SELF'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] font-black text-green-600 bg-green-50 px-2.5 py-1 rounded-full uppercase tracking-widest leading-none flex flex-col items-end">
                      <span className="text-[7px] opacity-60">NET WT</span>
                      <span>{e.extractedData?.totalWeight || '0'} KG</span>
                    </span>
                    {expandedId === e.id ? <ChevronUpIcon className="w-4 h-4 text-blue-600" /> : <ChevronDownIcon className="w-4 h-4 text-slate-300" />}
                  </div>
                </button>

                {expandedId === e.id && (
                  <div className="p-6 bg-slate-50 border-t border-slate-100 border-b animate-in fade-in duration-300">
                    {renderExpandedDetails(e)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredHistory.length === 0 && (
          <div className="py-20 text-center">
            <ClockIcon className="w-16 h-16 text-slate-100 mx-auto mb-4" />
            <p className="text-slate-300 font-black uppercase tracking-[0.2em] text-xs">No records found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
