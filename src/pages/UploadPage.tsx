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
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
} from '@mui/material';
import { Upload as UploadIcon, Save, Edit2, Check, X } from 'lucide-react';
import { companyService, reportService, stabilityReportService } from '../services/api';
import { Company, Branch, ReportPreview, TestResult } from '../types';
import { useAuth } from '../context/AuthContext';

const UploadPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | ''>('');
  const [selectedBranch, setSelectedBranch] = useState<number | ''>('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [preview, setPreview] = useState<ReportPreview | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editingTestId, setEditingTestId] = useState<number | null>(null);
  const [productNames, setProductNames] = useState<string[]>([]);
  const [selectedProductView, setSelectedProductView] = useState<string>('');
  const [stabilityReports, setStabilityReports] = useState<any>(null);
  const [loadingReports, setLoadingReports] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadCompanies();
    loadProductNames();
  }, []);

  useEffect(() => {
    if (selectedProductView) {
      loadStabilityReport(selectedProductView);
    }
  }, [selectedProductView]);

  const loadCompanies = async () => {
    try {
      const data = await companyService.getAllCompanies();
      setCompanies(data);
    } catch (error) {
      console.error('Error loading companies:', error);
    }
  };

  const loadProductNames = async () => {
    try {
      const data = await reportService.getProductNames();
      setProductNames(data);
    } catch (error) {
      console.error('Error loading product names:', error);
    }
  };

  const loadStabilityReport = async (productName: string) => {
    setLoadingReports(true);
    try {
      const data = await stabilityReportService.generateReport({ productName });
      setStabilityReports(data);
    } catch (error) {
      console.error('Error loading stability report:', error);
      setStabilityReports(null);
    } finally {
      setLoadingReports(false);
    }
  };

  const handleCompanyChange = async (event: SelectChangeEvent<number>) => {
    const companyId = event.target.value as number;
    setSelectedCompany(companyId);
    setSelectedBranch('');
    setBranches([]);

    if (companyId) {
      try {
        const data = await companyService.getBranchesByCompany(companyId);
        setBranches(data);
      } catch (error) {
        console.error('Error loading branches:', error);
      }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
        setMessage(null);
        setPreview(null);
      } else {
        setMessage({ type: 'error', text: 'Please select a PDF file' });
        setFile(null);
      }
    }
  };

  const handleUploadForPreview = async () => {
    if (!file) {
      setMessage({ type: 'error', text: 'Please select a PDF file' });
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const previewData = await reportService.uploadForPreview(file);
      setPreview(previewData);
      setMessage({ type: 'success', text: 'PDF processed successfully! Please review and correct the data if needed.' });
    } catch (error: any) {
      const errorData = error.response?.data;
      let errorMessage = 'Error processing PDF. Please try again.';

      if (errorData?.error === 'SCANNED_PDF_NOT_SUPPORTED') {
        errorMessage = errorData.message + '\n\n' + errorData.suggestion;
      } else if (typeof errorData === 'string') {
        errorMessage = errorData;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      }

      setMessage({
        type: 'error',
        text: errorMessage,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!preview || !selectedBranch) {
      setMessage({ type: 'error', text: 'Please select a branch and upload a PDF first' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      await reportService.submitReport({
        ...preview,
        branchId: selectedBranch as number,
        uploadedBy: user?.username || '',
      });
      setMessage({ type: 'success', text: 'Report submitted successfully!' });
      setFile(null);
      setPreview(null);
      setSelectedCompany('');
      setSelectedBranch('');
      setBranches([]);

      const fileInput = document.getElementById('pdf-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.response?.data || 'Error submitting report. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFieldChange = (field: string, value: string) => {
    if (preview) {
      setPreview({ ...preview, [field]: value });
    }
  };

  const handleTestResultChange = (index: number, field: keyof TestResult, value: string) => {
    if (preview) {
      const updatedTestResults = [...preview.testResults];
      updatedTestResults[index] = { ...updatedTestResults[index], [field]: value };
      setPreview({ ...preview, testResults: updatedTestResults });
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          Upload COA Report
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Upload a Certificate of Analysis PDF to extract report data. Review and correct the data before submitting.
        </Typography>

        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }}>
            {message.text}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <FormControl fullWidth>
            <InputLabel>Company</InputLabel>
            <Select
              value={selectedCompany}
              label="Company"
              onChange={handleCompanyChange}
              disabled={!!preview}
            >
              {companies.map((company) => (
                <MenuItem key={company.id} value={company.id}>
                  {company.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth disabled={!selectedCompany || !!preview}>
            <InputLabel>Branch</InputLabel>
            <Select
              value={selectedBranch}
              label="Branch"
              onChange={(e) => setSelectedBranch(e.target.value as number)}
            >
              {branches.map((branch) => (
                <MenuItem key={branch.id} value={branch.id}>
                  {branch.name} - {branch.location}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {!preview && (
            <>
              <Box>
                <input
                  id="pdf-upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <label htmlFor="pdf-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    fullWidth
                    sx={{ py: 2 }}
                  >
                    {file ? file.name : 'Choose PDF File'}
                  </Button>
                </label>
              </Box>

              <Button
                variant="contained"
                size="large"
                onClick={handleUploadForPreview}
                disabled={!file || uploading}
                startIcon={uploading ? <CircularProgress size={20} /> : <UploadIcon size={20} />}
              >
                {uploading ? 'Processing...' : 'Upload and Preview'}
              </Button>
            </>
          )}

          {preview && (
            <>
              <Typography variant="h5" sx={{ mt: 2 }}>
                Review Extracted Data
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Please review the extracted data below. Click on any field to edit it.
              </Typography>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mt: 2 }}>
                <TextField
                  label="Product Name"
                  value={preview.productName}
                  onChange={(e) => handleFieldChange('productName', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Product Code"
                  value={preview.productCode}
                  onChange={(e) => handleFieldChange('productCode', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="AR No"
                  value={preview.arNo}
                  onChange={(e) => handleFieldChange('arNo', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Batch No"
                  value={preview.batchNo}
                  onChange={(e) => handleFieldChange('batchNo', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Batch Size"
                  value={preview.batchSize}
                  onChange={(e) => handleFieldChange('batchSize', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Mfg Date"
                  type="text"
                  value={preview.mfgDate}
                  onChange={(e) => handleFieldChange('mfgDate', e.target.value)}
                  fullWidth
                  placeholder="e.g., MAR-2023 or 15-MAR-2023"
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label="Exp Date"
                  type="text"
                  value={preview.expDate}
                  onChange={(e) => handleFieldChange('expDate', e.target.value)}
                  fullWidth
                  placeholder="e.g., FEB-2025 or 28-FEB-2025"
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label="Specification"
                  value={preview.specification}
                  onChange={(e) => handleFieldChange('specification', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Storage Condition"
                  value={preview.storageCondition}
                  onChange={(e) => handleFieldChange('storageCondition', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Sample Qty"
                  value={preview.sampleQty}
                  onChange={(e) => handleFieldChange('sampleQty', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Received Date"
                  type="text"
                  value={preview.receivedDate}
                  onChange={(e) => handleFieldChange('receivedDate', e.target.value)}
                  fullWidth
                  placeholder="e.g., 15-May-2023 or MAY-2023"
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  label="Schedule Period"
                  value={preview.schedulePeriod || ''}
                  onChange={(e) => handleFieldChange('schedulePeriod', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Packing Type"
                  value={preview.packingType || ''}
                  onChange={(e) => handleFieldChange('packingType', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Pack Size"
                  value={preview.packSize || ''}
                  onChange={(e) => handleFieldChange('packSize', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Analysis Start Date"
                  type="text"
                  value={preview.analysisStartDate || ''}
                  onChange={(e) => handleFieldChange('analysisStartDate', e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  placeholder="e.g., 15-May-2023 or MAY-2023"
                />
                <TextField
                  label="Analysis End Date"
                  type="text"
                  value={preview.analysisEndDate || ''}
                  onChange={(e) => handleFieldChange('analysisEndDate', e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  placeholder="e.g., 20-May-2023 or MAY-2023"
                />
                <TextField
                  label="HDPE Cap Depth"
                  value={preview.hdpeCapDepth || ''}
                  onChange={(e) => handleFieldChange('hdpeCapDepth', e.target.value)}
                  fullWidth
                  placeholder="Enter HDPE cap depth details"
                />
                <TextField
                  label="LDPE Nozzle Details"
                  value={preview.ldpeNozzleDetails || ''}
                  onChange={(e) => handleFieldChange('ldpeNozzleDetails', e.target.value)}
                  fullWidth
                  placeholder="Enter LDPE nozzle details"
                />
                <TextField
                  label="LDPE Bottle Details"
                  value={preview.ldpeBottleDetails || ''}
                  onChange={(e) => handleFieldChange('ldpeBottleDetails', e.target.value)}
                  fullWidth
                  placeholder="Enter LDPE bottle details"
                />
                <TextField
                  label="Remarks"
                  value={preview.remarks || ''}
                  onChange={(e) => handleFieldChange('remarks', e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Enter any comments or observations"
                />
              </Box>

              <Typography variant="h6" sx={{ mt: 3 }}>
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
                    {preview.testResults.map((test, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <TextField
                            value={test.sno}
                            onChange={(e) => handleTestResultChange(index, 'sno', e.target.value)}
                            size="small"
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={test.test}
                            onChange={(e) => handleTestResultChange(index, 'test', e.target.value)}
                            size="small"
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={test.result}
                            onChange={(e) => handleTestResultChange(index, 'result', e.target.value)}
                            size="small"
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            value={test.specification}
                            onChange={(e) => handleTestResultChange(index, 'specification', e.target.value)}
                            size="small"
                            fullWidth
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => {
                    setPreview(null);
                    setFile(null);
                    const fileInput = document.getElementById('pdf-upload') as HTMLInputElement;
                    if (fileInput) fileInput.value = '';
                  }}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleSubmit}
                  disabled={!selectedBranch || submitting}
                  startIcon={submitting ? <CircularProgress size={20} /> : <Save size={20} />}
                  sx={{ flex: 1 }}
                >
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Paper>

      {productNames.length > 0 && (
        <Paper elevation={2} sx={{ p: 4, mt: 4 }}>
          <Typography variant="h5" gutterBottom>
            View Existing Stability Reports
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Select a product to view its stability report across all time periods.
          </Typography>

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Select Product</InputLabel>
            <Select
              value={selectedProductView}
              label="Select Product"
              onChange={(e) => setSelectedProductView(e.target.value)}
            >
              {productNames.map((name) => (
                <MenuItem key={name} value={name}>
                  {name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {loadingReports && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          )}

          {stabilityReports && !loadingReports && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                {stabilityReports.productName}
              </Typography>
              <TableContainer sx={{ maxHeight: 600, overflow: 'auto' }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 'bold', minWidth: 80, bgcolor: '#f5f5f5' }}>S.No</TableCell>
                      <TableCell sx={{ fontWeight: 'bold', minWidth: 250, bgcolor: '#f5f5f5' }}>Test Name</TableCell>
                      <TableCell sx={{ fontWeight: 'bold', minWidth: 200, bgcolor: '#f5f5f5' }}>Specification</TableCell>
                      {stabilityReports.schedulePeriods.map((period: string) => (
                        <TableCell key={period} align="center" sx={{ fontWeight: 'bold', minWidth: 120, bgcolor: '#f5f5f5' }}>
                          {period}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {stabilityReports.testResultRows.map((row: any, index: number) => (
                      <TableRow key={index} hover>
                        <TableCell align="center" sx={{ fontWeight: 500 }}>
                          {row.sNo || (index + 1)}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{row.testName}</TableCell>
                        <TableCell sx={{ fontStyle: 'italic', color: '#666', fontSize: '0.9rem' }}>
                          {row.specifications && row.specifications.length > 0 ? row.specifications[0] : '-'}
                        </TableCell>
                        {stabilityReports.schedulePeriods.map((period: string) => (
                          <TableCell key={period} align="center">
                            {row.results[period] || '-'}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Paper>
      )}
    </Container>
  );
};

export default UploadPage;
