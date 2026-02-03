
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    User,
    onAuthStateChanged,
    signInWithRedirect,
    getRedirectResult,
    signOut as firebaseSignOut,
    signInWithPopup,
    GoogleAuthProvider,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    signInWithCredential
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { auth, googleProvider, db } from '../config/firebase';
import { UserProfile, UserRole } from '../types';
import { Capacitor } from '@capacitor/core';

// Ensure scopes are added
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

// ============================================
// FEATURE FLAG: Set to false for local testing
// ============================================
const USE_FIREBASE = true;

// Mock user for testing
const MOCK_USER_PROFILE: UserProfile = {
    uid: 'test-user-123',
    email: 'test@example.com',
    displayName: 'Test User',
    photoURL: undefined,
    role: 'admin', // Set to admin for full access during testing
    createdAt: new Date().toISOString()
};

interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    loading: boolean;
    error: string | null;
    signInWithGoogle: () => Promise<void>;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        console.log('AuthContext check - auth:', !!auth, 'googleProvider:', !!googleProvider);

        // Handle redirect result for native platforms
        if (Capacitor.isNativePlatform() && auth) {
            getRedirectResult(auth)
                .then((result) => {
                    if (result?.user) {
                        console.log('Redirect result found user:', result.user.email);
                        setUser(result.user);
                    }
                })
                .catch(err => console.error('Redirect result error:', err));
        }

        // If Firebase is disabled, use mock authentication
        if (!USE_FIREBASE) {
            setUser({ uid: MOCK_USER_PROFILE.uid } as User);
            setUserProfile(MOCK_USER_PROFILE);
            setLoading(false);
            return () => { }; // No cleanup needed for mock
        }

        // Firebase authentication
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            setUser(firebaseUser);

            if (firebaseUser) {
                // Fetch or create user profile
                const userDocRef = doc(db, 'users', firebaseUser.uid);
                const userDoc = await getDoc(userDocRef);

                if (userDoc.exists()) {
                    setUserProfile(userDoc.data() as UserProfile);
                } else {
                    // Create new user profile with default 'gate' role
                    const newProfile: UserProfile = {
                        uid: firebaseUser.uid,
                        email: firebaseUser.email!,
                        displayName: firebaseUser.displayName || firebaseUser.email!,
                        photoURL: firebaseUser.photoURL || undefined,
                        role: 'pending', // Wait for owner permission
                        createdAt: new Date().toISOString()
                    };

                    await setDoc(userDocRef, newProfile);
                    setUserProfile(newProfile);
                }
            } else {
                setUserProfile(null);
            }

            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const signInWithGoogle = async () => {
        setLoading(true);
        setError(null);

        try {
            if (Capacitor.isNativePlatform()) {
                console.log('Attempting native Google login...');
                const googleUser = await GoogleAuth.signIn();
                console.log('Native Google login successful', googleUser);
                const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
                await signInWithCredential(auth, credential);
            } else {
                // Use signInWithPopup which Capacitor translates into an in-app browser tab
                // This is much more stable than Redirect on mobile and stays "in-app"
                console.log('Attempting in-app popup login...');
                await signInWithPopup(auth, googleProvider);
            }
        } catch (error: any) {
            console.error('Sign-in Error:', error);

            if (error.code === 'auth/invalid-credential') {
                setError('Google configuration error. Please try "EMAIL" login instead, it is much more stable!');
            } else if (error.code === 'auth/popup-blocked') {
                try {
                    await signInWithRedirect(auth, googleProvider);
                } catch (redirectError: any) {
                    setError(redirectError.message);
                }
            } else {
                setError(error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const signInWithEmail = async (email: string, password: string) => {
        setLoading(true);
        setError(null);
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error: any) {
            console.error('Email Sign-in Error:', error);
            setError(error.message);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    const signUpWithEmail = async (email: string, password: string, displayName: string) => {
        setLoading(true);
        setError(null);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(userCredential.user, { displayName });

            // Profile creation is handled by onAuthStateChanged listener
        } catch (error: any) {
            console.error('Email Sign-up Error:', error);
            setError(error.message);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    const signOut = async () => {
        try {
            await firebaseSignOut(auth);
            if (Capacitor.isNativePlatform()) {
                await GoogleAuth.signOut();
            }
        } catch (error) {
            console.error('Sign out error:', error);
            throw error;
        }
    };

    const value = {
        user,
        userProfile,
        loading,
        error,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
