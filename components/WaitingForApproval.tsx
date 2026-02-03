
import React from 'react';
import { ClockIcon, ShieldExclamationIcon, ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

interface WaitingForApprovalProps {
    displayName: string;
    onLogout: () => void;
}

const WaitingForApproval: React.FC<WaitingForApprovalProps> = ({ displayName, onLogout }) => {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white rounded-[3rem] p-10 shadow-2xl border border-slate-100 text-center animate-in fade-in zoom-in duration-500">
                <div className="w-24 h-24 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-8 border-4 border-white shadow-inner">
                    <ClockIcon className="w-12 h-12 text-amber-500 animate-pulse" />
                </div>

                <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-4">
                    Wait for Permission!
                </h2>

                <p className="text-slate-500 font-bold text-sm mb-8 leading-relaxed">
                    Hello <span className="text-blue-600 font-black">{displayName}</span>, your account has been registered.
                    Please wait until the owner grants you permission to access the system.
                </p>

                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex items-start gap-4 mb-10 text-left">
                    <ShieldExclamationIcon className="w-6 h-6 text-slate-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                        <p className="font-black text-slate-700 uppercase tracking-tighter">Access Pending Approval</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <button
                        onClick={() => window.location.reload()}
                        className="w-full py-5 bg-blue-600 text-white rounded-[1.5rem] font-black uppercase text-sm tracking-widest shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95"
                    >
                        Check Permission
                    </button>

                    <button
                        onClick={onLogout}
                        className="w-full py-4 text-slate-400 font-bold hover:text-red-500 transition-all flex items-center justify-center gap-2"
                    >
                        <ArrowRightOnRectangleIcon className="w-5 h-5" />
                        Logout
                    </button>
                </div>

                <p className="mt-12 text-[9px] text-slate-300 font-black uppercase tracking-[0.3em]">
                    Mahesh Fabrinox Pvt Ltd
                </p>
            </div>
        </div>
    );
};

export default WaitingForApproval;
