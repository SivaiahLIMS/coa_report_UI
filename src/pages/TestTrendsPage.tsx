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
  Autocomplete,
  TextField,
} from '@mui/material';
import { TrendingUp, FileDown, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportToPDF, printChart, printSingleChart, getClientIPAddress } from '../utils/exportUtils';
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
  value: number | null;
  originalResult: string;
}

interface TestResultRow {
  testName: string;
  specification: string;
  specificationVersion: string;
  periodResults: Record<string, string>;
  periodSpecifications: Record<string, string>;
  numeric: boolean;
  chartData: ChartDataPoint[];
}

interface StabilityReportData {
  schedulePeriods: string[];
  testResultRows: TestResultRow[];
  metadata: Record<string, any>;
}

const TestTrendsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [reportData, setReportData] = useState<StabilityReportData | null>(null);

  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedSpecification, setSelectedSpecification] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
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

    setLoading(true);
    setError(null);
    setReportData(null);

    try {
      const response = await api.post('/stability-reports/generate', {
        productName: selectedProduct,
        specification: selectedSpecification || undefined,
        batchNumber: selectedBatch || undefined,
        storageCondition: selectedStorageCondition || undefined,
        sampleOrientation: selectedOrientation || undefined,
      });

      setReportData(response.data);
      console.log('Report Data:', response.data);
      console.log('Test Rows:', response.data.testResultRows);
      console.log('Numeric Tests:', response.data.testResultRows?.filter((row: TestResultRow) => row.numeric));
    } catch (err: any) {
      console.error('Error generating report:', err);
      setError(err.response?.data?.message || 'Failed to generate stability report');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedProduct('');
    setSelectedSpecification('');
    setSelectedBatch('');
    setSelectedStorageCondition('');
    setSelectedOrientation('');
    setReportData(null);
    setError(null);
    setCurrentPage(0);
  };

  const handleExportPDF = async () => {
    try {
      const ipAddress = await getClientIPAddress();
      await exportToPDF('test-trends-charts', {
        filename: `${selectedProduct}_test_trends_${new Date().getTime()}.pdf`,
        productName: selectedProduct,
        batchNumber: selectedBatch || 'All',
        storageCondition: selectedStorageCondition || 'All',
        reportType: 'Test Result Trends',
        companyName: user?.companyName,
        branchName: user?.branchName,
        username: user?.username || user?.email,
        ipAddress,
      });
      setError(null);
    } catch (error) {
      setError('Failed to export PDF');
    }
  };

  const handlePrint = async () => {
    try {
      const ipAddress = await getClientIPAddress();
      printChart('test-trends-charts', {
        username: user?.username || user?.email,
        ipAddress,
      });
    } catch (error) {
      setError('Failed to print');
    }
  };

  const handlePrintSingleChart = async (testName: string, specification: string, chartId: string) => {
    try {
      const ipAddress = await getClientIPAddress();
      const chartElement = document.getElementById(chartId);
      if (chartElement) {
        await printSingleChart(chartElement, testName, specification, {
          username: user?.username || user?.email,
          ipAddress,
        });
      }
    } catch (error) {
      setError('Failed to print chart');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <TrendingUp size={32} style={{ marginRight: '12px', color: '#1976d2' }} />
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#1a237e' }}>
          Test Result Trends
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Select Report Criteria
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            View individual test result trends across stability periods
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <Autocomplete
              fullWidth
              options={filterOptions?.productNames || []}
              value={selectedProduct || null}
              onChange={(_event, newValue) => {
                const product = newValue || '';
                setSelectedProduct(product);
                setSelectedBatch('');
                setSelectedSpecification('');
                setSelectedStorageCondition('');
                setSelectedOrientation('');
                if (product) {
                  fetchFilterOptions(product);
                } else {
                  fetchFilterOptions();
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Product Name"
                  required
                  placeholder="Search products..."
                />
              )}
            />

            <FormControl fullWidth>
              <InputLabel>Specification</InputLabel>
              <Select
                value={selectedSpecification}
                onChange={(e: SelectChangeEvent) => setSelectedSpecification(e.target.value)}
                label="Specification"
                disabled={!selectedProduct}
              >
                <MenuItem value="">{!selectedProduct ? 'Select Product first' : 'All'}</MenuItem>
                {filterOptions?.specifications.map((spec) => (
                  <MenuItem key={spec} value={spec}>
                    {spec}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Batch Number</InputLabel>
              <Select
                value={selectedBatch}
                onChange={(e: SelectChangeEvent) => setSelectedBatch(e.target.value)}
                label="Batch Number"
                disabled={!selectedProduct}
              >
                <MenuItem value="">{!selectedProduct ? 'Select Product first' : 'All'}</MenuItem>
                {filterOptions?.batchNumbers.map((batch) => (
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
                disabled={!selectedProduct}
              >
                <MenuItem value="">{!selectedProduct ? 'Select Product first' : 'All'}</MenuItem>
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
              disabled={loading || !selectedProduct}
              sx={{ textTransform: 'none' }}
            >
              {loading ? <CircularProgress size={24} /> : 'Generate Trends'}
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

          <Box id="test-trends-charts">
            <ChartExportHeader
              reportType="Test Result Trends"
              productName={reportData.metadata?.productName || selectedProduct}
              batchNumber={selectedBatch || 'All Batches'}
              storageCondition={selectedStorageCondition || 'All Storage Conditions'}
              specification={selectedSpecification || 'All Specifications'}
              companyName={user?.companyName}
              branchName={user?.branchName}
            />

            <Paper sx={{ p: 3, mb: 3, backgroundColor: '#e3f2fd' }}>
              <Typography variant="h6" sx={{ color: '#1565c0', fontWeight: 600 }}>
                Report Summary
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Product:</strong> {reportData.metadata?.productName || selectedProduct}
                </Typography>
                <Typography variant="body2">
                  <strong>Total Tests:</strong> {reportData.testResultRows.length}
                </Typography>
                <Typography variant="body2">
                  <strong>Numeric Tests:</strong> {reportData.testResultRows.filter(row => row.numeric).length}
                </Typography>
                <Typography variant="body2">
                  <strong>Periods:</strong> {reportData.schedulePeriods.join(', ')}
                </Typography>
              </Box>
            </Paper>

            <Typography variant="h5" gutterBottom sx={{ color: '#1a237e', fontWeight: 600, mb: 3 }}>
              Individual Test Result Trends (Baseline)
            </Typography>

          {(() => {
            const numericTests = reportData.testResultRows.filter(row => row.numeric);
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

                {(() => {
                  const row = numericTests[currentPage];
                  const index = currentPage;
                  const chartData = row.chartData.map(point => ({
                    period: point.period,
                    value: point.value,
                    originalResult: point.originalResult,
                    specification: row.periodSpecifications[point.period] || row.specification
                  }));

                  const hasData = chartData.some(d => d.value !== null);

                  if (!hasData) {
                    return (
                      <Alert key={index} severity="warning" sx={{ mb: 2 }}>
                        <strong>{row.testName}:</strong> No numeric data available for this test
                      </Alert>
                    );
                  }

                  const chartId = `chart-${index}`;

                  return (
                    <Paper key={index} sx={{ p: 3, mb: 3, boxShadow: 3 }} id={chartId}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Box>
                          <Typography variant="h6" sx={{ color: '#1565c0', fontWeight: 600 }}>
                            {row.testName}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Specification: {row.specification}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Printer size={16} />}
                          onClick={() => handlePrintSingleChart(row.testName, row.specification, chartId)}
                          sx={{ textTransform: 'none' }}
                        >
                          Print Chart
                        </Button>
                      </Box>
                      <ResponsiveContainer width="100%" height={400}>
                        <LineChart data={chartData} margin={{ top: 30, right: 30, left: 20, bottom: 30 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                          <XAxis
                            dataKey="period"
                            label={{ value: 'Stability Period (Baseline)', position: 'insideBottom', offset: -10 }}
                            tick={{ fontSize: 12 }}
                          />
                          <YAxis
                            label={{ value: 'Test Result Value', angle: -90, position: 'insideLeft' }}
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
                                    <Typography variant="body2" sx={{ color: '#1976d2' }}>
                                      <strong>Result:</strong> {data.originalResult || 'N/A'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ fontSize: '0.85rem', color: 'text.secondary', mt: 1 }}>
                                      <strong>Specification:</strong> {data.specification}
                                    </Typography>
                                  </Paper>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend wrapperStyle={{ paddingTop: '20px' }} />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#1976d2"
                            strokeWidth={3}
                            dot={{ fill: '#1976d2', r: 6, strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 8 }}
                            name="Test Result"
                            connectNulls
                            label={({ x, y, value, index }) => {
                              if (index === undefined || y === undefined || typeof y !== 'number') return null;
                              const point = chartData[index];
                              if (point && point.originalResult) {
                                return (
                                  <text
                                    x={x}
                                    y={y - 10}
                                    textAnchor="middle"
                                    fill="#1565c0"
                                    fontSize={11}
                                    fontWeight={600}
                                  >
                                    {point.originalResult}
                                  </text>
                                );
                              }
                              return null;
                            }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </Paper>
                  );
                })()}
              </>
            );
          })()}
          </Box>
        </Box>
      )}

      {reportData && reportData.testResultRows && reportData.testResultRows.length === 0 && (
        <Alert severity="info">
          No test results found for the selected criteria.
        </Alert>
      )}
    </Box>
  );
};

export default TestTrendsPage;
