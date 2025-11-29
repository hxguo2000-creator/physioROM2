import { Patient, Assessment, Measurement } from '../types';
import { INITIAL_PATIENTS, DEFAULT_ASSESSMENTS } from '../constants';

const STORAGE_KEYS = {
  PATIENTS: 'rehab_patients',
  ASSESSMENTS: 'rehab_assessments',
  CUSTOM_TEMPLATES: 'rehab_custom_templates',
  MEASUREMENTS: 'rehab_measurements',
};

// Initialize with seed data if empty
const initStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.PATIENTS)) {
    // Add timestamps to initial data if missing
    const seeded = INITIAL_PATIENTS.map(p => ({
        ...p,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }));
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(seeded));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ASSESSMENTS)) {
    localStorage.setItem(STORAGE_KEYS.ASSESSMENTS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.MEASUREMENTS)) {
    localStorage.setItem(STORAGE_KEYS.MEASUREMENTS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES)) {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify([]));
  }
};

initStorage();

export const StorageService = {
  getPatients: (): Patient[] => {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PATIENTS) || '[]').sort((a: Patient, b: Patient) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  addPatient: (patient: Patient) => {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.PATIENTS) || '[]');
    const updated = [patient, ...current];
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(updated));
  },

  getAssessments: (patientId: string): Assessment[] => {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.ASSESSMENTS) || '[]') as Assessment[];
    return all.filter(a => a.patientId === patientId);
  },

  getAssessmentTemplates: (): Partial<Assessment>[] => {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
    return [...DEFAULT_ASSESSMENTS, ...custom];
  },

  addCustomTemplate: (template: { name: string, joint: string }) => {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_TEMPLATES) || '[]');
    const updated = [...current, template];
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(updated));
  },

  // Ensures we have an assessment record. If not, creates one from default template.
  ensureAssessment: (patientId: string, name: string, joint: string): Assessment => {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.ASSESSMENTS) || '[]') as Assessment[];
    let existing = all.find(a => a.patientId === patientId && a.name === name);
    
    if (!existing) {
      existing = {
        id: crypto.randomUUID(),
        patientId,
        name,
        joint,
        isDefault: false
      };
      all.push(existing);
      localStorage.setItem(STORAGE_KEYS.ASSESSMENTS, JSON.stringify(all));
    }
    return existing;
  },
  
  getAssessmentById: (id: string): Assessment | undefined => {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.ASSESSMENTS) || '[]') as Assessment[];
      return all.find(a => a.id === id);
  },

  getMeasurements: (assessmentId: string): Measurement[] => {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.MEASUREMENTS) || '[]') as Measurement[];
    return all.filter(m => m.assessmentId === assessmentId).sort((a,b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
  },
  
  getRecentMeasurementsByPatient: (patientId: string, limit: number = 2): Measurement[] => {
     const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.MEASUREMENTS) || '[]') as Measurement[];
     return all
        .filter(m => m.patientId === patientId)
        .sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()) // Descending
        .slice(0, limit);
  },
  
  // Helper to get all measurements for a patient (for overall stats)
  getAllMeasurementsByPatient: (patientId: string): Measurement[] => {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.MEASUREMENTS) || '[]') as Measurement[];
      return all.filter(m => m.patientId === patientId);
  },

  addMeasurement: (measurement: Measurement) => {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.MEASUREMENTS) || '[]') as Measurement[];
    const updated = [...all, measurement];
    localStorage.setItem(STORAGE_KEYS.MEASUREMENTS, JSON.stringify(updated));
  },
};