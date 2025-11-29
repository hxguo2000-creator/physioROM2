import { Assessment, Patient } from './types';

export const APP_NAME = "Rehab Angle Tracker";

// Initial Seed Data for demo purposes
const SEED_DATE = new Date().toISOString();

export const INITIAL_PATIENTS: Patient[] = [
  { 
    id: 'p1', 
    name: 'Alice Smith', 
    code: 'P-700', 
    diagnosis: 'Rotator Cuff Repair',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE
  },
  { 
    id: 'p2', 
    name: 'Bob Jones', 
    code: 'P-701', 
    diagnosis: 'ACL Reconstruction',
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE
  },
];

export const DEFAULT_ASSESSMENTS: Partial<Assessment>[] = [
  { name: 'Shoulder Flexion', joint: 'Shoulder' },
  { name: 'Shoulder Abduction', joint: 'Shoulder' },
  { name: 'Knee Flexion', joint: 'Knee' },
  { name: 'Knee Extension', joint: 'Knee' },
];

export const BODY_REGIONS = [
  'Shoulder',
  'Knee',
  'Hip',
  'Spine',
  'Elbow',
  'Wrist',
  'Ankle',
  'Other'
];

export const PRIMARY_COLOR = '#14b8a6'; // Teal 500
export const RED_COLOR = '#ef4444';
export const GREEN_COLOR = '#22c55e';