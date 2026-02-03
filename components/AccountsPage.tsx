
import React, { useState, useRef } from 'react';
import { VehicleEntry } from '../types';
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  PrinterIcon,
  ScaleIcon,
  TagIcon,
  CheckIcon,
  CameraIcon,
  PhotoIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import imageCompression from 'browser-image-compression';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

interface AccountsPageProps {
  entries: VehicleEntry[];
  onSendToBillCheck: (id: string) => Promise<void>;
  onUpdateBillPhoto: (id: string, billPhotoUrls: string[]) => Promise<void>;
}

const AccountsPage: React.FC<AccountsPageProps> = ({ entries, onSendToBillCheck, onUpdateBillPhoto }) => {
  const [filter, setFilter] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [uploadingBillFor, setUploadingBillFor] = useState<string | null>(null);
  const billInputRef = useRef<HTMLInputElement | null>(null);

  // Filter completed entries
  const completedEntries = entries.filter(e =>
    e.status === 'Completed' || e.status === 'Emergency Bypass'
  ).filter(e =>
    e.vehicleNumber.toLowerCase().includes(filter.toLowerCase()) ||
    (e.companyName?.toLowerCase().includes(filter.toLowerCase()) ?? false)
  );


  const handlePaste = async (entryId: string, e: React.ClipboardEvent) => {
    e.preventDefault();
    const items = e.clipboardData.items;
    const entry = entries.find(v => v.id === entryId);
    if (!entry) return;
    const existingPhotos = entry.billPhotoUrls || [];

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (!file) continue;

        setUploadingBillFor(entryId);
        try {
          const options = {
            maxSizeMB: 0.5,
            maxWidthOrHeight: 1280,
            useWebWorker: true
          };
          const compressedFile = await imageCompression(file, options);

          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64String = reader.result as string;
            const newPhotos = [...existingPhotos, base64String];
            await onUpdateBillPhoto(entryId, newPhotos);
            setUploadingBillFor(null);
          };
          reader.readAsDataURL(compressedFile);
        } catch (err) {
          console.error('Paste error:', err);
          setUploadingBillFor(null);
        }
      }
    }
  };

  const removePhoto = async (entryId: string, index: number) => {
    const entry = entries.find(v => v.id === entryId);
    if (!entry || !entry.billPhotoUrls) return;

    if (window.confirm('Remove this photo?')) {
      const newPhotos = entry.billPhotoUrls.filter((_, i) => i !== index);
      await onUpdateBillPhoto(entryId, newPhotos);
    }
  };

  const handleBillUpload = async (entryId: string, file: File) => {
    setUploadingBillFor(entryId);
    const entry = entries.find(v => v.id === entryId);
    const existingPhotos = entry?.billPhotoUrls || [];
    try {
      const options = {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1280,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const newPhotos = [...existingPhotos, base64String];
        await onUpdateBillPhoto(entryId, newPhotos);
        setUploadingBillFor(null);
      };
      reader.readAsDataURL(compressedFile);
    } catch (error) {
      setUploadingBillFor(null);
    }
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
            <p><strong>PARTY NAME:</strong> ${entry.companyName || 'Not Assigned'}</p>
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
    <div className="p-4 md:p-10 max-w-7xl mx-auto space-y-6 md:space-y-8 pb-32">
      {previewPhoto && (
        <div className="fixed inset-0 z-[200] bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setPreviewPhoto(null)}>
          <div className="relative max-w-4xl w-full bg-white rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <img src={previewPhoto} className="w-full h-auto max-h-[85vh] object-contain" />
            <button onClick={() => setPreviewPhoto(null)} className="absolute top-6 right-6 bg-black text-white p-3 rounded-2xl hover:scale-110 transition-all"><XMarkIcon className="w-7 h-7 stroke-[3]" /></button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-6">
        <div>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight uppercase">Accounts</h2>
          <p className="text-slate-500 font-bold text-[10px] tracking-widest uppercase mt-1">Check to Finalize Records</p>
        </div>
        <div className="w-full md:w-auto px-6 py-4 bg-slate-900 text-white rounded-[1.5rem] flex items-center justify-between md:justify-start gap-4 shadow-xl">
          <span className="font-black text-xs uppercase tracking-widest">Active Bills</span>
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black">{completedEntries.length}</div>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50/10">
          <div className="relative w-full md:max-w-md">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" />
            <input type="text" placeholder="Search bills..." className="w-full pl-14 pr-6 py-3.5 bg-white border-2 border-slate-100 rounded-2xl focus:border-blue-600 outline-none font-bold shadow-inner text-xs md:text-sm" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
        </div>

        <input
          type="file"
          ref={billInputRef}
          className="hidden"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && uploadingBillFor) {
              handleBillUpload(uploadingBillFor, file);
            }
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 p-4 md:p-8">
          {completedEntries.map(entry => (
            <div key={entry.id} className="bg-white border-2 border-slate-100 rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-8 shadow-sm hover:border-blue-100 transition-all flex flex-col group animate-in fade-in slide-in-from-bottom-4">
              <div className="flex justify-between items-start mb-4 md:mb-6">
                <div>
                  <h4 className="text-2xl md:text-3xl font-black text-slate-900 font-mono tracking-tighter leading-none">{entry.vehicleNumber}</h4>
                  <div className="mt-2 px-3 py-1 bg-slate-100 rounded-lg text-[9px] font-black uppercase text-slate-500 tracking-widest inline-block">{entry.companyName || 'Not Assigned'}</div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Token</div>
                  <div className="text-xl md:text-2xl font-black text-blue-600">#{entry.serialNumber || entry.queueNumber}</div>
                </div>
              </div>

              <div className="flex gap-2.5 mb-6 md:mb-8 overflow-x-auto pb-4 scrollbar-hide">
                {entry.vehicleFrontPhotoUrl && (
                  <button onClick={() => setPreviewPhoto(entry.vehicleFrontPhotoUrl!)} className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50 p-0.5">
                    <img src={entry.vehicleFrontPhotoUrl} className="w-full h-full object-cover rounded-lg md:rounded-xl" />
                  </button>
                )}
                {entry.materialLoadingPhotos?.map((photo, i) => (
                  <button key={i} onClick={() => setPreviewPhoto(photo)} className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50 p-0.5">
                    <img src={photo} className="w-full h-full object-cover rounded-lg md:rounded-xl" />
                  </button>
                ))}
                {entry.slits?.map((slit, idx) => (
                  <div key={slit.id} className="flex-shrink-0 bg-slate-50 p-2 md:p-3 rounded-xl md:rounded-2xl border border-slate-200 flex flex-col gap-1.5 md:gap-2 shadow-sm">
                    <div className="flex items-center gap-1.5 mb-0.5 md:mb-1">
                      <span className="w-4 h-4 bg-blue-100 text-blue-600 rounded-md flex items-center justify-center text-[8px] font-black">{idx + 1}</span>
                      <p className="text-[8px] font-black text-slate-800 uppercase tracking-widest">Entry</p>
                    </div>
                    <div className="flex gap-1.5 md:gap-2">
                      <div className="flex flex-col gap-1">
                        <p className="text-[6px] font-black text-slate-400 uppercase text-center">Mat.</p>
                        <button onClick={() => setPreviewPhoto(slit.goodsPhotoUrl)} className="w-12 h-12 md:w-16 md:h-16 rounded-lg md:rounded-xl overflow-hidden border border-white shadow-sm hover:scale-105 transition-transform bg-white">
                          <img src={slit.goodsPhotoUrl} className="w-full h-full object-cover" />
                        </button>
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-[6px] font-black text-slate-400 uppercase text-center">Wt.</p>
                        <button onClick={() => setPreviewPhoto(slit.weightPhotoUrl)} className="w-12 h-12 md:w-16 md:h-16 rounded-lg md:rounded-xl overflow-hidden border border-white shadow-sm hover:scale-105 transition-transform bg-white">
                          <img src={slit.weightPhotoUrl} className="w-full h-full object-cover" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {entry.weighbridgePhotoUrl && (
                  <button onClick={() => setPreviewPhoto(entry.weighbridgePhotoUrl!)} className="flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl overflow-hidden border-2 border-amber-200 shadow-sm hover:scale-105 transition-transform bg-amber-50 p-0.5">
                    <img src={entry.weighbridgePhotoUrl} className="w-full h-full object-cover rounded-lg md:rounded-xl" />
                  </button>
                )}
              </div>

              {entry.discrepancyNote && entry.discrepancySentBackTo === 'accounts' && (
                <div className="mb-6 p-4 md:p-5 bg-red-50 border-2 border-red-100 rounded-3xl animate-in slide-in-from-top duration-500">
                  <div className="flex items-center gap-2 mb-2">
                    <ExclamationTriangleIcon className="w-4 h-4 text-red-600" />
                    <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Verification Discrepancy</span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 italic leading-relaxed">"{entry.discrepancyNote}"</p>
                  <p className="text-[9px] font-black text-red-500 uppercase tracking-[0.1em] mt-3">Please fix the discrepancy and re-upload bill if needed.</p>
                </div>
              )}

              {/* Bill Upload/Paste Section */}
              <div className="mb-4 md:mb-6 p-4 md:p-5 bg-purple-50/50 border border-purple-100 rounded-[2rem]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <DocumentTextIcon className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
                    <p className="text-[9px] md:text-[10px] font-black text-purple-600 uppercase tracking-widest">Official Bill Photos</p>
                  </div>
                  {entry.billPhotoUrls && entry.billPhotoUrls.length > 0 && (
                    <span className="bg-purple-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full">{entry.billPhotoUrls.length} FILES</span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Placeholder / Paste Area */}
                  <div
                    onPaste={(e) => handlePaste(entry.id, e)}
                    className={`relative min-h-[160px] md:min-h-[200px] rounded-3xl border-2 border-dashed bg-white flex flex-col items-center justify-center text-purple-400 transition-all hover:border-purple-400 hover:bg-purple-50/30 border-purple-200 ${uploadingBillFor === entry.id ? 'opacity-50 pointer-events-none' : ''}`}
                    tabIndex={0}
                  >
                    {uploadingBillFor === entry.id ? (
                      <div className="text-center">
                        <div className="w-8 h-8 md:w-10 md:h-10 border-4 border-purple-300 border-t-purple-600 rounded-full animate-spin mb-2 mx-auto"></div>
                        <p className="text-[9px] font-bold text-purple-600">ADDING PHOTO...</p>
                      </div>
                    ) : (
                      <>
                        <div className="p-4 bg-purple-50 rounded-full mb-3 animate-bounce">
                          <PhotoIcon className="w-8 h-8 text-purple-600" />
                        </div>
                        <p className="text-[12px] md:text-[14px] font-black text-purple-600 uppercase tracking-widest">PASTE BILL SCREENSHOT</p>
                        <p className="text-[9px] font-bold text-purple-400 uppercase tracking-[0.2em] mt-1">CTRL + V TO PASTE</p>

                        {/* Hidden Mobile Fallback */}
                        <button
                          onClick={() => {
                            setUploadingBillFor(entry.id);
                            billInputRef.current?.click();
                          }}
                          className="mt-4 md:hidden px-4 py-2 bg-purple-100 text-purple-700 rounded-xl text-[9px] font-black uppercase tracking-widest"
                        >
                          Or Take Photo
                        </button>
                      </>
                    )}
                  </div>

                  {/* Pasted Photos Grid */}
                  {entry.billPhotoUrls && entry.billPhotoUrls.length > 0 && (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-3 mt-2">
                      {entry.billPhotoUrls.map((url, idx) => (
                        <div key={idx} className="relative group aspect-square">
                          <button
                            onClick={() => setPreviewPhoto(url)}
                            className="w-full h-full rounded-2xl overflow-hidden border-2 border-purple-200 shadow-sm hover:border-purple-400 transition-all"
                          >
                            <img src={url} className="w-full h-full object-cover" />
                          </button>
                          <button
                            onClick={() => removePhoto(entry.id, idx)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full shadow-lg opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all active:scale-95"
                          >
                            <XMarkIcon className="w-3 h-3 stroke-[4]" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Legacy Photo Fallback */}
                  {entry.billPhotoUrl && (!entry.billPhotoUrls || entry.billPhotoUrls.length === 0) && (
                    <div className="relative group aspect-video rounded-3xl overflow-hidden border-2 border-purple-200">
                      <img src={entry.billPhotoUrl} className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-2 bg-amber-500 text-white text-[7px] font-black px-2 py-0.5 rounded uppercase">Legacy Bill</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between mt-auto p-4 bg-slate-50 rounded-2xl md:rounded-[2rem] border border-slate-100">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Verify & Close</span>
                <div className="flex items-center gap-4">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      onChange={() => {
                        if (!entry.billPhotoUrls || entry.billPhotoUrls.length === 0) {
                          alert('Pehle bill screenshot paste karein!');
                          return;
                        }
                        onSendToBillCheck(entry.id);
                      }}
                    />
                    <div className={`w-14 h-8 md:w-16 md:h-10 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:start-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 md:after:h-8 md:after:w-7 after:transition-all peer-checked:bg-blue-600 shadow-inner ${(!entry.billPhotoUrls || entry.billPhotoUrls.length === 0) ? 'opacity-50 grayscale' : ''}`}></div>
                    <div className="absolute left-2 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none">
                      <CheckIcon className="w-4 h-4 stroke-[4]" />
                    </div>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>

        {completedEntries.length === 0 && (
          <div className="py-40 text-center">
            <DocumentTextIcon className="w-16 h-16 text-slate-100 mx-auto mb-6" />
            <p className="text-slate-300 font-black uppercase tracking-widest text-sm">No completed bills to verify</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountsPage;
