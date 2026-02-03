
export type VehicleStatus = 'Queued' | 'Loading/Unloading' | 'Completed';

export interface ExtractedSlipData {
  coilNumbers: string[];
  totalWeight: string;
}

export interface VehicleEntry {
  id: string;
  queueNumber: number;
  vehicleNumber: string;
  driverContact: string;
  companyName: string;
  photoUrl: string;
  loadingSlipPhotos: string[];
  weighbridgePhotoUrl?: string;
  extractedData?: ExtractedSlipData;
  entryTime: string;
  loadingTime?: string; // New: When it started loading
  completedTime?: string; // New: When it finished loading
  finalizedTime?: string; // New: When bill was checked in Accounts
  status: VehicleStatus | 'Finalized'; // Added 'Finalized' status for history
  synced?: boolean;
}

export interface AppState {
  entries: VehicleEntry[];
  history: VehicleEntry[]; // Permanent record
  companies: string[];
  nextQueueNumber: number;
  googleSheetUrl?: string;
}
