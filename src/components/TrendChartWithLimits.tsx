import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Area, ComposedChart, Scatter } from 'recharts';

interface TrendDataPoint {
  period: string;
  value: number;
  predicted?: boolean;
  confidenceLower?: number;
  confidenceUpper?: number;
  ootStatus?: string;
}

interface TrendChartWithLimitsProps {
  data: TrendDataPoint[];
  title: string;
  specLowerLimit?: number;
  specUpperLimit?: number;
  ootLowerLimit?: number;
  ootUpperLimit?: number;
  targetValue?: number;
  unit?: string;
  height?: number;
  showPrediction?: boolean;
}

export function TrendChartWithLimits({
  data,
  title,
  specLowerLimit,
  specUpperLimit,
  ootLowerLimit,
  ootUpperLimit,
  targetValue,
  unit = '',
  height = 400,
  showPrediction = true
}: TrendChartWithLimitsProps) {
  const historicalData = data.filter(d => !d.predicted);
  const predictedData = showPrediction ? data.filter(d => d.predicted) : [];
  const lastHistorical = historicalData[historicalData.length - 1];

  const allPredictedData = showPrediction && lastHistorical && predictedData.length > 0
    ? [lastHistorical, ...predictedData]
    : [];

  const getPointColor = (status?: string) => {
    switch (status) {
      case 'OOS': return '#dc2626';
      case 'OOT': return '#f59e0b';
      case 'OOT_WARNING': return '#fbbf24';
      default: return '#10b981';
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-300 rounded shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">
            {data.period}
            {data.predicted && <span className="ml-2 text-xs text-purple-600">(Predicted)</span>}
          </p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-gray-600">Value:</span>{' '}
              <span className="font-medium">{data.value?.toFixed(2)} {unit}</span>
            </p>
            {data.confidenceLower && data.confidenceUpper && (
              <p className="text-xs text-gray-500">
                95% CI: {data.confidenceLower.toFixed(2)} - {data.confidenceUpper.toFixed(2)} {unit}
              </p>
            )}
            {specLowerLimit && specUpperLimit && (
              <>
                <p className="text-xs text-gray-600 mt-2">
                  Spec Range: {specLowerLimit} - {specUpperLimit} {unit}
                </p>
                {data.value < specLowerLimit || data.value > specUpperLimit ? (
                  <p className="text-xs text-red-600 font-semibold">⚠️ OOS: Outside specification</p>
                ) : ootLowerLimit && ootUpperLimit && (data.value < ootLowerLimit || data.value > ootUpperLimit) ? (
                  <p className="text-xs text-orange-600 font-semibold">⚠️ OOT: Requires investigation</p>
                ) : (
                  <p className="text-xs text-green-600 font-semibold">✓ Within specification</p>
                )}
              </>
            )}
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
        <ComposedChart margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="period"
            angle={-45}
            textAnchor="end"
            height={80}
            tick={{ fontSize: 12 }}
            domain={['dataMin', 'dataMax']}
          />
          <YAxis
            label={{ value: `Value (${unit})`, angle: -90, position: 'insideLeft' }}
            tick={{ fontSize: 12 }}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />

          {specUpperLimit !== undefined && (
            <ReferenceLine
              y={specUpperLimit}
              stroke="#dc2626"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{
                value: `USL: ${specUpperLimit}`,
                position: 'right',
                fill: '#dc2626',
                fontSize: 11,
                fontWeight: 'bold'
              }}
            />
          )}

          {specLowerLimit !== undefined && (
            <ReferenceLine
              y={specLowerLimit}
              stroke="#dc2626"
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{
                value: `LSL: ${specLowerLimit}`,
                position: 'right',
                fill: '#dc2626',
                fontSize: 11,
                fontWeight: 'bold'
              }}
            />
          )}

          {ootUpperLimit !== undefined && ootUpperLimit !== specUpperLimit && (
            <ReferenceLine
              y={ootUpperLimit}
              stroke="#f59e0b"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              label={{
                value: `OOT Upper: ${ootUpperLimit}`,
                position: 'right',
                fill: '#f59e0b',
                fontSize: 10
              }}
            />
          )}

          {ootLowerLimit !== undefined && ootLowerLimit !== specLowerLimit && (
            <ReferenceLine
              y={ootLowerLimit}
              stroke="#f59e0b"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              label={{
                value: `OOT Lower: ${ootLowerLimit}`,
                position: 'right',
                fill: '#f59e0b',
                fontSize: 10
              }}
            />
          )}

          {targetValue !== undefined && (
            <ReferenceLine
              y={targetValue}
              stroke="#10b981"
              strokeWidth={1}
              strokeDasharray="2 2"
              label={{
                value: `Target: ${targetValue}`,
                position: 'right',
                fill: '#10b981',
                fontSize: 10
              }}
            />
          )}

          {showPrediction && allPredictedData.length > 0 && (
            <>
              <Area
                data={allPredictedData}
                type="monotone"
                dataKey="confidenceUpper"
                stroke="none"
                fill="#c084fc"
                fillOpacity={0.2}
              />
              <Area
                data={allPredictedData}
                type="monotone"
                dataKey="confidenceLower"
                stroke="none"
                fill="#c084fc"
                fillOpacity={0.2}
              />
              <Line
                data={allPredictedData}
                type="monotone"
                dataKey="value"
                stroke="#9333ea"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: '#9333ea', r: 4 }}
                name="Predicted"
              />
            </>
          )}

          <Line
            data={historicalData}
            type="monotone"
            dataKey="value"
            stroke="#2563eb"
            strokeWidth={3}
            dot={(props: any) => {
              const { cx, cy, payload } = props;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={6}
                  fill={getPointColor(payload.ootStatus)}
                  stroke="white"
                  strokeWidth={2}
                />
              );
            }}
            name="Actual"
          />

          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            content={() => (
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-600 rounded-full border-2 border-white"></div>
                  <span>Actual Values</span>
                </div>
                {showPrediction && allPredictedData.length > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-600 rounded-full border-2 border-white"></div>
                    <span>Predicted</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-red-600" style={{ borderTop: '2px dashed' }}></div>
                  <span>Spec Limits</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-0.5 bg-orange-500" style={{ borderTop: '1px dashed' }}></div>
                  <span>OOT Limits</span>
                </div>
              </div>
            )}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {(specLowerLimit !== undefined || specUpperLimit !== undefined) && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <h4 className="text-sm font-semibold text-red-900 mb-2">Specification Limits</h4>
            <div className="text-xs text-red-800 space-y-1">
              {specLowerLimit !== undefined && <p>LSL (Lower): {specLowerLimit} {unit}</p>}
              {specUpperLimit !== undefined && <p>USL (Upper): {specUpperLimit} {unit}</p>}
              <p className="text-xs text-red-700 italic mt-1">Values outside these limits are OOS</p>
            </div>
          </div>
        )}

        {(ootLowerLimit !== undefined || ootUpperLimit !== undefined) && (
          <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <h4 className="text-sm font-semibold text-orange-900 mb-2">OOT Warning Limits</h4>
            <div className="text-xs text-orange-800 space-y-1">
              {ootLowerLimit !== undefined && <p>OOT Lower: {ootLowerLimit} {unit}</p>}
              {ootUpperLimit !== undefined && <p>OOT Upper: {ootUpperLimit} {unit}</p>}
              <p className="text-xs text-orange-700 italic mt-1">Trend investigation required</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
