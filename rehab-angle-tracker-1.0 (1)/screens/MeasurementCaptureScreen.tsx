import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCw, Check, X, ArrowLeft } from 'lucide-react';
import { Landmark, Assessment } from '../types';
import { calculateAngle } from '../utils/math';

interface Props {
  assessment: Assessment;
  onSave: (uri: string, landmarks: Landmark[], angle: number) => void;
  onCancel: () => void;
}

export const MeasurementCaptureScreen: React.FC<Props> = ({ assessment, onSave, onCancel }) => {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [points, setPoints] = useState<Landmark[]>([]);
  const [angle, setAngle] = useState<number | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  // We don't strictly need a ref to the image for calculation anymore since we use container rect
  const containerRef = useRef<HTMLDivElement>(null);

  // Handle file selection
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageUri(e.target?.result as string);
        setPoints([]); // Reset points on new image
        setAngle(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (points.length >= 3) return;

    const containerRect = e.currentTarget.getBoundingClientRect();
    
    // Calculate Normalized Coordinates (0 to 1)
    const x = (e.clientX - containerRect.left) / containerRect.width;
    const y = (e.clientY - containerRect.top) / containerRect.height;

    const newPoints = [...points, { x, y }];
    setPoints(newPoints);

    if (newPoints.length === 3) {
      // For angle calculation, we need to convert back to "visual square units" or pixel space
      // to respect the aspect ratio of the image container.
      // If we compute angle purely on normalized 0-1 coords, it will be skewed if width != height.
      const width = containerRect.width;
      const height = containerRect.height;

      const p1 = { x: newPoints[0].x * width, y: newPoints[0].y * height };
      const p2 = { x: newPoints[1].x * width, y: newPoints[1].y * height };
      const p3 = { x: newPoints[2].x * width, y: newPoints[2].y * height };

      const calcAngle = calculateAngle(p1, p2, p3);
      setAngle(calcAngle);
    }
  };

  const resetPoints = () => {
    setPoints([]);
    setAngle(null);
  };

  const handleSave = () => {
    if (imageUri && points.length === 3 && angle !== null) {
      onSave(imageUri, points, angle);
    }
  };

  // Rendering the angle arc and lines
  const renderOverlay = () => {
    if (points.length === 0) return null;

    return (
      <svg className="absolute top-0 left-0 w-full h-full pointer-events-none">
        {/* Draw lines */}
        {points.length >= 2 && (
          <line 
            x1={`${points[0].x * 100}%`} y1={`${points[0].y * 100}%`} 
            x2={`${points[1].x * 100}%`} y2={`${points[1].y * 100}%`} 
            stroke="white" strokeWidth="3" strokeDasharray="6" 
          />
        )}
        {points.length === 3 && (
          <line 
            x1={`${points[1].x * 100}%`} y1={`${points[1].y * 100}%`} 
            x2={`${points[2].x * 100}%`} y2={`${points[2].y * 100}%`} 
            stroke="white" strokeWidth="3" strokeDasharray="6" 
          />
        )}
        
        {/* Draw points */}
        {points.map((p, i) => (
          <circle 
            key={i} 
            cx={`${p.x * 100}%`} cy={`${p.y * 100}%`} 
            r="8" fill="rgba(20, 184, 166, 0.9)" stroke="white" strokeWidth="2.5" 
          />
        ))}

        {/* Draw Angle Text */}
        {points.length === 3 && angle !== null && (
          <foreignObject x={`${points[1].x * 100}%`} y={`${points[1].y * 100}%`} width="120" height="60" style={{ overflow: 'visible' }}>
             <div className="transform -translate-x-1/2 -translate-y-[60px] flex justify-center">
                 <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full">
                     <span className="text-white font-bold text-lg">{angle.toFixed(1)}°</span>
                 </div>
             </div>
          </foreignObject>
        )}
      </svg>
    );
  };

  if (!imageUri) {
    return (
      <div className="flex flex-col h-screen bg-black text-white p-6">
        <div className="flex justify-between items-center mb-10">
            <button onClick={onCancel} className="p-2 rounded-full hover:bg-white/10 transition-colors"><X size={28} /></button>
            <h2 className="text-lg font-semibold">New Measurement</h2>
            <div className="w-8"></div>
        </div>
        
        <div className="flex-1 flex flex-col justify-center items-center gap-8">
            <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold">{assessment.name}</h3>
                <p className="text-gray-400">Capture the patient's {assessment.joint}</p>
            </div>

            <div className="w-full space-y-4">
                <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment" 
                    className="hidden" 
                    ref={fileInputRef} 
                    onChange={handleFileChange}
                />
                
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-5 rounded-2xl bg-primary-500 active:bg-primary-600 flex items-center justify-center gap-3 text-lg font-bold transition-colors"
                >
                    <Camera size={24} />
                    Take Photo
                </button>
                
                <label className="block w-full">
                     <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                     <div className="w-full py-5 rounded-2xl bg-gray-800 active:bg-gray-700 flex items-center justify-center gap-3 text-lg font-bold transition-colors cursor-pointer">
                        Choose from Gallery
                     </div>
                </label>
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-black">
      {/* Top Bar */}
      <div className="absolute top-0 w-full p-4 flex justify-between items-center z-20 bg-gradient-to-b from-black/80 to-transparent text-white pt-6">
        <button 
            onClick={() => setImageUri(null)} 
            className="p-2 bg-black/40 rounded-full text-white backdrop-blur-sm active:scale-95 transition-transform"
        >
            <ArrowLeft size={24}/>
        </button>
        
        <span className="font-semibold text-lg drop-shadow-md">{assessment.name}</span>
        
        <button 
            onClick={onCancel} 
            className="p-2 bg-black/40 rounded-full text-white backdrop-blur-sm active:scale-95 transition-transform"
        >
            <X size={24}/>
        </button>
      </div>

      {/* Image Area - Changed to object-cover for full screen immersive experience */}
      <div 
        ref={containerRef}
        className="flex-1 relative overflow-hidden flex items-center justify-center bg-gray-900" 
        onClick={handleImageClick}
      >
        <img 
            src={imageUri} 
            alt="Measurement" 
            className="w-full h-full object-cover touch-none select-none"
        />
        {renderOverlay()}
        
        {/* Instruction overlay if no points */}
        {points.length === 0 && (
            <div className="absolute bottom-10 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full text-white text-sm font-medium pointer-events-none animate-pulse">
                Tap 3 points: Start, Center, End
            </div>
        )}
      </div>

      {/* Bottom Control */}
      <div className="p-6 bg-white rounded-t-3xl shadow-lg z-20">
         <div className="flex justify-between items-center">
            <div className="flex flex-col">
                <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Result Angle</p>
                <div className="flex items-center gap-3">
                    <div className="text-4xl font-bold text-gray-900">
                        {angle !== null ? `${angle.toFixed(1)}°` : '--.-°'}
                    </div>
                    {points.length > 0 && (
                        <button 
                            onClick={resetPoints} 
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <RefreshCw size={20} />
                        </button>
                    )}
                </div>
            </div>
            
            <button 
                disabled={points.length !== 3}
                onClick={handleSave}
                className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all ${points.length === 3 ? 'bg-primary-500 text-white scale-105 shadow-primary-500/40' : 'bg-gray-100 text-gray-300'}`}
            >
                <Check size={32} />
            </button>
         </div>
      </div>
    </div>
  );
};