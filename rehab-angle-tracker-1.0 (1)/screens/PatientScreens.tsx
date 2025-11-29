import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, User, FileText, ChevronRight, X, ChevronDown } from 'lucide-react';
import { Header, Card, FloatingActionButton, TrendBadge, Sparkline } from '../components/UI';
import { StorageService } from '../services/storage';
import { BODY_REGIONS, DEFAULT_ASSESSMENTS } from '../constants';
import { Patient, Measurement } from '../types';
import { formatDate } from '../utils/math';

// --- Patient List Screen ---
export const PatientListScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);

  const loadPatients = () => {
      setPatients(StorageService.getPatients());
  };

  useEffect(() => {
      loadPatients();
  }, []);

  const filtered = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen pb-24 bg-slate-50">
      <Header 
        title="Rehab Angle Tracker" 
        rightAction={
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center justify-center gap-1.5 bg-[#0EB37A] text-white h-[34px] px-3 rounded-lg active:bg-green-700 transition-colors shadow-sm"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span className="font-medium text-sm">New Patient</span>
          </button>
        }
      />
      
      <div className="px-4 py-2 bg-white border-b border-gray-100 sticky top-[60px] z-40">
        <input
            type="text"
            placeholder="Search patients..."
            className="w-full bg-gray-100 rounded-2xl px-4 py-3 text-gray-700 outline-none focus:ring-2 focus:ring-primary-500 transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="p-4 space-y-4">
        {filtered.map(patient => (
            <PatientListItem key={patient.id} patient={patient} onClick={() => navigate(`/patient/${patient.id}`)} />
        ))}
        {filtered.length === 0 && (
            <div className="text-center text-gray-400 mt-10">
                <p>No patients found.</p>
            </div>
        )}
      </div>

      {showAddModal && <AddPatientModal onClose={() => setShowAddModal(false)} onSuccess={loadPatients} />}
    </div>
  );
};

const PatientListItem: React.FC<{ patient: Patient; onClick: () => void }> = ({ patient, onClick }) => {
    // Get recent measurement stats across ALL assessments
    // We need at least 5 for sparkline, 2 for trend
    const recent = StorageService.getRecentMeasurementsByPatient(patient.id, 5);
    const lastMeasure = recent[0]; // Most recent
    const previousMeasure = recent[1]; // Second most recent

    // Trend Logic: Only if >= 2 records
    let trendValue: number | null = null;
    if (previousMeasure) {
        trendValue = Math.round((lastMeasure.angle - previousMeasure.angle) * 10) / 10;
    }

    // Sparkline Data: Need to reverse because `recent` is DESC (newest first), sparkline needs ASC (oldest first)
    const sparkData = recent.map(m => m.angle).reverse();

    // Get Assessment Name
    const assessmentName = lastMeasure ? StorageService.getAssessmentById(lastMeasure.assessmentId)?.name : '';

    return (
        <Card onClick={onClick} className="flex flex-col gap-1 active:scale-[0.98] transition-transform duration-200 !rounded-[20px] shadow-sm hover:shadow-md">
            {/* Row 1: Name + Trend */}
            <div className="flex justify-between items-center mb-1">
                <h3 className="text-lg font-bold text-gray-900 truncate pr-2">{patient.name}</h3>
                {trendValue !== null && <TrendBadge value={trendValue} />}
            </div>

            {/* Row 2: ID + Diagnosis */}
            <div className="flex items-center text-sm text-gray-400 font-medium mb-2">
                <span>{patient.code}</span>
                <span className="mx-1.5">•</span>
                <span className="truncate max-w-[200px]">{patient.diagnosis || 'No Diagnosis'}</span>
            </div>

            {/* Row 3: Recent Measurement Item + Value */}
            <div className="mb-1">
                {lastMeasure ? (
                    <div className="flex items-baseline gap-2">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Recent</span>
                        <span className="font-semibold text-gray-700 truncate">{assessmentName}</span>
                        <span className="text-lg font-bold text-gray-900 ml-auto">{lastMeasure.angle.toFixed(1)}°</span>
                    </div>
                ) : (
                    <p className="text-sm text-gray-400 italic">No measurements yet</p>
                )}
            </div>

            {/* Row 4: Date + Sparkline */}
            {lastMeasure && (
                <div className="flex justify-between items-center h-6 mt-1">
                     <span className="text-xs text-gray-400">Last: {formatDate(lastMeasure.datetime)}</span>
                     <div className="w-24 h-full flex items-center">
                        <Sparkline data={sparkData} width={96} height={20} color="#0EB37A" opacity={0.4} />
                     </div>
                </div>
            )}
        </Card>
    );
};

// --- Add Patient Modal ---
const AddPatientModal: React.FC<{ onClose: () => void; onSuccess: () => void }> = ({ onClose, onSuccess }) => {
    const [name, setName] = useState('');
    const [diagnosis, setDiagnosis] = useState('');

    const handleCreate = () => {
        if (!name.trim()) return;
        
        // Generate simplified code P-70X based on existing length
        const currentCount = StorageService.getPatients().length;
        const code = `P-${700 + currentCount + 1}`;

        const newPatient: Patient = {
            id: crypto.randomUUID(),
            name,
            diagnosis: diagnosis.trim(),
            code,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        StorageService.addPatient(newPatient);
        onSuccess(); // Refresh list
        onClose(); // Close modal
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl transform transition-transform animate-in slide-in-from-bottom-10">
                <div className="flex justify-between items-center mb-6">
                     <h2 className="text-xl font-bold text-gray-900">Add New Patient</h2>
                     <button onClick={onClose} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200"><X size={20}/></button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                        <input 
                            autoFocus
                            placeholder="e.g. John Doe"
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                            value={name}
                            onChange={e => setName(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Diagnosis <span className="font-normal text-gray-400">(Optional)</span></label>
                        <input 
                            placeholder="e.g. ACL Rehab"
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                            value={diagnosis}
                            onChange={e => setDiagnosis(e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button onClick={onClose} className="py-4 text-gray-600 font-bold bg-gray-100 rounded-2xl hover:bg-gray-200 transition-colors">Cancel</button>
                    <button onClick={handleCreate} className="py-4 text-white font-bold bg-primary-600 rounded-2xl shadow-lg shadow-primary-600/30 active:scale-[0.98] transition-all">Create</button>
                </div>
            </div>
        </div>
    );
};

// --- Patient Detail Screen ---
export const PatientDetailScreen: React.FC<{ patientId: string }> = ({ patientId }) => {
    const navigate = useNavigate();
    const [showAssessmentPicker, setShowAssessmentPicker] = useState(false);
    
    const patient = StorageService.getPatients().find(p => p.id === patientId);
    if (!patient) return <div>Patient not found</div>;

    const existingAssessments = StorageService.getAssessments(patientId);
    
    // Calculate Stats
    const allMeasures = StorageService.getAllMeasurementsByPatient(patientId);
    // Sort descending
    allMeasures.sort((a,b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime());
    
    const latestMeasure = allMeasures[0];
    const latestAssessmentName = latestMeasure ? StorageService.getAssessmentById(latestMeasure.assessmentId)?.name : 'N/A';

    // Dummy logic for weekly/monthly progress (in real app, calculate properly)
    // For now, if we have data, show +0.9 deg, else 0.
    const hasData = allMeasures.length > 0;

    return (
        <div className="min-h-screen pb-24 bg-slate-50">
            <Header title={patient.name} onBack={() => navigate('/')} />
            
            <div className="p-4 space-y-6">
                
                {/* 1. Overview Card (Dark Green) */}
                <div className="bg-gradient-to-br from-[#065F46] to-[#0f766e] rounded-3xl p-6 text-white shadow-xl shadow-teal-900/20">
                    <div className="text-teal-200 text-xs font-bold uppercase tracking-widest mb-2">Latest Measurement</div>
                    {latestMeasure ? (
                        <>
                            <div className="flex items-end gap-3 mb-1">
                                <span className="text-5xl font-bold tracking-tight">{latestMeasure.angle.toFixed(1)}°</span>
                                <span className="text-teal-100 text-sm mb-2">{formatDate(latestMeasure.datetime)}</span>
                            </div>
                            <div className="text-teal-50 text-base font-medium mb-6 flex items-center gap-2">
                                <FileText size={16} className="opacity-80"/> {latestAssessmentName}
                            </div>
                            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                                <div>
                                    <div className="text-teal-300 text-xs uppercase mb-1">Weekly Progress</div>
                                    <div className="text-xl font-bold">+0.0°</div>
                                </div>
                                <div>
                                    <div className="text-teal-300 text-xs uppercase mb-1">Monthly Progress</div>
                                    <div className="text-xl font-bold">+0.9°</div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="py-8 text-teal-200 text-center">No measurements recorded yet.</div>
                    )}
                </div>

                {/* 2. Assessments List */}
                <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-4 px-1">Assessments</h3>
                    <div className="space-y-4">
                        {/* A. Active Assessments (White, Bright) */}
                        {existingAssessments.map(assessment => {
                             const measures = StorageService.getMeasurements(assessment.id);
                             if (measures.length === 0) return null; // Handle in Default section
                             
                             const last = measures[measures.length - 1];
                             const prev = measures.length > 1 ? measures[measures.length - 2] : null;
                             const trend = prev ? Math.round((last.angle - prev.angle) * 10) / 10 : 0;
                             const sparkData = measures.slice(-5).map(m => m.angle);

                             return (
                                <Card key={assessment.id} onClick={() => navigate(`/assessment/${assessment.id}`)} className="active:bg-gray-50 !rounded-2xl border-none shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">{assessment.joint}</span>
                                            <h4 className="text-lg font-bold text-gray-800 leading-tight">{assessment.name}</h4>
                                        </div>
                                        {prev && <TrendBadge value={trend} />}
                                    </div>
                                    
                                    <div className="flex justify-between items-end mt-4">
                                        <div className="text-3xl font-bold text-gray-800">{last.angle.toFixed(1)}°</div>
                                        <div className="w-24 h-8 mb-1">
                                            <Sparkline data={sparkData} width={96} height={32} opacity={0.3} />
                                        </div>
                                    </div>
                                </Card>
                             );
                        })}

                        {/* B. Default/Empty Assessments (Faded, Gray) */}
                        {/* We merge "existing empty" and "new defaults" for simplicity of display logic */}
                        {StorageService.getAssessmentTemplates().map((da, idx) => {
                             // Check if already exists AND has data
                             const existing = existingAssessments.find(a => a.name === da.name);
                             const hasData = existing ? StorageService.getMeasurements(existing.id).length > 0 : false;
                             
                             if (hasData) return null; // Already shown above

                             return (
                                 <div 
                                    key={`default-${idx}`}
                                    onClick={() => {
                                        const newAss = StorageService.ensureAssessment(patientId, da.name!, da.joint!);
                                        navigate(`/assessment/${newAss.id}`);
                                    }}
                                    className="bg-white/60 rounded-2xl p-5 border border-dashed border-gray-300 active:bg-gray-100 transition-colors flex justify-between items-center cursor-pointer group"
                                 >
                                    <div>
                                        <div className="text-xs font-bold text-gray-400 uppercase tracking-wide group-hover:text-primary-500 transition-colors">{da.joint}</div>
                                        <div className="text-gray-500 font-semibold text-lg">{da.name}</div>
                                        <div className="text-xs text-gray-400 mt-1 font-medium">No data yet — tap to start</div>
                                    </div>
                                    <ChevronRight className="text-gray-300 group-hover:text-primary-500 transition-colors" />
                                 </div>
                             );
                        })}
                    </div>
                </div>
            </div>

            <FloatingActionButton onClick={() => setShowAssessmentPicker(true)} />
            {showAssessmentPicker && <AssessmentPickerModal onClose={() => setShowAssessmentPicker(false)} patientId={patientId} />}
        </div>
    );
};

// --- Assessment Picker Modal (Updated) ---
const AssessmentPickerModal: React.FC<{ onClose: () => void; patientId: string }> = ({ onClose, patientId }) => {
    const navigate = useNavigate();
    const [showCreateCustom, setShowCreateCustom] = useState(false);
    
    // Custom Creation State
    const [customName, setCustomName] = useState('');
    const [customRegion, setCustomRegion] = useState(BODY_REGIONS[0]);
    const [customGoal, setCustomGoal] = useState('');
    
    const handleSelect = (name: string, joint: string) => {
        const assessment = StorageService.ensureAssessment(patientId, name, joint);
        // Navigate directly to capture
        navigate(`/assessment/${assessment.id}?capture=true`);
        onClose();
    };

    const handleCreateCustom = () => {
        if (!customName.trim()) return;
        
        const template = {
            name: customName,
            joint: customRegion,
            // goal: customGoal // Goal logic can be added later
        };

        StorageService.addCustomTemplate(template);
        handleSelect(template.name, template.joint);
    };

    const templates = StorageService.getAssessmentTemplates();

    if (showCreateCustom) {
        return (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
                 <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 h-[80vh] flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <button onClick={() => setShowCreateCustom(false)} className="flex items-center text-gray-500 font-bold text-sm">
                            <ChevronDown className="rotate-90 mr-1" size={16}/> Back
                        </button>
                        <h2 className="text-xl font-bold text-gray-900">Custom Angle</h2>
                        <div className="w-12"></div>
                    </div>
                    
                    <div className="space-y-6 flex-1 overflow-y-auto">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Angle Type Name <span className="text-red-500">*</span></label>
                            <input 
                                autoFocus
                                placeholder="e.g. Elbow Extension"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                                value={customName}
                                onChange={e => setCustomName(e.target.value)}
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Body Region</label>
                            <div className="grid grid-cols-2 gap-2">
                                {BODY_REGIONS.map(region => (
                                    <button
                                        key={region}
                                        onClick={() => setCustomRegion(region)}
                                        className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all ${customRegion === region ? 'bg-primary-50 border-primary-500 text-primary-700' : 'bg-gray-50 border-transparent text-gray-600 hover:bg-gray-100'}`}
                                    >
                                        {region}
                                    </button>
                                ))}
                            </div>
                        </div>

                         <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Default Goal Angle <span className="font-normal text-gray-400">(Optional)</span></label>
                            <div className="relative">
                                <input 
                                    type="number"
                                    placeholder="e.g. 180"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-900 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all pr-10"
                                    value={customGoal}
                                    onChange={e => setCustomGoal(e.target.value)}
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">°</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 mt-4 border-t border-gray-100">
                        <button 
                            onClick={handleCreateCustom}
                            disabled={!customName.trim()}
                            className="w-full py-4 text-white font-bold bg-primary-600 rounded-2xl shadow-lg shadow-primary-600/30 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Save & Start Measuring
                        </button>
                    </div>
                 </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
             <div className="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 flex flex-col max-h-[85vh]">
                <div className="flex justify-between items-center mb-4 flex-shrink-0">
                    <h2 className="text-xl font-bold text-gray-900">New Measurement</h2>
                    <button onClick={onClose} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200"><X size={20}/></button>
                </div>
                
                <div className="space-y-2 overflow-y-auto no-scrollbar pb-4 flex-1">
                    {templates.map((da, i) => (
                        <button 
                            key={i}
                            onClick={() => handleSelect(da.name!, da.joint!)}
                            className="w-full p-4 flex items-center justify-between bg-gray-50 hover:bg-primary-50 active:bg-primary-100 rounded-xl transition-colors border border-transparent hover:border-primary-200"
                        >
                            <div className="text-left">
                                <div className="font-bold text-gray-800">{da.name}</div>
                                <div className="text-xs text-gray-500 uppercase">{da.joint}</div>
                            </div>
                            <Plus size={20} className="text-primary-500"/>
                        </button>
                    ))}
                </div>

                <div className="pt-4 border-t border-gray-100 mt-2 flex-shrink-0">
                    <button 
                        onClick={() => setShowCreateCustom(true)}
                        className="w-full py-3 flex items-center justify-center gap-2 text-primary-600 font-bold bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors"
                    >
                        <Plus size={20} />
                        Create Custom Angle Type
                    </button>
                </div>
             </div>
        </div>
    );
};