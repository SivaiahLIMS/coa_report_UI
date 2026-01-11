import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
  CircularProgress,
  SelectChangeEvent,
  Chip,
  FormControlLabel,
  Checkbox,
  Tabs,
  Tab,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Radio,
  RadioGroup,
  FormLabel,
} from '@mui/material';
import { TrendingUp, BarChart3, FileDown, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { reportService } from '../services/api';
import { ComparisonResponse, PredictionResponse, FilterOptionsResponse } from '../types';
import { exportToPDF, printChart } from '../utils/exportUtils';
import ChartExportHeader from '../components/ChartExportHeader';
import { useAuth } from '../context/AuthContext';

const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [productNames, setProductNames] = useState<string[]>([]);
  const [batchNumbers, setBatchNumbers] = useState<string[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [selectedStorage, setSelectedStorage] = useState<string>('');
  const [selectedTestName, setSelectedTestName] = useState<string>('');
  const [selectedMarket, setSelectedMarket] = useState<string>('');
  const [selectedPosition, setSelectedPosition] = useState<string>('');
  const [packType, setPackType] = useState<string>('packingType');
  const [packValue, setPackValue] = useState<string>('');
  const [selectedStations, setSelectedStations] = useState<string[]>([]);
  const [invert, setInvert] = useState(false);

  const [comparisonData, setComparisonData] = useState<ComparisonResponse | null>(null);
  const [predictionData, setPredictionData] = useState<PredictionResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [currentComparisonPage, setCurrentComparisonPage] = useState(0);
  const [currentPredictionPage, setCurrentPredictionPage] = useState(0);

  useEffect(() => {
    loadProductNames();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      loadBatchNumbers();
      loadFilterOptions();
    }
  }, [selectedProduct]);

  const loadProductNames = async () => {
    try {
      const data = await reportService.getProductNames();
      const sortedData = data.sort((a, b) => a.localeCompare(b));
      setProductNames(sortedData);
    } catch (error) {
      console.error('Error loading product names:', error);
    }
  };

  const loadBatchNumbers = async () => {
    try {
      const data = await reportService.getBatchNumbersByProduct(selectedProduct);
      setBatchNumbers(data);
    } catch (error) {
      console.error('Error loading batch numbers:', error);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const data = await reportService.getFilterOptions(selectedProduct);
      setFilterOptions(data);
    } catch (error) {
      console.error('Error loading filter options:', error);
    }
  };

  const handleCompare = async () => {
    if (!selectedProduct) {
      setMessage({ type: 'error', text: 'Please select a product' });
      return;
    }

    setLoading(true);
    setMessage(null);
    setCurrentComparisonPage(0);

    try {
      const data = await reportService.compareReports(
        selectedProduct,
        selectedBatches.length > 0 ? selectedBatches : undefined,
        selectedStorage || undefined,
        selectedTestName || undefined,
        undefined,
        selectedMarket || undefined,
        selectedPosition || undefined,
        packValue ? packType : undefined,
        packValue || undefined,
        selectedStations.length > 0 ? selectedStations : undefined,
        invert
      );
      setComparisonData(data);
      setMessage({ type: 'success', text: 'Comparison data loaded successfully!' });
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.response?.data || 'Error loading comparison data',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrediction = async () => {
    if (!selectedProduct) {
      setMessage({ type: 'error', text: 'Please select a product' });
      return;
    }

    setLoading(true);
    setMessage(null);
    setCurrentPredictionPage(0);

    try {
      const data = await reportService.getPrediction(selectedProduct, selectedStorage || undefined);
      setPredictionData(data);
      setMessage({ type: 'success', text: 'Prediction data loaded successfully!' });
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.response?.data || 'Error loading prediction data. Need at least 2 reports.',
      });
    } finally {
      setLoading(false);
    }
  };

  const generateComparisonChartData = (testName: string) => {
    if (!comparisonData) return [];

    const chartData: any[] = [];
    const stations = comparisonData.stations || [];

    comparisonData.batches.forEach((batch) => {
      const dataPoint: any = {
        batch: batch.batchNumber,
        mfgDate: batch.mfgDate,
      };

      stations.forEach((station) => {
        const stationData = batch.stationData?.[station];
        const testValue = stationData?.testResults?.[testName];
        dataPoint[station] = testValue?.numericValue || null;
      });

      chartData.push(dataPoint);
    });

    return chartData;
  };

  const generatePredictionChartData = (prediction: PredictionResponse['predictions'][0]) => {
    const historical = prediction.historicalData.map((point) => ({
      batch: point.schedulePeriod || (point.monthsFromStart === 0 ? 'Initial' : `${point.monthsFromStart} month`),
      value: point.value,
      isPredicted: false,
      type: 'Historical',
      batchNumber: point.batchNumber,
      monthsFromStart: point.monthsFromStart,
    }));

    const predicted = prediction.predictedData.map((point) => {
      return {
        batch: point.schedulePeriod || `${point.monthsFromStart} month`,
        value: point.value,
        isPredicted: true,
        type: 'Predicted',
        batchNumber: point.batchNumber,
        monthsFromStart: point.monthsFromStart,
      };
    });

    return [...historical, ...predicted];
  };

  const STATION_COLORS: Record<string, string> = {
    'Initial': '#1976d2',
    'Initially': '#1976d2',
    '1M': '#dc004e',
    '2M': '#388e3c',
    '3M': '#f57c00',
    '6M': '#7b1fa2',
    '9M': '#0097a7',
    '12M': '#c2185b',
    '18M': '#5d4037',
    '24M': '#1565c0',
  };

  const getStationColor = (station: string): string => {
    return STATION_COLORS[station] || '#' + Math.floor(Math.random()*16777215).toString(16);
  };

  const handleExportPDF = async () => {
    const chartType = activeTab === 0 ? 'comparison' : 'prediction';
    try {
      await exportToPDF(`analytics-${chartType}-charts`, {
        filename: `${selectedProduct}_${chartType}_${new Date().getTime()}.pdf`,
        productName: selectedProduct,
        batchNumber: selectedBatches.join(', ') || 'All',
        storageCondition: selectedStorage || 'All',
        reportType: chartType === 'comparison' ? 'Comparison Report' : 'Prediction Report',
        companyName: user?.companyName,
        branchName: user?.branchName,
      });
      setMessage({ type: 'success', text: 'PDF exported successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to export PDF' });
    }
  };

  const handlePrint = () => {
    const chartType = activeTab === 0 ? 'comparison' : 'prediction';
    try {
      printChart(`analytics-${chartType}-charts`);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to print' });
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <BarChart3 size={32} style={{ marginRight: 16 }} />
          <Box>
            <Typography variant="h4">Analytics & Predictions</Typography>
            <Typography variant="body2" color="text.secondary">
              Compare test results across batches and predict future trends
            </Typography>
          </Box>
        </Box>

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: 4 }}>
          <FormControl fullWidth>
            <InputLabel>Product Name</InputLabel>
            <Select
              value={selectedProduct}
              label="Product Name"
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setSelectedBatches([]);
                setSelectedStorage('');
                setSelectedTestName('');
                setSelectedMarket('');
                setSelectedPosition('');
                setPackValue('');
                setSelectedStations([]);
                setComparisonData(null);
                setPredictionData(null);
              }}
              MenuProps={{
                PaperProps: {
                  style: {
                    maxHeight: 400,
                  },
                },
              }}
            >
              {productNames.map((name) => (
                <MenuItem
                  key={name}
                  value={name}
                  sx={{
                    whiteSpace: 'normal',
                    wordWrap: 'break-word',
                    minHeight: '48px',
                    py: 1.5
                  }}
                >
                  {name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedProduct && filterOptions && (
            <>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Batch Numbers (Optional)</InputLabel>
                  <Select
                    multiple
                    value={selectedBatches}
                    label="Batch Numbers (Optional)"
                    onChange={(e) => setSelectedBatches(e.target.value as string[])}
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {batchNumbers.map((batch) => (
                      <MenuItem key={batch} value={batch}>
                        {batch}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Storage Condition (Optional)</InputLabel>
                  <Select
                    value={selectedStorage}
                    label="Storage Condition (Optional)"
                    onChange={(e) => setSelectedStorage(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    {filterOptions.storageConditions.map((condition) => (
                      <MenuItem key={condition} value={condition}>
                        {condition}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Test Name (Optional)</InputLabel>
                  <Select
                    value={selectedTestName}
                    label="Test Name (Optional)"
                    onChange={(e) => setSelectedTestName(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    {filterOptions.testNames.map((test) => (
                      <MenuItem key={test} value={test}>
                        {test}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Market (Optional)</InputLabel>
                  <Select
                    value={selectedMarket}
                    label="Market (Optional)"
                    onChange={(e) => setSelectedMarket(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    {filterOptions.markets.map((market) => (
                      <MenuItem key={market} value={market}>
                        {market}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Position (Optional)</InputLabel>
                  <Select
                    value={selectedPosition}
                    label="Position (Optional)"
                    onChange={(e) => setSelectedPosition(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    {filterOptions.positions.map((position) => (
                      <MenuItem key={position} value={position}>
                        {position}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box>
                <FormLabel component="legend">Pack (Optional)</FormLabel>
                <RadioGroup
                  row
                  value={packType}
                  onChange={(e) => {
                    setPackType(e.target.value);
                    setPackValue('');
                  }}
                >
                  <FormControlLabel value="packingType" control={<Radio />} label="Packing Type" />
                  <FormControlLabel value="packSize" control={<Radio />} label="Pack Size" />
                </RadioGroup>
                <FormControl fullWidth sx={{ mt: 1 }}>
                  <InputLabel>
                    {packType === 'packingType' ? 'Select Packing Type' : 'Select Pack Size'}
                  </InputLabel>
                  <Select
                    value={packValue}
                    label={packType === 'packingType' ? 'Select Packing Type' : 'Select Pack Size'}
                    onChange={(e) => setPackValue(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    {(packType === 'packingType' ? filterOptions.packingTypes : filterOptions.packSizes).map((pack) => (
                      <MenuItem key={pack} value={pack}>
                        {pack}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <FormControl fullWidth>
                <InputLabel>Stations (Optional)</InputLabel>
                <Select
                  multiple
                  value={selectedStations}
                  label="Stations (Optional)"
                  onChange={(e) => setSelectedStations(e.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {filterOptions.stations.map((station) => (
                    <MenuItem key={station} value={station}>
                      {station}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </>
          )}

          <FormControlLabel
            control={<Checkbox checked={invert} onChange={(e) => setInvert(e.target.checked)} />}
            label="Invert Values (multiply by -1)"
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2 }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleCompare}
              disabled={!selectedProduct || loading}
              startIcon={loading ? <CircularProgress size={20} /> : <BarChart3 size={20} />}
            >
              {loading ? 'Loading...' : 'Compare Batches'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={handlePrediction}
              disabled={!selectedProduct || loading}
              startIcon={loading ? <CircularProgress size={20} /> : <TrendingUp size={20} />}
            >
              {loading ? 'Loading...' : 'Generate Predictions'}
            </Button>
          </Box>
        </Box>

        <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Comparison Charts" />
          <Tab label="Prediction Charts" />
        </Tabs>

        <Box sx={{ mt: 4 }}>
          {activeTab === 0 && comparisonData && (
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

              <Box id="analytics-comparison-charts">
                <ChartExportHeader
                  reportType="Test Results Comparison"
                  productName={comparisonData.productName}
                  batchNumber={selectedBatches.join(', ') || 'All Batches'}
                  storageCondition={selectedStorage || 'All Storage Conditions'}
                  companyName={user?.companyName}
                  branchName={user?.branchName}
                />

                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 2 }}>
                  Comparing {comparisonData.batches.length} batch(es) across {comparisonData.stations.length} station(s)
                </Typography>

                {(() => {
                  const validTests = comparisonData.testNames.filter(testName => {
                    const chartData = generateComparisonChartData(testName);
                    return chartData.some((d) => comparisonData.stations.some(s => d[s] !== null));
                  });
                  const totalPages = validTests.length;

                  if (totalPages === 0) {
                    return <Alert severity="info">No data available to display</Alert>;
                  }

                  const testName = validTests[currentComparisonPage];
                  const chartData = generateComparisonChartData(testName);

                  return (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                        <Button
                          variant="outlined"
                          startIcon={<ChevronLeft size={18} />}
                          onClick={() => setCurrentComparisonPage(Math.max(0, currentComparisonPage - 1))}
                          disabled={currentComparisonPage === 0}
                          sx={{ textTransform: 'none' }}
                        >
                          Previous
                        </Button>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            Test {currentComparisonPage + 1} of {totalPages}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {testName}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          endIcon={<ChevronRight size={18} />}
                          onClick={() => setCurrentComparisonPage(Math.min(totalPages - 1, currentComparisonPage + 1))}
                          disabled={currentComparisonPage === totalPages - 1}
                          sx={{ textTransform: 'none' }}
                        >
                          Next
                        </Button>
                      </Box>

                      <Card sx={{ mb: 3 }}>
                        <CardContent>
                          <Typography variant="h6" gutterBottom sx={{ bgcolor: '#f57c00', color: 'white', p: 1, mb: 2 }}>
                            COMPARISON TREND - {testName}
                          </Typography>

                          <ResponsiveContainer width="100%" height={400}>
                            <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis
                                dataKey="batch"
                                label={{ value: 'Batch Number', position: 'insideBottom', offset: -5 }}
                              />
                              <YAxis
                                label={{ value: 'Test Value', angle: -90, position: 'insideLeft' }}
                              />
                              <Tooltip />
                              <Legend />
                              {comparisonData.stations.map((station) => (
                                <Line
                                  key={station}
                                  type="monotone"
                                  dataKey={station}
                                  stroke={getStationColor(station)}
                                  strokeWidth={2}
                                  dot={{ r: 4 }}
                                  name={station}
                                  connectNulls
                                />
                              ))}
                            </LineChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    </>
                  );
                })()}
              </Box>
            </Box>
          )}

          {activeTab === 1 && predictionData && (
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

              <Box id="analytics-prediction-charts">
                <ChartExportHeader
                  reportType="Prediction Analysis"
                  productName={predictionData.productName}
                  batchNumber="All Batches"
                  storageCondition={predictionData.storageCondition || 'All Storage Conditions'}
                  companyName={user?.companyName}
                  branchName={user?.branchName}
                />

                {(() => {
                  const totalPages = predictionData.predictions.length;
                  if (totalPages === 0) {
                    return <Alert severity="info">No predictions available</Alert>;
                  }

                  const prediction = predictionData.predictions[currentPredictionPage];
                  const chartData = generatePredictionChartData(prediction);

                  return (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                        <Button
                          variant="outlined"
                          startIcon={<ChevronLeft size={18} />}
                          onClick={() => setCurrentPredictionPage(Math.max(0, currentPredictionPage - 1))}
                          disabled={currentPredictionPage === 0}
                          sx={{ textTransform: 'none' }}
                        >
                          Previous
                        </Button>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            Test {currentPredictionPage + 1} of {totalPages}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {prediction.testName}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          endIcon={<ChevronRight size={18} />}
                          onClick={() => setCurrentPredictionPage(Math.min(totalPages - 1, currentPredictionPage + 1))}
                          disabled={currentPredictionPage === totalPages - 1}
                          sx={{ textTransform: 'none' }}
                        >
                          Next
                        </Button>
                      </Box>

                      <Card sx={{ mb: 3 }}>
                        <CardContent>
                          <Typography variant="h6" gutterBottom sx={{ bgcolor: '#1976d2', color: 'white', p: 1, mb: 2 }}>
                            PREDICTION - {prediction.testName}
                          </Typography>

                          <Box sx={{ mb: 2 }}>
                            <Typography variant="body2">
                              <strong>Trend:</strong> {prediction.trendDirection}
                            </Typography>
                            <Typography variant="body2">
                              <strong>Confidence:</strong> {(prediction.confidence * 100).toFixed(1)}%
                            </Typography>
                          </Box>

                          <ResponsiveContainer width="100%" height={400}>
                            <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="batch" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Line
                                type="monotone"
                                dataKey="value"
                                stroke="#1976d2"
                                strokeWidth={2}
                                dot={(props: any) => {
                                  const { cx, cy, payload } = props;
                                  return (
                                    <circle
                                      cx={cx}
                                      cy={cy}
                                      r={4}
                                      fill={payload.isPredicted ? '#dc004e' : '#1976d2'}
                                      stroke={payload.isPredicted ? '#dc004e' : '#1976d2'}
                                      strokeWidth={2}
                                    />
                                  );
                                }}
                                name="Value"
                              />
                              {prediction.historicalData.length > 0 && (
                                <ReferenceLine
                                  x={chartData[prediction.historicalData.length - 1]?.batch}
                                  stroke="#666"
                                  strokeDasharray="3 3"
                                  label="Current"
                                />
                              )}
                            </LineChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    </>
                  );
                })()}
              </Box>
            </Box>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default AnalyticsPage;
