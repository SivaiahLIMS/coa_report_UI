import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';

interface PercentChangeData {
  period: string;
  percentChange: number;
  fromPeriod: string;
  toPeriod: string;
  value: number;
  previousValue: number;
}

interface PercentChangeChartProps {
  data: PercentChangeData[];
  threshold?: number;
  title?: string;
  height?: number;
}

export function PercentChangeChart({
  data,
  threshold = 10,
  title = 'Period-to-Period Percent Change',
  height = 400
}: PercentChangeChartProps) {
  const getBarColor = (value: number) => {
    const absValue = Math.abs(value);
    if (absValue > threshold) {
      return '#ef4444';
    } else if (absValue > threshold * 0.7) {
      return '#f59e0b';
    }
    return '#10b981';
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-300 rounded shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{data.period}</p>
          <p className="text-sm text-gray-600 mb-2">
            {data.fromPeriod} → {data.toPeriod}
          </p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-gray-600">Previous:</span>{' '}
              <span className="font-medium">{data.previousValue?.toFixed(2)}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-600">Current:</span>{' '}
              <span className="font-medium">{data.value?.toFixed(2)}</span>
            </p>
            <p className={`text-sm font-semibold ${
              Math.abs(data.percentChange) > threshold ? 'text-red-600' : 'text-green-600'
            }`}>
              Change: {data.percentChange > 0 ? '+' : ''}{data.percentChange?.toFixed(2)}%
            </p>
          </div>
          {Math.abs(data.percentChange) > threshold && (
            <p className="text-xs text-red-600 mt-2 font-medium">
              ⚠️ OOT: Exceeds {threshold}% threshold
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="period"
            angle={-45}
            textAnchor="end"
            height={80}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            label={{ value: 'Percent Change (%)', angle: -90, position: 'insideLeft' }}
            tick={{ fontSize: 12 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            content={() => (
              <div className="flex items-center justify-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 rounded"></div>
                  <span>Within Threshold</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-amber-500 rounded"></div>
                  <span>Warning ({threshold * 0.7}%-{threshold}%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span>OOT (&gt;{threshold}%)</span>
                </div>
              </div>
            )}
          />
          <ReferenceLine y={threshold} stroke="#ef4444" strokeDasharray="5 5" label={{ value: `+${threshold}% OOT Threshold`, position: 'right', fill: '#ef4444', fontSize: 11 }} />
          <ReferenceLine y={-threshold} stroke="#ef4444" strokeDasharray="5 5" label={{ value: `-${threshold}% OOT Threshold`, position: 'right', fill: '#ef4444', fontSize: 11 }} />
          <ReferenceLine y={0} stroke="#6b7280" strokeWidth={2} />
          <Bar dataKey="percentChange" name="% Change" radius={[8, 8, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getBarColor(entry.percentChange)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">OOT Detection Criteria</h4>
        <ul className="text-xs text-blue-800 space-y-1">
          <li>• <strong>Green Bars:</strong> Normal variation - within {threshold}% threshold</li>
          <li>• <strong>Orange Bars:</strong> Warning - approaching OOT threshold</li>
          <li>• <strong>Red Bars:</strong> OOT detected - exceeds {threshold}% threshold, requires investigation</li>
        </ul>
      </div>
    </div>
  );
}
