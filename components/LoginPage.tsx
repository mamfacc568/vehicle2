
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { TruckIcon, EnvelopeIcon, LockClosedIcon, UserIcon, ArrowRightIcon } from '@heroicons/react/24/solid';

type AuthMode = 'google' | 'email-login' | 'email-signup';

const LoginPage: React.FC = () => {
    const { signInWithGoogle, signInWithEmail, signUpWithEmail, error: authError } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);
    const [mode, setMode] = useState<AuthMode>('google');

    // Email Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');

    const handleGoogleSignIn = async () => {
        setIsLoading(true);
        setLocalError(null);
        try {
            await signInWithGoogle();
        } catch (err: any) {
            setLocalError(err.message || 'Failed to sign in. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setLocalError(null);

        try {
            if (mode === 'email-login') {
                await signInWithEmail(email, password);
            } else {
                if (!displayName) throw new Error('Please enter your name');
                await signUpWithEmail(email, password, displayName);
            }
        } catch (err: any) {
            setLocalError(err.message || 'Authentication failed');
        } finally {
            setIsLoading(false);
        }
    };

    const error = localError || authError;

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-slate-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                {/* Logo & Branding */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-3xl shadow-2xl mb-4">
                        <TruckIcon className="w-12 h-12 text-blue-600" />
                    </div>
                    <h1 className="text-3xl font-black text-white uppercase tracking-tight mb-1">
                        Mahesh Fabrinox
                    </h1>
                    <p className="text-blue-200 font-bold text-xs uppercase tracking-widest">
                        Vehicle Management System
                    </p>
                </div>

                {/* Login Card */}
                <div className="bg-white rounded-[2.5rem] p-8 shadow-2xl overflow-hidden">
                    <div className="flex justify-center gap-4 mb-8">
                        <button
                            onClick={() => setMode('google')}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${mode === 'google' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-500'}`}
                        >
                            Google
                        </button>
                        <button
                            onClick={() => setMode('email-login')}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${mode !== 'google' ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-500'}`}
                        >
                            Email
                        </button>
                    </div>

                    <h2 className="text-xl font-black text-slate-900 text-center mb-1 uppercase tracking-tight">
                        {mode === 'google' ? 'Welcome Back' : mode === 'email-login' ? 'Email Login' : 'Create Account'}
                    </h2>
                    <p className="text-slate-400 text-center text-xs font-bold mb-6">
                        {mode === 'google' ? 'Sign in with Google account' : mode === 'email-login' ? 'Enter your credentials' : 'Join our team'}
                    </p>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border-2 border-red-100 rounded-xl">
                            <p className="text-red-500 text-[10px] font-bold text-center leading-tight">{error}</p>
                        </div>
                    )}

                    {mode === 'google' ? (
                        <button
                            onClick={handleGoogleSignIn}
                            disabled={isLoading}
                            className={`group w-full py-4 rounded-xl font-black text-sm uppercase tracking-wide transition-all flex items-center justify-center gap-3 ${isLoading
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                : 'bg-white border-2 border-slate-100 text-slate-700 hover:border-blue-500 hover:text-blue-500 hover:shadow-xl active:scale-95'
                                }`}
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-slate-300 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    Sign in with Google
                                </>
                            )}
                        </button>
                    ) : (
                        <form onSubmit={handleEmailAuth} className="space-y-4">
                            {mode === 'email-signup' && (
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Full Name</label>
                                    <div className="relative group">
                                        <UserIcon className="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors" />
                                        <input
                                            type="text"
                                            value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            placeholder="Enter your name"
                                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
                                            required
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Email Address</label>
                                <div className="relative group">
                                    <EnvelopeIcon className="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors" />
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="your@email.com"
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Password</label>
                                <div className="relative group">
                                    <LockClosedIcon className="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors" />
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-wide transition-all shadow-lg flex items-center justify-center gap-2 ${isLoading
                                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:-translate-y-0.5 active:translate-y-0 active:scale-95'
                                    }`}
                            >
                                {isLoading ? (
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                    <>
                                        {mode === 'email-login' ? 'Login Now' : 'Create Account'}
                                        <ArrowRightIcon className="w-4 h-4" />
                                    </>
                                )}
                            </button>

                            <p className="text-center text-[10px] font-bold text-slate-400 mt-4">
                                {mode === 'email-login' ? (
                                    <>Don't have an account? <span onClick={() => setMode('email-signup')} className="text-blue-500 cursor-pointer hover:underline">Sign Up</span></>
                                ) : (
                                    <>Already have an account? <span onClick={() => setMode('email-login')} className="text-blue-500 cursor-pointer hover:underline">Login</span></>
                                )}
                            </p>
                        </form>
                    )}

                    <div className="mt-8 pt-6 border-t border-slate-50">
                        <p className="text-[10px] text-slate-300 text-center font-bold tracking-tight uppercase">
                            Secure Authentication • Mahesh Fabrinox
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <p className="text-center text-blue-200 text-[10px] font-bold mt-6 opacity-60">
                    © 2026 Mahesh Fabrinox Pvt Ltd. Version 3.1.0
                </p>
            </div>
        </div>
    );
};

export default LoginPage;
