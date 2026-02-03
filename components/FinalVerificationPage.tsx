import React, { useState } from 'react';
import { VehicleEntry } from '../types';
import {
    XMarkIcon,
    MagnifyingGlassIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    DocumentTextIcon,
    PhotoIcon,
    CheckIcon
} from '@heroicons/react/24/outline';

interface FinalVerificationPageProps {
    entries: VehicleEntry[];
    onFinalize: (id: string, weight: string) => Promise<void>;
    onReportDiscrepancy: (id: string, note: string) => Promise<void>;
}

const FinalVerificationPage: React.FC<FinalVerificationPageProps> = ({ entries, onFinalize, onReportDiscrepancy }) => {
    const [filter, setFilter] = useState('');
    const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
    const [discrepancyModal, setDiscrepancyModal] = useState<{ id: string; vehicleNo: string } | null>(null);
    const [discrepancyNote, setDiscrepancyNote] = useState('');
    const [reportingDiscrepancy, setReportingDiscrepancy] = useState(false);
    const [confirmingId, setConfirmingId] = useState<string | null>(null);
    const [checkStates, setCheckStates] = useState<Record<string, { company: boolean }>>({});
    const [weights, setWeights] = useState<Record<string, string>>({});

    const toggleCheck = (id: string, type: 'company') => {
        setCheckStates(prev => ({
            ...prev,
            [id]: {
                ...(prev[id] || { company: false }),
                [type]: !(prev[id]?.[type] || false)
            }
        }));
    };

    const handleConfirmFinalize = async (id: string, vehicleNo: string) => {
        const weight = weights[id];
        if (!weight || isNaN(Number(weight))) {
            alert('Pehle Valid Net Weight bharein!');
            return;
        }
        if (!confirm(`Are you sure you want to finalize ${vehicleNo} with weight ${weight} KG?`)) return;
        setConfirmingId(id);
        try {
            await onFinalize(id, weight);
        } catch (error) {
            console.error('Finalize error:', error);
            alert('Failed to finalize. Please try again.');
        } finally {
            setConfirmingId(null);
        }
    };

    const handleReportDiscrepancy = async () => {
        if (!discrepancyModal) return;
        setReportingDiscrepancy(true);
        try {
            await onReportDiscrepancy(discrepancyModal.id, discrepancyNote);
            setDiscrepancyModal(null);
            setDiscrepancyNote('');
        } catch (error) {
            console.error('Discrepancy report error:', error);
            alert('Failed to report discrepancy.');
        } finally {
            setReportingDiscrepancy(false);
        }
    };

    const billCheckEntries = entries.filter(e => e.status === 'Bill Check').filter(e =>
        e.vehicleNumber.toLowerCase().includes(filter.toLowerCase()) ||
        (e.companyName?.toLowerCase().includes(filter.toLowerCase()) ?? false)
    );

    return (
        <div className="min-h-screen bg-slate-50 pb-32">
            <div className="p-6 md:p-12 max-w-7xl mx-auto">
                <div className="mb-8 md:mb-10">
                    <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">Final Verification</h2>
                    <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase mt-2">Review all details before moving to logs</p>
                    <div className="mt-4 px-6 py-3 bg-blue-50 border-l-4 border-blue-600 rounded-r-2xl">
                        <p className="text-xs font-bold text-blue-900">
                            <ExclamationTriangleIcon className="w-4 h-4 inline-block mr-2" />
                            Final check: Verify all slips, photos, and bills before confirming
                        </p>
                    </div>
                </div>

                <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
                    <div className="p-8 border-b border-slate-100 bg-slate-50/10">
                        <div className="relative w-full md:max-w-md">
                            <MagnifyingGlassIcon className="w-6 h-6 absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" />
                            <input type="text" placeholder="Search for verification..." className="w-full pl-16 pr-6 py-4 bg-white border-2 border-slate-100 rounded-2xl focus:border-blue-600 outline-none font-bold shadow-inner text-sm" value={filter} onChange={(e) => setFilter(e.target.value)} />
                        </div>
                    </div>

                    {billCheckEntries.length === 0 ? (
                        <div className="p-20 text-center">
                            <CheckCircleIcon className="w-20 h-20 text-slate-200 mx-auto mb-4" />
                            <p className="text-slate-400 font-bold">No entries pending verification</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-8 p-8">
                            {billCheckEntries.map(entry => (
                                <div key={entry.id} className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 shadow-sm hover:border-blue-100 transition-all flex flex-col">
                                    {/* Header */}
                                    <div className="flex justify-between items-start mb-6 pb-6 border-b border-slate-100">
                                        <div>
                                            <h4 className="text-3xl font-black text-slate-900 font-mono tracking-tighter leading-none">{entry.vehicleNumber}</h4>
                                            <div className="mt-2 px-4 py-1.5 bg-slate-100 rounded-lg text-[10px] font-black uppercase text-slate-500 tracking-widest inline-block">{entry.companyName || 'Not Assigned'}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Token</div>
                                            <div className="text-2xl font-black text-blue-600">#{entry.queueNumber}</div>
                                        </div>
                                    </div>

                                    {/* All Photos Section */}
                                    <div className="mb-6">
                                        <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">All Photos</h5>
                                        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                                            {entry.vehicleFrontPhotoUrl && (
                                                <div className="relative">
                                                    <button onClick={() => setPreviewPhoto(entry.vehicleFrontPhotoUrl!)} className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50">
                                                        <img src={entry.vehicleFrontPhotoUrl} className="w-full h-full object-cover" alt="Vehicle Front" />
                                                    </button>
                                                    <p className="text-[8px] font-bold text-slate-400 text-center mt-1">Vehicle</p>
                                                </div>
                                            )}
                                            {entry.materialLoadingPhotos?.map((photo, i) => (
                                                <div key={i} className="relative">
                                                    <button onClick={() => setPreviewPhoto(photo)} className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50">
                                                        <img src={photo} className="w-full h-full object-cover" alt={`Material ${i + 1}`} />
                                                    </button>
                                                    <p className="text-[8px] font-bold text-slate-400 text-center mt-1">Mat {i + 1}</p>
                                                </div>
                                            ))}
                                            {entry.weighbridgePhotoUrl && (
                                                <div className="relative">
                                                    <button onClick={() => setPreviewPhoto(entry.weighbridgePhotoUrl!)} className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50">
                                                        <img src={entry.weighbridgePhotoUrl} className="w-full h-full object-cover" alt="Weighbridge" />
                                                    </button>
                                                    <p className="text-[8px] font-bold text-slate-400 text-center mt-1">Weighbridge</p>
                                                </div>
                                            )}
                                            {entry.slits?.map((slit, idx) => (
                                                <React.Fragment key={slit.id}>
                                                    <div className="relative">
                                                        <button onClick={() => setPreviewPhoto(slit.goodsPhotoUrl)} className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50">
                                                            <img src={slit.goodsPhotoUrl} className="w-full h-full object-cover" alt={`Slit ${idx + 1} Material`} />
                                                        </button>
                                                        <p className="text-[8px] font-bold text-slate-400 text-center mt-1">Slit {idx + 1} Mat</p>
                                                    </div>
                                                    <div className="relative">
                                                        <button onClick={() => setPreviewPhoto(slit.weightPhotoUrl)} className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm hover:scale-105 transition-transform bg-slate-50">
                                                            <img src={slit.weightPhotoUrl} className="w-full h-full object-cover" alt={`Slit ${idx + 1} Weight`} />
                                                        </button>
                                                        <p className="text-[8px] font-bold text-slate-400 text-center mt-1">Slit {idx + 1} Wt</p>
                                                    </div>
                                                </React.Fragment>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Bill Section (Small view) */}
                                    <div className="mb-6 p-4 md:p-6 bg-blue-50/50 border-2 border-blue-200 rounded-3xl">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                                                    <DocumentTextIcon className="w-5 h-5 md:w-6 md:h-6 text-blue-600" />
                                                </div>
                                                <div>
                                                    <h5 className="text-[10px] md:text-xs font-black text-blue-900 uppercase tracking-widest">Bill Record</h5>
                                                    <p className="text-[8px] md:text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-0.5">Click preview to enlarge</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 overflow-x-auto pb-2 max-w-full md:max-w-[300px]">
                                                {entry.billPhotoUrls && entry.billPhotoUrls.length > 0 ? (
                                                    entry.billPhotoUrls.map((url, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => setPreviewPhoto(url)}
                                                            className="w-16 h-12 md:w-20 md:h-16 rounded-xl overflow-hidden border-2 border-blue-300 hover:border-blue-500 transition-all hover:scale-105 shadow-md flex-shrink-0 bg-white"
                                                        >
                                                            <img src={url} className="w-full h-full object-cover" alt={`Bill ${idx + 1}`} />
                                                        </button>
                                                    ))
                                                ) : entry.billPhotoUrl ? (
                                                    <button
                                                        onClick={() => setPreviewPhoto(entry.billPhotoUrl!)}
                                                        className="w-16 h-12 md:w-20 md:h-16 rounded-xl overflow-hidden border-2 border-purple-300 hover:border-purple-500 transition-all hover:scale-105 shadow-md flex-shrink-0 bg-white"
                                                    >
                                                        <img src={entry.billPhotoUrl} className="w-full h-full object-cover" alt="Legacy Bill" />
                                                    </button>
                                                ) : (
                                                    <div className="w-16 h-12 md:w-20 md:h-16 rounded-xl border-2 border-dashed border-red-300 bg-red-50 flex items-center justify-center text-red-500 flex-shrink-0">
                                                        <ExclamationTriangleIcon className="w-5 h-5" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-grow flex-col gap-4 items-end">
                                                <div className="w-full md:max-w-[180px]">
                                                    <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest block mb-1.5 ml-1">Net Weight (KG)</label>
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            placeholder="0"
                                                            value={weights[entry.id] || ''}
                                                            onChange={(e) => setWeights(prev => ({ ...prev, [entry.id]: e.target.value }))}
                                                            className="w-full px-5 py-3.5 bg-white border-2 border-blue-200 rounded-2xl focus:border-blue-600 outline-none font-black text-sm shadow-inner transition-all"
                                                        />
                                                        <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">KG</span>
                                                    </div>
                                                </div>

                                                <label className="flex items-center gap-4 cursor-pointer group w-fit">
                                                    <div className="relative">
                                                        <input
                                                            type="checkbox"
                                                            className="sr-only peer"
                                                            checked={checkStates[entry.id]?.company || false}
                                                            onChange={() => toggleCheck(entry.id, 'company')}
                                                        />
                                                        <div className="w-9 h-9 border-[3px] border-blue-400 rounded-xl peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all group-hover:bg-blue-50 shadow-sm flex items-center justify-center">
                                                            <CheckIcon className="w-5 h-5 text-white opacity-0 peer-checked:opacity-100 transition-opacity stroke-[3]" />
                                                        </div>
                                                    </div>
                                                    <span className="text-[11px] md:text-sm font-black text-slate-700 uppercase tracking-widest leading-none">COMPANY NAME</span>
                                                </label>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-col md:flex-row justify-end gap-3 mt-4">
                                        <button
                                            onClick={() => setDiscrepancyModal({ id: entry.id, vehicleNo: entry.vehicleNumber })}
                                            className="px-6 py-4 rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-widest flex items-center justify-center gap-2 text-red-600 bg-red-50 border-2 border-red-100 hover:bg-red-100 transition-all"
                                        >
                                            <ExclamationTriangleIcon className="w-4 h-4 md:w-5 md:h-5" />
                                            Report Discrepancy (Hold)
                                        </button>

                                        <button
                                            onClick={() => handleConfirmFinalize(entry.id, entry.vehicleNumber)}
                                            disabled={confirmingId === entry.id || (!(entry.billPhotoUrls && entry.billPhotoUrls.length > 0) && !entry.billPhotoUrl) || !checkStates[entry.id]?.company || !weights[entry.id]}
                                            className={`px-8 py-4 rounded-2xl font-black text-xs md:text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-lg ${confirmingId === entry.id
                                                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                                                : ((!(entry.billPhotoUrls && entry.billPhotoUrls.length > 0) && !entry.billPhotoUrl) || !checkStates[entry.id]?.company || !weights[entry.id])
                                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-60 shadow-none'
                                                    : 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl active:scale-95'
                                                }`}
                                        >
                                            {confirmingId === entry.id ? (
                                                <>
                                                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    Finalizing...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircleIcon className="w-5 h-5" />
                                                    Complete & Close
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Preview Modal */}
            {previewPhoto && (
                <div className="fixed inset-0 z-[300] bg-slate-900/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setPreviewPhoto(null)}>
                    <div className="relative max-w-6xl max-h-[90vh] w-full" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setPreviewPhoto(null)} className="absolute -top-14 right-0 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
                            <XMarkIcon className="w-8 h-8 stroke-[3]" />
                        </button>
                        <img src={previewPhoto} className="w-full h-auto max-h-[85vh] object-contain rounded-3xl shadow-2xl" />
                    </div>
                </div>
            )}

            {/* Discrepancy Modal */}
            {discrepancyModal && (
                <div className="fixed inset-0 z-[400] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in duration-300">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Report Discrepancy</h3>
                                <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mt-1">Found an error in {discrepancyModal.vehicleNo}?</p>
                            </div>
                            <button onClick={() => setDiscrepancyModal(null)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                <XMarkIcon className="w-6 h-6 text-slate-400" />
                            </button>
                        </div>

                        <div className="mb-6">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1.5 ml-2">Error Description</label>
                            <textarea
                                value={discrepancyNote}
                                onChange={(e) => setDiscrepancyNote(e.target.value)}
                                placeholder="Explain what needs to be corrected..."
                                className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:border-red-500 outline-none font-bold text-sm min-h-[120px] transition-all shadow-inner"
                                autoFocus
                            />
                        </div>

                        <div className="grid grid-cols-1">
                            <button
                                onClick={handleReportDiscrepancy}
                                disabled={reportingDiscrepancy || !discrepancyNote.trim()}
                                className="px-6 py-5 bg-red-600 text-white rounded-[2rem] font-black text-xs md:text-sm uppercase tracking-[0.2em] hover:bg-red-700 transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:bg-slate-300"
                            >
                                {reportingDiscrepancy ? (
                                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                                ) : (
                                    "SAVE DISCREPANCY NOTE"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinalVerificationPage;
