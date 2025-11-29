import React from 'react';
import { ArrowLeft, Plus } from 'lucide-react';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ title, onBack, rightAction }) => (
  <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-4 bg-white/90 backdrop-blur-md shadow-sm border-b border-gray-50 transition-all">
    <div className="flex items-center gap-3 overflow-hidden">
      {onBack && (
        <button onClick={onBack} className="p-2 -ml-2 text-gray-600 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors">
          <ArrowLeft size={24} />
        </button>
      )}
      <h1 className="text-xl font-bold text-gray-900 truncate">{title}</h1>
    </div>
    <div className="flex-shrink-0 ml-2">{rightAction}</div>
  </header>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({ children, className = '', onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white rounded-3xl p-5 shadow-sm border border-gray-100 ${onClick ? 'cursor-pointer' : ''} ${className}`}
  >
    {children}
  </div>
);

export const FloatingActionButton: React.FC<{ onClick: () => void; icon?: React.ReactNode }> = ({ onClick, icon }) => (
  <button 
    onClick={onClick}
    className="fixed bottom-6 right-6 w-16 h-16 bg-[#0EB37A] rounded-full shadow-lg shadow-green-500/30 flex items-center justify-center text-white active:scale-95 active:bg-green-700 transition-all z-40 hover:bg-green-600"
  >
    {icon || <Plus size={32} />}
  </button>
);

export const TrendBadge: React.FC<{ value: number }> = ({ value }) => {
    if (value === 0) return <span className="text-gray-400 font-bold text-xs bg-gray-100 px-2 py-1 rounded-md">0°</span>;
    const isPositive = value > 0;
    // Green: #0EB37A, Red: #EF4444
    return (
        <span className={`font-bold text-xs px-2 py-1 rounded-md flex items-center gap-0.5 ${isPositive ? 'text-[#0EB37A] bg-green-50' : 'text-red-500 bg-red-50'}`}>
            {isPositive ? '↑' : '↓'} {isPositive ? '+' : ''}{value}°
        </span>
    );
};

// Simple Sparkline using SVG
export const Sparkline: React.FC<{ data: number[]; color?: string; width?: number; height?: number; opacity?: number }> = ({ 
    data, 
    color = '#0EB37A', 
    width = 100, 
    height = 24,
    opacity = 0.4
}) => {
    if (data.length < 2) return null;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    
    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * width;
        // Invert Y because SVG coordinate system (0 is top)
        const y = height - ((val - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    return (
        <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible" style={{ opacity }}>
            <polyline 
                points={points} 
                fill="none" 
                stroke={color} 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
};