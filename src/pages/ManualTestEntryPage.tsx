import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';
import { Plus, Trash2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface TestResultRow {
  id: string;
  sno: string;
  test: string;
  result: string;
  specification: string;
}

interface ManualEntryFormData {
  productName: string;
  productCode: string;
  specificationId: string;
  storageCondition: string;
  sampleOrientation: string;
  batchNo: string;
  batchSize: string;
  mfgDate: string;
  schedulePeriod: string;
  packingType: string;
  arNo: string;
  protocolId: string;
  expDate: string;
  scheduleDate: string;
  packSize: string;
  stpNumber: string;
  hdpeCapDetails: string;
  ldpeNozzleDetails: string;
  ldpeBottleDetails: string;
}

const initialFormState: ManualEntryFormData = {
  productName: '',
  productCode: '',
  specificationId: '',
  storageCondition: '',
  sampleOrientation: '',
  batchNo: '',
  batchSize: '',
  mfgDate: '',
  schedulePeriod: '',
  packingType: '',
  arNo: '',
  protocolId: '',
  expDate: '',
  scheduleDate: '',
  packSize: '',
  stpNumber: '',
  hdpeCapDetails: '',
  ldpeNozzleDetails: '',
  ldpeBottleDetails: '',
};

const schedulePeriods = [
  'Initial',
  '1 Month(s)',
  '2 Month(s)',
  '3 Month(s)',
  '6 Month(s)',
  '9 Month(s)',
  '12 Month(s)',
  '18 Month(s)',
  '24 Month(s)',
  '36 Month(s)',
];

const storageConditions = [
  '2-8°C (Refrigerated)',
  '15-25°C (Room Temperature)',
  '25°C ± 2°C / 60% RH ± 5% RH',
  '30°C ± 2°C / 65% RH ± 5% RH',
  '40°C ± 2°C / 75% RH ± 5% RH',
  'Below -20°C (Frozen)',
  'Controlled Room Temperature',
];

const sampleOrientations = ['Upright', 'Inverted', 'Horizontal', 'On Side'];

export default function ManualTestEntryPage() {
  const { user } = useAuth();
  const [formData, setFormData] = useState<ManualEntryFormData>(initialFormState);
  const [testResults, setTestResults] = useState<TestResultRow[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof ManualEntryFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleSelectChange = (field: keyof ManualEntryFormData) => (
    e: SelectChangeEvent<string>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleAddTestRow = () => {
    const newRow: TestResultRow = {
      id: `test-${Date.now()}`,
      sno: (testResults.length + 1).toString(),
      test: '',
      result: '',
      specification: '',
    };
    setTestResults([...testResults, newRow]);
  };

  const handleRemoveTestRow = (id: string) => {
    setTestResults(testResults.filter((row) => row.id !== id));
  };

  const handleTestResultChange = (
    id: string,
    field: keyof TestResultRow,
    value: string
  ) => {
    setTestResults(
      testResults.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.productName || !formData.batchNo) {
      setError('Product Name and Batch No are required');
      return;
    }

    if (testResults.length === 0) {
      setError('Please add at least one test result');
      return;
    }

    const hasEmptyTests = testResults.some(
      (row) => !row.test || !row.result || !row.specification
    );
    if (hasEmptyTests) {
      setError('All test fields (Test, Result, Specification) must be filled');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...formData,
        branchName: user?.branchName || '',
        companyName: user?.companyName || '',
        testResults: testResults.map((row) => ({
          sNo: row.sno,
          test: row.test,
          result: row.result,
          specification: row.specification,
        })),
      };

      await api.post('/reports/manual', payload);
      setSuccess('Test entry created successfully');
      setFormData(initialFormState);
      setTestResults([]);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create test entry');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData(initialFormState);
    setTestResults([]);
    setError('');
    setSuccess('');
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, color: '#1a237e' }}>
            Manual Test Entry
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Typography variant="h6" sx={{ mb: 2, color: '#1976d2' }}>
            Product Information
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              mb: 3,
            }}
          >
            <TextField
              fullWidth
              label="Product Name"
              value={formData.productName}
              onChange={handleChange('productName')}
              required
            />
            <TextField
              fullWidth
              label="Product Code"
              value={formData.productCode}
              onChange={handleChange('productCode')}
            />
            <TextField
              fullWidth
              label="Batch No"
              value={formData.batchNo}
              onChange={handleChange('batchNo')}
              required
            />
            <TextField
              fullWidth
              label="Batch Size"
              value={formData.batchSize}
              onChange={handleChange('batchSize')}
            />
            <TextField
              fullWidth
              label="AR No"
              value={formData.arNo}
              onChange={handleChange('arNo')}
            />
            <TextField
              fullWidth
              label="Specification ID"
              value={formData.specificationId}
              onChange={handleChange('specificationId')}
            />
            <TextField
              fullWidth
              label="Protocol ID"
              value={formData.protocolId}
              onChange={handleChange('protocolId')}
            />
            <TextField
              fullWidth
              label="STP Number"
              value={formData.stpNumber}
              onChange={handleChange('stpNumber')}
            />
          </Box>

          <Typography variant="h6" sx={{ mb: 2, color: '#1976d2' }}>
            Storage & Dates
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              mb: 3,
            }}
          >
            <FormControl fullWidth>
              <InputLabel>Schedule Period</InputLabel>
              <Select
                value={formData.schedulePeriod}
                onChange={handleSelectChange('schedulePeriod')}
                label="Schedule Period"
                required
              >
                {schedulePeriods.map((period) => (
                  <MenuItem key={period} value={period}>
                    {period}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Storage Condition</InputLabel>
              <Select
                value={formData.storageCondition}
                onChange={handleSelectChange('storageCondition')}
                label="Storage Condition"
              >
                {storageConditions.map((condition) => (
                  <MenuItem key={condition} value={condition}>
                    {condition}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Sample Orientation</InputLabel>
              <Select
                value={formData.sampleOrientation}
                onChange={handleSelectChange('sampleOrientation')}
                label="Sample Orientation"
              >
                {sampleOrientations.map((orientation) => (
                  <MenuItem key={orientation} value={orientation}>
                    {orientation}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Manufacturing Date"
              type="month"
              value={formData.mfgDate}
              onChange={handleChange('mfgDate')}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              label="Expiry Date"
              type="month"
              value={formData.expDate}
              onChange={handleChange('expDate')}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              label="Schedule Date"
              type="date"
              value={formData.scheduleDate}
              onChange={handleChange('scheduleDate')}
              InputLabelProps={{ shrink: true }}
            />
          </Box>

          <Typography variant="h6" sx={{ mb: 2, color: '#1976d2' }}>
            Packaging Details
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              mb: 3,
            }}
          >
            <TextField
              fullWidth
              label="Packing Type"
              value={formData.packingType}
              onChange={handleChange('packingType')}
            />
            <TextField
              fullWidth
              label="Pack Size"
              value={formData.packSize}
              onChange={handleChange('packSize')}
            />
            <TextField
              fullWidth
              label="HDPE Cap Details"
              value={formData.hdpeCapDetails}
              onChange={handleChange('hdpeCapDetails')}
            />
            <TextField
              fullWidth
              label="LDPE Nozzle Details"
              value={formData.ldpeNozzleDetails}
              onChange={handleChange('ldpeNozzleDetails')}
            />
            <TextField
              fullWidth
              label="LDPE Bottle Details"
              value={formData.ldpeBottleDetails}
              onChange={handleChange('ldpeBottleDetails')}
              sx={{ gridColumn: { md: 'span 2' } }}
            />
          </Box>

          <Typography variant="h6" sx={{ mb: 2, color: '#1976d2' }}>
            Test Results
          </Typography>

          <Box sx={{ mb: 2 }}>
            <Button
              variant="contained"
              startIcon={<Plus size={20} />}
              onClick={handleAddTestRow}
              sx={{ mb: 2 }}
            >
              Add Test
            </Button>

            {testResults.length > 0 && (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>S.No</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Test</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Result</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Specification</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {testResults.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <TextField
                            size="small"
                            value={row.sno}
                            onChange={(e) =>
                              handleTestResultChange(row.id, 'sno', e.target.value)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={row.test}
                            onChange={(e) =>
                              handleTestResultChange(row.id, 'test', e.target.value)
                            }
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={row.result}
                            onChange={(e) =>
                              handleTestResultChange(row.id, 'result', e.target.value)
                            }
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={row.specification}
                            onChange={(e) =>
                              handleTestResultChange(
                                row.id,
                                'specification',
                                e.target.value
                              )
                            }
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            color="error"
                            onClick={() => handleRemoveTestRow(row.id)}
                          >
                            <Trash2 size={20} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button variant="outlined" onClick={handleReset}>
              Reset
            </Button>
            <Button
              variant="contained"
              type="submit"
              startIcon={<Save size={20} />}
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Entry'}
            </Button>
          </Box>
        </form>
      </Paper>
    </Container>
  );
}
