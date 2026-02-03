import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { VehicleEntry, VehicleStatus, ExtractedSlipData, Company, SlitEntry } from './types';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './components/LoginPage';
import EntryForm from './components/EntryForm';
import AdminDashboard from './components/AdminDashboard';
import AdminPanel from './components/AdminPanel';
import AccountsPage from './components/AccountsPage';
import FinalVerificationPage from './components/FinalVerificationPage';
import HistoryPage from './components/HistoryPage';
import WaitingForApproval from './components/WaitingForApproval';
import PullToRefresh from './components/PullToRefresh';
import {
  TruckIcon,
  ChartBarIcon,
  BanknotesIcon,
  ClockIcon,
  ArrowRightOnRectangleIcon,
  UserGroupIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';
import * as firestoreService from './services/firestoreService';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { App as CapApp } from '@capacitor/app';

// Permanent Web Connection ID
const PERMANENT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbybNdS5iaKpBkVlYkwApP_bGZ5Rj0To-dvZM-N1nv-FZVoHEip_HZ1t9abanTkiUFL7Cw/exec';

const AppContent: React.FC = () => {
  const { user, userProfile, loading, signOut } = useAuth();
  const [entries, setEntries] = useState<VehicleEntry[]>([]);
  const [history, setHistory] = useState<VehicleEntry[]>([]);
  const [companies, setCompanies] = useState<Company[]>([{ name: 'Self', phone: '' }]);
  const [sheetUrl, setSheetUrl] = useState<string>(PERMANENT_SHEET_URL);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!user) return;

    const unsubscribeVehicles = firestoreService.subscribeToVehicles(setEntries);
    const unsubscribeHistory = firestoreService.subscribeToHistory(setHistory);
    const unsubscribeCompanies = firestoreService.subscribeToCompanies(setCompanies);

    return () => {
      unsubscribeVehicles();
      unsubscribeHistory();
      unsubscribeCompanies();
    };
  }, [user]);

  // Handle Live Updates
  useEffect(() => {
    // Notify that the app is ready and current version is working
    // This prevents the plugin from rolling back if the update is successful
    try {
      CapacitorUpdater.notifyAppReady();
    } catch (e) {
      console.log('CapacitorUpdater not available');
    }

    // Listen for app state changes to check for updates when resumed
    const listener = CapApp.addListener('appStateChange', async (state) => {
      if (state.isActive) {
        console.log('App resumed, checking for updates...');
      }
    });

    return () => {
      listener.then(l => l.remove());
    };
  }, []);

  // Load sheet URL
  useEffect(() => {
    if (!user) return;
    firestoreService.getSheetUrl().then(url => {
      if (url) setSheetUrl(url);
    });
  }, [user]);

  const syncToSheet = async (data: any) => {
    const url = sheetUrl?.trim() || PERMANENT_SHEET_URL;
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({
          ...data,
          syncTimestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Sheet sync error:', error);
    }
  };

  const fetchDataFromSheet = async () => {
    const url = sheetUrl?.trim() || PERMANENT_SHEET_URL;
    try {
      const response = await fetch(`${url}?action=getCompanies`);
      if (response.ok) {
        const data = await response.json();
        if (data.companies && Array.isArray(data.companies)) {
          // Companies are now managed in Firestore, but we can still sync from sheet
          data.companies.forEach((company: string) => {
            const exists = companies.some(c => c.name === company);
            if (!exists) {
              firestoreService.addCompany(company, ''); // Empty phone for sheet sync
            }
          });
        }
      }
    } catch (error) {
      console.error('Cloud Fetch Error:', error);
    }
  };

  const addEntry = async (newEntry: Omit<VehicleEntry, 'id' | 'queueNumber' | 'serialNumber' | 'status' | 'entryTime' | 'loadingSlipPhotos'>) => {
    if (!user || !userProfile) return {} as VehicleEntry;

    const entry = await firestoreService.addVehicleEntry(newEntry, userProfile);
    return entry;
  };

  const updateCompany = async (id: string, name: string) => {
    await firestoreService.updateVehicleCompany(id, name);
  };

  const updateStatus = async (
    id: string,
    newStatus: VehicleStatus,
    slipPhotos?: string[],
    weighbridgePhoto?: string,
    extractedData?: ExtractedSlipData,
    slits?: SlitEntry[],
    vehicleFrontPhoto?: string,
    materialLoadingPhotos?: string[],
    bypassReason?: string
  ) => {
    if (!userProfile) return;
    await firestoreService.updateVehicleStatus(
      id,
      newStatus,
      userProfile,
      slipPhotos,
      weighbridgePhoto,
      extractedData,
      slits,
      vehicleFrontPhoto,
      materialLoadingPhotos,
      bypassReason
    );
  };

  const finalizeEntry = async (id: string) => {
    if (!userProfile) return;
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    await firestoreService.finalizeVehicle(id, userProfile);

    // Sync to Google Sheet
    const data = {
      action: 'finalizeBill',
      id,
      status: 'Finalized',
      vehicleNumber: entry.vehicleNumber,
      party: entry.companyName || 'Not Assigned',
      contact: entry.driverContact,
      arrival: entry.entryTime,
      loadingStart: entry.loadingTime,
      loadingEnd: entry.completedTime,
      finalizedTime: new Date().toISOString(),
      coilNumbers: entry.extractedData?.coilNumbers?.join(', '),
      photoUrl: entry.photoUrl || '',
      weighbridgePhotoUrl: entry.weighbridgePhotoUrl || '',
      vehicleFrontPhotoUrl: entry.vehicleFrontPhotoUrl || '',
      materialLoadingPhotoUrl: entry.materialLoadingPhotoUrl || '',
      loadingSlips: entry.slits?.map(s => s.goodsPhotoUrl).join('|||') || ''
    };

    syncToSheet(data).catch(err => console.error('BG Sync failed', err));
  };

  const deleteEntry = async (id: string) => {
    if (window.confirm('Active list se hataein? History me record rahega.')) {
      await firestoreService.deleteVehicle(id);
    }
  };

  const handleAddCompany = async (name: string, phone: string) => {
    const upper = name.trim().toUpperCase();
    await firestoreService.addCompany(upper, phone);
  };

  const handleRemoveCompany = async (name: string) => {
    await firestoreService.removeCompany(name);
  };

  const handleSetSheetUrl = async (url: string) => {
    setSheetUrl(url);
    await firestoreService.setSheetUrl(url);
  };

  const handleEmergencyBypass = async (id: string, reason: string) => {
    if (!userProfile) return;
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    // Move to Emergency Bypass status but keep in active list
    await updateStatus(id, 'Emergency Bypass', undefined, undefined, undefined, undefined, undefined, undefined, reason);

    // Sync to Google Sheet with bypass flag, reason, and complete data
    const data = {
      action: 'emergencyBypass',
      id,
      status: 'Emergency Bypass',
      reason,
      vehicleNumber: entry.vehicleNumber,
      party: entry.companyName || 'Not Assigned',
      contact: entry.driverContact,
      arrival: entry.entryTime,
      bypassTime: new Date().toISOString(),

      // All Images
      entryPhotoUrl: entry.photoUrl || '',
      vehicleFrontPhotoUrl: entry.vehicleFrontPhotoUrl || '',
      materialLoadingPhotos: entry.materialLoadingPhotos?.join('|||') || '',
      slitMaterialPhotos: entry.slits?.map(s => s.goodsPhotoUrl).join('|||') || '',
      slitWeightPhotos: entry.slits?.map(s => s.weightPhotoUrl).join('|||') || '',
      weighbridgePhotoUrl: entry.weighbridgePhotoUrl || '',

      // User Names
      createdBy: entry.createdBy?.name || '',
      bypassedBy: userProfile.displayName
    };

    syncToSheet(data).catch(err => console.error('Bypass sync failed', err));
  };

  const sendToBillCheck = async (id: string) => {
    if (!userProfile) return;
    // Update status to Bill Check for final verification
    await firestoreService.updateVehicleStatus(id, 'Bill Check', userProfile);
  };

  const finalizeFromVerification = async (id: string, weight?: string) => {
    if (!userProfile) return;
    const entry = entries.find(e => e.id === id);
    if (!entry) return;

    // Finalize and move to logs
    await firestoreService.finalizeVehicle(id, userProfile, 'Finalized', undefined, weight);

    // Sync to Google Sheet with complete data
    const data = {
      action: 'finalize',
      id,
      status: 'Finalized',
      vehicleNumber: entry.vehicleNumber,
      party: entry.companyName || 'Not Assigned',
      contact: entry.driverContact,
      arrival: entry.entryTime,
      loadingStart: entry.loadingTime,
      loadingEnd: entry.completedTime,
      finalizeTime: new Date().toISOString(),
      totalWeight: weight || entry.extractedData?.totalWeight || '0',
      coilNumbers: entry.extractedData?.coilNumbers?.join(', ') || '',

      // All Images
      entryPhotoUrl: entry.photoUrl || '',
      vehicleFrontPhotoUrl: entry.vehicleFrontPhotoUrl || '',
      materialLoadingPhotos: entry.materialLoadingPhotos?.join('|||') || '',
      slitMaterialPhotos: entry.slits?.map(s => s.goodsPhotoUrl).join('|||') || '',
      slitWeightPhotos: entry.slits?.map(s => s.weightPhotoUrl).join('|||') || '',
      weighbridgePhotoUrl: entry.weighbridgePhotoUrl || '',
      billPhotoUrl: entry.billPhotoUrls?.join('|||') || entry.billPhotoUrl || '',

      // User Names
      createdBy: entry.createdBy?.name || '',
      loadingStartedBy: entry.loadingStartedBy?.name || '',
      completedBy: entry.completedBy?.name || '',
      finalizedBy: userProfile.displayName
    };

    syncToSheet(data).catch(err => console.error('Finalize sync failed', err));
  };

  const handleReportDiscrepancy = async (id: string, note: string) => {
    if (!userProfile) return;
    await firestoreService.reportDiscrepancy(id, note);
  };

  const updateBillPhoto = async (id: string, billPhotoUrls: string[]) => {
    await firestoreService.updateBillPhoto(id, billPhotoUrls);
  };

  const handleSignOut = async () => {
    if (window.confirm('Logout karna chahte hain?')) {
      await signOut();
    }
  };

  // Show loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-bold">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!user || !userProfile) {
    return <LoginPage />;
  }

  // Show Waiting for Approval screen if role is pending
  if (userProfile.role === 'pending') {
    return <WaitingForApproval displayName={userProfile.displayName} onLogout={handleSignOut} />;
  }

  // Role-based route access
  const isAdmin = userProfile.role === 'admin';
  const canAccessGate = isAdmin || userProfile.role === 'gate';
  const canAccessOps = isAdmin || userProfile.role === 'ops';
  const canAccessAccounts = isAdmin || userProfile.role === 'accounts';
  const canAccessHistory = isAdmin || userProfile.role === 'accounts';

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
        <nav className="hidden md:flex flex-col fixed left-0 top-0 w-72 h-screen bg-white border-r border-slate-200 z-50 shadow-lg">
          <div className="p-8 border-b border-slate-50">
            <h1 className="flex flex-col">
              <span className="text-xl font-bold text-blue-600 tracking-tight leading-none uppercase">Mahesh Fabrinox</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Pvt Ltd</span>
            </h1>
            <div className="mt-4 p-3 bg-slate-50 rounded-xl">
              <p className="text-xs font-bold text-slate-600 truncate">{userProfile.displayName}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold mt-1">{userProfile.role}</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
            {canAccessGate && <NavItem to="/" icon={<TruckIcon className="w-5 h-5" />} label="Gate" />}
            {canAccessOps && <NavItem to="/admin" icon={<ChartBarIcon className="w-5 h-5" />} label="Ops" />}
            {canAccessAccounts && <NavItem to="/accounts" icon={<BanknotesIcon className="w-5 h-5" />} label="Accounts" />}
            {canAccessAccounts && <NavItem to="/verification" icon={<CheckBadgeIcon className="w-5 h-5" />} label="Verification" />}
            {canAccessHistory && <NavItem to="/history" icon={<ClockIcon className="w-5 h-5" />} label="Logs" />}
            {isAdmin && <NavItem to="/users" icon={<UserGroupIcon className="w-5 h-5" />} label="Users" />}
          </div>
          <div className="p-4 border-t border-slate-50">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-all font-bold text-sm"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5" />
              Logout
            </button>
          </div>
        </nav>

        {/* Bottom Navigation for Mobile */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 flex items-center justify-around gap-0 px-4 py-2 bg-white border-t border-slate-200 z-[100] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] safe-area-bottom transition-transform duration-200">
          {canAccessGate && <MobileNavItem to="/" icon={<TruckIcon className="w-5 h-5" />} label="Gate" />}
          {canAccessOps && <MobileNavItem to="/admin" icon={<ChartBarIcon className="w-5 h-5" />} label="Ops" />}
          {canAccessAccounts && <MobileNavItem to="/accounts" icon={<BanknotesIcon className="w-5 h-5" />} label="Accounts" />}
          {canAccessAccounts && <MobileNavItem to="/verification" icon={<CheckBadgeIcon className="w-5 h-5" />} label="Verify" />}
          {canAccessHistory && <MobileNavItem to="/history" icon={<ClockIcon className="w-5 h-5" />} label="Logs" />}
          {isAdmin && <MobileNavItem to="/users" icon={<UserGroupIcon className="w-5 h-5" />} label="Users" />}
        </nav>


        <main className="flex-1 md:ml-72 min-h-screen">
          <PullToRefresh onRefresh={async () => {
            // Small delay to show animation
            await new Promise(resolve => setTimeout(resolve, 800));
            window.location.reload();
          }}>
            <Routes>
              <Route
                path="/"
                element={
                  canAccessGate ? <EntryForm onAdd={addEntry} vehicles={entries} /> :
                    canAccessOps ? <Navigate to="/admin" /> :
                      canAccessAccounts ? <Navigate to="/accounts" /> :
                        <Navigate to="/admin" />
                }
              />
              <Route
                path="/admin"
                element={
                  canAccessOps ? (
                    <AdminDashboard
                      entries={entries}
                      companies={companies}
                      onUpdateStatus={updateStatus}
                      onUpdateCompany={updateCompany}
                      onDelete={deleteEntry}
                      onEmergencyBypass={handleEmergencyBypass}
                      onAddCompany={handleAddCompany}
                      isAdmin={isAdmin}
                    />
                  ) : (
                    <Navigate to="/" />
                  )
                }
              />
              <Route
                path="/accounts"
                element={canAccessAccounts ? <AccountsPage entries={entries} onSendToBillCheck={sendToBillCheck} onUpdateBillPhoto={updateBillPhoto} /> : <Navigate to="/" />}
              />
              <Route
                path="/verification"
                element={canAccessAccounts ? <FinalVerificationPage entries={entries} onFinalize={finalizeFromVerification} onReportDiscrepancy={handleReportDiscrepancy} /> : <Navigate to="/" />}
              />
              <Route
                path="/history"
                element={canAccessHistory ? <HistoryPage history={history} companies={companies} /> : <Navigate to="/" />}
              />
              <Route
                path="/users"
                element={isAdmin ? <AdminPanel /> : <Navigate to="/" />}
              />
            </Routes>
          </PullToRefresh>
        </main>
      </div>
    </HashRouter>
  );
};

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-black text-xs uppercase tracking-widest ${isActive
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-[1.02]'
        : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'
        }`}
    >
      <div className={`${isActive ? 'text-white' : 'text-slate-400'}`}>
        {icon}
      </div>
      <span>{label}</span>
    </Link>
  );
};

const MobileNavItem: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-all duration-200 ${isActive
        ? 'text-blue-600'
        : 'text-slate-400'
        }`}
    >
      <div className={`transition-all duration-200 ${isActive ? 'scale-100' : 'scale-90 opacity-70'}`}>
        {icon}
      </div>
      <span className={`font-bold text-[10px] uppercase tracking-tight transition-all duration-200 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
        {label}
      </span>
    </Link>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
