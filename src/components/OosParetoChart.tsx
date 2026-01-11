import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

interface ParetoData {
  testName: string;
  oosCount: number;
  totalTestCount: number;
  oosRate: number;
  cumulativePercent: number;
}

interface OosParetoChartProps {
  data: ParetoData[];
  title?: string;
  height?: number;
}

export function OosParetoChart({
  data,
  title = 'OOS Pareto Analysis',
  height = 500
}: OosParetoChartProps) {
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-300 rounded shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{data.testName}</p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-gray-600">OOS Count:</span>{' '}
              <span className="font-medium text-red-600">{data.oosCount}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-600">Total Tests:</span>{' '}
              <span className="font-medium">{data.totalTestCount}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-600">OOS Rate:</span>{' '}
              <span className="font-medium text-orange-600">{data.oosRate.toFixed(1)}%</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-600">Cumulative:</span>{' '}
              <span className="font-medium text-blue-600">{data.cumulativePercent.toFixed(1)}%</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 20, right: 60, left: 20, bottom: 100 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="testName"
            angle={-45}
            textAnchor="end"
            height={120}
            tick={{ fontSize: 11 }}
            interval={0}
          />
          <YAxis
            yAxisId="left"
            label={{ value: 'OOS Count', angle: -90, position: 'insideLeft' }}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 100]}
            label={{ value: 'Cumulative %', angle: 90, position: 'insideRight' }}
            tick={{ fontSize: 12 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            content={() => (
              <div className="flex items-center justify-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span>OOS Count</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-blue-600"></div>
                  <span>Cumulative %</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-amber-500" style={{ borderTop: '2px dashed' }}></div>
                  <span>80% Threshold</span>
                </div>
              </div>
            )}
          />
          <ReferenceLine
            yAxisId="right"
            y={80}
            stroke="#f59e0b"
            strokeDasharray="5 5"
            strokeWidth={2}
            label={{
              value: '80% Rule',
              position: 'right',
              fill: '#f59e0b',
              fontSize: 11,
              fontWeight: 'bold'
            }}
          />
          <Bar
            yAxisId="left"
            dataKey="oosCount"
            fill="#dc2626"
            name="OOS Count"
            radius={[8, 8, 0, 0]}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="cumulativePercent"
            stroke="#2563eb"
            strokeWidth={3}
            dot={{ fill: '#2563eb', r: 5 }}
            name="Cumulative %"
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="text-sm font-semibold text-blue-900 mb-2">Pareto Principle (80/20 Rule)</h4>
          <p className="text-xs text-blue-800">
            The Pareto chart helps identify the vital few causes. Typically, 80% of OOS results come from 20% of tests.
            Focus quality improvement efforts on tests left of the 80% line for maximum impact.
          </p>
        </div>

        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <h4 className="text-sm font-semibold text-red-900 mb-2">Action Items</h4>
          <ul className="text-xs text-red-800 space-y-1">
            <li>• <strong>High Priority:</strong> Tests above 80% cumulative line</li>
            <li>• <strong>Root Cause Analysis:</strong> Investigate top contributing tests</li>
            <li>• <strong>Process Improvement:</strong> Implement CAPA for frequent OOS</li>
          </ul>
        </div>
      </div>

      {data.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>No OOS data available for the selected time period</p>
        </div>
      )}
    </div>
  );
}
