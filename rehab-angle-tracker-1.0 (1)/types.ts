export interface Patient {
  id: string;
  name: string;
  code: string; // e.g., "P-700"
  diagnosis?: string;
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
}

export interface Assessment {
  id: string;
  patientId: string;
  name: string; // e.g., "Shoulder Flexion"
  joint: string; // Shoulder, Knee, etc.
  isDefault?: boolean;
}

export interface Landmark {
  x: number;
  y: number;
}

export interface Measurement {
  id: string;
  patientId: string;
  assessmentId: string;
  datetime: string; // ISO string
  angle: number;
  imageUri: string; // Data URL
  landmarks: Landmark[]; // Array of 3 points
  notes?: string;
}

export type TimeRange = 'daily' | 'weekly' | 'monthly';

export interface GroupedData {
  label: string;
  date: string; // Representative date
  value: number; // The angle
  min?: number;
  max?: number;
  count: number;
  diff?: number;
}