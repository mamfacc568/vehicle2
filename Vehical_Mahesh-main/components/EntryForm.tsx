import React, { useState, useRef } from 'react';
import { VehicleEntry } from '../types';
import { CameraIcon, CheckCircleIcon, ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { analyzeVehicleImage, AIError } from '../services/geminiService';

const EntryForm: React.FC<{onAdd: any, companies: string[]}> = ({ onAdd, companies }) => {
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverContact, setDriverContact] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState<VehicleEntry | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = (e: any) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base = reader.result as string;
        setPhoto(base);
        setIsAnalyzing(true);
        setApiError(null);
        try {
          const num = await analyzeVehicleImage(base);
          if (num) setVehicleNumber(num.toUpperCase());
        } catch (err: any) {
          if (err.status === 429) setApiError("AI busy: Manual type kijiye.");
        } finally { setIsAnalyzing(false); }
      };
      reader.readAsDataURL(file);
    }
  };

  if (submittedEntry) {
    return (
      <div className="p-8 max-w-lg mx-auto h-screen flex flex-col justify-center items-center text-center">
        <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-2xl">
          <CheckCircleIcon className="w-12 h-12 text-white" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 uppercase">Registration Done</h2>
        
        <div className="mt-8 p-10 token-gradient rounded-[3rem] text-white shadow-2xl w-full">
          <p className="text-[11px] uppercase font-black tracking-widest opacity-60 mb-2">Queue Token</p>
          <div className="text-[100px] font-black my-4 leading-none tabular-nums">{submittedEntry.queueNumber}</div>
          <div className="h-px bg-white/20 w-full my-6"></div>
          <p className="text-2xl font-mono font-black tracking-widest uppercase">{submittedEntry.vehicleNumber}</p>
        </div>

        <button 
          onClick={() => { setSubmittedEntry(null); setPhoto(null); setVehicleNumber(''); setDriverContact(''); setSelectedCompany(''); }} 
          className="mt-12 w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition-all"
        >
          New Entry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-12 max-w-xl mx-auto pb-32">
      <div className="mb-12">
        <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tight">Gate Entry</h2>
        <p className="text-slate-400 font-bold text-[11px] tracking-[0.3em] uppercase mt-2">Mahesh Fabrinox Pvt Ltd</p>
      </div>

      {apiError && (
        <div className="mb-8 p-5 bg-amber-50 text-amber-700 rounded-3xl text-[11px] font-black uppercase flex items-center gap-3 animate-pulse">
          <ExclamationTriangleIcon className="w-5 h-5" />
          {apiError}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); setSubmittedEntry(onAdd({ vehicleNumber, driverContact, companyName: selectedCompany, photoUrl: photo })); }} className="space-y-8">
        <div className="relative">
          <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleCapture} className="hidden" />
          {photo ? (
            <div className="relative rounded-[3rem] overflow-hidden border-4 border-white shadow-2xl h-80 bg-slate-200">
              <img src={photo} className="w-full h-full object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="absolute top-4 right-4 bg-red-600 text-white p-3 rounded-2xl shadow-lg">
                <XMarkIcon className="w-6 h-6" />
              </button>
              {isAnalyzing && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                  <span className="text-white text-[11px] font-black tracking-widest uppercase animate-pulse">Scanning...</span>
                </div>
              )}
            </div>
          ) : (
            <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full h-80 border-2 border-dashed border-slate-300 rounded-[3rem] flex flex-col items-center justify-center gap-5 bg-white text-slate-400 hover:bg-slate-50 transition-all shadow-sm">
              <CameraIcon className="w-12 h-12 text-blue-600" />
              <span className="font-black text-slate-900 text-xs uppercase tracking-widest">Gaadi ki photo lein</span>
            </button>
          )}
        </div>

        <div className="space-y-5 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Party Name</label>
            <select value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)} className="w-full p-5 rounded-2xl border-2 border-slate-50 bg-slate-50 font-bold text-slate-900 outline-none" required>
              <option value="">Select Party...</option>
              {companies.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Vehicle Number</label>
            <input type="text" placeholder="HR 26 AB 1234" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} className="w-full p-5 rounded-2xl border-2 border-slate-50 bg-slate-50 font-black font-mono tracking-widest uppercase text-slate-900 outline-none" required />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Driver Contact</label>
            <input type="tel" maxLength={10} placeholder="Mobile No" value={driverContact} onChange={(e) => setDriverContact(e.target.value.replace(/\D/g, ''))} className="w-full p-5 rounded-2xl border-2 border-slate-50 bg-slate-50 font-bold text-slate-900 outline-none" required />
          </div>
        </div>

        <button type="submit" className="w-full py-7 bg-blue-600 text-white rounded-[2.5rem] font-black text-[11px] tracking-widest uppercase shadow-lg shadow-blue-100 active:scale-[0.98] transition-all">
          Generate Token
        </button>
      </form>
    </div>
  );
};

export default EntryForm;