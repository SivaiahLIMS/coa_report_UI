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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
  CircularProgress,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Autocomplete,
} from '@mui/material';
import { FileDown, Plus, Printer } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportToPDF, printChart } from '../utils/exportUtils';
import { calculateYAxisDomain, formatYAxisTick } from '../utils/chartUtils';
import ChartExportHeader from '../components/ChartExportHeader';

interface FilterOptions {
  productNames: string[];
  specifications: string[];
  batchNumbers: string[];
  storageConditions: string[];
  sampleOrientations: string[];
  descriptions: string[];
  schedulePeriods: string[];
}

interface TestResultRow {
  sNo: string;
  testName: string;
  specification: string;
  specificationVersion: string;
  periodResults: Record<string, string>;
  periodSpecifications: Record<string, string>;
  isNumeric: boolean;
}

interface StabilityReportData {
  schedulePeriods: string[];
  testResultRows: TestResultRow[];
  metadata: Record<string, any>;
}

interface CustomRow {
  id: string;
  testName: string;
  specification: string;
  periodResults: Record<string, string>;
}

const StabilityReportPage: React.FC = () => {
  const { user } = useAuth();
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    productNames: [],
    specifications: [],
    batchNumbers: [],
    storageConditions: [],
    sampleOrientations: [],
    descriptions: [],
    schedulePeriods: [],
  });

  const [filters, setFilters] = useState({
    productName: '',
    specification: '',
    batchNo: '',
    storageCondition: '',
    sampleOrientation: '',
    description: '',
    schedulePeriod: '',
  });

  const [batchNoOptions, setBatchNoOptions] = useState<string[]>([]);
  const [batchNoLoading, setBatchNoLoading] = useState(false);

  const [reportData, setReportData] = useState<StabilityReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customRows, setCustomRows] = useState<CustomRow[]>([]);
  const [showAddRowDialog, setShowAddRowDialog] = useState(false);
  const [newRow, setNewRow] = useState({ testName: '', specification: '' });

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadFilterOptions = async () => {
    try {
      const response = await api.get('/stability-reports/filter-options');
      setFilterOptions(response.data);
    } catch (err) {
      console.error('Failed to load filter options:', err);
      setError('Failed to load filter options');
    }
  };

  const handleFilterChange = async (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));

    if (field === 'productName') {
      if (value) {
        setBatchNoLoading(true);
        try {
          const response = await api.get(`/stability-reports/filter-options?productName=${encodeURIComponent(value)}`);
          setBatchNoOptions(response.data.batchNumbers || []);
          setFilterOptions((prev) => ({
            ...prev,
            specifications: response.data.specifications || [],
            storageConditions: response.data.storageConditions || [],
            sampleOrientations: response.data.sampleOrientations || [],
            descriptions: response.data.descriptions || [],
            schedulePeriods: response.data.schedulePeriods || [],
          }));
          setFilters((prev) => ({ ...prev, batchNo: '', specification: '', storageCondition: '', sampleOrientation: '', description: '', schedulePeriod: '' }));
        } catch (err) {
          console.error('Failed to load batch numbers:', err);
          setError('Failed to load batch numbers for selected product');
          setBatchNoOptions([]);
        } finally {
          setBatchNoLoading(false);
        }
      } else {
        setBatchNoOptions([]);
        setFilters((prev) => ({ ...prev, batchNo: '', specification: '', storageCondition: '', sampleOrientation: '', description: '', schedulePeriod: '' }));
      }
    }
  };

  const generateReport = async () => {
    if (!filters.productName || !filters.batchNo || !filters.storageCondition) {
      setError('Product Name, Batch No, and Storage Condition are required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/stability-reports/generate', filters);
      setReportData(response.data);
    } catch (err) {
      console.error('Failed to generate report:', err);
      setError('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomRow = () => {
    if (!newRow.testName || !newRow.specification) {
      setError('Test Name and Specification are required');
      return;
    }

    const customRow: CustomRow = {
      id: `custom-${Date.now()}`,
      testName: newRow.testName,
      specification: newRow.specification,
      periodResults: {},
    };

    setCustomRows([...customRows, customRow]);
    setNewRow({ testName: '', specification: '' });
    setShowAddRowDialog(false);
  };

  const handleCustomRowValueChange = (rowId: string, period: string, value: string) => {
    setCustomRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? { ...row, periodResults: { ...row.periodResults, [period]: value } }
          : row
      )
    );
  };

  const handleExportPDF = async () => {
    try {
      await exportToPDF('stability-report-content', {
        filename: `${filters.productName}_stability_report_${new Date().getTime()}.pdf`,
        productName: filters.productName,
        batchNumber: filters.batchNo,
        storageCondition: filters.storageCondition,
        reportType: 'Stability Report',
        companyName: user?.companyName,
        branchName: user?.branchName,
        username: user?.username,
      });
    } catch (error) {
      setError('Failed to export PDF');
    }
  };

  const handlePrint = () => {
    try {
      printChart('stability-report-content', {
        username: user?.username,
      });
    } catch (error) {
      setError('Failed to print');
    }
  };

  const prepareChartData = (row: TestResultRow) => {
    if (!row.isNumeric) return [];

    return reportData?.schedulePeriods.map((period) => {
      const value = row.periodResults[period];
      const numericValue = value ? parseFloat(value.replace(/[^0-9.]/g, '')) : null;

      return {
        period,
        value: numericValue,
      };
    }).filter((item) => item.value !== null) || [];
  };

  const allRows = reportData
    ? [
        ...reportData.testResultRows,
        ...customRows.map((cr, idx) => ({
          sNo: '',
          testName: cr.testName,
          specification: cr.specification,
          specificationVersion: 'Custom',
          periodResults: cr.periodResults,
          periodSpecifications: {},
          isNumeric: false,
        })),
      ]
    : customRows.map((cr, idx) => ({
        sNo: '',
        testName: cr.testName,
        specification: cr.specification,
        specificationVersion: 'Custom',
        periodResults: cr.periodResults,
        periodSpecifications: {},
        isNumeric: false,
      }));

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 600, color: '#1a237e' }}>
        Stability Report
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Filter Options
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 2 }}>
            <Autocomplete
              size="small"
              sx={{ flex: 1, minWidth: 150 }}
              options={filterOptions.productNames}
              value={filters.productName || null}
              onChange={(_event, newValue) => handleFilterChange('productName', newValue || '')}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Product Name"
                  required
                  placeholder="Search products..."
                />
              )}
            />

            <FormControl required size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Batch No</InputLabel>
              <Select
                value={filters.batchNo}
                onChange={(e) => handleFilterChange('batchNo', e.target.value)}
                label="Batch No"
                disabled={!filters.productName || batchNoLoading}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : 'Select Batch'}</em>
                </MenuItem>
                {batchNoOptions.map((batch) => (
                  <MenuItem key={batch} value={batch}>
                    {batch}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Specification</InputLabel>
              <Select
                value={filters.specification}
                onChange={(e) => handleFilterChange('specification', e.target.value)}
                label="Specification"
                disabled={!filters.productName}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : 'All Specifications'}</em>
                </MenuItem>
                {filterOptions.specifications.map((spec) => (
                  <MenuItem key={spec} value={spec}>
                    {spec}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl required size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Storage Condition</InputLabel>
              <Select
                value={filters.storageCondition}
                onChange={(e) => handleFilterChange('storageCondition', e.target.value)}
                label="Storage Condition"
                disabled={!filters.productName || !filters.batchNo}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : !filters.batchNo ? 'Select Batch first' : 'Select Condition'}</em>
                </MenuItem>
                {filterOptions.storageConditions.map((condition) => (
                  <MenuItem key={condition} value={condition}>
                    {condition}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Sample Orientation</InputLabel>
              <Select
                value={filters.sampleOrientation}
                onChange={(e) => handleFilterChange('sampleOrientation', e.target.value)}
                label="Sample Orientation"
                disabled={!filters.productName}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : 'All Orientations'}</em>
                </MenuItem>
                {filterOptions.sampleOrientations.map((orientation) => (
                  <MenuItem key={orientation} value={orientation}>
                    {orientation}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 2 }}>
            <FormControl size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Description</InputLabel>
              <Select
                value={filters.description}
                onChange={(e) => handleFilterChange('description', e.target.value)}
                label="Description"
                disabled={!filters.productName}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : 'All Descriptions'}</em>
                </MenuItem>
                {filterOptions.descriptions.map((desc) => (
                  <MenuItem key={desc} value={desc}>
                    {desc}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ flex: 1, minWidth: 150 }}>
              <InputLabel>Timepoint (Cumulative)</InputLabel>
              <Select
                value={filters.schedulePeriod}
                onChange={(e) => handleFilterChange('schedulePeriod', e.target.value)}
                label="Timepoint (Cumulative)"
                disabled={!filters.productName}
              >
                <MenuItem value="">
                  <em>{!filters.productName ? 'Select Product first' : 'All Timepoints'}</em>
                </MenuItem>
                {filterOptions.schedulePeriods.map((period) => (
                  <MenuItem key={period} value={period}>
                    {period}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <Button
              variant="contained"
              onClick={generateReport}
              disabled={loading || !filters.productName || !filters.batchNo || !filters.storageCondition}
              sx={{ height: 40 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Generate Report'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {reportData && (
        <>
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <Button
              variant="outlined"
              startIcon={<Plus size={18} />}
              onClick={() => setShowAddRowDialog(true)}
            >
              Add Custom Row
            </Button>
            <Button
              variant="contained"
              startIcon={<FileDown size={18} />}
              onClick={handleExportPDF}
            >
              Export to PDF
            </Button>
            <Button
              variant="outlined"
              startIcon={<Printer size={18} />}
              onClick={handlePrint}
            >
              Print
            </Button>
          </Box>

          <Box id="stability-report-content">
            <ChartExportHeader
              reportType="Stability Report"
              productName={filters.productName}
              batchNumber={filters.batchNo}
              storageCondition={filters.storageCondition}
              specification={filters.specification || 'All Specifications'}
              companyName={user?.companyName}
              branchName={user?.branchName}
            />

            {reportData.metadata && (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 3 }}>
                <Paper sx={{ p: 2, backgroundColor: '#f5f5f5' }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, fontSize: '1rem', color: '#1976d2' }}>
                    Report Information
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {reportData.metadata.analysisStartDate && (
                      <Typography variant="body2">
                        <strong>Analysis Start Date:</strong> {reportData.metadata.analysisStartDate}
                      </Typography>
                    )}
                    {reportData.metadata.analysisEndDate && (
                      <Typography variant="body2">
                        <strong>Analysis End Date:</strong> {reportData.metadata.analysisEndDate}
                      </Typography>
                    )}
                    {reportData.metadata.protocolId && (
                      <Typography variant="body2">
                        <strong>Stability Protocol:</strong> {reportData.metadata.protocolId}
                      </Typography>
                    )}
                    {reportData.metadata.createdBy && (
                      <Typography variant="body2">
                        <strong>Uploaded by:</strong> {reportData.metadata.createdBy} on {reportData.metadata.createdAt ? new Date(reportData.metadata.createdAt).toLocaleString() : 'N/A'}
                      </Typography>
                    )}
                  </Box>
                </Paper>

                <Paper sx={{ p: 2, backgroundColor: '#f5f5f5' }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, fontSize: '1rem', color: '#1976d2' }}>
                    Container & Packaging Details
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {reportData.metadata.packingType && (
                      <Typography variant="body2">
                        <strong>Batch Type:</strong> {reportData.metadata.packingType}
                      </Typography>
                    )}
                    {reportData.metadata.hdpeCapDepth && (
                      <Typography variant="body2">
                        <strong>HDPE Cap Details:</strong> {reportData.metadata.hdpeCapDepth}
                      </Typography>
                    )}
                    {reportData.metadata.ldpeNozzleDetails && (
                      <Typography variant="body2">
                        <strong>LDPE Nozzle Details:</strong> {reportData.metadata.ldpeNozzleDetails}
                      </Typography>
                    )}
                    {reportData.metadata.ldpeBottleDetails && (
                      <Typography variant="body2">
                        <strong>LDPE Bottle Details:</strong> {reportData.metadata.ldpeBottleDetails}
                      </Typography>
                    )}
                  </Box>
                </Paper>
              </Box>
            )}

          <Paper sx={{ mb: 3 }}>
            <TableContainer sx={{ maxHeight: 700 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ backgroundColor: '#3f51b5', color: 'white', fontWeight: 600, width: '5%' }}>S.No</TableCell>
                    <TableCell sx={{ backgroundColor: '#3f51b5', color: 'white', fontWeight: 600, width: '18%' }}>Test Name</TableCell>
                    <TableCell sx={{ backgroundColor: '#3f51b5', color: 'white', fontWeight: 600, width: '15%' }}>Specification</TableCell>
                    {reportData.schedulePeriods.map((period) => (
                      <TableCell key={period} align="center" sx={{ backgroundColor: '#3f51b5', color: 'white', fontWeight: 600 }}>
                        {period}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reportData.metadata && (reportData.metadata.analysisStartDate || reportData.metadata.analysisEndDate || reportData.metadata.periodAnalysisDates) && (
                    <TableRow sx={{ backgroundColor: '#e3f2fd' }}>
                      <TableCell></TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Analysis Period</TableCell>
                      <TableCell></TableCell>
                      {reportData.schedulePeriods.map((period) => {
                        const periodDates = reportData.metadata.periodAnalysisDates?.[period];
                        const hasStartDate = periodDates?.startDate;
                        const hasEndDate = periodDates?.endDate;

                        return (
                          <TableCell key={period} align="center" sx={{ fontStyle: 'italic', color: '#1976d2', fontSize: '0.85rem' }}>
                            {hasStartDate && (
                              <div><strong>Start:</strong> {periodDates.startDate}</div>
                            )}
                            {hasEndDate && (
                              <div><strong>End:</strong> {periodDates.endDate}</div>
                            )}
                            {!hasStartDate && !hasEndDate && '-'}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  )}
                  {allRows.map((row, index) => {
                    const firstAvailableSpec = row.specification ||
                      Object.values(row.periodSpecifications || {}).find(spec => spec && spec !== 'N/A' && spec !== '') ||
                      'N/A';

                    return (
                      <TableRow key={index} hover>
                        <TableCell align="center" sx={{ fontWeight: 500 }}>{row.sNo || (index + 1)}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{row.testName}</TableCell>
                        <TableCell sx={{ fontStyle: 'italic', color: '#666', fontSize: '0.9rem' }}>
                          {String(firstAvailableSpec)}
                        </TableCell>
                      {reportData.schedulePeriods.map((period) => (
                        <TableCell key={period} align="center">
                          {row.specificationVersion === 'Custom' ? (
                            <TextField
                              size="small"
                              value={row.periodResults[period] || ''}
                              onChange={(e) =>
                                handleCustomRowValueChange(
                                  customRows.find(
                                    (cr) =>
                                      cr.testName === row.testName &&
                                      cr.specification === row.specification
                                  )?.id || '',
                                  period,
                                  e.target.value
                                )
                              }
                              sx={{ width: 100 }}
                            />
                          ) : (
                            <Typography
                              component="span"
                              sx={{
                                color: row.periodResults[period] === 'NA' ? 'text.disabled' : 'inherit',
                                fontStyle: row.periodResults[period] === 'NA' ? 'italic' : 'normal',
                              }}
                            >
                              {row.periodResults[period] || 'NA'}
                            </Typography>
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Typography variant="h5" gutterBottom sx={{ mt: 4, fontWeight: 600 }}>
            Trend Analysis
          </Typography>

          <Box data-charts-section sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3 }}>
            {reportData.testResultRows
              .filter((row) => row.isNumeric)
              .map((row, index) => {
                const chartData = prepareChartData(row);
                if (chartData.length === 0) return null;

                const yAxisDomain = calculateYAxisDomain(chartData, row.specification);

                return (
                  <Card key={index} data-chart>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {row.testName}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" gutterBottom>
                        Specification: {row.specification}
                      </Typography>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="period" />
                          <YAxis
                            domain={yAxisDomain}
                            tickFormatter={formatYAxisTick}
                          />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#3f51b5"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            name={row.testName}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                );
              })}
          </Box>
          </Box>
        </>
      )}

      <Dialog open={showAddRowDialog} onClose={() => setShowAddRowDialog(false)}>
        <DialogTitle>Add Custom Row</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Test Name"
            fullWidth
            value={newRow.testName}
            onChange={(e) => setNewRow({ ...newRow, testName: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Specification"
            fullWidth
            value={newRow.specification}
            onChange={(e) => setNewRow({ ...newRow, specification: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddRowDialog(false)}>Cancel</Button>
          <Button onClick={handleAddCustomRow} variant="contained">
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* Individual Test Result Graphs */}
      {reportData && reportData.testResultRows && reportData.testResultRows.length > 0 && (
        <Box sx={{ mt: 6 }}>
          <Typography variant="h5" gutterBottom sx={{ color: '#1a237e', fontWeight: 600, mb: 3 }}>
            Individual Test Result Trends (Baseline)
          </Typography>

          {reportData.testResultRows.filter(row => row.isNumeric).map((row, index) => {
            const chartData = reportData.schedulePeriods.map(period => {
              const resultValue = row.periodResults[period];
              let numericValue: number | null = null;

              if (resultValue && resultValue !== 'NA' && resultValue !== 'N/A') {
                const match = resultValue.toString().match(/[-+]?[0-9]*\.?[0-9]+/);
                if (match) {
                  numericValue = parseFloat(match[0]);
                }
              }

              return {
                period: period,
                value: numericValue,
                specification: row.periodSpecifications[period]
              };
            });

            const hasData = chartData.some(d => d.value !== null);

            if (!hasData) return null;

            return (
              <Paper key={index} sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ color: '#1565c0' }}>
                  {row.testName}
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="period"
                      label={{ value: 'Stability Period (Baseline)', position: 'insideBottom', offset: -5 }}
                    />
                    <YAxis
                      label={{ value: 'Test Result', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="body2"><strong>Period:</strong> {data.period}</Typography>
                              <Typography variant="body2"><strong>Result:</strong> {data.value !== null ? data.value : 'N/A'}</Typography>
                              <Typography variant="body2" sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
                                <strong>Spec:</strong> {data.specification}
                              </Typography>
                            </Paper>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#1976d2"
                      strokeWidth={2}
                      dot={{ fill: '#1976d2', r: 5 }}
                      name="Test Result"
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Paper>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default StabilityReportPage;
