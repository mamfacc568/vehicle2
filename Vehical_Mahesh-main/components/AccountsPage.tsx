
import React, { useState } from 'react';
import { VehicleEntry } from '../types';
import { 
  XMarkIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  PrinterIcon,
  ScaleIcon,
  TagIcon,
  CheckIcon
} from '@heroicons/react/24/outline';

interface AccountsPageProps {
  entries: VehicleEntry[];
  onFinalize: (id: string) => Promise<void>;
}

const AccountsPage: React.FC<AccountsPageProps> = ({ entries, onFinalize }) => {
  const [filter, setFilter] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  // Filter completed entries that have slips
  const completedEntries = entries.filter(e => 
    e.status === 'Completed' && e.loadingSlipPhotos.length > 0
  ).filter(e => 
    e.vehicleNumber.toLowerCase().includes(filter.toLowerCase()) ||
    e.companyName.toLowerCase().includes(filter.toLowerCase())
  );

  const handleFinalizeAction = (id: string) => {
    // Instant feedback: Move to logs immediately
    onFinalize(id);
  };

  const handlePrint = (entry: VehicleEntry) => {
    const printContent = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; border: 2px solid #000; max-width: 800px; margin: 0 auto;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="margin: 0; font-size: 28px; text-transform: uppercase; color: #1e40af;">MAHESH FABRINOX PVT LTD</h1>
          <p style="margin: 5px 0; font-weight: bold; color: #64748b;">Steel Jobwork & Engineering Solutions</p>
        </div>
        <hr style="border: 1px solid #000; margin-bottom: 30px;" />
        <div style="display: flex; justify-content: space-between;">
          <div style="line-height: 1.8;">
            <p><strong>VEHICLE NO:</strong> <span style="font-family: monospace; font-size: 18px;">${entry.vehicleNumber}</span></p>
            <p><strong>PARTY NAME:</strong> ${entry.companyName}</p>
            <p><strong>DRIVER CONTACT:</strong> ${entry.driverContact}</p>
          </div>
          <div style="text-align: right; line-height: 1.8;">
            <p><strong>TOKEN ID:</strong> #${entry.queueNumber}</p>
            <p><strong>ENTRY DATE:</strong> ${new Date(entry.entryTime).toLocaleDateString()}</p>
            <p><strong>ISSUE TIME:</strong> ${new Date().toLocaleTimeString()}</p>
          </div>
        </div>
        <div style="margin-top: 40px; background-color: #f8fafc; padding: 25px; border-radius: 15px; border: 1px solid #e2e8f0;">
          <h3 style="margin-top: 0; text-transform: uppercase; font-size: 14px; color: #334155; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px;">Loading Details (AI Scanned)</h3>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 15px;">
            <div>
              <p style="margin: 0; font-size: 11px; font-weight: bold; color: #64748b; text-transform: uppercase;">Coil Numbers</p>
              <p style="margin: 5px 0; font-weight: bold;">${entry.extractedData?.coilNumbers?.join(', ') || 'N/A'}</p>
            </div>
            <div>
              <p style="margin: 0; font-size: 11px; font-weight: bold; color: #64748b; text-transform: uppercase;">Total Weight</p>
              <p style="margin: 5px 0; font-weight: bold; font-size: 20px; color: #0f172a;">${entry.extractedData?.totalWeight || '0'} KGS</p>
            </div>
          </div>
        </div>
      </div>
    `;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<html><head><title>Bill - ${entry.vehicleNumber}</title></head><body onload="window.print(); window.close();">${printContent}</body></html>`);
      printWindow.document.close();
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 pb-32">
      {previewPhoto && (
        <div className="fixed inset-0 z-[200] bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setPreviewPhoto(null)}>
          <div className="relative max-w-4xl w-full bg-white rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <img src={previewPhoto} className="w-full h-auto max-h-[85vh] object-contain" />
            <button onClick={() => setPreviewPhoto(null)} className="absolute top-6 right-6 bg-black text-white p-3 rounded-2xl hover:scale-110 transition-all"><XMarkIcon className="w-7 h-7 stroke-[3]" /></button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">Accounts Terminal</h2>
          <p className="text-slate-500 font-bold text-[10px] tracking-[0.2em] uppercase mt-2">Mahesh Fabrinox Pvt Ltd • Bill Verification</p>
        </div>
        <div className="px-6 py-4 bg-slate-900 text-white rounded-3xl flex items-center gap-5 shadow-2xl border border-slate-800">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner">{completedEntries.length}</div>
          <span className="font-black text-[10px] uppercase tracking-widest text-slate-300">Bills Waiting</span>
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
        <div className="p-8 border-b border-slate-100 bg-slate-50/20">
          <div className="relative w-full max-w-md">
            <MagnifyingGlassIcon className="w-6 h-6 absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" />
            <input 
              type="text" 
              placeholder="Search by Vehicle or Party..." 
              className="w-full pl-16 pr-6 py-5 bg-white border-2 border-slate-100 rounded-3xl focus:border-blue-600 outline-none font-black text-slate-800 shadow-inner transition-all" 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)} 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 p-10">
          {completedEntries.map(entry => (
            <div key={entry.id} className="bg-white border-2 border-slate-100 rounded-[3rem] p-10 shadow-sm hover:border-blue-100 transition-all flex flex-col group animate-in fade-in slide-in-from-bottom-6">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h4 className="text-4xl font-black text-slate-900 font-mono tracking-tighter leading-none">{entry.vehicleNumber}</h4>
                  <div className="mt-3 px-5 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest inline-block">{entry.companyName}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Token</div>
                  <div className="text-3xl font-black text-blue-600">#{entry.queueNumber}</div>
                </div>
              </div>

              <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                 <div className="p-6 bg-blue-50/50 border border-blue-100 rounded-[2.5rem] flex items-center gap-5">
                    <div className="p-3 bg-white text-blue-600 rounded-2xl shadow-sm"><TagIcon className="w-7 h-7" /></div>
                    <div className="overflow-hidden">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Coil Numbers</p>
                      <p className="font-black text-slate-900 text-sm truncate">{entry.extractedData?.coilNumbers?.join(', ') || '---'}</p>
                    </div>
                 </div>
                 <div className="p-6 bg-amber-50/50 border border-amber-100 rounded-[2.5rem] flex items-center gap-5">
                    <div className="p-3 bg-white text-amber-600 rounded-2xl shadow-sm"><ScaleIcon className="w-7 h-7" /></div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Loaded Weight</p>
                      <p className="text-3xl font-black text-slate-900 leading-none">{entry.extractedData?.totalWeight || '0'} <span className="text-xs uppercase font-bold text-slate-400">KG</span></p>
                    </div>
                 </div>
              </div>

              <div className="flex gap-4 mb-10 overflow-x-auto pb-4 scrollbar-hide">
                {entry.loadingSlipPhotos.map((img, idx) => (
                  <button key={idx} onClick={() => setPreviewPhoto(img)} className="flex-shrink-0 w-24 h-24 rounded-3xl overflow-hidden border-2 border-white shadow-md hover:scale-105 transition-all"><img src={img} className="w-full h-full object-cover" /></button>
                ))}
                {entry.weighbridgePhotoUrl && (
                  <button onClick={() => setPreviewPhoto(entry.weighbridgePhotoUrl!)} className="flex-shrink-0 w-24 h-24 rounded-3xl overflow-hidden border-2 border-amber-200 shadow-md hover:scale-105 transition-all bg-amber-50"><img src={entry.weighbridgePhotoUrl} className="w-full h-full object-cover" /></button>
                )}
              </div>

              <div className="flex items-center justify-between gap-6 mt-auto p-5 bg-slate-50 rounded-[2.5rem] border border-slate-100 shadow-inner">
                <button 
                  onClick={() => handlePrint(entry)} 
                  className="px-8 py-5 bg-white border-2 border-slate-200 text-slate-900 rounded-2xl font-black text-[11px] uppercase tracking-widest flex items-center gap-3 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all shadow-sm"
                >
                  <PrinterIcon className="w-6 h-6" /> Print Bill
                </button>
                
                <div className="flex items-center gap-5 bg-white px-6 py-4 rounded-3xl border border-slate-200 shadow-sm">
                   <div className="text-right">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Finalize &</p>
                     <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-none">Move to Log</p>
                   </div>
                   <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      onChange={() => handleFinalizeAction(entry.id)}
                    />
                    <div className="w-16 h-10 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:start-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-8 after:w-7 after:transition-all peer-checked:bg-green-500 shadow-inner"></div>
                    <div className="absolute left-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none">
                      <CheckIcon className="w-4 h-4 stroke-[4]" />
                    </div>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>

        {completedEntries.length === 0 && (
          <div className="py-56 text-center">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8 border border-slate-100">
              <DocumentTextIcon className="w-12 h-12 text-slate-200" />
            </div>
            <p className="text-slate-300 font-black uppercase tracking-[0.3em] text-sm italic">Waiting for completed gate records...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountsPage;
