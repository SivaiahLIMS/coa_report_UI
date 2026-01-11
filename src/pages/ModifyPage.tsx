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
  TextField,
  Button,
  Alert,
  CircularProgress,
  SelectChangeEvent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Save as SaveIcon } from 'lucide-react';
import { reportService } from '../services/api';
import { Report, TestResult } from '../types';

const ModifyPage: React.FC = () => {
  const [productNames, setProductNames] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [fieldType, setFieldType] = useState<string>('');
  const [selectedTestResult, setSelectedTestResult] = useState<number | ''>('');
  const [newValue, setNewValue] = useState('');
  const [remarks, setRemarks] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);

  useEffect(() => {
    loadProductNames();
    loadReports();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      const report = reports.find(r => r.productName === selectedProduct);
      if (report) {
        setTestResults(report.testResults || []);
      }
    }
  }, [selectedProduct, reports]);

  const loadProductNames = async () => {
    try {
      const data = await reportService.getProductNames();
      setProductNames(data);
    } catch (error) {
      console.error('Error loading product names:', error);
    }
  };

  const loadReports = async () => {
    try {
      const data = await reportService.getReports();
      setReports(data);
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const handleFieldTypeChange = (event: SelectChangeEvent<string>) => {
    const type = event.target.value;
    setFieldType(type);
    setNewValue('');
    setSelectedTestResult('');
    setRemarks('');

    if (type && selectedProduct) {
      const report = reports.find(r => r.productName === selectedProduct);
      if (report) {
        if (type === 'SPECIFICATION') {
          setNewValue(report.specification || '');
        } else if (type === 'STORAGE_CONDITION') {
          setNewValue(report.storageCondition || '');
        }
      }
    }
  };

  const handleTestResultChange = (event: SelectChangeEvent<number>) => {
    const testResultId = event.target.value as number;
    setSelectedTestResult(testResultId);

    const testResult = testResults.find(tr => tr.id === testResultId);
    if (testResult) {
      setNewValue(testResult.result || '');
    }
  };

  const handleEvidenceUpload = async (file: File): Promise<{ name: string; path: string } | null> => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await reportService.uploadEvidence(formData);
      return {
        name: file.name,
        path: response.filePath,
      };
    } catch (error) {
      console.error('Error uploading evidence:', error);
      throw new Error('Failed to upload evidence document');
    }
  };

  const handleUpdate = async () => {
    if (!selectedProduct || !fieldType || !newValue) {
      setMessage({ type: 'error', text: 'Please fill in all required fields' });
      return;
    }

    if (fieldType === 'TEST_RESULT' && !selectedTestResult) {
      setMessage({ type: 'error', text: 'Please select a test result to modify' });
      return;
    }

    if (!evidenceFile) {
      setMessage({ type: 'error', text: 'Evidence document is mandatory for all modifications' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      let evidenceData = null;
      if (evidenceFile) {
        setUploadingEvidence(true);
        evidenceData = await handleEvidenceUpload(evidenceFile);
        setUploadingEvidence(false);
      }

      await reportService.updateField({
        productName: selectedProduct,
        fieldType: fieldType as any,
        newValue: newValue.trim(),
        testResultId: fieldType === 'TEST_RESULT' ? (selectedTestResult as number) : undefined,
        remarks: remarks?.trim() || undefined,
        evidenceDocumentName: evidenceData?.name,
        evidenceDocumentPath: evidenceData?.path,
      });

      setMessage({ type: 'success', text: 'Field updated successfully and recorded in change history!' });
      await loadReports();
      setNewValue('');
      setFieldType('');
      setSelectedTestResult('');
      setRemarks('');
      setEvidenceFile(null);
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.response?.data || error.message || 'Error updating field. Please try again.',
      });
    } finally {
      setLoading(false);
      setUploadingEvidence(false);
    }
  };

  const currentReport = reports.find(r => r.productName === selectedProduct);

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          Modify Specification / Test Result
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Update product specifications, storage conditions, or test results
        </Typography>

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
              onChange={(e) => setSelectedProduct(e.target.value)}
            >
              {productNames.map((name) => (
                <MenuItem key={name} value={name}>
                  {name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth disabled={!selectedProduct}>
            <InputLabel>Field Type</InputLabel>
            <Select
              value={fieldType}
              label="Field Type"
              onChange={handleFieldTypeChange}
            >
              <MenuItem value="SPECIFICATION">Specification</MenuItem>
              <MenuItem value="STORAGE_CONDITION">Storage Condition</MenuItem>
              <MenuItem value="TEST_RESULT">Test Result</MenuItem>
            </Select>
          </FormControl>

          {fieldType === 'TEST_RESULT' && testResults.length > 0 && (
            <FormControl fullWidth>
              <InputLabel>Select Test</InputLabel>
              <Select
                value={selectedTestResult}
                label="Select Test"
                onChange={handleTestResultChange}
              >
                {testResults.map((tr) => (
                  <MenuItem key={tr.id} value={tr.id}>
                    {tr.test}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <TextField
            fullWidth
            label="New Value"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            multiline
            rows={3}
            disabled={!fieldType}
          />

          <TextField
            fullWidth
            label="Remarks (Optional)"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            multiline
            rows={2}
            placeholder="Enter reason for modification (will be saved to change history)"
            disabled={!fieldType}
            helperText="Provide context for why this change was made - will be tracked in change history"
          />

          <Box>
            <Typography variant="subtitle2" gutterBottom sx={{ color: '#d32f2f', fontWeight: 600 }}>
              Evidence Document (Mandatory) *
            </Typography>
            <Button
              variant="outlined"
              component="label"
              fullWidth
              disabled={!fieldType || uploadingEvidence}
              sx={{
                justifyContent: 'flex-start',
                height: '56px',
                borderColor: evidenceFile ? 'success.main' : 'grey.400',
                color: evidenceFile ? 'success.main' : 'text.primary',
              }}
            >
              {uploadingEvidence ? 'Uploading...' : evidenceFile ? `Selected: ${evidenceFile.name}` : 'Choose Evidence File'}
              <input
                type="file"
                hidden
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setEvidenceFile(e.target.files[0]);
                    setMessage(null);
                  }
                }}
              />
            </Button>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
              Upload supporting evidence for this modification (PDF, DOC, or image files)
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            onClick={handleUpdate}
            disabled={!selectedProduct || !fieldType || !newValue || !evidenceFile || loading || uploadingEvidence}
            startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon size={20} />}
          >
            {loading ? 'Updating...' : 'Update Field'}
          </Button>
        </Box>

        {currentReport && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Current Report Details
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableBody>
                  <TableRow>
                    <TableCell><strong>Product Code</strong></TableCell>
                    <TableCell>{currentReport.productCode}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>AR No</strong></TableCell>
                    <TableCell>{currentReport.arNo}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Batch No</strong></TableCell>
                    <TableCell>{currentReport.batchNo}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Specification</strong></TableCell>
                    <TableCell>{currentReport.specification}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Storage Condition</strong></TableCell>
                    <TableCell>{currentReport.storageCondition}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Schedule Period</strong></TableCell>
                    <TableCell>{currentReport.schedulePeriod || 'N/A'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Packing Type</strong></TableCell>
                    <TableCell>{currentReport.packingType || 'N/A'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Pack Size</strong></TableCell>
                    <TableCell>{currentReport.packSize || 'N/A'}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>

            {testResults.length > 0 && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Test Results
                </Typography>
                <TableContainer sx={{ maxHeight: 500 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>S.No</TableCell>
                        <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Test</TableCell>
                        <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Result</TableCell>
                        <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Specification</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {testResults.map((tr) => (
                        <TableRow key={tr.id}>
                          <TableCell>{tr.sno}</TableCell>
                          <TableCell>{tr.test}</TableCell>
                          <TableCell>{tr.result}</TableCell>
                          <TableCell>{tr.specification}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default ModifyPage;
