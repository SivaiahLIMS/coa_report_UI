import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Typography,
  Alert,
  CircularProgress,
  SelectChangeEvent,
  Chip,
} from '@mui/material';
import { BarChart3, FileDown, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportToPDF, printChart, getClientIPAddress } from '../utils/exportUtils';
import { calculateYAxisDomain, formatYAxisTick } from '../utils/chartUtils';
import ChartExportHeader from '../components/ChartExportHeader';

interface FilterOptions {
  productNames: string[];
  specifications: string[];
  batchNumbers: string[];
  storageConditions: string[];
  sampleOrientations: string[];
}

interface ChartDataPoint {
  period: string;
  [key: string]: any;
}

interface TestResultRow {
  sNo: string;
  testName: string;
  specification: string;
  specificationVersion: string;
  batchData: Record<string, Record<string, string>>;
  numeric: boolean;
}

interface BatchComparisonData {
  schedulePeriods: string[];
  testResultRows: TestResultRow[];
  metadata: Record<string, any>;
  batches: string[];
}

const CHART_COLORS = [
  '#1976d2',
  '#d32f2f',
  '#388e3c',
  '#f57c00',
  '#7b1fa2',
  '#0097a7',
  '#c2185b',
  '#5d4037',
  '#1565c0',
  '#e91e63',
];

const BatchComparisonPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [reportData, setReportData] = useState<BatchComparisonData | null>(null);

  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedSpecification, setSelectedSpecification] = useState('');
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [selectedStorageCondition, setSelectedStorageCondition] = useState('');
  const [selectedOrientation, setSelectedOrientation] = useState('');
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  const fetchFilterOptions = async (productName?: string) => {
    try {
      const url = productName
        ? `/stability-reports/filter-options?productName=${encodeURIComponent(productName)}`
        : '/stability-reports/filter-options';
      const response = await api.get(url);
      setFilterOptions(response.data);
    } catch (err: any) {
      console.error('Error fetching filter options:', err);
      setError(err.response?.data?.message || 'Failed to fetch filter options');
    }
  };

  const handleGenerateReport = async () => {
    if (!selectedProduct) {
      setError('Please select a product name');
      return;
    }

    if (selectedBatches.length === 0) {
      setError('Please select at least one batch number');
      return;
    }

    setLoading(true);
    setError(null);
    setReportData(null);

    try {
      const response = await api.post('/stability-reports/batch-comparison', {
        productName: selectedProduct,
        specification: selectedSpecification || undefined,
        batchNumbers: selectedBatches,
        storageCondition: selectedStorageCondition || undefined,
        sampleOrientation: selectedOrientation || undefined,
      });

      setReportData(response.data);
    } catch (err: any) {
      console.error('Error generating report:', err);
      setError(err.response?.data?.message || 'Failed to generate batch comparison report');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedProduct('');
    setSelectedSpecification('');
    setSelectedBatches([]);
    setSelectedStorageCondition('');
    setSelectedOrientation('');
    setReportData(null);
    setError(null);
    setCurrentPage(0);
  };

  const handleExportPDF = async () => {
    try {
      const ipAddress = await getClientIPAddress();
      await exportToPDF('batch-comparison-charts', {
        filename: `${selectedProduct.toLowerCase().replace(/\s+/g, '_')}_comparison_${new Date().getTime()}.pdf`,
        productName: selectedProduct,
        batchNumber: selectedBatches.join(', '),
        storageCondition: selectedStorageCondition || 'All',
        reportType: 'Comparison Report',
        companyName: user?.companyName,
        branchName: user?.branchName,
        username: user?.username,
        ipAddress: ipAddress,
      });
      setError(null);
    } catch (error) {
      setError('Failed to export PDF');
    }
  };

  const handlePrint = async () => {
    try {
      const ipAddress = await getClientIPAddress();
      printChart('batch-comparison-charts', {
        username: user?.username,
        ipAddress: ipAddress,
      });
    } catch (error) {
      setError('Failed to print');
    }
  };

  const transformDataForChart = (row: TestResultRow): ChartDataPoint[] => {
    if (!reportData) return [];

    const chartData: ChartDataPoint[] = reportData.schedulePeriods.map((period) => {
      const dataPoint: ChartDataPoint = { period };

      reportData.batches.forEach((batch) => {
        const result = row.batchData?.[batch]?.[period];
        if (result) {
          const numericValue = parseFloat(result.replace(/[^0-9.-]/g, ''));
          dataPoint[batch] = isNaN(numericValue) ? null : numericValue;
          dataPoint[`${batch}_original`] = result;
        } else {
          dataPoint[batch] = null;
          dataPoint[`${batch}_original`] = 'N/A';
        }
      });

      return dataPoint;
    });

    return chartData;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <BarChart3 size={32} style={{ marginRight: '12px', color: '#1976d2' }} />
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#1a237e' }}>
          Batch Comparison Analysis
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Select Report Criteria
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Compare test results across multiple batches for the same product
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <FormControl fullWidth required>
              <InputLabel>Product Name</InputLabel>
              <Select
                value={selectedProduct}
                onChange={(e: SelectChangeEvent) => {
                  const product = e.target.value;
                  setSelectedProduct(product);
                  setSelectedBatches([]);
                  setSelectedSpecification('');
                  setSelectedStorageCondition('');
                  setSelectedOrientation('');
                  if (product) {
                    fetchFilterOptions(product);
                  } else {
                    fetchFilterOptions();
                  }
                }}
                label="Product Name"
              >
                {filterOptions?.productNames.map((product) => (
                  <MenuItem key={product} value={product}>
                    {product}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Specification</InputLabel>
              <Select
                value={selectedSpecification}
                onChange={(e: SelectChangeEvent) => setSelectedSpecification(e.target.value)}
                label="Specification"
              >
                <MenuItem value="">All</MenuItem>
                {filterOptions?.specifications.map((spec) => (
                  <MenuItem key={spec} value={spec}>
                    {spec}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth required>
              <InputLabel>Batch Numbers</InputLabel>
              <Select
                multiple
                value={selectedBatches}
                onChange={(e: SelectChangeEvent<string[]>) => {
                  const value = e.target.value;
                  setSelectedBatches(typeof value === 'string' ? value.split(',') : value);
                }}
                label="Batch Numbers"
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => (
                      <Chip key={value} label={value} size="small" />
                    ))}
                  </Box>
                )}
              >
                {filterOptions?.batchNumbers
                  .filter((batch) => {
                    if (!selectedProduct) return true;
                    return true;
                  })
                  .map((batch) => (
                    <MenuItem key={batch} value={batch}>
                      {batch}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Storage Condition</InputLabel>
              <Select
                value={selectedStorageCondition}
                onChange={(e: SelectChangeEvent) => setSelectedStorageCondition(e.target.value)}
                label="Storage Condition"
              >
                <MenuItem value="">All</MenuItem>
                {filterOptions?.storageConditions.map((condition) => (
                  <MenuItem key={condition} value={condition}>
                    {condition}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
            <Button
              variant="contained"
              onClick={handleGenerateReport}
              disabled={loading || !selectedProduct || selectedBatches.length === 0}
              sx={{ textTransform: 'none' }}
            >
              {loading ? <CircularProgress size={24} /> : 'Generate Comparison'}
            </Button>
            <Button
              variant="outlined"
              onClick={handleReset}
              disabled={loading}
              sx={{ textTransform: 'none' }}
            >
              Reset
            </Button>
          </Box>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {reportData && reportData.testResultRows && reportData.testResultRows.length > 0 && (
        <Box>
          <Box sx={{ display: 'flex', gap: 2, mb: 3, justifyContent: 'flex-end' }}>
            <Button
              variant="outlined"
              startIcon={<FileDown size={18} />}
              onClick={handleExportPDF}
              size="small"
            >
              Export to PDF
            </Button>
            <Button
              variant="outlined"
              startIcon={<Printer size={18} />}
              onClick={handlePrint}
              size="small"
            >
              Print
            </Button>
          </Box>

          <Box id="batch-comparison-charts">
            {(() => {
              const numericTests = reportData.testResultRows.filter((row) => row.numeric);
              const totalPages = numericTests.length;

              if (totalPages === 0) {
                return (
                  <Alert severity="info" sx={{ mb: 3 }}>
                    No numeric test results found to display trends. Only tests with numeric values can be charted.
                  </Alert>
                );
              }

              return (
                <>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                    <Button
                      variant="outlined"
                      startIcon={<ChevronLeft size={18} />}
                      onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                      disabled={currentPage === 0}
                      sx={{ textTransform: 'none' }}
                    >
                      Previous
                    </Button>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        Test {currentPage + 1} of {totalPages}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {numericTests[currentPage]?.testName}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      endIcon={<ChevronRight size={18} />}
                      onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                      disabled={currentPage === totalPages - 1}
                      sx={{ textTransform: 'none' }}
                    >
                      Next
                    </Button>
                  </Box>

                  <Box data-charts-section>
                    {(() => {
                      const row = numericTests[currentPage];
                      const index = currentPage;
                      const chartData = transformDataForChart(row);
                      const hasData = chartData.some((d) =>
                        reportData.batches.some((batch) => d[batch] !== null)
                      );

                      if (!hasData) {
                        return (
                          <Alert key={index} severity="warning" sx={{ mb: 2 }}>
                            <strong>{row.testName}:</strong> No numeric data available for this test
                          </Alert>
                        );
                      }

                      const allValues = chartData.flatMap((d) =>
                        reportData.batches.map((batch) => ({ value: d[batch] }))
                      );
                      const yAxisDomain = calculateYAxisDomain(allValues, row.specification);

                      return (
                        <Paper
                          key={index}
                          sx={{
                            p: 3,
                            mb: 3,
                            boxShadow: 3,
                            '@media print': {
                              pageBreakBefore: 'always',
                              pageBreakInside: 'avoid',
                              boxShadow: 'none',
                              border: 'none'
                            }
                          }}
                          data-chart
                        >
                          <Box sx={{ mb: 2, pb: 2, borderBottom: '2px solid #333' }}>
                            <Typography variant="h5" sx={{ fontWeight: 700, textAlign: 'center', mb: 1 }}>
                              Comparison Report
                            </Typography>
                            <Box sx={{ mt: 1 }}>
                              <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                <strong>Company:</strong> {user?.companyName}
                              </Typography>
                              <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                <strong>Branch:</strong> {user?.branchName}
                              </Typography>
                              <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                <strong>Product:</strong> {reportData.metadata?.productName || selectedProduct}
                              </Typography>
                              <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                <strong>Batch:</strong> {selectedBatches.join(', ')}
                              </Typography>
                              <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                <strong>Storage Condition:</strong> {selectedStorageCondition || 'All'}
                              </Typography>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                                <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                  <strong>Generated:</strong> {new Date().toLocaleString()}
                                </Typography>
                                <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                  <strong>Page</strong> {index + 1}
                                </Typography>
                              </Box>
                            </Box>
                          </Box>

                          <Box sx={{ mb: 2 }}>
                            <Typography variant="h6" sx={{ color: '#1565c0', fontWeight: 600 }}>
                              {row.testName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Specification: {row.specification}
                            </Typography>
                          </Box>

                          <ResponsiveContainer width="100%" height={400}>
                            <LineChart data={chartData} margin={{ top: 30, right: 30, left: 20, bottom: 30 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                              <XAxis
                                dataKey="period"
                                label={{
                                  value: 'Stability Period',
                                  position: 'insideBottom',
                                  offset: -10,
                                }}
                                tick={{ fontSize: 12 }}
                              />
                              <YAxis
                                domain={yAxisDomain}
                                tickFormatter={formatYAxisTick}
                                label={{
                                  value: 'Test Result Value',
                                  angle: -90,
                                  position: 'insideLeft',
                                }}
                                tick={{ fontSize: 12 }}
                              />
                              <Tooltip
                                content={({ active, payload }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                      <Paper sx={{ p: 2, border: '1px solid #1976d2' }}>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                          <strong>Period:</strong> {data.period}
                                        </Typography>
                                        {reportData.batches.map((batch) => (
                                          <Typography
                                            key={batch}
                                            variant="body2"
                                            sx={{
                                              color: CHART_COLORS[reportData.batches.indexOf(batch) % CHART_COLORS.length],
                                            }}
                                          >
                                            <strong>{batch}:</strong> {data[`${batch}_original`] || 'N/A'}
                                          </Typography>
                                        ))}
                                        <Typography
                                          variant="body2"
                                          sx={{ fontSize: '0.85rem', color: 'text.secondary', mt: 1 }}
                                        >
                                          <strong>Specification:</strong> {row.specification}
                                        </Typography>
                                      </Paper>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Legend wrapperStyle={{ paddingTop: '20px' }} />
                              {reportData.batches.map((batch, batchIndex) => (
                                <Line
                                  key={batch}
                                  type="monotone"
                                  dataKey={batch}
                                  stroke={CHART_COLORS[batchIndex % CHART_COLORS.length]}
                                  strokeWidth={3}
                                  dot={{
                                    fill: CHART_COLORS[batchIndex % CHART_COLORS.length],
                                    r: 6,
                                    strokeWidth: 2,
                                    stroke: '#fff',
                                  }}
                                  activeDot={{ r: 8 }}
                                  name={batch}
                                  connectNulls
                                  label={({ x, y, value, payload }: any) => {
                                    if (value === null || value === undefined || !payload) return null;
                                    const formattedValue = payload[`${batch}_original`];
                                    return (
                                      <text
                                        x={x}
                                        y={y - 10}
                                        fill={CHART_COLORS[batchIndex % CHART_COLORS.length]}
                                        fontSize="11"
                                        fontWeight="600"
                                        textAnchor="middle"
                                      >
                                        {formattedValue}
                                      </text>
                                    );
                                  }}
                                />
                              ))}
                            </LineChart>
                          </ResponsiveContainer>

                          <Box
                            sx={{
                              mt: 3,
                              pt: 2,
                              borderTop: '1px solid #ccc',
                              '@media print': {
                                position: 'absolute',
                                bottom: '10mm',
                                left: 0,
                                right: 0,
                                paddingLeft: '15mm',
                                paddingRight: '15mm'
                              }
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                fontSize: '0.7rem',
                                fontStyle: 'italic',
                                color: '#555',
                                textAlign: 'center',
                                mb: 0.5
                              }}
                            >
                              This document is electronically generated and does not require a signature for validation.
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#666' }}>
                              {reportData.metadata?.createdBy && (
                                <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                  Uploaded by: {reportData.metadata.createdBy}
                                </Typography>
                              )}
                              <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                {new Date().toLocaleString()}
                              </Typography>
                            </Box>
                          </Box>
                        </Paper>
                      );
                    })()}
                  </Box>
                </>
              );
            })()}
          </Box>
        </Box>
      )}

      {reportData && reportData.testResultRows && reportData.testResultRows.length === 0 && (
        <Alert severity="info">No test results found for the selected criteria.</Alert>
      )}
    </Box>
  );
};

export default BatchComparisonPage;
