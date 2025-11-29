import { Landmark, Measurement, GroupedData } from '../types';

// Calculate angle between 3 points (A, B, C) where B is the vertex
export const calculateAngle = (p1: Landmark, p2: Landmark, p3: Landmark): number => {
  // Vector BA
  const v1 = { x: p1.x - p2.x, y: p1.y - p2.y };
  // Vector BC
  const v2 = { x: p3.x - p2.x, y: p3.y - p2.y };

  // Dot product
  const dot = v1.x * v2.x + v1.y * v2.y;
  
  // Magnitudes
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  if (mag1 === 0 || mag2 === 0) return 0;

  // Cosine of angle
  const cosTheta = dot / (mag1 * mag2);
  
  // Clamp value to [-1, 1] to avoid float errors causing NaN in acos
  const clampedCos = Math.max(-1, Math.min(1, cosTheta));
  
  const angleRad = Math.acos(clampedCos);
  const angleDeg = (angleRad * 180) / Math.PI;

  return Math.round(angleDeg * 10) / 10;
};

// Helper to format date
export const formatDate = (isoString: string): string => {
  return new Date(isoString).toLocaleDateString(undefined, {
    month: 'numeric',
    day: 'numeric',
  });
};

export const formatDateTime = (isoString: string): string => {
  return new Date(isoString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Data grouping logic
export const groupMeasurements = (data: Measurement[], range: 'daily' | 'weekly' | 'monthly'): GroupedData[] => {
  if (data.length === 0) return [];

  const sorted = [...data].sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
  
  if (range === 'daily') {
    // For daily, we just map 1:1 but add grouping interface
    return sorted.map((m, i) => {
      const prev = i > 0 ? sorted[i - 1] : null;
      return {
        label: formatDateTime(m.datetime),
        date: m.datetime,
        value: m.angle,
        count: 1,
        diff: prev ? Math.round((m.angle - prev.angle) * 10) / 10 : 0
      };
    });
  }

  const groups: Record<string, Measurement[]> = {};

  sorted.forEach(m => {
    const d = new Date(m.datetime);
    let key = '';
    if (range === 'weekly') {
      // Simple week key: Year-Week (approximation)
      const oneJan = new Date(d.getFullYear(), 0, 1);
      const numberOfDays = Math.floor((d.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
      const week = Math.ceil((d.getDay() + 1 + numberOfDays) / 7);
      key = `${d.getFullYear()}-W${week}`;
    } else {
      // Monthly: Year-Month
      key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    }

    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  });

  const result: GroupedData[] = [];
  let prevValue = 0;

  Object.keys(groups).forEach((key, index) => {
    const measures = groups[key];
    const lastMeasure = measures[measures.length - 1];
    
    // Sort measures inside group just in case
    measures.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    
    const maxAngle = Math.max(...measures.map(m => m.angle));
    const minAngle = Math.min(...measures.map(m => m.angle));
    
    const value = lastMeasure.angle;
    const diff = index === 0 ? 0 : Math.round((value - prevValue) * 10) / 10;
    
    result.push({
      label: key, // e.g., 2023-W45 or 2023-11
      date: lastMeasure.datetime,
      value: value,
      max: maxAngle,
      min: minAngle,
      count: measures.length,
      diff: diff
    });

    prevValue = value;
  });

  return result;
};