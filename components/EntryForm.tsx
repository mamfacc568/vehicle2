
import React, { useState, useRef } from 'react';
import { VehicleEntry } from '../types';
import { PaperAirplaneIcon, CheckCircleIcon, ClockIcon, MagnifyingGlassIcon, TruckIcon } from '@heroicons/react/24/solid';

interface EntryFormProps {
  onAdd: (entry: Omit<VehicleEntry, 'id' | 'queueNumber' | 'status' | 'entryTime' | 'slits'>) => Promise<VehicleEntry>;
  vehicles?: VehicleEntry[];
}

const EntryForm: React.FC<EntryFormProps> = ({ onAdd, vehicles = [] }) => {
  const [activeTab, setActiveTab] = useState<'registration' | 'history'>('registration');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverContact, setDriverContact] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState<VehicleEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleNumber.trim()) return alert("Error: Vehicle Number is mandatory.");
    if (driverContact.length < 10) return alert("Error: 10-digit mobile number required.");

    setIsSubmitting(true);
    try {
      const entry = await onAdd({
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverContact,
      });
      setSubmittedEntry(entry);
    } catch (err: any) {
      alert("Submission failed: " + (err.message || "Unknown error"));
      console.error("Entry submission error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter today's vehicles
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todaysVehicles = vehicles.filter(v => {
    const entryDate = new Date(v.entryTime);
    entryDate.setHours(0, 0, 0, 0);
    return entryDate.getTime() === today.getTime();
  }).sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime());

  // Filter by search query
  const filteredVehicles = todaysVehicles.filter(v =>
    v.vehicleNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Waiting': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'Loading': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'Bill Check': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'Finalized': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'Emergency Bypass': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Success Modal (instead of full page)
  const SuccessModal = () => {
    if (!submittedEntry) return null;

    return (
      <div className="fixed inset-0 z-[200] bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
        <div className="bg-white rounded-[3rem] p-8 md:p-12 max-w-md w-full shadow-2xl animate-in zoom-in slide-in-from-bottom duration-500 relative">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 shadow-inner border-4 border-white mx-auto">
            <CheckCircleIcon className="w-14 h-14 text-green-600" />
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 uppercase tracking-tighter text-center">SUCCESS!</h2>
          <p className="text-slate-500 mt-2 font-black uppercase tracking-widest text-[10px] text-center">Vehicle Registered</p>

          <div className="mt-8 p-8 bg-slate-50 rounded-[2rem] border-2 border-slate-100 w-full relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
            <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.2em] mb-1 text-center">Queue Token</p>
            <div className="text-7xl md:text-8xl font-black text-blue-600 my-4 tracking-tighter tabular-nums text-center">{submittedEntry.queueNumber}</div>
            <div className="h-px bg-slate-200 w-full my-4"></div>
            <p className="text-xl md:text-2xl text-slate-900 font-mono font-black tracking-[0.2em] uppercase text-center">{submittedEntry.vehicleNumber}</p>
          </div>

          <button
            onClick={() => {
              setSubmittedEntry(null);
              setVehicleNumber('');
              setDriverContact('');
            }}
            className="w-full mt-8 py-5 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all uppercase tracking-[0.2em] text-sm shadow-lg active:scale-95"
          >
            Close & New Entry
          </button>
        </div>
      </div>
    );
  };


  return (
    <>
      <SuccessModal />
      <div className="p-6 md:p-12 max-w-4xl mx-auto pb-32">
        <div className="mb-8 md:mb-10 text-center md:text-left">
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">Gate Entry</h2>
          <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase mt-2">Mahesh Fabrinox Pvt Ltd</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-6 bg-slate-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('registration')}
            className={`flex-1 py-3 px-6 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'registration'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-slate-400 hover:text-slate-600'
              }`}
          >
            <TruckIcon className="w-5 h-5 inline-block mr-2" />
            Registration
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 px-6 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'history'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-slate-400 hover:text-slate-600'
              }`}
          >
            <ClockIcon className="w-5 h-5 inline-block mr-2" />
            Today's History ({todaysVehicles.length})
          </button>
        </div>

        {/* Registration Tab */}
        {activeTab === 'registration' && (
          <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8 animate-in fade-in slide-in-from-right duration-300">
            <div className="space-y-4 md:space-y-6 bg-white p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border border-slate-50">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-3">Vehicle Plate Number</label>
                <input
                  type="text"
                  placeholder="HR 26 AB 1234"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  className="w-full px-8 py-5 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-slate-900 text-xl font-black font-mono tracking-[0.2em] placeholder:text-slate-200 focus:border-blue-600 focus:bg-white focus:ring-8 focus:ring-blue-50 transition-all outline-none shadow-inner uppercase"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-3">Driver Contact</label>
                <div className="relative">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-slate-400 text-lg">+91</span>
                  <input
                    type="tel"
                    placeholder="00000 00000"
                    maxLength={10}
                    value={driverContact}
                    onChange={(e) => setDriverContact(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-16 pr-8 py-5 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 text-slate-900 text-lg md:text-xl font-black tracking-widest placeholder:text-slate-200 focus:border-blue-600 focus:bg-white focus:ring-8 focus:ring-blue-50 transition-all outline-none shadow-inner"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-6 rounded-[2rem] text-white font-black text-xl tracking-widest shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-4 ${isSubmitting
                ? 'bg-slate-300 cursor-not-allowed translate-y-1 shadow-none'
                : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200 hover:-translate-y-1'
                }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                  SAVING...
                </>
              ) : 'GENERATE TOKEN'}
            </button>
          </form>
        )}

        {/* Today's History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-left duration-300">
            {/* Search Bar */}
            <div className="relative">
              <MagnifyingGlassIcon className="w-5 h-5 absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by vehicle number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-14 pr-6 py-4 rounded-2xl border-2 border-slate-100 bg-white text-slate-900 font-bold placeholder:text-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition-all outline-none"
              />
            </div>

            {/* Vehicle List */}
            {filteredVehicles.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                <TruckIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 font-bold text-sm">
                  {searchQuery ? 'No vehicles found' : 'No entries today'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredVehicles.map((vehicle) => (
                  <div
                    key={vehicle.id}
                    className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 font-mono tracking-tight">{vehicle.vehicleNumber}</h3>
                        <p className="text-xs text-slate-400 font-bold mt-1">Driver: +91 {vehicle.driverContact}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-black text-blue-600">#{vehicle.queueNumber}</div>
                        <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mt-1">Token</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                      <div className="flex items-center gap-2 text-slate-500">
                        <ClockIcon className="w-4 h-4" />
                        <span className="text-xs font-bold">{formatTime(vehicle.entryTime)}</span>
                      </div>
                      <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border ${getStatusColor(vehicle.status)}`}>
                        {vehicle.status}
                      </span>
                    </div>

                    {vehicle.companyName && (
                      <div className="mt-3 pt-3 border-t border-slate-50">
                        <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest mb-1">Party</p>
                        <p className="text-sm font-bold text-slate-700">{vehicle.companyName}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default EntryForm;
