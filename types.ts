
export type VehicleStatus = 'Queued' | 'Loading/Unloading' | 'Completed' | 'Bill Check' | 'Finalized' | 'Emergency Bypass';

export interface ExtractedSlipData {
  coilNumbers: string[];
  totalWeight: string;
}

// User action tracking
export interface UserAction {
  uid: string;
  name: string;
  photoURL?: string;
  timestamp: string;
}

export interface SlitEntry {
  id: string;
  goodsPhotoUrl: string;
  weightPhotoUrl: string;
}

export interface VehicleEntry {
  id: string;
  queueNumber: number; // Daily token (resets every day)
  serialNumber: number; // Permanent serial number for logs (never resets)
  vehicleNumber: string;
  driverContact: string;
  companyName?: string;
  companyPhone?: string;
  photoUrl?: string; // Entry photo
  slits?: SlitEntry[];
  vehicleFrontPhotoUrl?: string;
  materialLoadingPhotos?: string[];
  weighbridgePhotoUrl?: string;
  billPhotoUrl?: string; // Bill screenshot uploaded by accounts (Legacy)
  billPhotoUrls?: string[]; // Multiple bill screenshots uploaded by accounts
  extractedData?: ExtractedSlipData;
  entryTime: string;
  loadingTime?: string;
  completedTime?: string;
  finalizedTime?: string;
  status: VehicleStatus;
  synced?: boolean;
  bypassReason?: string;

  // Activity tracking - who did what
  createdBy?: UserAction;
  loadingStartedBy?: UserAction;
  completedBy?: UserAction;
  finalizedBy?: UserAction;

  // Discrepancy tracking
  discrepancyNote?: string;
  discrepancySentBackTo?: 'ops' | 'accounts';
}

export interface AppState {
  entries: VehicleEntry[];
  history: VehicleEntry[]; // Permanent record
  companies: Company[];
  nextQueueNumber: number; // Daily token counter (resets daily)
  nextSerialNumber: number; // Permanent serial counter (never resets)
  googleSheetUrl?: string;
}

// Company with phone number
export interface Company {
  id?: string;
  name: string;
  phone: string;
}

// User Authentication & Roles
export type UserRole = 'pending' | 'gate' | 'ops' | 'accounts' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  createdAt: string;
}
