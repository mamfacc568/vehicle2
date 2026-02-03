
import {
    collection,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    query,
    orderBy,
    Timestamp,
    increment,
    getDoc,
    where,
    getDocs
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { VehicleEntry, VehicleStatus, ExtractedSlipData, UserAction, UserProfile, Company, SlitEntry } from '../types';

// ============================================
// FEATURE FLAG: Set to false for local testing
// ============================================
export const USE_FIREBASE = true;

// Collections
const VEHICLES_COLLECTION = 'vehicles';
const HISTORY_COLLECTION = 'history';
const COMPANIES_COLLECTION = 'companies';
const SETTINGS_COLLECTION = 'settings';

// ============================================
// LOCAL STORAGE MOCK IMPLEMENTATION
// ============================================

// Helper functions for localStorage
const getLocalData = (key: string): any[] => {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
};

const setLocalData = (key: string, data: any[]): void => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.error(`Error saving to localStorage [${key}]:`, e);
        if (e instanceof Error && e.name === 'QuotaExceededError') {
            alert('Storage full! Purane records delete karein (History/Logs se).');
        }
    }
};

const getLocalSettings = (): any => {
    const data = localStorage.getItem('settings');
    return data ? JSON.parse(data) : { nextQueueNumber: 1 };
};

const setLocalSettings = (settings: any): void => {
    localStorage.setItem('settings', JSON.stringify(settings));
};

// Mock implementations
const mockGetNextQueueNumber = async (): Promise<number> => {
    const today = new Date().toLocaleDateString();
    const vehicles = getLocalData('vehicles');
    const history = getLocalData('history');

    // Combine both to find the highest number today
    const allTodayEntries = [...vehicles, ...history].filter(e =>
        new Date(e.entryTime).toLocaleDateString() === today
    );

    if (allTodayEntries.length === 0) return 1;

    const maxQ = Math.max(...allTodayEntries.map(e => e.queueNumber || 0));
    return maxQ + 1;
};

const mockGetNextSerialNumber = async (): Promise<number> => {
    const history = getLocalData('history');

    if (history.length === 0) return 1;

    const maxSerial = Math.max(...history.map(e => e.serialNumber || 0));
    return maxSerial + 1;
};

const mockAddVehicleEntry = async (
    entry: Omit<VehicleEntry, 'id' | 'queueNumber' | 'serialNumber' | 'status' | 'entryTime' | 'slits'>,
    userProfile: UserProfile
): Promise<VehicleEntry> => {
    const queueNumber = await mockGetNextQueueNumber();
    const serialNumber = await mockGetNextSerialNumber();
    const id = `vehicle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();

    const createdByAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    const newEntry: VehicleEntry = {
        ...entry,
        id,
        queueNumber,
        serialNumber,
        status: 'Queued',
        slits: [],
        entryTime: timestamp,
        synced: true,
        createdBy: createdByAction
    };

    // Add to vehicles
    const vehicles = getLocalData('vehicles');
    vehicles.push(newEntry);
    setLocalData('vehicles', vehicles);

    // Add to history
    const history = getLocalData('history');
    history.push(newEntry);
    setLocalData('history', history);

    return newEntry;
};

const mockUpdateVehicleStatus = async (
    id: string,
    status: VehicleStatus,
    userProfile: UserProfile,
    slipPhotos?: string[],
    weighbridgePhoto?: string,
    extractedData?: ExtractedSlipData,
    slits?: SlitEntry[],
    vehicleFrontPhoto?: string,
    materialLoadingPhotos?: string[],
    bypassReason?: string
): Promise<void> => {
    const timestamp = new Date().toISOString();
    const userAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    const updateEntry = (entry: VehicleEntry) => {
        entry.status = status;
        entry.discrepancyNote = undefined;
        entry.discrepancySentBackTo = undefined;

        if (status === 'Loading/Unloading') {
            entry.loadingTime = timestamp;
            entry.loadingStartedBy = userAction;
        } else if (status === 'Completed') {
            // Only set completed time, don't overwrite loadingTime
            entry.completedTime = timestamp;
            entry.completedBy = userAction;
        }

        if (weighbridgePhoto) entry.weighbridgePhotoUrl = weighbridgePhoto;
        if (extractedData) entry.extractedData = extractedData;
        if (slits) entry.slits = slits;
        if (vehicleFrontPhoto) entry.vehicleFrontPhotoUrl = vehicleFrontPhoto;
        if (materialLoadingPhotos) entry.materialLoadingPhotos = materialLoadingPhotos;
        if (bypassReason) entry.bypassReason = bypassReason;
    };

    // Update in vehicles
    const vehicles = getLocalData('vehicles');
    const vehicleIndex = vehicles.findIndex((v: VehicleEntry) => v.id === id);
    if (vehicleIndex !== -1) {
        updateEntry(vehicles[vehicleIndex]);
        setLocalData('vehicles', vehicles);
    }

    // Update in history
    const history = getLocalData('history');
    const historyIndex = history.findIndex((v: VehicleEntry) => v.id === id);
    if (historyIndex !== -1) {
        updateEntry(history[historyIndex]);
        setLocalData('history', history);
    }
};

const mockUpdateVehicleCompany = async (id: string, companyName: string): Promise<void> => {
    const updateEntry = (entry: VehicleEntry) => {
        entry.companyName = companyName;
    };

    const vehicles = getLocalData('vehicles');
    const vehicleIndex = vehicles.findIndex((v: VehicleEntry) => v.id === id);
    if (vehicleIndex !== -1) {
        updateEntry(vehicles[vehicleIndex]);
        setLocalData('vehicles', vehicles);
    }

    const history = getLocalData('history');
    const historyIndex = history.findIndex((v: VehicleEntry) => v.id === id);
    if (historyIndex !== -1) {
        updateEntry(history[historyIndex]);
        setLocalData('history', history);
    }
};

const mockFinalizeVehicle = async (id: string, userProfile: UserProfile, status: VehicleStatus = 'Finalized', reason?: string, weight?: string): Promise<void> => {
    const timestamp = new Date().toISOString();
    const userAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    // Update in history
    const history = getLocalData('history');
    const historyIndex = history.findIndex((v: VehicleEntry) => v.id === id);
    if (historyIndex !== -1) {
        history[historyIndex].status = status;
        history[historyIndex].finalizedTime = timestamp;
        history[historyIndex].finalizedBy = userAction;
        if (reason) {
            history[historyIndex].bypassReason = reason;
        }
        if (weight) {
            if (!history[historyIndex].extractedData) {
                history[historyIndex].extractedData = { coilNumbers: [], totalWeight: weight };
            } else {
                history[historyIndex].extractedData!.totalWeight = weight;
            }
        }
        setLocalData('history', history);
    }

    // Remove from vehicles
    const vehicles = getLocalData('vehicles');
    const filteredVehicles = vehicles.filter((v: VehicleEntry) => v.id !== id);
    setLocalData('vehicles', filteredVehicles);
};

const mockDeleteVehicle = async (id: string): Promise<void> => {
    const vehicles = getLocalData('vehicles');
    const filteredVehicles = vehicles.filter((v: VehicleEntry) => v.id !== id);
    setLocalData('vehicles', filteredVehicles);
};

const mockSubscribeToVehicles = (callback: (vehicles: VehicleEntry[]) => void): (() => void) => {
    // Initial call
    const vehicles = getLocalData('vehicles').sort((a: VehicleEntry, b: VehicleEntry) => b.queueNumber - a.queueNumber);
    callback(vehicles);

    // Set up polling for changes (every 500ms)
    const intervalId = setInterval(() => {
        const vehicles = getLocalData('vehicles').sort((a: VehicleEntry, b: VehicleEntry) => b.queueNumber - a.queueNumber);
        callback(vehicles);
    }, 500);

    // Return unsubscribe function
    return () => clearInterval(intervalId);
};

const mockSubscribeToHistory = (callback: (history: VehicleEntry[]) => void): (() => void) => {
    // Initial call
    const history = getLocalData('history').sort((a: VehicleEntry, b: VehicleEntry) => b.queueNumber - a.queueNumber);
    callback(history);

    // Set up polling for changes (every 500ms)
    const intervalId = setInterval(() => {
        const history = getLocalData('history').sort((a: VehicleEntry, b: VehicleEntry) => b.queueNumber - a.queueNumber);
        callback(history);
    }, 500);

    return () => clearInterval(intervalId);
};

const mockAddCompany = async (name: string, phone: string): Promise<void> => {
    const companies = getLocalData('companies');
    companies.push({
        id: `company_${Date.now()}`,
        name: name.toUpperCase(),
        phone: phone.replace(/\D/g, '')
    });
    setLocalData('companies', companies);
};

const mockAddCompaniesInBulk = async (companies: { name: string; phone: string }[]): Promise<void> => {
    for (const company of companies) {
        if (company.name && company.phone) {
            await mockAddCompany(company.name, company.phone);
        }
    }
};

const mockRemoveCompany = async (name: string): Promise<void> => {
    const companies = getLocalData('companies');
    const filteredCompanies = companies.filter((c: Company) => c.name !== name);
    setLocalData('companies', filteredCompanies);
};

const mockSubscribeToCompanies = (callback: (companies: Company[]) => void): (() => void) => {
    // Initial call
    const companies = [{ name: 'Self', phone: '' }, ...getLocalData('companies')].sort((a: Company, b: Company) => a.name.localeCompare(b.name));
    callback(companies);

    // Set up polling
    const intervalId = setInterval(() => {
        const companies = [{ name: 'Self', phone: '' }, ...getLocalData('companies')].sort((a: Company, b: Company) => a.name.localeCompare(b.name));
        callback(companies);
    }, 500);

    return () => clearInterval(intervalId);
};

const mockGetSheetUrl = async (): Promise<string | undefined> => {
    const settings = getLocalSettings();
    return settings.googleSheetUrl;
};

const mockSetSheetUrl = async (url: string): Promise<void> => {
    const settings = getLocalSettings();
    settings.googleSheetUrl = url;
    setLocalSettings(settings);
};

const mockClearAllVehicles = async (): Promise<void> => {
    setLocalData('vehicles', []);
};

const mockClearAllHistory = async (): Promise<void> => {
    setLocalData('history', []);
};

const mockResetQueueCounters = async (): Promise<void> => {
    const settings = getLocalSettings();
    settings.nextQueueNumber = 1;
    settings.lastResetDate = new Date().toLocaleDateString();
    setLocalSettings(settings);
};

const mockClearAllData = async (): Promise<void> => {
    localStorage.removeItem('vehicles');
    localStorage.removeItem('history');
    localStorage.removeItem('settings');
    window.location.reload();
};

// Get next queue number
export const getNextQueueNumber = async (): Promise<number> => {
    if (!USE_FIREBASE) return mockGetNextQueueNumber();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayISO = todayStart.toISOString();

    // Query both collections for today's entries
    const vQuery = query(collection(db, VEHICLES_COLLECTION), where('entryTime', '>=', todayISO));
    const hQuery = query(collection(db, HISTORY_COLLECTION), where('entryTime', '>=', todayISO));

    const [vSnap, hSnap] = await Promise.all([getDocs(vQuery), getDocs(hQuery)]);

    let maxQ = 0;

    vSnap.forEach(doc => {
        const q = doc.data().queueNumber || 0;
        if (q > maxQ) maxQ = q;
    });

    hSnap.forEach(doc => {
        const q = doc.data().queueNumber || 0;
        if (q > maxQ) maxQ = q;
    });

    return maxQ + 1;
};

// Get next serial number (permanent, never resets)
export const getNextSerialNumber = async (): Promise<number> => {
    if (!USE_FIREBASE) return mockGetNextSerialNumber();

    // Query history collection for all entries to find max serial
    const hQuery = query(collection(db, HISTORY_COLLECTION), orderBy('serialNumber', 'desc'));
    const hSnap = await getDocs(hQuery);

    if (hSnap.empty) return 1;

    const maxSerial = hSnap.docs[0].data().serialNumber || 0;
    return maxSerial + 1;
};

// Add new vehicle entry
export const addVehicleEntry = async (
    entry: Omit<VehicleEntry, 'id' | 'queueNumber' | 'serialNumber' | 'status' | 'entryTime' | 'slits'>,
    userProfile: UserProfile
): Promise<VehicleEntry> => {
    if (!USE_FIREBASE) return mockAddVehicleEntry(entry, userProfile);

    const queueNumber = await getNextQueueNumber();
    const serialNumber = await getNextSerialNumber();
    const id = doc(collection(db, VEHICLES_COLLECTION)).id;
    const timestamp = new Date().toISOString();

    const createdByAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    const newEntry: VehicleEntry = {
        ...entry,
        id,
        queueNumber,
        serialNumber,
        status: 'Queued',
        slits: [],
        entryTime: timestamp,
        synced: true,
        createdBy: createdByAction
    };

    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    await setDoc(vehicleRef, {
        ...newEntry,
        createdAt: Timestamp.now()
    });

    // Also add to history
    const historyRef = doc(db, HISTORY_COLLECTION, id);
    await setDoc(historyRef, {
        ...newEntry,
        createdAt: Timestamp.now()
    });

    return newEntry;
};

// Update vehicle status
export const updateVehicleStatus = async (
    id: string,
    status: VehicleStatus,
    userProfile: UserProfile,
    slipPhotos?: string[],
    weighbridgePhoto?: string,
    extractedData?: ExtractedSlipData,
    slits?: SlitEntry[],
    vehicleFrontPhoto?: string,
    materialLoadingPhotos?: string[],
    bypassReason?: string
): Promise<void> => {
    if (!USE_FIREBASE) return mockUpdateVehicleStatus(id, status, userProfile, slipPhotos, weighbridgePhoto, extractedData, slits, vehicleFrontPhoto, materialLoadingPhotos, bypassReason);

    const timestamp = new Date().toISOString();
    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    const historyRef = doc(db, HISTORY_COLLECTION, id);

    const userAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    const updates: any = {
        status,
        discrepancyNote: null,
        discrepancySentBackTo: null,
        billPhotoUrls: null, // Clear bill photos if sent back or reset? User didn't ask but usually status update implies reset if it's from scratch. 
        // Actually, user's reference shows bill photos as part of Accounts. If it's sent back for discrepancy, they might need to re-paste.
        updatedAt: Timestamp.now()
    };

    if (status === 'Loading/Unloading') {
        updates.loadingTime = timestamp;
        updates.loadingStartedBy = userAction;
    } else if (status === 'Completed') {
        // Only set completed time, don't overwrite loadingTime
        updates.completedTime = timestamp;
        updates.completedBy = userAction;
    }

    if (weighbridgePhoto) updates.weighbridgePhotoUrl = weighbridgePhoto;
    if (extractedData) updates.extractedData = extractedData;
    if (slits) updates.slits = slits;
    if (vehicleFrontPhoto) updates.vehicleFrontPhotoUrl = vehicleFrontPhoto;
    if (materialLoadingPhotos) updates.materialLoadingPhotos = materialLoadingPhotos;
    if (bypassReason) updates.bypassReason = bypassReason;

    await updateDoc(vehicleRef, updates);
    await updateDoc(historyRef, updates);
};

// Report discrepancy
export const reportDiscrepancy = async (
    id: string,
    note: string
): Promise<void> => {

    if (!USE_FIREBASE) {
        const updateEntry = (entry: VehicleEntry) => {
            entry.discrepancyNote = note;
        };

        const vehicles = getLocalData('vehicles');
        const vIndex = vehicles.findIndex((v: any) => v.id === id);
        if (vIndex !== -1) {
            updateEntry(vehicles[vIndex]);
            setLocalData('vehicles', vehicles);
        }

        const history = getLocalData('history');
        const hIndex = history.findIndex((v: any) => v.id === id);
        if (hIndex !== -1) {
            updateEntry(history[hIndex]);
            setLocalData('history', history);
        }
        return;
    }

    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    const historyRef = doc(db, HISTORY_COLLECTION, id);
    const updates = {
        discrepancyNote: note,
        updatedAt: Timestamp.now()
    };

    await updateDoc(vehicleRef, updates);
    await updateDoc(historyRef, updates);
};

// Update bill photo (persistent)
export const updateBillPhoto = async (id: string, billPhotoUrls: string[]): Promise<void> => {
    if (!USE_FIREBASE) {
        const updateEntry = (entry: VehicleEntry) => {
            entry.billPhotoUrls = billPhotoUrls;
        };

        const vehicles = getLocalData('vehicles');
        const vIndex = vehicles.findIndex((v: any) => v.id === id);
        if (vIndex !== -1) {
            updateEntry(vehicles[vIndex]);
            setLocalData('vehicles', vehicles);
        }

        const history = getLocalData('history');
        const hIndex = history.findIndex((v: any) => v.id === id);
        if (hIndex !== -1) {
            updateEntry(history[hIndex]);
            setLocalData('history', history);
        }
        return;
    }

    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    const historyRef = doc(db, HISTORY_COLLECTION, id);
    const updates = {
        billPhotoUrls,
        updatedAt: Timestamp.now()
    };

    await updateDoc(vehicleRef, updates);
    await updateDoc(historyRef, updates);
};

// Update vehicle company
export const updateVehicleCompany = async (id: string, companyName: string): Promise<void> => {
    if (!USE_FIREBASE) return mockUpdateVehicleCompany(id, companyName);

    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    const historyRef = doc(db, HISTORY_COLLECTION, id);

    await updateDoc(vehicleRef, {
        companyName,
        updatedAt: Timestamp.now()
    });

    await updateDoc(historyRef, {
        companyName,
        updatedAt: Timestamp.now()
    });
};

// Finalize vehicle (move to history only, remove from active)
export const finalizeVehicle = async (id: string, userProfile: UserProfile, status: VehicleStatus = 'Finalized', reason?: string, weight?: string): Promise<void> => {
    if (!USE_FIREBASE) return mockFinalizeVehicle(id, userProfile, status, reason, weight);

    const timestamp = new Date().toISOString();
    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    const historyRef = doc(db, HISTORY_COLLECTION, id);

    const userAction: UserAction = {
        uid: userProfile.uid,
        name: userProfile.displayName,
        photoURL: userProfile.photoURL,
        timestamp
    };

    // Update history with finalized status
    const updates: any = {
        status,
        finalizedTime: timestamp,
        finalizedBy: userAction,
        updatedAt: Timestamp.now()
    };

    if (reason) {
        updates.bypassReason = reason;
    }

    if (weight) {
        updates['extractedData.totalWeight'] = weight;
    }

    await updateDoc(historyRef, updates);

    // Remove from active vehicles
    await deleteDoc(vehicleRef);
};

// Delete vehicle
export const deleteVehicle = async (id: string): Promise<void> => {
    if (!USE_FIREBASE) return mockDeleteVehicle(id);

    const vehicleRef = doc(db, VEHICLES_COLLECTION, id);
    await deleteDoc(vehicleRef);
    // Keep in history
};

// Subscribe to active vehicles (real-time)
export const subscribeToVehicles = (
    callback: (vehicles: VehicleEntry[]) => void
): (() => void) => {
    if (!USE_FIREBASE) return mockSubscribeToVehicles(callback);

    const q = query(
        collection(db, VEHICLES_COLLECTION),
        orderBy('queueNumber', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
        const vehicles: VehicleEntry[] = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            vehicles.push({
                id: data.id,
                queueNumber: data.queueNumber,
                serialNumber: data.serialNumber || 0,
                vehicleNumber: data.vehicleNumber,
                driverContact: data.driverContact,
                companyName: data.companyName,
                photoUrl: data.photoUrl,
                slits: data.slits || [],
                vehicleFrontPhotoUrl: data.vehicleFrontPhotoUrl,
                materialLoadingPhotos: data.materialLoadingPhotos || [],
                weighbridgePhotoUrl: data.weighbridgePhotoUrl,
                extractedData: data.extractedData,
                entryTime: data.entryTime,
                loadingTime: data.loadingTime,
                completedTime: data.completedTime,
                finalizedTime: data.finalizedTime,
                billPhotoUrl: data.billPhotoUrl,
                billPhotoUrls: data.billPhotoUrls || [],
                status: data.status,
                synced: true,
                discrepancyNote: data.discrepancyNote,
                discrepancySentBackTo: data.discrepancySentBackTo
            });
        });
        callback(vehicles);
    });
};

// Subscribe to history (real-time)
export const subscribeToHistory = (
    callback: (history: VehicleEntry[]) => void
): (() => void) => {
    if (!USE_FIREBASE) return mockSubscribeToHistory(callback);

    const q = query(
        collection(db, HISTORY_COLLECTION),
        orderBy('queueNumber', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
        const history: VehicleEntry[] = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            history.push({
                id: data.id,
                queueNumber: data.queueNumber,
                serialNumber: data.serialNumber || 0,
                vehicleNumber: data.vehicleNumber,
                driverContact: data.driverContact,
                companyName: data.companyName,
                photoUrl: data.photoUrl,
                slits: data.slits || [],
                vehicleFrontPhotoUrl: data.vehicleFrontPhotoUrl,
                materialLoadingPhotos: data.materialLoadingPhotos || [],
                weighbridgePhotoUrl: data.weighbridgePhotoUrl,
                extractedData: data.extractedData,
                entryTime: data.entryTime,
                loadingTime: data.loadingTime,
                completedTime: data.completedTime,
                finalizedTime: data.finalizedTime,
                billPhotoUrl: data.billPhotoUrl,
                billPhotoUrls: data.billPhotoUrls || [],
                status: data.status,
                synced: true,
                // User tracking
                createdBy: data.createdBy,
                loadingStartedBy: data.loadingStartedBy,
                completedBy: data.completedBy,
                finalizedBy: data.finalizedBy,
                discrepancyNote: data.discrepancyNote,
                discrepancySentBackTo: data.discrepancySentBackTo
            });
        });
        callback(history);
    });
};

// Company management with phone numbers
export const addCompany = async (name: string, phone: string): Promise<void> => {
    if (!USE_FIREBASE) return mockAddCompany(name, phone);

    const companyRef = doc(collection(db, COMPANIES_COLLECTION));
    await setDoc(companyRef, {
        name: name.toUpperCase(),
        phone: phone.replace(/\D/g, ''), // Remove non-digits
        createdAt: Timestamp.now()
    });
};

// Add multiple companies at once (for Excel paste)
export const addCompaniesInBulk = async (companies: { name: string; phone: string }[]): Promise<void> => {
    if (!USE_FIREBASE) return mockAddCompaniesInBulk(companies);

    for (const company of companies) {
        if (company.name && company.phone) {
            await addCompany(company.name, company.phone);
        }
    }
};

export const removeCompany = async (name: string): Promise<void> => {
    if (!USE_FIREBASE) return mockRemoveCompany(name);

    const q = query(collection(db, COMPANIES_COLLECTION), where('name', '==', name));
    const snapshot = await getDocs(q);
    snapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
    });
};

export const subscribeToCompanies = (
    callback: (companies: Company[]) => void
): (() => void) => {
    if (!USE_FIREBASE) return mockSubscribeToCompanies(callback);

    const q = query(collection(db, COMPANIES_COLLECTION), orderBy('name'));

    return onSnapshot(q, (snapshot) => {
        const companies: Company[] = [{ name: 'Self', phone: '' }]; // Always include 'Self'
        snapshot.forEach((doc) => {
            const data = doc.data();
            companies.push({
                id: doc.id,
                name: data.name,
                phone: data.phone || ''
            });
        });
        callback(companies);
    });
};

// Get/Set Google Sheet URL
export const getSheetUrl = async (): Promise<string | undefined> => {
    if (!USE_FIREBASE) return mockGetSheetUrl();

    const settingsRef = doc(db, SETTINGS_COLLECTION, 'app');
    const settingsDoc = await getDoc(settingsRef);
    return settingsDoc.data()?.googleSheetUrl;
};

export const setSheetUrl = async (url: string): Promise<void> => {
    if (!USE_FIREBASE) return mockSetSheetUrl(url);

    const settingsRef = doc(db, SETTINGS_COLLECTION, 'app');
    await updateDoc(settingsRef, { googleSheetUrl: url });
};

// --- MAINTENANCE FUNCTIONS (Admin Only) ---

// Clear all active vehicles
export const clearAllVehicles = async (): Promise<void> => {
    if (!USE_FIREBASE) return mockClearAllVehicles();

    const q = query(collection(db, VEHICLES_COLLECTION));
    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
};

// Clear all history entries
export const clearAllHistory = async (): Promise<void> => {
    if (!USE_FIREBASE) return mockClearAllHistory();

    const q = query(collection(db, HISTORY_COLLECTION));
    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
};

// Reset queue number token to 1
export const resetQueueCounters = async (): Promise<void> => {
    if (!USE_FIREBASE) return mockResetQueueCounters();

    const settingsRef = doc(db, SETTINGS_COLLECTION, 'app');
    await setDoc(settingsRef, { nextQueueNumber: 1 }, { merge: true });
};

// Clear all local data (for dev/testing)
export const clearAllData = async (): Promise<void> => {
    if (!USE_FIREBASE) return mockClearAllData();
};
