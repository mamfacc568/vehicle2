
import React, { useState, useEffect, useRef } from 'react';
import { VehicleEntry, VehicleStatus, ExtractedSlipData, Company, SlitEntry } from '../types';
import { compressImage } from '../services/imageService';
import {
  MagnifyingGlassIcon,
  TrashIcon,
  PlusIcon,
  XMarkIcon,
  ArrowPathIcon,
  PhotoIcon,
  BellIcon,
  CameraIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  ExclamationTriangleIcon,
  ChevronRightIcon,
  ScaleIcon
} from '@heroicons/react/24/outline';
import * as firestoreService from '../services/firestoreService';

interface AdminDashboardProps {
  entries: VehicleEntry[];
  companies: Company[];
  onUpdateStatus: (
    id: string,
    status: VehicleStatus,
    slipPhotos?: string[],
    weighbridgePhoto?: string,
    extractedData?: ExtractedSlipData,
    slits?: SlitEntry[],
    vehicleFrontPhoto?: string,
    materialLoadingPhotos?: string[],
    bypassReason?: string
  ) => void;
  onUpdateCompany: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onEmergencyBypass: (id: string, reason: string) => void;
  onAddCompany: (name: string, phone: string) => void;
  isAdmin: boolean;
}

const statusColors: Record<VehicleStatus, string> = {
  'Queued': 'bg-yellow-50 text-yellow-700 border-yellow-200',
  'Loading/Unloading': 'bg-purple-50 text-purple-700 border-purple-200',
  'Completed': 'bg-green-50 text-green-700 border-green-200',
  'Finalized': 'bg-green-50 text-green-700 border-green-200 opacity-60',
  'Emergency Bypass': 'bg-red-50 text-red-700 border-red-200',
  'Bill Check': 'bg-blue-50 text-blue-700 border-blue-200',
};

// Time formatting helper
// Time formatting helper - Exact Time
const formatEntryTime = (isoString: string): string => {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).toUpperCase();
};

interface SearchableSelectProps {
  options: Company[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  onAddCompany?: (name: string, phone: string) => void;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({ options, value, onChange, disabled, placeholder, onAddCompany }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyPhone, setNewCompanyPhone] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = options.filter(opt =>
    opt.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddNewCompany = async () => {
    if (!newCompanyName.trim() || !newCompanyPhone.trim() || newCompanyPhone.length < 10) {
      alert('Please enter valid company name and 10-digit phone number');
      return;
    }
    if (onAddCompany) {
      await onAddCompany(newCompanyName, newCompanyPhone);
      onChange(newCompanyName.toUpperCase());
      setShowAddForm(false);
      setNewCompanyName('');
      setNewCompanyPhone('');
      setSearch('');
      setIsOpen(false);
    }
  };

  const selectedOption = options.find(o => o.name === value);

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl font-black text-[11px] uppercase tracking-wider outline-none transition-all ${isOpen ? 'border-blue-600 ring-4 ring-blue-50' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={value ? 'text-slate-800' : 'text-slate-400'}>
          {value || placeholder || 'Select...'}
        </span>
        <ArrowRightIcon className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in duration-200">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder="Search party..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border-none rounded-lg text-xs font-bold outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto font-bold">
            {showAddForm ? (
              <div className="p-4 space-y-3">
                <div className="p-2 bg-blue-50 rounded-lg text-[10px] text-blue-600 uppercase tracking-widest text-center border border-blue-100">
                  Adding: {newCompanyName}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    autoFocus
                    placeholder="Company Phone"
                    value={newCompanyPhone}
                    onChange={(e) => setNewCompanyPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-12 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none focus:border-blue-600"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleAddNewCompany}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-blue-700"
                  >
                    Save with Phone
                  </button>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      setNewCompanyPhone('');
                    }}
                    className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                {filtered.length > 0 ? (
                  filtered.map(opt => (
                    <button
                      key={opt.name}
                      type="button"
                      className={`w-full text-left px-4 py-3 text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-colors ${opt.name === value ? 'bg-blue-50 text-blue-600' : 'text-slate-700'}`}
                      onClick={() => {
                        onChange(opt.name);
                        setIsOpen(false);
                        setSearch('');
                      }}
                    >
                      {opt.name}
                    </button>
                  ))
                ) : search.trim() ? (
                  <div className="p-2 border-y border-slate-50">
                    <button
                      type="button"
                      onClick={async () => {
                        const name = search.trim().toUpperCase();
                        if (onAddCompany) {
                          await onAddCompany(name, ''); // Direct add without phone
                          onChange(name);
                          setIsOpen(false);
                          setSearch('');
                        }
                      }}
                      className="w-full text-left px-4 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all flex items-center justify-between"
                    >
                      <div>
                        <p className="text-[9px] font-black uppercase tracking-widest opacity-70">Add & Select</p>
                        <p className="text-xs font-black">"{search.toUpperCase()}"</p>
                      </div>
                      <PlusIcon className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewCompanyName(search.trim().toUpperCase());
                        setShowAddForm(true);
                      }}
                      className="w-full mt-2 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors"
                    >
                      Add with Phone Number instead
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-8 text-center text-slate-400 text-[10px] uppercase font-black">
                    No party found
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface Notification {
  id: string;
  message: string;
  type: 'entry' | 'loading' | 'completed';
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  entries,
  companies,
  onUpdateStatus,
  onUpdateCompany,
  onDelete,
  onEmergencyBypass,
  onAddCompany,
  isAdmin
}) => {
  const [filter, setFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'All'>('All');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Multi-Photo Complete Modal States
  const [pendingCompleteId, setPendingCompleteId] = useState<string | null>(null);
  const [pendingBypassId, setPendingBypassId] = useState<string | null>(null);
  const [bypassReason, setBypassReason] = useState('');
  const [tempSlips, setTempSlips] = useState<string[]>([]); // To be replaced, keeping for logic transition
  const [tempWeighbridge, setTempWeighbridge] = useState<string | null>(null);
  const [isProcessingSlips, setIsProcessingSlips] = useState(false);

  // 3-Step Wizard States
  const [completionStep, setCompletionStep] = useState<1 | 2 | 3>(1);
  const [slits, setSlits] = useState<SlitEntry[]>([]);
  const [tempFrontPhoto, setTempFrontPhoto] = useState<string | null>(null);
  const [tempMaterialPhotos, setTempMaterialPhotos] = useState<string[]>([]);
  const [currentSlitGoods, setCurrentSlitGoods] = useState<string | null>(null);
  const [currentSlitWeight, setCurrentSlitWeight] = useState<string | null>(null);


  const slipInputRef = useRef<HTMLInputElement>(null);
  const weighbridgeInputRef = useRef<HTMLInputElement>(null);
  const goodsInputRef = useRef<HTMLInputElement>(null);
  const slitWeightInputRef = useRef<HTMLInputElement>(null);
  const frontVehicleInputRef = useRef<HTMLInputElement>(null);
  const materialLoadInputRef = useRef<HTMLInputElement>(null);

  // Track notified statuses per entry ID to avoid duplicate notifications
  const notifiedStatusRef = useRef<Record<string, VehicleStatus | 'NONE'>>({});

  useEffect(() => {
    // Initial sync
    if (Object.keys(notifiedStatusRef.current).length === 0) {
      entries.forEach(e => {
        notifiedStatusRef.current[e.id] = e.status;
      });
      return;
    }

    entries.forEach(entry => {
      const lastStatus = notifiedStatusRef.current[entry.id];

      // Case 1: Truly new entry
      if (!lastStatus) {
        addNotification(`${entry.vehicleNumber} (${entry.companyName || 'No Party'}) arrived`, 'entry');
        notifiedStatusRef.current[entry.id] = entry.status;
      }
      // Case 2: Status changed
      else if (lastStatus !== entry.status) {
        if (entry.status === 'Loading/Unloading') {
          addNotification(`${entry.vehicleNumber} loading started`, 'loading');
        } else if (entry.status === 'Completed') {
          addNotification(`${entry.vehicleNumber} loading completed`, 'completed');
        }
        notifiedStatusRef.current[entry.id] = entry.status;
      }
    });

    // Cleanup
    const currentIds = new Set(entries.map(e => e.id));
    Object.keys(notifiedStatusRef.current).forEach(id => {
      if (!currentIds.has(id)) {
        delete notifiedStatusRef.current[id];
      }
    });
  }, [entries]);

  const playNotificationSound = (type: Notification['type']) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'entry') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1108.73, audioCtx.currentTime + 0.1);
        oscillator.frequency.exponentialRampToValueAtTime(1318.51, audioCtx.currentTime + 0.2);
      } else if (type === 'loading') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
        oscillator.frequency.linearRampToValueAtTime(659.25, audioCtx.currentTime + 0.2);
      } else {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.3);
      }

      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.error("Audio error", e);
    }
  };

  const addNotification = (message: string, type: Notification['type']) => {
    const id = Math.random().toString(36).substr(2, 9);
    setNotifications(prev => [{ id, message, type }, ...prev].slice(0, 5));
    playNotificationSound(type);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  const filteredEntries = entries.filter(entry => {
    const matchesText = entry.vehicleNumber.toLowerCase().includes(filter.toLowerCase()) ||
      entry.driverContact.includes(filter) ||
      (entry.companyName?.toLowerCase().includes(filter.toLowerCase()) ?? false);

    const matchesStatus = statusFilter === 'All'
      ? true
      : entry.status === statusFilter;

    return matchesText && matchesStatus;
  }).sort((a, b) => {
    // Put 'Completed' and 'Emergency Bypass' entries at the bottom
    const isProcessed = (s: VehicleStatus) => s === 'Completed' || s === 'Emergency Bypass';
    if (isProcessed(a.status) && !isProcessed(b.status)) return 1;
    if (!isProcessed(a.status) && isProcessed(b.status)) return -1;

    // Within groups, sort by entry time (newest first)
    return new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime();
  });

  const handleStatusChange = async (id: string, newStatus: VehicleStatus) => {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    const statusOrder = ['Queued', 'Loading/Unloading', 'Completed'];
    const currentIndex = statusOrder.indexOf(entry.status);
    const newIndex = statusOrder.indexOf(newStatus);

    // Prevent backward movement
    if (newIndex < currentIndex) {
      alert('Status ko peeche nahi le ja sakte!');
      return;
    }

    // Prevent same status
    if (newIndex === currentIndex) return;

    // Prevent skipping steps: Queued must go to Loading before Complete
    if (entry.status === 'Queued' && newStatus === 'Completed') {
      alert('Pehle Loading status set karein, direct Complete nahi kar sakte!');
      return;
    }

    if (newStatus === 'Completed' && !entry?.extractedData) {
      setPendingCompleteId(id);
      setCompletionStep(1);
      setSlits([]);
      setTempFrontPhoto(null);
      setTempMaterialPhotos([]);
      setTempWeighbridge(null);
      setCurrentSlitGoods(null);
      setCurrentSlitWeight(null);
    } else {
      await onUpdateStatus(id, newStatus);
    }
  };

  const handleEmergencyBypass = (id: string) => {
    setPendingBypassId(id);
    setBypassReason('');
  };

  const confirmBypass = () => {
    if (!bypassReason.trim()) return alert("Please enter a reason for bypass.");
    onEmergencyBypass(pendingBypassId!, bypassReason);
    setPendingBypassId(null);
    setBypassReason('');
  };

  const handleSlipAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const compressed = await compressImage(reader.result as string);
            setTempSlips(prev => [...prev, compressed]);
          } catch (err) {
            console.error("Compression error:", err);
            setTempSlips(prev => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleWeighbridgeAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result as string);
          setTempWeighbridge(compressed);
        } catch (err) {
          console.error("Compression error:", err);
          setTempWeighbridge(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGoodsPhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result as string);
          setCurrentSlitGoods(compressed);
        } catch (err) {
          console.error("Compression error:", err);
          setCurrentSlitGoods(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSlitWeightPhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result as string);
          setCurrentSlitWeight(compressed);
        } catch (err) {
          console.error("Compression error:", err);
          setCurrentSlitWeight(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFrontPhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result as string);
          setTempFrontPhoto(compressed);
        } catch (err) {
          console.error("Compression error:", err);
          setTempFrontPhoto(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMaterialPhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result as string);
          setTempMaterialPhotos(prev => [...prev, compressed]);
        } catch (err) {
          console.error("Compression error:", err);
          setTempMaterialPhotos(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeMaterialPhoto = (index: number) => {
    setTempMaterialPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const addSlit = () => {
    if (!currentSlitGoods || !currentSlitWeight) {
      alert("Please capture both Goods and Weight photos for the slit.");
      return;
    }
    const newSlit: SlitEntry = {
      id: `slit_${Date.now()}`,
      goodsPhotoUrl: currentSlitGoods,
      weightPhotoUrl: currentSlitWeight
    };
    setSlits(prev => [...prev, newSlit]);
    setCurrentSlitGoods(null);
    setCurrentSlitWeight(null);
  };

  const removeSlit = (id: string) => {
    setSlits(prev => prev.filter(s => s.id !== id));
  };

  const handleFinishCompletion = async () => {
    if (slits.length === 0) return alert("Error: Please add at least one slit.");
    if (!tempFrontPhoto || tempMaterialPhotos.length === 0) {
      alert("Error: Please ensure vehicle front and material loading photos are captured.");
      return;
    }

    setIsProcessingSlips(true);
    try {
      const targetId = pendingCompleteId!;
      const extracted: ExtractedSlipData = {
        coilNumbers: [],
        totalWeight: '0'
      };

      setNotifications([]);
      setPendingCompleteId(null);

      // Update with new multi-step data
      await onUpdateStatus(
        targetId,
        'Completed',
        [], // slipPhotos (deprecated)
        tempWeighbridge,
        extracted,
        slits,
        tempFrontPhoto,
        tempMaterialPhotos
      );

    } catch (err) {
      console.error("Save complete error:", err);
      alert("Save failed. Please check connection and retry.");
    } finally {
      setIsProcessingSlips(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 pb-32">
      {/* Dev Tools - Only visible in mock mode */}
      {!firestoreService.USE_FIREBASE && (
        <div className="bg-red-50 border-2 border-red-100 rounded-[2rem] p-6 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top duration-500">
          <div>
            <h4 className="text-sm font-black text-red-600 uppercase tracking-widest">Developer Tools (Mock Mode)</h4>
            <p className="text-[10px] font-bold text-red-400 mt-1 uppercase">Clear all vehicles, history, and settings from local storage</p>
          </div>
          <button
            onClick={async () => {
              if (window.confirm("ARE YOU SURE? This will delete ALL data from local storage (Vehicles, History, Settings) and reload the app.")) {
                await firestoreService.clearAllData();
              }
            }}
            className="px-6 py-3 bg-red-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-red-200 hover:bg-red-700 active:scale-95 transition-all flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            Reset All Local Data
          </button>
        </div>
      )}

      {/* Final Documentation Modal - 3 Step Wizard */}
      {pendingCompleteId && (
        <div className="fixed inset-0 z-[120] bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-0 md:p-6 overflow-hidden">
          <div className="bg-white md:rounded-[2.5rem] w-full h-full md:h-[90vh] md:max-w-5xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom md:zoom-in duration-300 relative transition-all">

            {/* Modal Header */}
            <div className="p-4 md:p-8 border-b border-slate-50 flex items-center justify-between bg-white z-10 sticky top-0">
              <div className="flex items-center gap-3 md:gap-4">
                <button
                  onClick={() => setPendingCompleteId(null)}
                  className="p-2 hover:bg-slate-50 rounded-full transition-colors"
                >
                  <ArrowRightIcon className="w-5 h-5 md:w-6 md:h-6 rotate-180 text-slate-400" />
                </button>
                <div className="min-w-0">
                  <h3 className="text-base md:text-2xl font-black text-slate-900 uppercase tracking-tighter truncate">
                    Step {completionStep}: {completionStep === 1 ? 'Slits' : completionStep === 2 ? 'Verify' : 'Review'}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 md:mt-1">
                    <div className="w-24 md:w-32 h-1 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-500"
                        style={{ width: `${(completionStep / 3) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-[8px] md:text-[10px] font-black text-blue-600 uppercase tracking-widest">{completionStep === 3 ? 'Final' : `${Math.round((completionStep / 3) * 100)}%`}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setPendingCompleteId(null)}
                className="text-slate-300 hover:text-red-500 transition-colors p-2"
              >
                <XMarkIcon className="w-6 h-6 md:w-8 md:h-8" />
              </button>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-6 md:space-y-10">

              {/* STAGE 1: SLIT ENTRY */}
              {completionStep === 1 && (
                <div className="space-y-10 animate-in fade-in slide-in-from-right duration-500">
                  <div className="grid grid-cols-2 gap-3 md:gap-6">
                    {/* Good Photo Capture */}
                    <div className="space-y-4">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Part 1: Slit {slits.length + 1} Goods Photo</label>
                      {currentSlitGoods ? (
                        <div className="relative aspect-[4/3] md:aspect-video rounded-[2rem] overflow-hidden bg-slate-100 border-2 border-blue-100 shadow-lg group">
                          <img src={currentSlitGoods} className="w-full h-full object-cover" />
                          <button onClick={() => setCurrentSlitGoods(null)} className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                            <XMarkIcon className="w-5 h-5 stroke-[3]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => goodsInputRef.current?.click()}
                          className="w-full aspect-[4/3] md:aspect-video border-4 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center gap-4 text-slate-400 bg-slate-50/50 hover:bg-slate-100/50 hover:border-slate-200 transition-all group"
                        >
                          <div className="p-4 md:p-5 bg-white rounded-full shadow-md group-hover:scale-110 transition-transform">
                            <PhotoIcon className="w-8 h-8 md:w-10 md:h-10 text-blue-500" />
                          </div>
                          <div className="text-center px-4">
                            <span className="block font-black text-xs md:text-sm text-slate-900 uppercase tracking-tight">Upload Material Photo</span>
                            <span className="text-[9px] md:text-[10px] font-bold text-slate-400">Capture visible serial numbers</span>
                          </div>
                        </button>
                      )}
                    </div>

                    {/* Weight Photo Capture */}
                    <div className="space-y-4">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Part 2: Slit {slits.length + 1} Weight Photo</label>
                      {currentSlitWeight ? (
                        <div className="relative aspect-[4/3] md:aspect-video rounded-[2rem] overflow-hidden bg-slate-100 border-2 border-blue-100 shadow-lg group">
                          <img src={currentSlitWeight} className="w-full h-full object-cover" />
                          <button onClick={() => setCurrentSlitWeight(null)} className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                            <XMarkIcon className="w-5 h-5 stroke-[3]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => slitWeightInputRef.current?.click()}
                          className="w-full aspect-[4/3] md:aspect-video border-4 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center gap-4 text-slate-400 bg-slate-50/50 hover:bg-slate-100/50 hover:border-slate-200 transition-all group"
                        >
                          <div className="p-4 md:p-5 bg-white rounded-full shadow-md group-hover:scale-110 transition-transform">
                            <ScaleIcon className="w-8 h-8 md:w-10 md:h-10 text-blue-500" />
                          </div>
                          <div className="text-center px-4">
                            <span className="block font-black text-xs md:text-sm text-slate-900 uppercase tracking-tight">Upload Weight Photo</span>
                            <span className="text-[9px] md:text-[10px] font-bold text-slate-400">Capture weighbridge slip details</span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Add Slit Button */}
                  <button
                    onClick={addSlit}
                    disabled={!currentSlitGoods || !currentSlitWeight}
                    className={`w-full py-4 md:py-5 rounded-2xl md:rounded-[2rem] font-black uppercase text-[10px] md:text-xs tracking-widest transition-all flex items-center justify-center gap-3 ${(!currentSlitGoods || !currentSlitWeight) ? 'bg-slate-50 text-slate-300' : 'bg-blue-600 text-white shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95'}`}
                  >
                    <PlusIcon className="w-4 h-4 md:w-5 md:h-5 stroke-[3]" />
                    Add This Packet
                  </button>

                  {/* Current Slits List */}
                  <div className="pt-10 border-t border-slate-50">
                    <div className="flex justify-between items-end mb-6">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Current Slits ({slits.length})</h4>
                        <p className="text-[10px] font-bold text-slate-400 mt-1">Review added packets before next stage</p>
                      </div>
                      {slits.length > 0 && <button className="text-[10px] font-black text-blue-600 uppercase tracking-widest">View All</button>}
                    </div>

                    {slits.length === 0 ? (
                      <div className="py-20 text-center border-2 border-dashed border-slate-50 rounded-[2.5rem] bg-slate-50/30">
                        <PhotoIcon className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                        <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">No packets added yet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {slits.map((slit, idx) => (
                          <div key={slit.id} className="bg-white border border-slate-200 rounded-3xl p-5 relative group shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-center mb-4">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 bg-blue-600 text-white rounded-lg flex items-center justify-center text-[10px] font-black">{idx + 1}</span>
                                <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Packet Entry</span>
                              </div>
                              <button onClick={() => removeSlit(slit.id)} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <div className="flex items-center justify-center gap-1.5 py-1 bg-slate-50 rounded-lg border border-slate-100">
                                  <PhotoIcon className="w-3 h-3 text-slate-400" />
                                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-wider">Material</p>
                                </div>
                                <div className="aspect-video rounded-xl overflow-hidden border border-slate-100 shadow-inner bg-slate-50">
                                  <img src={slit.goodsPhotoUrl} className="w-full h-full object-cover" />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center justify-center gap-1.5 py-1 bg-slate-50 rounded-lg border border-slate-100">
                                  <ScaleIcon className="w-3 h-3 text-slate-400" />
                                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-wider">Weight</p>
                                </div>
                                <div className="aspect-video rounded-xl overflow-hidden border border-slate-100 shadow-inner bg-slate-50">
                                  <img src={slit.weightPhotoUrl} className="w-full h-full object-cover" />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STAGE 2: VEHICLE & MATERIAL VERIFICATION */}
              {completionStep === 2 && (
                <div className="space-y-12 animate-in fade-in slide-in-from-right duration-500 max-w-2xl mx-auto">
                  <div className="text-center space-y-2">
                    <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Process: Vehicle & Material Inspection</h4>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Verification of Assets & Loading</p>
                  </div>

                  <div className="space-y-10">
                    {/* Front Vehicle Photo */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 ml-2">
                        <CheckCircleIcon className={`w-5 h-5 ${tempFrontPhoto ? 'text-green-500' : 'text-slate-200'}`} />
                        <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Front Vehicle Photo</h5>
                      </div>
                      {tempFrontPhoto ? (
                        <div className="relative aspect-[4/3] md:aspect-video rounded-[2rem] overflow-hidden bg-slate-100 border-2 border-blue-100 shadow-lg group">
                          <img src={tempFrontPhoto} className="w-full h-full object-cover" />
                          <button onClick={() => setTempFrontPhoto(null)} className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                            <XMarkIcon className="w-5 h-5 stroke-[3]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => frontVehicleInputRef.current?.click()}
                          className="w-full aspect-[4/3] md:aspect-video border-4 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center gap-4 text-slate-400 bg-slate-50/50 hover:bg-slate-100/50 hover:border-slate-200 transition-all group"
                        >
                          <div className="p-4 bg-white rounded-full shadow-md group-hover:scale-110 transition-transform">
                            <CameraIcon className="w-8 h-8 text-blue-500" />
                          </div>
                          <div className="text-center px-4">
                            <span className="block font-black text-xs md:text-sm text-slate-900 uppercase tracking-tight">Capture Vehicle Front</span>
                            <span className="text-[9px] md:text-[10px] font-bold text-slate-400">Ensure plate & driver are visible</span>
                          </div>
                        </button>
                      )}
                    </div>

                    {/* Material Loading Photos (Multiple) */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 ml-2">
                        <CheckCircleIcon className={`w-5 h-5 ${tempMaterialPhotos.length > 0 ? 'text-green-500' : 'text-slate-200'}`} />
                        <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Material Loading Photos ({tempMaterialPhotos.length})</h5>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                        {tempMaterialPhotos.map((photo, index) => (
                          <div key={index} className="relative aspect-square md:aspect-video rounded-2xl md:rounded-[1.5rem] overflow-hidden border border-slate-100 shadow-sm group">
                            <img src={photo} className="w-full h-full object-cover" />
                            <button onClick={() => removeMaterialPhoto(index)} className="absolute top-2 right-2 bg-red-600/80 text-white p-1.5 rounded-lg shadow-lg hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100">
                              <XMarkIcon className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => materialLoadInputRef.current?.click()}
                          className="aspect-square md:aspect-video bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-2xl md:rounded-[1.5rem] flex flex-col items-center justify-center gap-2 hover:bg-slate-100/50 transition-all group"
                        >
                          <div className="p-2.5 bg-white rounded-xl shadow-sm group-hover:scale-110 transition-transform">
                            <PlusIcon className="w-5 h-5 text-blue-500 stroke-[3]" />
                          </div>
                          <span className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase tracking-widest">Add Photo</span>
                        </button>
                      </div>
                    </div>

                    {/* Weighbridge Slip (Optional) - Moved to Step 2 */}
                    <div className="pt-8 border-t border-slate-50 space-y-4">
                      <div className="flex items-center gap-3 ml-2">
                        <CheckCircleIcon className={`w-5 h-5 ${tempWeighbridge ? 'text-green-500' : 'text-slate-200'}`} />
                        <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Weighbridge Slip (Optional)</h5>
                      </div>

                      {tempWeighbridge ? (
                        <div className="relative aspect-[4/3] md:aspect-video rounded-[2rem] overflow-hidden bg-white border-2 border-slate-100 shadow-lg group max-w-sm mx-auto">
                          <img src={tempWeighbridge} className="w-full h-full object-cover" />
                          <button onClick={() => setTempWeighbridge(null)} className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                            <XMarkIcon className="w-5 h-5 stroke-[3]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => weighbridgeInputRef.current?.click()}
                          className="w-full py-8 md:py-10 bg-slate-50/50 border-4 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center gap-4 hover:bg-slate-100/50 transition-all group"
                        >
                          <div className="p-4 bg-white rounded-2xl shadow-sm group-hover:scale-110 transition-transform">
                            <PhotoIcon className="w-8 h-8 text-green-500" />
                          </div>
                          <div className="text-center px-4">
                            <span className="block font-black text-xs text-slate-900 tracking-tight uppercase">Upload Weighbridge Slip</span>
                            <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">(Optional)</span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STAGE 3: FINAL REVIEW */}
              {completionStep === 3 && (
                <div className="space-y-12 animate-in fade-in slide-in-from-right duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Packets Review */}
                    <div className="md:col-span-3 bg-slate-50/50 p-6 rounded-[2.5rem] border border-slate-100">
                      <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6 ml-2">1. Packet Summary ({slits.length})</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {slits.map((slit, i) => (
                          <div key={slit.id} className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-4">
                            <div className="flex justify-between items-center px-1">
                              <span className="w-6 h-6 bg-slate-900 text-white rounded-lg flex items-center justify-center text-[10px] font-black">{i + 1}</span>
                              <CheckCircleIcon className="w-4 h-4 text-green-500" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div onClick={() => setPreviewPhoto(slit.goodsPhotoUrl)} className="aspect-video rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all shadow-inner bg-slate-50">
                                <img src={slit.goodsPhotoUrl} className="w-full h-full object-cover" />
                              </div>
                              <div onClick={() => setPreviewPhoto(slit.weightPhotoUrl)} className="aspect-video rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all shadow-inner bg-slate-50">
                                <img src={slit.weightPhotoUrl} className="w-full h-full object-cover" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Vehicle & Weighbridge Review */}
                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
                      <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2">2. Vehicle Assets</h5>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.1em] ml-1">Front Photo</p>
                          <div onClick={() => setPreviewPhoto(tempFrontPhoto || '')} className="aspect-video rounded-2xl overflow-hidden border border-slate-100 cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all">
                            <img src={tempFrontPhoto || ''} className="w-full h-full object-cover" />
                          </div>
                        </div>
                        {tempWeighbridge && (
                          <div className="space-y-2">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.1em] ml-1">Weighbridge Slip</p>
                            <div onClick={() => setPreviewPhoto(tempWeighbridge)} className="aspect-video rounded-2xl overflow-hidden border border-slate-100 cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all">
                              <img src={tempWeighbridge} className="w-full h-full object-cover" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Material Review */}
                    <div className="md:col-span-2 bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
                      <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-2">3. Loading Documentation ({tempMaterialPhotos.length})</h5>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {tempMaterialPhotos.map((photo, i) => (
                          <div key={i} onClick={() => setPreviewPhoto(photo)} className="aspect-video rounded-2xl overflow-hidden border border-slate-100 cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all shadow-sm">
                            <img src={photo} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="p-6 md:p-10 border-t border-slate-50 bg-slate-50/30 flex flex-col md:flex-row items-center gap-4 z-10">
                {completionStep > 1 && (
                  <button
                    onClick={() => setCompletionStep(prev => (prev - 1) as any)}
                    className="w-full md:w-auto px-10 py-5 bg-white text-slate-400 border-2 border-slate-100 rounded-[1.5rem] font-black uppercase text-xs tracking-widest hover:bg-slate-50 active:scale-95 transition-all"
                  >
                    Go Back
                  </button>
                )}

                <div className="flex-1 w-full flex flex-col md:flex-row items-center justify-end gap-4">
                  <span className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest">
                    {completionStep === 1 ? 'Ready for verification?' : completionStep === 2 ? 'Almost there...' : 'Final Submission'}
                  </span>

                  {completionStep < 3 ? (
                    <button
                      onClick={() => {
                        if (completionStep === 1 && slits.length === 0) return alert("Please add at least one slit.");
                        if (completionStep === 2 && (!tempFrontPhoto || tempMaterialPhotos.length === 0)) return alert("Please capture both vehicle and at least one material photo.");
                        setCompletionStep(prev => (prev + 1) as any);
                      }}
                      className="w-full md:w-auto px-8 md:px-12 py-4 md:py-5 bg-blue-600 text-white rounded-2xl md:rounded-[1.5rem] font-black uppercase text-[10px] md:text-xs tracking-widest shadow-xl shadow-blue-100 hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-3"
                    >
                      Next Step
                      <ChevronRightIcon className="w-4 h-4 md:w-5 md:h-5 stroke-[3]" />
                    </button>
                  ) : (
                    <button
                      onClick={handleFinishCompletion}
                      disabled={isProcessingSlips || slits.length === 0}
                      className={`w-full md:w-auto px-16 py-5 rounded-[1.5rem] font-black uppercase text-xs tracking-widest shadow-2xl transition-all flex items-center justify-center gap-3 ${isProcessingSlips || slits.length === 0 ? 'bg-slate-200 text-slate-400 shadow-none' : 'bg-green-600 text-white hover:bg-green-700 active:scale-95 shadow-green-100'}`}
                    >
                      {isProcessingSlips ? 'SAVING...' : 'Confirm & Complete'}
                      {!isProcessingSlips && <CheckCircleIcon className="w-5 h-5" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Hidden Inputs */}
              <input type="file" accept="image/*" capture="environment" ref={goodsInputRef} onChange={handleGoodsPhotoAdd} className="hidden" />
              <input type="file" accept="image/*" capture="environment" ref={slitWeightInputRef} onChange={handleSlitWeightPhotoAdd} className="hidden" />
              <input type="file" accept="image/*" capture="environment" ref={frontVehicleInputRef} onChange={handleFrontPhotoAdd} className="hidden" />
              <input type="file" accept="image/*" capture="environment" ref={materialLoadInputRef} onChange={handleMaterialPhotoAdd} className="hidden" />
              <input type="file" accept="image/*" capture="environment" ref={weighbridgeInputRef} onChange={handleWeighbridgeAdd} className="hidden" />
            </div>
          </div>
        </div>
      )}

      {/* Emergency Bypass Modal */}
      {pendingBypassId && (
        <div className="fixed inset-0 z-[200] bg-red-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 md:p-12 w-full max-w-md shadow-2xl animate-in zoom-in duration-300 relative border-t-[12px] border-red-600">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <ExclamationTriangleIcon className="w-10 h-10 text-red-600" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter text-center mb-2">Emergency Bypass</h3>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest text-center mb-10">Bypass documentation requirements</p>

            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Reason for Bypass</label>
              <textarea
                autoFocus
                placeholder="e.g. Vehicle rejected, Technical issue, Emergency exit..."
                value={bypassReason}
                onChange={(e) => setBypassReason(e.target.value)}
                className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-slate-100 outline-none font-bold text-slate-800 focus:border-red-600 transition-all text-sm min-h-[120px] resize-none"
              />
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4">
              <button
                onClick={confirmBypass}
                className="py-5 bg-red-600 text-white rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-red-700 transition-all active:scale-95"
              >
                Confirm
              </button>
              <button
                onClick={() => setPendingBypassId(null)}
                className="py-5 bg-slate-100 text-slate-400 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-slate-200 transition-all"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Overlay */}
      {previewPhoto && (
        <div className="fixed inset-0 z-[300] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setPreviewPhoto(null)}>
          <div className="relative max-w-3xl w-full bg-white rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <img src={previewPhoto} className="w-full h-auto max-h-[85vh] object-contain" alt="Preview" />
            <button onClick={() => setPreviewPhoto(null)} className="absolute top-6 right-6 bg-black/40 text-white p-3 rounded-2xl hover:bg-black/60 transition-all"><XMarkIcon className="w-7 h-7 stroke-[3]" /></button>
          </div>
        </div>
      )}

      <div className="flex flex-col items-center text-center gap-2 mb-2">
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Operations</h2>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase">Live Queue Status</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden mb-8">
        <div className="p-4 md:p-6 border-b border-slate-50 flex flex-col md:flex-row gap-4 bg-slate-50/30">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search vehicle or party..."
              className="w-full pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-2xl outline-none font-bold text-slate-800 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition-all text-sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              className="flex-1 md:w-48 px-4 py-4 bg-white border border-slate-200 rounded-2xl font-black appearance-none focus:border-blue-600 outline-none transition-all uppercase tracking-widest text-[10px] text-slate-700"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="All">All Status</option>
              <option value="Queued">Queued</option>
              <option value="Loading/Unloading">Loading</option>
              <option value="Completed">Completed</option>
            </select>
            <button className="relative flex items-center justify-center w-14 bg-white text-slate-400 border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all">
              <BellIcon className="w-6 h-6" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-lg border-2 border-white animate-pulse">
                  {notifications.length}
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-slate-400 text-[10px] font-black uppercase border-b border-slate-50 bg-slate-50/30">
                <th className="py-6 px-8">Queue & Vehicle</th>
                <th className="py-6 px-4">Party</th>
                <th className="py-6 px-4">Current Status</th>
                <th className="py-6 px-8 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEntries.map(entry => (
                <tr key={entry.id} className="hover:bg-slate-50/30 transition-all group">
                  <td className={`py-6 px-8 relative ${(entry.status === 'Completed' || entry.status === 'Emergency Bypass') ? 'opacity-50 grayscale-[0.3]' : ''}`}>
                    <div className="flex items-center gap-6">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-600 text-xl shadow-inner border border-slate-200">{entry.queueNumber}</div>
                      <div>
                        <div className="font-black text-slate-900 font-mono text-2xl tracking-tighter">{entry.vehicleNumber}</div>
                        <div className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{entry.driverContact}</div>
                        <div className="text-[9px] text-blue-600 font-bold mt-0.5">Arrived: {formatEntryTime(entry.entryTime)}</div>
                        {entry.status === 'Emergency Bypass' && entry.bypassReason && (
                          <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded-lg text-[10px] font-bold text-red-600 italic">
                            Reason: {entry.bypassReason}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={`py-6 px-4 ${(entry.status === 'Completed' || entry.status === 'Emergency Bypass') ? 'opacity-50' : ''} min-w-[200px]`}>
                    <SearchableSelect
                      options={companies}
                      value={entry.companyName || ''}
                      onChange={(val) => onUpdateCompany(entry.id, val)}
                      disabled={entry.status === 'Completed' || entry.status === 'Emergency Bypass' || entry.status === 'Finalized' || entry.status === 'Bill Check'}
                      placeholder="Select Party..."
                      onAddCompany={onAddCompany}
                    />
                  </td>
                  <td className={`py-6 px-4 relative ${(entry.status === 'Completed' || entry.status === 'Emergency Bypass') ? 'opacity-50' : ''}`}>
                    <div className="relative group/status min-h-[64px] flex items-center justify-center">
                      <select
                        value={entry.status}
                        onChange={(e) => handleStatusChange(entry.id, e.target.value as VehicleStatus)}
                        disabled={entry.status === 'Completed' || entry.status === 'Emergency Bypass' || entry.status === 'Finalized' || entry.status === 'Bill Check'}
                        className={`w-full appearance-none px-4 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest border-2 transition-all outline-none cursor-pointer disabled:cursor-not-allowed ${entry.status === 'Queued'
                          ? 'bg-amber-50 text-amber-600 border-amber-200 hover:border-amber-400'
                          : entry.status === 'Loading/Unloading'
                            ? 'bg-purple-50 text-purple-600 border-purple-200 hover:border-purple-400'
                            : entry.status === 'Emergency Bypass'
                              ? 'bg-red-50 text-red-600 border-red-200 opacity-80'
                              : 'bg-green-50 text-green-600 border-green-200 opacity-80'
                          }`}
                      >
                        <option value={entry.status}>{entry.status === 'Loading/Unloading' ? 'Loading' : entry.status}</option>
                        {entry.status === 'Queued' && <option value="Loading/Unloading">Loading</option>}
                        {entry.status === 'Loading/Unloading' && <option value="Completed">Complete</option>}
                      </select>

                      {entry.status !== 'Completed' && entry.status !== 'Emergency Bypass' && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-70">
                          <ArrowRightIcon className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}

                      {/* Desktop Stamp Overlay */}
                      {entry.status === 'Completed' && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                          <img
                            src="/loaded_stamp.png"
                            className="w-24 h-24 object-contain rotate-[-15deg] opacity-50 animate-in fade-in zoom-in duration-700"
                            alt="LOADED"
                          />
                        </div>
                      )}

                      {entry.status === 'Emergency Bypass' && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                          <div className="border-4 border-red-600/30 text-red-600/30 font-black text-xl px-5 py-1.5 rounded-xl uppercase tracking-[0.2em] rotate-[-15deg] animate-in fade-in zoom-in duration-700 whitespace-nowrap bg-white/10 backdrop-blur-[1px]">
                            BYPASS
                          </div>
                        </div>
                      )}

                      {entry.discrepancyNote && entry.discrepancySentBackTo === 'ops' && (
                        <div
                          className="absolute inset-x-0 bottom-0 bg-red-600 text-white text-[8px] font-black uppercase text-center py-1 animate-pulse cursor-help"
                          title={entry.discrepancyNote}
                        >
                          CORRECTION REQ. (HOVER)
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-6 px-8 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {entry.photoUrl && (
                        <button onClick={() => setPreviewPhoto(entry.photoUrl!)} className="p-3 text-blue-600 hover:bg-blue-50 rounded-2xl transition-all hover:scale-110">
                          <PhotoIcon className="w-6 h-6" />
                        </button>
                      )}
                      {entry.status !== 'Completed' && entry.status !== 'Emergency Bypass' && (
                        <button
                          onClick={() => handleEmergencyBypass(entry.id)}
                          className="p-3 text-red-600 hover:bg-red-50 rounded-2xl transition-all hover:scale-110"
                          title="Emergency Bypass"
                        >
                          <ExclamationTriangleIcon className="w-6 h-6" />
                        </button>
                      )}
                      {isAdmin && (
                        <button onClick={() => onDelete(entry.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"><TrashIcon className="w-6 h-6" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile-Friendly Grid View */}
        <div className="md:hidden grid grid-cols-1 gap-4 p-4">
          {filteredEntries.map(entry => (
            <div key={entry.id} className="bg-white border-2 border-slate-50 rounded-[2rem] p-6 shadow-sm space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-lg">
                    {entry.queueNumber}
                  </div>
                  <div>
                    <h4 className="font-black text-xl text-slate-900 font-mono tracking-tighter">{entry.vehicleNumber}</h4>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{entry.driverContact}</p>
                    <p className="text-[9px] text-blue-600 font-bold mt-0.5">Arrived: {formatEntryTime(entry.entryTime)}</p>
                    {entry.status === 'Emergency Bypass' && entry.bypassReason && (
                      <p className="text-[10px] text-red-600 font-bold italic mt-1 bg-red-50/50 p-2 rounded-lg">"{entry.bypassReason}"</p>
                    )}
                  </div>
                </div>

                {entry.discrepancyNote && entry.discrepancySentBackTo === 'ops' && (
                  <div className="mt-4 p-4 bg-red-50 border-2 border-red-100 rounded-2xl animate-in slide-in-from-top duration-500">
                    <div className="flex items-center gap-2 mb-2">
                      <ExclamationTriangleIcon className="w-4 h-4 text-red-600" />
                      <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Correction Required</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 leading-relaxed italic">"{entry.discrepancyNote}"</p>
                  </div>
                )}

                {isAdmin && (
                  <button onClick={() => onDelete(entry.id)} className="p-2 text-slate-200 hover:text-red-500 transition-colors">
                    <TrashIcon className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className={`space-y-3 relative ${(entry.status === 'Completed' || entry.status === 'Emergency Bypass') ? 'opacity-40 grayscale-[0.2]' : ''}`}>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Assign Party</label>
                  <SearchableSelect
                    options={companies}
                    value={entry.companyName || ''}
                    onChange={(val) => onUpdateCompany(entry.id, val)}
                    disabled={entry.status === 'Completed' || entry.status === 'Emergency Bypass' || entry.status === 'Finalized' || entry.status === 'Bill Check'}
                    placeholder="Select Party..."
                    onAddCompany={onAddCompany}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Update Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleStatusChange(entry.id, 'Loading/Unloading')}
                      disabled={entry.status !== 'Queued' || entry.status === 'Emergency Bypass' || entry.status === 'Completed' || entry.status === 'Finalized' || entry.status === 'Bill Check'}
                      className={`py-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${entry.status === 'Loading/Unloading' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-slate-500 border-slate-100 disabled:opacity-30'}`}
                    >
                      Loading
                    </button>
                    <button
                      onClick={() => handleStatusChange(entry.id, 'Completed')}
                      disabled={entry.status !== 'Loading/Unloading' || entry.status === 'Emergency Bypass' || entry.status === 'Completed' || entry.status === 'Finalized' || entry.status === 'Bill Check'}
                      className={`py-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${entry.status === 'Completed' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-slate-500 border-slate-100 disabled:opacity-30'}`}
                    >
                      Complete
                    </button>
                  </div>
                </div>

                {/* Mobile Stamp Overlay */}
                {entry.status === 'Completed' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                    <img
                      src="/loaded_stamp.png"
                      className="w-32 h-32 object-contain rotate-[-15deg] opacity-25 animate-in fade-in zoom-in duration-700"
                      alt="LOADED"
                    />
                  </div>
                )}

                {entry.status === 'Emergency Bypass' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                    <div className="border-8 border-red-600/30 text-red-600/30 font-black text-4xl px-8 py-2 rounded-[2.5rem] uppercase tracking-[0.2em] rotate-[-15deg] animate-in fade-in zoom-in duration-700">
                      BYPASS
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {entry.photoUrl && (
                  <button onClick={() => setPreviewPhoto(entry.photoUrl!)} className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-blue-100">
                    <PhotoIcon className="w-4 h-4" /> View Photo
                  </button>
                )}
                {entry.status !== 'Completed' && entry.status !== 'Emergency Bypass' && (
                  <button
                    onClick={() => handleEmergencyBypass(entry.id)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-red-100"
                  >
                    <ExclamationTriangleIcon className="w-4 h-4" /> Bypass
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed top-4 left-4 right-4 md:top-8 md:right-8 md:left-auto z-[200] flex flex-col gap-3 pointer-events-none">
        {notifications.map((n, idx) => (
          <div
            key={n.id}
            className={`flex items-center gap-4 px-5 py-4 rounded-[1.5rem] shadow-[0_15px_30px_rgba(0,0,0,0.2)] border-2 animate-in slide-in-from-top-10 md:slide-in-from-right-10 duration-500 pointer-events-auto max-w-md mx-auto md:mx-0 ${n.type === 'entry' ? 'bg-blue-600 border-blue-400 text-white' :
              n.type === 'loading' ? 'bg-purple-600 border-purple-400 text-white' :
                'bg-green-600 border-green-400 text-white'
              }`}
            style={{ animationDelay: `${idx * 150}ms` }}
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex-shrink-0 flex items-center justify-center">
              {n.type === 'entry' ? <PlusIcon className="w-6 h-6" /> :
                n.type === 'loading' ? <ArrowPathIcon className="w-6 h-6 animate-spin-slow" /> :
                  <CheckCircleIcon className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Notification</p>
              <p className="font-bold text-sm tracking-tight">{n.message}</p>
            </div>
            <button onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} className="ml-4 p-1 hover:bg-white/20 rounded-lg">
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div >
  );
};

export default AdminDashboard;
