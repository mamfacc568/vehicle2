
import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, deleteDoc, setDoc, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { UserProfile, UserRole, Company } from '../types';
import { useAuth } from '../contexts/AuthContext';
import {
    UserGroupIcon,
    ShieldCheckIcon,
    XMarkIcon,
    BuildingOfficeIcon,
    PlusIcon,
    ClipboardDocumentListIcon,
    PhoneIcon,
    TrashIcon,
    WrenchScrewdriverIcon,
    ArrowsRightLeftIcon,
    BoltIcon,
    MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import * as firestoreService from '../services/firestoreService';

const AdminPanel: React.FC = () => {
    const { userProfile } = useAuth();
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'users' | 'companies' | 'maintenance'>('users');
    const [userSearch, setUserSearch] = useState('');
    const [companySearch, setCompanySearch] = useState('');

    // Company form states
    const [newCompanyName, setNewCompanyName] = useState('');
    const [newCompanyPhone, setNewCompanyPhone] = useState('');
    const [bulkInput, setBulkInput] = useState('');
    const [showBulkInput, setShowBulkInput] = useState(false);
    const [sheetUrl, setSheetUrl] = useState('');
    const [isEditingSheetUrl, setIsEditingSheetUrl] = useState(false);

    useEffect(() => {
        fetchUsers();

        // Subscribe to companies
        const q = query(collection(db, 'companies'), orderBy('name'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const companiesList: Company[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                companiesList.push({
                    id: doc.id,
                    name: data.name,
                    phone: data.phone || ''
                });
            });
            setCompanies(companiesList);
        });

        // Fetch sheet URL
        firestoreService.getSheetUrl().then(url => {
            if (url) setSheetUrl(url);
        });

        return () => unsubscribe();
    }, []);

    const fetchUsers = async () => {
        try {
            const usersSnapshot = await getDocs(collection(db, 'users'));
            const usersList: UserProfile[] = [];
            usersSnapshot.forEach((doc) => {
                usersList.push(doc.data() as UserProfile);
            });
            setUsers(usersList.sort((a, b) => a.email.localeCompare(b.email)));
        } catch (error) {
            console.error('Error fetching users:', error);
            alert('Failed to load users');
        } finally {
            setLoading(false);
        }
    };

    const updateUserRole = async (uid: string, newRole: UserRole) => {
        if (!window.confirm(`Are you sure you want to change this user's role to ${newRole.toUpperCase()}?`)) {
            return;
        }

        setUpdating(uid);
        try {
            const userRef = doc(db, 'users', uid);
            await updateDoc(userRef, { role: newRole });
            setUsers(users.map(u => u.uid === uid ? { ...u, role: newRole } : u));
            alert('Role updated successfully!');
        } catch (error) {
            console.error('Error updating role:', error);
            alert('Failed to update role. Make sure you have admin permissions.');
        } finally {
            setUpdating(null);
        }
    };

    const addCompany = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCompanyName.trim()) return;

        try {
            const companyRef = doc(collection(db, 'companies'));
            await setDoc(companyRef, {
                name: newCompanyName.trim().toUpperCase(),
                phone: newCompanyPhone.replace(/\D/g, ''),
                createdAt: Timestamp.now()
            });
            setNewCompanyName('');
            setNewCompanyPhone('');
        } catch (error) {
            console.error('Error adding company:', error);
            alert('Failed to add company');
        }
    };

    const handleBulkImport = async () => {
        if (!bulkInput.trim()) return;

        const lines = bulkInput.trim().split('\n');
        let addedCount = 0;

        for (const line of lines) {
            // Support both Tab (Excel) and Comma separated values
            let name = '';
            let phone = '';

            if (line.includes('\t')) {
                const [n, p] = line.split('\t');
                name = (n || '').trim().toUpperCase();
                phone = (p || '').replace(/\D/g, '');
            } else if (line.includes(',')) {
                const [n, p] = line.split(',');
                name = (n || '').trim().toUpperCase();
                phone = (p || '').replace(/\D/g, '');
            } else {
                name = line.trim().toUpperCase();
            }

            if (name) {
                try {
                    const companyRef = doc(collection(db, 'companies'));
                    await setDoc(companyRef, {
                        name,
                        phone: phone || '',
                        createdAt: Timestamp.now()
                    });
                    addedCount++;
                } catch (error) {
                    console.error('Error adding:', name);
                }
            }
        }

        alert(`${addedCount} companies added or updated!`);
        setBulkInput('');
        setShowBulkInput(false);
    };

    const handleUpdateSheetUrl = async () => {
        try {
            await firestoreService.setSheetUrl(sheetUrl);
            setIsEditingSheetUrl(false);
            alert('Cloud connection updated!');
        } catch (error) {
            console.error('Error updating sheet URL:', error);
            alert('Failed to update cloud connection');
        }
    };

    const deleteCompany = async (id: string, name: string) => {
        if (!window.confirm(`Delete company "${name}"?`)) return;

        try {
            await deleteDoc(doc(db, 'companies', id));
        } catch (error) {
            console.error('Error deleting company:', error);
            alert('Failed to delete company');
        }
    };

    const filteredUsers = users.filter(u =>
        u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase())
    );

    const filteredCompaniesList = companies.filter(c =>
        c.name.toLowerCase().includes(companySearch.toLowerCase()) ||
        c.phone.includes(companySearch)
    );

    const getRoleBadgeColor = (role: UserRole) => {
        switch (role) {
            case 'admin': return 'bg-purple-100 text-purple-700 border-purple-200';
            case 'ops': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'accounts': return 'bg-green-100 text-green-700 border-green-200';
            case 'gate': return 'bg-slate-100 text-slate-700 border-slate-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    if (userProfile?.role !== 'admin') {
        return (
            <div className="p-10 max-w-2xl mx-auto text-center">
                <ShieldCheckIcon className="w-20 h-20 text-red-300 mx-auto mb-4" />
                <h2 className="text-2xl font-black text-slate-900 uppercase">Access Denied</h2>
                <p className="text-slate-500 mt-2">Only administrators can access this page.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="p-10 text-center">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-slate-600 font-bold mt-4">Loading...</p>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 max-w-6xl mx-auto pb-32">
            <div className="flex flex-col items-center text-center gap-2 mb-8">
                <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tighter uppercase leading-none">Settings</h2>
                <div className="flex items-center gap-2">
                    <UserGroupIcon className="w-4 h-4 text-blue-600" />
                    <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase">Admin Control Center</p>
                </div>
            </div>

            {/* Tabs - Centered and Scrollable */}
            <div className="flex justify-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide no-scrollbar -mx-2 px-2">
                <button
                    onClick={() => setActiveTab('users')}
                    className={`flex-shrink-0 flex items-center gap-2 px-8 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'users' ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/20' : 'bg-white text-slate-500 border border-slate-200'}`}
                >
                    <UserGroupIcon className="w-4 h-4" />
                    Users
                </button>
                <button
                    onClick={() => setActiveTab('companies')}
                    className={`flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl font-black text-xs uppercase transition-all ${activeTab === 'companies' ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-600 border border-slate-200'}`}
                >
                    <BuildingOfficeIcon className="w-4 h-4" />
                    Companies
                </button>
                <button
                    onClick={() => setActiveTab('maintenance')}
                    className={`flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl font-black text-xs uppercase transition-all ${activeTab === 'maintenance' ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-600 border border-slate-200'}`}
                >
                    <WrenchScrewdriverIcon className="w-4 h-4" />
                    Maintenance
                </button>
            </div>

            {/* Users Tab */}
            {activeTab === 'users' && (
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-6 bg-slate-50/50 border-b border-slate-100 space-y-4">
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                Total Users: {users.length}
                            </p>
                            <button onClick={fetchUsers} className="text-blue-600 font-black text-[10px] uppercase tracking-widest hover:underline">
                                Sync Now
                            </button>
                        </div>
                        <div className="relative">
                            <MagnifyingGlassIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search users by name or email..."
                                className="w-full pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none font-bold text-slate-800 focus:border-blue-600 transition-all text-sm shadow-sm"
                                value={userSearch}
                                onChange={(e) => setUserSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-slate-50 text-slate-400 text-xs font-black uppercase tracking-widest border-b border-slate-100">
                                    <th className="py-4 px-6 text-left">User</th>
                                    <th className="py-4 px-4 text-left">Email</th>
                                    <th className="py-4 px-4 text-center">Current Role</th>
                                    <th className="py-4 px-6 text-center">Change Role</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {filteredUsers.map((user) => (
                                    <tr key={user.uid} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="py-5 px-6">
                                            <div className="flex items-center gap-3">
                                                {user.photoURL ? (
                                                    <img src={user.photoURL} alt={user.displayName} className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                                        <span className="text-blue-600 font-black text-sm">{user.displayName.charAt(0).toUpperCase()}</span>
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-black text-slate-900">{user.displayName}</p>
                                                    <p className="text-xs text-slate-400">{user.uid === userProfile?.uid && '(You)'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-5 px-4">
                                            <p className="text-sm text-slate-600 font-mono">{user.email}</p>
                                        </td>
                                        <td className="py-5 px-4 text-center">
                                            <span className={`inline-block px-4 py-2 rounded-xl text-xs font-black uppercase border-2 ${getRoleBadgeColor(user.role)}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="py-5 px-6">
                                            <div className="flex items-center justify-center gap-2">
                                                {(['gate', 'ops', 'accounts', 'admin'] as UserRole[]).map((role) => (
                                                    <button
                                                        key={role}
                                                        onClick={() => updateUserRole(user.uid, role)}
                                                        disabled={user.role === role || updating === user.uid}
                                                        className={`px-3 py-2 rounded-lg text-xs font-black uppercase transition-all ${user.role === role ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-blue-600 hover:text-blue-600 hover:scale-105'} ${updating === user.uid ? 'opacity-50 cursor-wait' : ''}`}
                                                    >
                                                        {role}
                                                    </button>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Users List */}
                    <div className="md:hidden divide-y divide-slate-50 max-h-[60vh] overflow-y-auto">
                        {filteredUsers.map((user) => (
                            <div key={user.uid} className="p-5 space-y-4">
                                <div className="flex items-center gap-3">
                                    {user.photoURL ? (
                                        <img src={user.photoURL} alt={user.displayName} className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                            <span className="text-blue-600 font-black text-sm">{user.displayName.charAt(0).toUpperCase()}</span>
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <p className="font-black text-slate-900 text-sm">{user.displayName} {user.uid === userProfile?.uid && <span className="text-blue-600">(You)</span>}</p>
                                        <p className="text-[10px] text-slate-500 font-mono">{user.email}</p>
                                    </div>
                                    <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase border-2 ${getRoleBadgeColor(user.role)}`}>
                                        {user.role}
                                    </span>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {(['gate', 'ops', 'accounts', 'admin'] as UserRole[]).map((role) => (
                                        <button
                                            key={role}
                                            onClick={() => updateUserRole(user.uid, role)}
                                            disabled={user.role === role || updating === user.uid}
                                            className={`py-2.5 rounded-xl text-[9px] font-black uppercase transition-all border-2 ${user.role === role ? 'bg-slate-50 text-slate-300 border-slate-100' : 'bg-white border-slate-100 text-slate-600 hover:border-blue-600'}`}
                                        >
                                            {role}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Companies Tab */}
            {activeTab === 'companies' && (
                <div className="space-y-6">
                    {/* Add Company Form */}
                    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6">
                        <h3 className="text-lg font-black text-slate-900 uppercase mb-4 flex items-center gap-2">
                            <PlusIcon className="w-5 h-5" />
                            Add Company
                        </h3>
                        <form onSubmit={addCompany} className="flex flex-wrap gap-3">
                            <input
                                type="text"
                                placeholder="Company Name"
                                value={newCompanyName}
                                onChange={(e) => setNewCompanyName(e.target.value.toUpperCase())}
                                className="flex-1 min-w-[200px] px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 focus:border-blue-600 outline-none"
                            />
                            <input
                                type="tel"
                                placeholder="Phone (10 digits)"
                                maxLength={10}
                                value={newCompanyPhone}
                                onChange={(e) => setNewCompanyPhone(e.target.value.replace(/\D/g, ''))}
                                className="w-40 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 focus:border-blue-600 outline-none"
                            />
                            <button type="submit" className="px-6 py-3 bg-blue-600 text-white rounded-xl font-black text-sm uppercase hover:bg-blue-700 transition-all">
                                Add
                            </button>
                        </form>

                        <div className="mt-4 pt-4 border-t border-slate-100">
                            <button
                                onClick={() => setShowBulkInput(!showBulkInput)}
                                className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700"
                            >
                                <ClipboardDocumentListIcon className="w-5 h-5" />
                                {showBulkInput ? 'Hide Excel Import' : 'Import from Excel (Bulk)'}
                            </button>

                            {showBulkInput && (
                                <div className="mt-4 space-y-3">
                                    <p className="text-xs text-slate-500">
                                        Paste data from Excel (Company Name in column 1, Phone in column 2):
                                    </p>
                                    <textarea
                                        value={bulkInput}
                                        onChange={(e) => setBulkInput(e.target.value)}
                                        placeholder="COMPANY NAME&#9;9876543210&#10;ANOTHER COMPANY&#9;9123456780"
                                        className="w-full h-32 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm text-slate-800 focus:border-blue-600 outline-none"
                                    />
                                    <button
                                        onClick={handleBulkImport}
                                        className="px-6 py-3 bg-green-600 text-white rounded-xl font-black text-sm uppercase hover:bg-green-700 transition-all"
                                    >
                                        Import All
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Companies List */}
                    <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-6 bg-slate-50/50 border-b border-slate-100 space-y-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                Total Companies: {companies.length}
                            </p>
                            <div className="relative">
                                <MagnifyingGlassIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search company or phone..."
                                    className="w-full pl-12 pr-6 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none font-bold text-slate-800 focus:border-blue-600 transition-all text-sm shadow-sm"
                                    value={companySearch}
                                    onChange={(e) => setCompanySearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="divide-y divide-slate-50 max-h-[50vh] overflow-y-auto font-bold">
                            {filteredCompaniesList.map((company) => (
                                <div key={company.id || company.name} className="flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                                            <BuildingOfficeIcon className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="font-black text-slate-900">{company.name}</p>
                                            {company.phone && (
                                                <p className="text-xs text-slate-500 flex items-center gap-1">
                                                    <PhoneIcon className="w-3 h-3" />
                                                    +91 {company.phone}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {company.id && (
                                        <button
                                            onClick={() => deleteCompany(company.id!, company.name)}
                                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                        >
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            ))}
                            {companies.length === 0 && (
                                <div className="py-12 text-center">
                                    <BuildingOfficeIcon className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                                    <p className="text-slate-400 font-bold text-sm">No companies added yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Maintenance Tab */}
            {activeTab === 'maintenance' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4">
                    <div className="bg-white rounded-[2.5rem] border-2 border-slate-100 shadow-sm p-10 space-y-8">
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 uppercase flex items-center gap-3">
                                <TrashIcon className="w-8 h-8 text-red-500" />
                                Data Cleanup
                            </h3>
                            <p className="text-slate-400 font-bold text-sm mt-2">Use these tools to clear system data carefully.</p>
                        </div>

                        <div className="space-y-4">
                            <div className="p-6 bg-red-50 rounded-[2rem] border border-red-100">
                                <p className="text-xs font-black text-red-600 uppercase tracking-widest mb-3">Permanent Deletion</p>
                                <button
                                    onClick={async () => {
                                        if (window.confirm("ARE YOU SURE? This will delete ALL entries from History forever.")) {
                                            if (window.confirm("Last warning: This cannot be undone. Clear all history?")) {
                                                await firestoreService.clearAllHistory();
                                                alert("History cleared successfully!");
                                            }
                                        }
                                    }}
                                    className="w-full flex items-center justify-center gap-3 py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg shadow-red-200 hover:bg-red-700 active:scale-95 transition-all"
                                >
                                    <TrashIcon className="w-5 h-5" />
                                    Clear All History
                                </button>
                            </div>

                            <div className="p-6 bg-amber-50 rounded-[2rem] border border-amber-100">
                                <p className="text-xs font-black text-amber-600 uppercase tracking-widest mb-3">Clear Active Queue</p>
                                <button
                                    onClick={async () => {
                                        if (window.confirm("This will remove all vehicles currently in the OPS dashboard (Queued/Loading). Proceed?")) {
                                            await firestoreService.clearAllVehicles();
                                            alert("Active queue cleared!");
                                        }
                                    }}
                                    className="w-full flex items-center justify-center gap-3 py-4 bg-amber-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg shadow-amber-200 hover:bg-amber-700 active:scale-95 transition-all"
                                >
                                    <ArrowsRightLeftIcon className="w-5 h-5" />
                                    Clear Active Queue
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl space-y-8">
                        <div>
                            <h3 className="text-2xl font-black uppercase flex items-center gap-3">
                                <BoltIcon className="w-8 h-8 text-blue-400" />
                                System Reset
                            </h3>
                            <p className="text-slate-400 font-bold text-sm mt-2">Reset counters and system settings.</p>
                        </div>

                        <div className="p-6 bg-slate-800 rounded-[2rem] border border-slate-700">
                            <p className="text-xs font-black text-blue-400 uppercase tracking-widest mb-3">Cloud Connection (Google Sheet)</p>
                            <p className="text-[10px] text-slate-400 mb-6 font-bold">This is the AppScript URL used for syncing data to Google Sheets.</p>

                            {isEditingSheetUrl ? (
                                <div className="space-y-4">
                                    <input
                                        type="text"
                                        value={sheetUrl}
                                        onChange={(e) => setSheetUrl(e.target.value)}
                                        className="w-full px-4 py-3 bg-slate-700 rounded-xl border border-slate-600 font-mono text-xs text-blue-300 outline-none focus:border-blue-400"
                                        placeholder="https://script.google.com/..."
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleUpdateSheetUrl}
                                            className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase"
                                        >
                                            Save URL
                                        </button>
                                        <button
                                            onClick={() => setIsEditingSheetUrl(false)}
                                            className="px-4 py-3 bg-slate-700 text-slate-300 rounded-xl font-black text-xs uppercase"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-700">
                                    <div className="truncate text-[10px] font-mono text-blue-300/60 max-w-[200px]">
                                        {sheetUrl || 'No URL configured'}
                                    </div>
                                    <button
                                        onClick={() => setIsEditingSheetUrl(true)}
                                        className="p-2 bg-slate-700 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                    >
                                        Edit
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-slate-800 rounded-[2rem] border border-slate-700">
                            <p className="text-xs font-black text-blue-400 uppercase tracking-widest mb-3">Queue Counter</p>
                            <p className="text-[10px] text-slate-400 mb-6 font-bold">This will reset the next vehicle Token/ID to #1. Use this at the start of a new month or after clearing data.</p>
                            <button
                                onClick={async () => {
                                    if (window.confirm("Reset next token number to #1?")) {
                                        await firestoreService.resetQueueCounters();
                                        alert("Queue counter reset to #1!");
                                    }
                                }}
                                className="w-full flex items-center justify-center gap-3 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase shadow-lg shadow-blue-500/20 hover:bg-blue-500 active:scale-95 transition-all"
                            >
                                <BoltIcon className="w-5 h-5" />
                                Reset Token to #1
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;

