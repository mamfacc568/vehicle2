import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { VehicleEntry, AppState, VehicleStatus, ExtractedSlipData } from './types';
import EntryForm from './components/EntryForm';
import AdminDashboard from './components/AdminDashboard';
import AccountsPage from './components/AccountsPage';
import HistoryPage from './components/HistoryPage';
import { 
  TruckIcon, 
  QueueListIcon, 
  BanknotesIcon, 
  ClockIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

const PERMANENT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbybNdS5iaKpBkVlYkwApP_bGZ5Rj0To-dvZM-N1nv-FZVoHEip_HZ1t9abanTkiUFL7Cw/exec';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('mahesh_fab_stable_v1');
    return saved ? JSON.parse(saved) : { 
      entries: [], 
      history: [],
      companies: ['Self', 'JSW Steel', 'Tata Steel', 'Vandana', 'Monnet', 'Kamdhenu'], 
      nextQueueNumber: 101, 
      googleSheetUrl: PERMANENT_SHEET_URL 
    };
  });

  useEffect(() => {
    localStorage.setItem('mahesh_fab_stable_v1', JSON.stringify(state));
  }, [state]);

  const addEntry = (newEntry: Omit<VehicleEntry, 'id' | 'queueNumber' | 'status' | 'entryTime' | 'loadingSlipPhotos'>) => {
    const entry: VehicleEntry = {
      ...newEntry,
      id: Math.random().toString(36).substr(2, 9),
      queueNumber: state.nextQueueNumber,
      status: 'Queued',
      loadingSlipPhotos: [],
      entryTime: new Date().toISOString(),
      synced: false
    };
    setState(prev => ({
      ...prev,
      entries: [entry, ...prev.entries],
      history: [entry, ...prev.history],
      nextQueueNumber: prev.nextQueueNumber + 1,
    }));
    return entry;
  };

  const updateStatus = (id: string, newStatus: VehicleStatus, slipPhotos?: string[], weighbridgePhoto?: string, extractedData?: ExtractedSlipData) => {
    const timestamp = new Date().toISOString();
    setState(prev => {
      const updateList = (list: VehicleEntry[]) => list.map(e => {
        if (e.id === id) {
          return {
            ...e,
            status: newStatus,
            ...(newStatus === 'Loading/Unloading' ? { loadingTime: timestamp } : {}),
            ...(newStatus === 'Completed' ? { completedTime: timestamp } : {}),
            ...(slipPhotos ? { loadingSlipPhotos: slipPhotos } : {}),
            ...(weighbridgePhoto ? { weighbridgePhotoUrl: weighbridgePhoto } : {}),
            ...(extractedData ? { extractedData } : {})
          };
        }
        return e;
      });
      return { ...prev, entries: updateList(prev.entries), history: updateList(prev.history) };
    });
  };

  const finalizeEntry = async (id: string) => {
    const timestamp = new Date().toISOString();
    setState(prev => ({
      ...prev,
      entries: prev.entries.filter(e => e.id !== id),
      history: prev.history.map(e => e.id === id ? { ...e, status: 'Finalized' as any, finalizedTime: timestamp } : e)
    }));
  };

  const deleteEntry = (id: string) => {
    if (confirm("Delete confirm kijiye?")) {
      setState(prev => ({ ...prev, entries: prev.entries.filter(e => e.id !== id) }));
    }
  };

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col md:flex-row bg-[#f8fafc]">
        {/* Sidebar */}
        <nav className="fixed bottom-0 w-full bg-white border-t border-slate-200 z-[100] md:relative md:w-72 md:border-r md:h-screen shadow-2xl md:shadow-none flex md:flex-col">
          <div className="p-8 hidden md:block">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                <ShieldCheckIcon className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-black text-slate-900 tracking-tighter uppercase leading-none">Mahesh Fabrinox</span>
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest pl-[52px]">Steel Management System</p>
          </div>

          <div className="flex flex-1 justify-around md:flex-col md:justify-start md:px-4 p-3 gap-2">
            <NavItem to="/" icon={<TruckIcon className="w-6 h-6" />} label="Gate entry" />
            <NavItem to="/admin" icon={<QueueListIcon className="w-6 h-6" />} label="Operations" />
            <NavItem to="/accounts" icon={<BanknotesIcon className="w-6 h-6" />} label="Accounts" />
            <NavItem to="/history" icon={<ClockIcon className="w-6 h-6" />} label="Logs" />
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 pb-24 md:pb-0 overflow-y-auto max-h-screen">
          <div className="page-transition">
            <Routes>
              <Route path="/" element={<EntryForm onAdd={addEntry} companies={state.companies} />} />
              <Route path="/admin" element={
                <AdminDashboard 
                  entries={state.entries} 
                  companies={state.companies}
                  onUpdateStatus={updateStatus} 
                  onDelete={deleteEntry}
                  onAddCompany={(name) => setState(prev => ({...prev, companies: [...prev.companies, name.toUpperCase()]}))}
                  onRemoveCompany={(name) => setState(prev => ({...prev, companies: prev.companies.filter(c => c !== name)}))}
                  onFetchCompanies={async () => {}}
                  onSetSheetUrl={() => {}}
                />
              } />
              <Route path="/accounts" element={<AccountsPage entries={state.entries} onFinalize={finalizeEntry} />} />
              <Route path="/history" element={<HistoryPage history={state.history} />} />
            </Routes>
          </div>
        </main>
      </div>
    </HashRouter>
  );
};

const NavItem: React.FC<{ to: string, icon: React.ReactNode, label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex flex-col md:flex-row items-center gap-4 px-6 py-4 rounded-2xl transition-all ${
      isActive ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-400 hover:text-slate-900'
    }`}>
      {icon}
      <span className="text-[10px] md:text-xs font-black uppercase tracking-widest">{label}</span>
    </Link>
  );
};

export default App;