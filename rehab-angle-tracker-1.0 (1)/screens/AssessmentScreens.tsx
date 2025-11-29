import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Share2, ArrowLeft, TrendingUp, AlertCircle, Home } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Header, Card, FloatingActionButton, TrendBadge } from '../components/UI';
import { MeasurementCaptureScreen } from './MeasurementCaptureScreen';
import { StorageService } from '../services/storage';
import { groupMeasurements, formatDate } from '../utils/math';
import { TimeRange, Landmark } from '../types';

// --- Assessment Detail Screen ---
export const AssessmentDetailScreen: React.FC<{ assessmentId: string }> = ({ assessmentId }) => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const assessment = StorageService.getAssessmentById(assessmentId);
    const [range, setRange] = useState<TimeRange>('daily');
    const [isCapturing, setIsCapturing] = useState(searchParams.get('capture') === 'true');
    
    const [tick, setTick] = useState(0);

    if (!assessment) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header title="Error" onBack={() => navigate(-1)} />
                <div className="flex flex-col items-center justify-center pt-32 px-4 text-center">
                    <div className="bg-red-100 p-4 rounded-full mb-4 text-red-500">
                        <AlertCircle size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-700 mb-2">Assessment not found</h3>
                    <button onClick={() => navigate(-1)} className="text-primary-600 font-semibold">Go Back</button>
                </div>
            </div>
        );
    }

    const measurements = StorageService.getMeasurements(assessmentId);
    
    // Group Data Logic
    const chartData = useMemo(() => groupMeasurements(measurements, range), [measurements, range]);
    
    // Summary Calculation
    const summary = useMemo(() => {
        if (chartData.length === 0) return { current: 0, start: 0, diff: 0, count: 0 };
        const start = chartData[0].value; // First in selected range
        const current = chartData[chartData.length - 1].value;
        return {
            current,
            start,
            diff: Math.round((current - start) * 10) / 10,
            count: range === 'daily' ? measurements.length : chartData.length
        };
    }, [chartData, measurements, range]);

    const handleSaveMeasurement = (uri: string, landmarks: any, angle: number) => {
        StorageService.addMeasurement({
            id: crypto.randomUUID(),
            patientId: assessment.patientId,
            assessmentId: assessment.id,
            datetime: new Date().toISOString(),
            angle,
            imageUri: uri,
            landmarks
        });
        setIsCapturing(false);
        setTick(t => t + 1);
        // Clear param
        navigate(`/assessment/${assessmentId}`, { replace: true });
    };

    if (isCapturing) {
        return (
            <MeasurementCaptureScreen 
                assessment={assessment} 
                onSave={handleSaveMeasurement} 
                onCancel={() => {
                    setIsCapturing(false);
                    navigate(`/assessment/${assessmentId}`, { replace: true });
                }} 
            />
        );
    }

    return (
        <div className="min-h-screen pb-24 bg-slate-50">
            <Header 
                title={assessment.name} 
                onBack={() => navigate(`/patient/${assessment.patientId}`)}
                rightAction={
                    <button onClick={() => navigate(`/report/${assessmentId}`)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-full transition-colors">
                        <FileText size={24} />
                    </button>
                }
            />

            {/* Segment Control */}
            <div className="px-4 py-2 bg-white border-b border-gray-100 sticky top-[60px] z-30">
                <div className="flex bg-gray-100 p-1 rounded-xl">
                    {(['daily', 'weekly', 'monthly'] as const).map(r => (
                        <button
                            key={r}
                            onClick={() => setRange(r)}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg capitalize transition-all ${range === r ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400'}`}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            <div className="p-4 space-y-6">
                {/* Chart Area */}
                <Card className="h-64 flex flex-col items-center justify-center !rounded-[20px] shadow-sm">
                    {measurements.length >= 2 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                <XAxis 
                                    dataKey="label" 
                                    tick={{fontSize: 10, fill: '#9ca3af'}} 
                                    axisLine={false} 
                                    tickLine={false} 
                                    interval="preserveStartEnd"
                                    dy={10}
                                />
                                <YAxis 
                                    domain={['auto', 'auto']} 
                                    tick={{fontSize: 10, fill: '#9ca3af'}} 
                                    axisLine={false} 
                                    tickLine={false} 
                                />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px -2px rgb(0 0 0 / 0.15)' }}
                                    formatter={(val: number) => [`${val}°`, 'Angle']}
                                    labelStyle={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}
                                />
                                <Line 
                                    type="monotone" 
                                    dataKey="value" 
                                    stroke="#0EB37A" 
                                    strokeWidth={3} 
                                    dot={{ fill: '#0EB37A', r: 4, strokeWidth: 2, stroke: '#fff' }} 
                                    activeDot={{ r: 6, fill: '#0EB37A', stroke: '#fff', strokeWidth: 2 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex flex-col items-center text-center p-4">
                            <div className="bg-gray-100 p-3 rounded-full mb-2">
                                <TrendingUp className="text-gray-400" size={24} />
                            </div>
                            <p className="text-gray-500 font-medium">Not enough data to generate a trend.</p>
                            <p className="text-gray-400 text-sm mt-1">Add at least 2 measurements.</p>
                        </div>
                    )}
                </Card>

                {/* Summary Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <Card className="bg-white border border-gray-100 !rounded-2xl">
                        <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Current</div>
                        <div className="text-3xl font-bold text-gray-900">{summary.current.toFixed(1)}°</div>
                    </Card>
                    <Card className="bg-white border border-gray-100 !rounded-2xl">
                        <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Total Change</div>
                        <div className={`text-3xl font-bold ${summary.diff >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {summary.diff > 0 ? '+' : ''}{summary.diff}°
                        </div>
                    </Card>
                    <Card className="bg-white border border-gray-100 !rounded-2xl">
                        <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Start</div>
                        <div className="text-xl font-semibold text-gray-700">{summary.start.toFixed(1)}°</div>
                    </Card>
                    <Card className="bg-white border border-gray-100 !rounded-2xl">
                        <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Measurements</div>
                        <div className="text-xl font-semibold text-gray-700">{summary.count}</div>
                    </Card>
                </div>

                {/* List View */}
                <div>
                    <h3 className="text-lg font-bold text-gray-800 mb-3 capitalize px-1">{range} History</h3>
                    <div className="space-y-3">
                        {[...chartData].reverse().map((item, i) => (
                            <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 flex justify-between items-center shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center font-bold text-xs">
                                        {i + 1}
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-800 text-sm">{item.label}</div>
                                        {range === 'daily' && <div className="text-xs text-gray-400">{formatDate(item.date)}</div>}
                                    </div>
                                </div>
                                <div className="text-right flex items-center gap-3">
                                    <div className="font-bold text-xl text-gray-800">{item.value.toFixed(1)}°</div>
                                    <TrendBadge value={item.diff || 0} />
                                </div>
                            </div>
                        ))}
                         {chartData.length === 0 && (
                             <div className="text-center py-8 text-gray-400">No history available.</div>
                         )}
                    </div>
                </div>
            </div>

            <FloatingActionButton onClick={() => setIsCapturing(true)} />
        </div>
    );
};

// --- Report Screen ---

const AngleOverlay: React.FC<{ points: Landmark[] }> = ({ points }) => {
    if (!points || points.length !== 3) return null;
    
    // Safety check: if old data (pixel coords > 1), we can't render percentage based overlay accurately on unknown size
    // So we hide it to prevent visual glitches.
    const isNormalized = points[0].x <= 1 && points[0].y <= 1;
    if (!isNormalized) return null;

    return (
        <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
             {/* V-Shape Dashed Lines */}
             <line 
                x1={`${points[0].x * 100}%`} y1={`${points[0].y * 100}%`} 
                x2={`${points[1].x * 100}%`} y2={`${points[1].y * 100}%`} 
                stroke="white" 
                strokeWidth="2.5" 
                strokeDasharray="4 3" 
                opacity="0.7"
             />
             <line 
                x1={`${points[1].x * 100}%`} y1={`${points[1].y * 100}%`} 
                x2={`${points[2].x * 100}%`} y2={`${points[2].y * 100}%`} 
                stroke="white" 
                strokeWidth="2.5" 
                strokeDasharray="4 3" 
                opacity="0.7"
             />
             {/* Keypoints */}
             <circle cx={`${points[0].x * 100}%`} cy={`${points[0].y * 100}%`} r="3" fill="white" opacity="0.8" />
             <circle cx={`${points[1].x * 100}%`} cy={`${points[1].y * 100}%`} r="3" fill="white" opacity="0.8" />
             <circle cx={`${points[2].x * 100}%`} cy={`${points[2].y * 100}%`} r="3" fill="white" opacity="0.8" />
        </svg>
    );
};

export const ReportScreen: React.FC<{ assessmentId: string }> = ({ assessmentId }) => {
    const navigate = useNavigate();
    const assessment = StorageService.getAssessmentById(assessmentId);
    const measurements = StorageService.getMeasurements(assessmentId);
    const patient = assessment ? StorageService.getPatients().find(p => p.id === assessment.patientId) : null;
    const [notes, setNotes] = useState('');

    if (!assessment || !patient) {
         return (
            <div className="min-h-screen bg-gray-50">
                <Header title="Error" onBack={() => navigate(-1)} />
                <div className="pt-20 text-center text-gray-500">Resource not found.</div>
            </div>
         );
    }
    
    // Not enough data check
    if (measurements.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header title="Report" onBack={() => navigate(-1)} />
                <div className="flex flex-col items-center justify-center pt-32 px-4 text-center">
                    <div className="bg-gray-200 p-4 rounded-full mb-4">
                        <FileText size={32} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-700 mb-2">Not enough data</h3>
                    <p className="text-gray-500 max-w-xs">You need at least one measurement to generate a progress report.</p>
                </div>
            </div>
        );
    }

    const first = measurements[0];
    const last = measurements[measurements.length - 1];
    const diff = last.angle - first.angle;

    const chartData = groupMeasurements(measurements, 'monthly');

    return (
        <div className="min-h-screen bg-slate-50 pb-10">
            {/* Updated Header with Back to Home */}
            <header className="bg-white px-4 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10 border-b border-gray-100">
                 <div className="flex items-center gap-2 cursor-pointer p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors" onClick={() => navigate(-1)}>
                    <ArrowLeft className="text-gray-600" size={24} />
                    <h1 className="font-bold text-lg text-gray-800">Progress Report</h1>
                 </div>
                 
                 <div className="flex items-center gap-3">
                    <button 
                        onClick={() => navigate('/')}
                        className="text-[#0EB37A] font-bold text-sm px-3 py-2 rounded-xl hover:bg-green-50 transition-colors"
                    >
                        Back to Home
                    </button>
                    <button className="text-white font-bold text-sm bg-[#0EB37A] px-4 py-2 rounded-xl hover:bg-green-600 shadow-sm shadow-green-200 transition-colors flex items-center gap-2">
                        <Share2 size={16} /> Export
                    </button>
                 </div>
            </header>

            <div className="p-4 space-y-6 max-w-lg mx-auto">
                {/* Header Info Card */}
                <Card className="!rounded-2xl border-l-4 border-l-primary-500 shadow-md">
                    <div className="flex justify-between items-start mb-4 border-b border-gray-100 pb-3">
                         <div>
                             <h2 className="text-xl font-extrabold text-gray-900">{patient.name}</h2>
                             <div className="text-sm text-gray-400 font-mono mt-1">{patient.code}</div>
                         </div>
                         <div className="text-right">
                             <div className="text-xs text-gray-400 uppercase font-bold">Report Date</div>
                             <div className="text-sm font-semibold text-gray-700">{new Date().toLocaleDateString()}</div>
                         </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                             <div className="text-xs text-gray-400 uppercase font-bold">Diagnosis</div>
                             <div className="text-gray-800 font-medium">{patient.diagnosis || 'N/A'}</div>
                        </div>
                        <div>
                             <div className="text-xs text-gray-400 uppercase font-bold">Assessment</div>
                             <div className="text-gray-800 font-medium">{assessment.name}</div>
                        </div>
                    </div>
                </Card>

                {/* Summary Strip */}
                <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
                     <div>
                        <div className="text-xs text-gray-400 font-bold uppercase mb-1">Progress</div>
                        <div className="text-sm text-gray-600">
                            Started <span className="font-bold text-gray-900">{first.angle.toFixed(1)}°</span> → Now <span className="font-bold text-gray-900">{last.angle.toFixed(1)}°</span>
                        </div>
                     </div>
                     <div className={`text-xl font-bold ${diff >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {diff > 0 ? '+' : ''}{diff.toFixed(1)}°
                     </div>
                </div>

                {/* Visual Comparison Grid */}
                <div>
                     <h3 className="text-sm font-bold text-gray-500 uppercase mb-3 px-1">Visual Comparison</h3>
                     <div className="grid grid-cols-2 gap-3">
                        {/* Initial (Left) - Gray Style */}
                        <div className="space-y-2">
                            <div className="relative aspect-[3/4] bg-black rounded-2xl overflow-hidden shadow-sm border-[2px] border-gray-200">
                                <img src={first.imageUri} className="w-full h-full object-cover opacity-90" />
                                <AngleOverlay points={first.landmarks} />
                                <div className="absolute inset-0 flex flex-col justify-end p-3 pointer-events-none">
                                    <span className="text-white font-bold text-xl drop-shadow-md">{first.angle.toFixed(1)}°</span>
                                    <span className="text-gray-300 text-[10px] drop-shadow-md">{formatDate(first.datetime)}</span>
                                </div>
                            </div>
                            <div className="text-center font-normal text-sm text-[#888] uppercase tracking-wide">
                                Initial
                            </div>
                        </div>
                        {/* Latest (Right) - Green Style */}
                        <div className="space-y-2">
                            <div className="relative aspect-[3/4] bg-black rounded-2xl overflow-hidden shadow-lg border-[3px] border-[#0DA77D]">
                                <img src={last.imageUri} className="w-full h-full object-cover opacity-90" />
                                <AngleOverlay points={last.landmarks} />
                                <div className="absolute inset-0 flex flex-col justify-end p-3 pointer-events-none">
                                    <span className="text-[#0EB37A] font-bold text-xl drop-shadow-md">{last.angle.toFixed(1)}°</span>
                                    <span className="text-gray-300 text-[10px] drop-shadow-md">{formatDate(last.datetime)}</span>
                                </div>
                            </div>
                            <div className="text-center font-bold text-sm text-[#0DA77D] uppercase tracking-wide">
                                Latest
                            </div>
                        </div>
                    </div>
                </div>

                {/* Trend Chart (Conditional) */}
                {measurements.length >= 2 ? (
                    <Card className="!rounded-2xl border-none shadow-sm">
                        <h4 className="text-sm font-bold text-gray-400 uppercase mb-4">Monthly Trend</h4>
                        <div className="h-40">
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <Line type="monotone" dataKey="value" stroke="#0EB37A" strokeWidth={3} dot={{r: 3, fill: '#0EB37A'}} />
                                    <XAxis dataKey="label" hide />
                                    <YAxis hide domain={['auto', 'auto']} />
                                    <Tooltip 
                                        formatter={(val: number) => `${val}°`} 
                                        contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)'}}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                ) : (
                    <div className="bg-gray-100 rounded-2xl p-6 text-center text-gray-400 text-sm">
                        Not enough data points for trend analysis.
                    </div>
                )}

                {/* Editable Notes */}
                <div className="space-y-2">
                    <h4 className="text-sm font-bold text-gray-500 uppercase px-1">Therapist Notes</h4>
                    <textarea 
                        className="w-full h-32 bg-white border border-gray-200 rounded-2xl p-4 text-gray-700 outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all shadow-sm resize-none text-sm leading-relaxed"
                        placeholder="(Optional) Add your clinical observations here..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    ></textarea>
                </div>
                
                <div className="h-8"></div>
            </div>
        </div>
    );
};