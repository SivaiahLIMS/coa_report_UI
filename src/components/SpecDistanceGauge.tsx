import { useEffect, useRef } from 'react';

interface SpecDistanceGaugeProps {
  value: number;
  specLower: number;
  specUpper: number;
  targetValue?: number;
  unit?: string;
  testName: string;
  size?: number;
}

export function SpecDistanceGauge({
  value,
  specLower,
  specUpper,
  targetValue,
  unit = '',
  testName,
  size = 200
}: SpecDistanceGaugeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const calculatePosition = (val: number): number => {
    const range = specUpper - specLower;
    const position = ((val - specLower) / range) * 180;
    return Math.max(0, Math.min(180, position));
  };

  const getColor = (val: number): string => {
    if (val < specLower || val > specUpper) {
      return '#dc2626';
    }

    const range = specUpper - specLower;
    const margin = range * 0.1;

    if (val < specLower + margin || val > specUpper - margin) {
      return '#f59e0b';
    }

    return '#10b981';
  };

  const getStatus = (val: number): string => {
    if (val < specLower || val > specUpper) {
      return 'OOS';
    }

    const range = specUpper - specLower;
    const margin = range * 0.1;

    if (val < specLower + margin || val > specUpper - margin) {
      return 'Warning';
    }

    return 'In Spec';
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = size / 2;
    const centerY = size / 2 + 20;
    const radius = (size / 2) - 40;

    ctx.clearRect(0, 0, size, size);

    const drawArc = (startAngle: number, endAngle: number, color: string, lineWidth: number = 15) => {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, Math.PI + startAngle, Math.PI + endAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    };

    drawArc(0, Math.PI, '#e5e7eb', 15);

    const dangerMarginDeg = 0.1 * Math.PI;
    drawArc(0, dangerMarginDeg, '#f59e0b', 15);
    drawArc(Math.PI - dangerMarginDeg, Math.PI, '#f59e0b', 15);

    const valueAngle = (calculatePosition(value) / 180) * Math.PI;
    const color = getColor(value);

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    const needleLength = radius - 10;
    const needleX = centerX + needleLength * Math.cos(Math.PI + valueAngle);
    const needleY = centerY + needleLength * Math.sin(Math.PI + valueAngle);
    ctx.lineTo(needleX, needleY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (targetValue !== undefined) {
      const targetAngle = (calculatePosition(targetValue) / 180) * Math.PI;
      const targetX = centerX + (radius + 5) * Math.cos(Math.PI + targetAngle);
      const targetY = centerY + (radius + 5) * Math.sin(Math.PI + targetAngle);

      ctx.beginPath();
      ctx.arc(targetX, targetY, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(`${value.toFixed(2)} ${unit}`, centerX, centerY + 30);

    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6b7280';
    ctx.fillText(getStatus(value), centerX, centerY + 48);

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.textAlign = 'left';
    ctx.fillText(`${specLower}`, 20, centerY + 15);
    ctx.textAlign = 'right';
    ctx.fillText(`${specUpper}`, size - 20, centerY + 15);
  }, [value, specLower, specUpper, targetValue, size, unit]);

  const status = getStatus(value);
  const statusColor = getColor(value);

  return (
    <div className="flex flex-col items-center">
      <p className="text-sm font-semibold text-gray-900 mb-2">{testName}</p>
      <canvas
        ref={canvasRef}
        width={size}
        height={size / 2 + 60}
        className="mb-2"
      />
      <div className="text-center space-y-1">
        <div
          className="inline-block px-3 py-1 rounded-full text-xs font-semibold"
          style={{
            backgroundColor: `${statusColor}20`,
            color: statusColor
          }}
        >
          {status}
        </div>
        <div className="flex items-center justify-center gap-4 text-xs text-gray-600">
          <span>LSL: {specLower} {unit}</span>
          {targetValue !== undefined && <span className="text-green-600">Target: {targetValue} {unit}</span>}
          <span>USL: {specUpper} {unit}</span>
        </div>
      </div>
    </div>
  );
}
