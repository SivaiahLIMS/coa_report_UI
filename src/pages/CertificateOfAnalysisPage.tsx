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
} from '@mui/material';
import { FileText, Save, Plus, Trash2, Edit } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface TestResultRow {
  id: string;
  sno: string;
  test: string;
  result: string;
  specification: string;
}

interface CertificateData {
  id?: number;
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
  companyName: string;
  branchName: string;
  hdpeCapDetails: string;
  ldpeNozzleDetails: string;
  ldpeBottleDetails: string;
}

const initialFormState: CertificateData = {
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
  companyName: '',
  branchName: '',
  hdpeCapDetails: '',
  ldpeNozzleDetails: '',
  ldpeBottleDetails: '',
};

export default function CertificateOfAnalysisPage() {
  const { user } = useAuth();
  const [formData, setFormData] = useState<CertificateData>(initialFormState);
  const [certificates, setCertificates] = useState<CertificateData[]>([]);
  const [testResults, setTestResults] = useState<TestResultRow[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.branchName) {
      setFormData(prev => ({
        ...prev,
        branchName: user.branchName || '',
        companyName: user.companyName || '',
      }));
    }
    loadCertificates();
  }, [user]);

  const loadCertificates = async () => {
    try {
      const response = await api.get('/certificates');
      setCertificates(response.data);
    } catch (err: any) {
      console.error('Error loading certificates:', err);
    }
  };

  const trimFormData = (data: CertificateData): CertificateData => {
    const trimmed: any = {};
    Object.keys(data).forEach(key => {
      const value = (data as any)[key];
      trimmed[key] = typeof value === 'string' ? value.trim() : value;
    });
    return trimmed;
  };

  const handleChange = (field: keyof CertificateData) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedData = trimFormData(formData);

    try {
      if (editingId) {
        await api.put(`/certificates/${editingId}`, trimmedData);
        setSuccess('Certificate updated successfully');
      } else {
        await api.post('/certificates', trimmedData);
        setSuccess('Certificate created successfully');
      }

      setFormData({
        ...initialFormState,
        branchName: user?.branchName || '',
        companyName: user?.companyName || '',
      });
      setEditingId(null);
      loadCertificates();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save certificate');
    }
  };

  const handleEdit = (certificate: CertificateData) => {
    setFormData(certificate);
    setEditingId(certificate.id || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this certificate?')) {
      return;
    }

    try {
      await api.delete(`/certificates/${id}`);
      setSuccess('Certificate deleted successfully');
      loadCertificates();
    } catch (err: any) {
      setError('Failed to delete certificate');
    }
  };

  const handleReset = () => {
    setFormData({
      ...initialFormState,
      branchName: user?.branchName || '',
      companyName: user?.companyName || '',
    });
    setTestResults([]);
    setEditingId(null);
    setError('');
    setSuccess('');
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
    setTestResults(testResults.filter(row => row.id !== id));
  };

  const handleTestResultChange = (id: string, field: keyof TestResultRow, value: string) => {
    setTestResults(testResults.map(row =>
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <FileText size={32} style={{ marginRight: '12px', color: '#1976d2' }} />
          <Typography variant="h4" sx={{ fontWeight: 600, color: '#1a237e' }}>
            Certificate of Analysis for Stability Sample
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
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <Box>
              <TextField
                fullWidth
                label="Product Name"
                value={formData.productName}
                onChange={handleChange('productName')}
                required
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Product Code"
                value={formData.productCode}
                onChange={handleChange('productCode')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Specification ID"
                value={formData.specificationId}
                onChange={handleChange('specificationId')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Storage Condition"
                value={formData.storageCondition}
                onChange={handleChange('storageCondition')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Sample Orientation"
                value={formData.sampleOrientation}
                onChange={handleChange('sampleOrientation')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Batch No (BNo)"
                value={formData.batchNo}
                onChange={handleChange('batchNo')}
                required
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Batch Size"
                value={formData.batchSize}
                onChange={handleChange('batchSize')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Manufacturing Date"
                type="text"
                value={formData.mfgDate}
                onChange={handleChange('mfgDate')}
                placeholder="e.g., MAR-2023 or 15-MAR-2023"
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Schedule Period"
                value={formData.schedulePeriod}
                onChange={handleChange('schedulePeriod')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Packing Type"
                value={formData.packingType}
                onChange={handleChange('packingType')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="AR No"
                value={formData.arNo}
                onChange={handleChange('arNo')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Protocol ID"
                value={formData.protocolId}
                onChange={handleChange('protocolId')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Expiry Date"
                type="text"
                value={formData.expDate}
                onChange={handleChange('expDate')}
                placeholder="e.g., FEB-2025 or 28-FEB-2025"
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Schedule Date"
                type="text"
                value={formData.scheduleDate}
                onChange={handleChange('scheduleDate')}
                placeholder="e.g., 15-May-2023 or MAY-2023"
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Pack Size"
                value={formData.packSize}
                onChange={handleChange('packSize')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="STP Number"
                value={formData.stpNumber}
                onChange={handleChange('stpNumber')}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Company Name"
                value={formData.companyName}
                onChange={handleChange('companyName')}
                disabled
                helperText="Auto-filled from user profile"
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Branch"
                value={formData.branchName}
                onChange={handleChange('branchName')}
                disabled
                helperText="Auto-filled from user profile"
              />
            </Box>

            <Box sx={{ gridColumn: '1 / -1' }}>
              <Typography variant="h6" sx={{ mt: 2, mb: 1, color: '#1976d2' }}>
                Container Details
              </Typography>
            </Box>

            <Box sx={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <Box>
                <TextField
                  fullWidth
                  label="HDPE Cap Details"
                  value={formData.hdpeCapDetails}
                  onChange={handleChange('hdpeCapDetails')}
                  multiline
                  rows={2}
                />
              </Box>

              <Box>
                <TextField
                  fullWidth
                  label="LDPE Nozzle Details"
                  value={formData.ldpeNozzleDetails}
                  onChange={handleChange('ldpeNozzleDetails')}
                  multiline
                  rows={2}
                />
              </Box>

              <Box>
                <TextField
                  fullWidth
                  label="LDPE Bottle Details"
                  value={formData.ldpeBottleDetails}
                  onChange={handleChange('ldpeBottleDetails')}
                  multiline
                  rows={2}
                />
              </Box>
            </Box>
          </Box>

          <Box sx={{ mt: 4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Test Results (Optional)
              </Typography>
              <Button
                variant="outlined"
                startIcon={<Plus size={18} />}
                onClick={handleAddTestRow}
                size="small"
              >
                Add Test
              </Button>
            </Box>

            {testResults.length > 0 && (
              <TableContainer sx={{ maxHeight: 500 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '80px' }}>S.No</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Test</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Result</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Specification</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '80px' }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {testResults.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <TextField
                            value={row.sno}
                            onChange={(e) => handleTestResultChange(row.id, 'sno', e.target.value)}
                            size="small"
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={row.test}
                            onChange={(e) => handleTestResultChange(row.id, 'test', e.target.value)}
                            size="small"
                            fullWidth
                            placeholder="Enter test name"
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={row.result}
                            onChange={(e) => handleTestResultChange(row.id, 'result', e.target.value)}
                            size="small"
                            fullWidth
                            placeholder="Enter result"
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={row.specification}
                            onChange={(e) => handleTestResultChange(row.id, 'specification', e.target.value)}
                            size="small"
                            fullWidth
                            placeholder="Enter specification"
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleRemoveTestRow(row.id)}
                          >
                            <Trash2 size={18} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {testResults.length === 0 && (
              <Alert severity="info">
                No test results added. Click "Add Test" button to add test results.
              </Alert>
            )}
          </Box>

          <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
            <Button
              type="submit"
              variant="contained"
              startIcon={editingId ? <Save size={20} /> : <Plus size={20} />}
            >
              {editingId ? 'Update Certificate' : 'Create Certificate'}
            </Button>
            <Button
              type="button"
              variant="outlined"
              onClick={handleReset}
            >
              Reset
            </Button>
          </Box>
        </form>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
          Existing Certificates
        </Typography>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#3f51b5' }}>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Product Name</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Batch No</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Product Code</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Storage Condition</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Schedule Period</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Branch</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {certificates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No certificates found
                  </TableCell>
                </TableRow>
              ) : (
                certificates.map((cert) => (
                  <TableRow key={cert.id} hover>
                    <TableCell>{cert.productName}</TableCell>
                    <TableCell>{cert.batchNo}</TableCell>
                    <TableCell>{cert.productCode}</TableCell>
                    <TableCell>{cert.storageCondition}</TableCell>
                    <TableCell>{cert.schedulePeriod}</TableCell>
                    <TableCell>{cert.branchName}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleEdit(cert)}
                        >
                          <Edit size={18} />
                        </IconButton>
                        {(user?.role === 'ADMIN' || user?.role === 'BRANCH_ADMIN') && (
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(cert.id!)}
                          >
                            <Trash2 size={18} />
                          </IconButton>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Container>
  );
}
