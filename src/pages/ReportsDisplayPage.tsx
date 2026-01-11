import { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  IconButton,
  Alert,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Divider,
  TablePagination,
  Autocomplete,
} from '@mui/material';
import { Edit, Save, X, FileText, FileEdit, History as HistoryIcon, TrendingUp, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Report as FullReport, TestResult } from '../types';
import { useAuth } from '../context/AuthContext';

interface Report {
  id: number;
  productName: string;
  batchNo: string;
  storageCondition: string;
  schedulePeriod: string;
  mfgDate: string;
  expDate: string;
  createdAt: string;
  createdBy: string;
}

interface TestResultEdit {
  id: number;
  sno: string;
  test: string;
  result: string;
  specification: string;
  objection: string;
}

export default function ReportsDisplayPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<Report>>({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

  const [filters, setFilters] = useState({
    productName: '',
    batchNo: '',
    storageCondition: '',
  });

  const [productNames, setProductNames] = useState<string[]>([]);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<FullReport | null>(null);
  const [testResults, setTestResults] = useState<TestResultEdit[]>([]);
  const [editingTestId, setEditingTestId] = useState<number | null>(null);
  const [testEditData, setTestEditData] = useState<Partial<TestResultEdit>>({});
  const [testLoading, setTestLoading] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyRowsPerPage, setHistoryRowsPerPage] = useState(10);

  const [evidenceDialogOpen, setEvidenceDialogOpen] = useState(false);
  const [evidenceRemarks, setEvidenceRemarks] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [pendingSaveData, setPendingSaveData] = useState<{
    testResultId: number;
    updates: any[];
  } | null>(null);

  useEffect(() => {
    loadReports();
    loadProductNames();
  }, [page, rowsPerPage]);

  useEffect(() => {
    applyFilters();
  }, [reports, filters]);

  const loadReports = async () => {
    try {
      const response = await api.get('/reports', {
        params: {
          page,
          size: rowsPerPage,
          sortDirection: 'desc',
        },
      });
      setReports(response.data.content);
      setTotalElements(response.data.totalElements);
      setLoading(false);
    } catch (err) {
      setError('Failed to load reports');
      setLoading(false);
    }
  };

  const loadProductNames = async () => {
    try {
      const response = await api.get('/reports/product-names');
      setProductNames(response.data);
    } catch (err) {
      console.error('Failed to load product names');
    }
  };

  const applyFilters = () => {
    let filtered = reports;

    if (filters.productName) {
      filtered = filtered.filter((r) => r.productName === filters.productName);
    }

    if (filters.batchNo) {
      filtered = filtered.filter((r) =>
        r.batchNo?.toLowerCase().includes(filters.batchNo.toLowerCase())
      );
    }

    if (filters.storageCondition) {
      filtered = filtered.filter((r) =>
        r.storageCondition?.toLowerCase().includes(filters.storageCondition.toLowerCase())
      );
    }

    setFilteredReports(filtered);
    setPage(0);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedReports = filteredReports.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleEdit = (report: Report) => {
    setEditingId(report.id);
    setEditData({
      productName: report.productName,
      batchNo: report.batchNo,
      storageCondition: report.storageCondition,
    });
    setError('');
    setSuccess('');
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditData({});
  };

  const handleSave = async (reportId: number) => {
    try {
      const updates = [];

      if (editData.productName !== undefined) {
        updates.push(
          api.put('/reports/update-field', {
            reportId,
            fieldName: 'productName',
            newValue: editData.productName,
          })
        );
      }

      if (editData.batchNo !== undefined) {
        updates.push(
          api.put('/reports/update-field', {
            reportId,
            fieldName: 'batchNo',
            newValue: editData.batchNo,
          })
        );
      }

      if (editData.storageCondition !== undefined) {
        updates.push(
          api.put('/reports/update-field', {
            reportId,
            fieldName: 'storageCondition',
            newValue: editData.storageCondition,
          })
        );
      }

      await Promise.all(updates);

      setSuccess('Report updated successfully');
      setEditingId(null);
      setEditData({});
      loadReports();
    } catch (err: any) {
      setError(err.response?.data || 'Failed to update report');
    }
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const handleOpenTestDialog = async (reportId: number) => {
    setTestLoading(true);
    setTestDialogOpen(true);
    try {
      const response = await api.get(`/reports/${reportId}`);
      setSelectedReport(response.data);
      setTestResults(response.data.testResults || []);
    } catch (err) {
      setError('Failed to load test results');
      setTestDialogOpen(false);
    } finally {
      setTestLoading(false);
    }
  };

  const handleCloseTestDialog = () => {
    setTestDialogOpen(false);
    setSelectedReport(null);
    setTestResults([]);
    setEditingTestId(null);
    setTestEditData({});
  };

  const handleEditTest = (testResult: TestResultEdit) => {
    setEditingTestId(testResult.id);
    setTestEditData({
      result: testResult.result || '',
      specification: testResult.specification || '',
      objection: testResult.objection || '',
    });
  };

  const handleCancelTestEdit = () => {
    setEditingTestId(null);
    setTestEditData({});
  };

  const handleSaveTest = async (testResultId: number) => {
    if (!selectedReport) return;

    const updates = [];
    const currentTest = testResults.find(t => t.id === testResultId);
    if (!currentTest) return;

    if (testEditData.result !== undefined && testEditData.result !== currentTest.result) {
      updates.push({
        fieldName: 'result',
        newValue: testEditData.result,
      });
    }

    if (testEditData.specification !== undefined && testEditData.specification !== currentTest.specification) {
      updates.push({
        fieldName: 'specification',
        newValue: testEditData.specification,
      });
    }

    if (testEditData.objection !== undefined && testEditData.objection !== currentTest.objection) {
      updates.push({
        fieldName: 'objection',
        newValue: testEditData.objection,
      });
    }

    if (updates.length === 0) {
      setEditingTestId(null);
      setTestEditData({});
      return;
    }

    setPendingSaveData({ testResultId, updates });
    setEvidenceDialogOpen(true);
  };

  const handleConfirmSaveWithEvidence = async () => {
    if (!selectedReport || !pendingSaveData) return;
    if (!evidenceRemarks.trim()) {
      setError('Remarks are required when making changes');
      return;
    }
    if (!evidenceFile) {
      setError('Evidence document is required when making changes');
      return;
    }

    try {
      setEvidenceUploading(true);

      const formData = new FormData();
      formData.append('file', evidenceFile);
      const uploadResponse = await api.post('/reports/upload-evidence', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const evidenceData = uploadResponse.data;

      const apiCalls = pendingSaveData.updates.map(update =>
        api.put('/reports/update-field', {
          productName: selectedReport.productName,
          fieldType: 'TEST_RESULT',
          fieldName: update.fieldName,
          newValue: update.newValue,
          testResultId: pendingSaveData.testResultId,
          remarks: evidenceRemarks,
          evidenceDocumentName: evidenceData.fileName,
          evidenceDocumentPath: evidenceData.filePath,
        })
      );

      await Promise.all(apiCalls);

      setSuccess('Test result updated successfully with evidence');

      const updatedTests = testResults.map(test => {
        if (test.id === pendingSaveData.testResultId) {
          return {
            ...test,
            result: testEditData.result !== undefined ? (testEditData.result || '') : test.result,
            specification: testEditData.specification !== undefined ? (testEditData.specification || '') : test.specification,
            objection: testEditData.objection !== undefined ? (testEditData.objection || '') : test.objection,
          };
        }
        return test;
      });

      setTestResults(updatedTests);
      setEditingTestId(null);
      setTestEditData({});
      setEvidenceDialogOpen(false);
      setEvidenceRemarks('');
      setEvidenceFile(null);
      setPendingSaveData(null);

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data || 'Failed to update test result');
      setTimeout(() => setError(''), 5000);
    } finally {
      setEvidenceUploading(false);
    }
  };

  const handleCancelEvidence = () => {
    setEvidenceDialogOpen(false);
    setEvidenceRemarks('');
    setEvidenceFile(null);
    setPendingSaveData(null);
  };

  const handleOpenHistory = async () => {
    if (!selectedReport) return;

    setHistoryLoading(true);
    setHistoryDialogOpen(true);
    setHistoryPage(0);

    try {
      const response = await api.get('/reports/history/by-product', {
        params: { productName: selectedReport.productName },
      });
      setHistoryData(response.data.filter((item: any) =>
        item.entityType === 'TestResult' ||
        (item.batchNo === selectedReport.batchNo && item.entityType === 'Report')
      ));
    } catch (err) {
      setError('Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCloseHistory = () => {
    setHistoryDialogOpen(false);
    setHistoryData([]);
    setHistoryPage(0);
  };

  const handleHistoryPageChange = (_event: unknown, newPage: number) => {
    setHistoryPage(newPage);
  };

  const handleHistoryRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setHistoryRowsPerPage(parseInt(event.target.value, 10));
    setHistoryPage(0);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <FileText size={32} />
          <Typography variant="h4" sx={{ ml: 2 }}>
            Reports Display
          </Typography>
        </Box>

        <Alert severity="info" sx={{ mb: 3 }}>
          <strong>OOT/OOS Analysis:</strong> Click the "OOT" button for Out-of-Trend analysis or "OOS" button for Out-of-Specification analysis in the Actions column for each report.
        </Alert>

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

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 3 }}>
          <Autocomplete
            fullWidth
            options={productNames}
            value={filters.productName || null}
            onChange={(_event, newValue) => {
              setFilters({ ...filters, productName: newValue || '' });
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Filter by Product Name"
                placeholder="Search products..."
              />
            )}
          />

          <TextField
            fullWidth
            label="Filter by Batch Number"
            name="batchNo"
            value={filters.batchNo}
            onChange={handleFilterChange}
          />

          <TextField
            fullWidth
            label="Filter by Storage Condition"
            name="storageCondition"
            value={filters.storageCondition}
            onChange={handleFilterChange}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#3f51b5' }}>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Product Name</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Batch Number</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Storage Condition</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Schedule Period</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Mfg Date</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Exp Date</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredReports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No reports found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedReports.map((report) => (
                  <TableRow key={report.id} hover>
                    <TableCell>
                      {editingId === report.id ? (
                        <TextField
                          size="small"
                          value={editData.productName}
                          onChange={(e) =>
                            setEditData({ ...editData, productName: e.target.value })
                          }
                        />
                      ) : (
                        report.productName
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === report.id ? (
                        <TextField
                          size="small"
                          value={editData.batchNo}
                          onChange={(e) =>
                            setEditData({ ...editData, batchNo: e.target.value })
                          }
                        />
                      ) : (
                        report.batchNo
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === report.id ? (
                        <TextField
                          size="small"
                          value={editData.storageCondition}
                          onChange={(e) =>
                            setEditData({ ...editData, storageCondition: e.target.value })
                          }
                        />
                      ) : (
                        report.storageCondition || 'N/A'
                      )}
                    </TableCell>
                    <TableCell>{report.schedulePeriod}</TableCell>
                    <TableCell>{report.mfgDate}</TableCell>
                    <TableCell>{report.expDate}</TableCell>
                    <TableCell>
                      {editingId === report.id ? (
                        <>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleSave(report.id)}
                          >
                            <Save size={18} />
                          </IconButton>
                          <IconButton size="small" onClick={handleCancel}>
                            <X size={18} />
                          </IconButton>
                        </>
                      ) : (
                        <>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleEdit(report)}
                            title="Edit Report"
                          >
                            <Edit size={18} />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => handleOpenTestDialog(report.id)}
                            title="Edit Test Cases"
                          >
                            <FileEdit size={18} />
                          </IconButton>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<TrendingUp size={16} />}
                            sx={{ mr: 0.5, textTransform: 'none', minWidth: 'auto' }}
                            onClick={() => navigate(`/reports/${report.id}/oot-analysis?tab=0`)}
                            title="Out of Trend Analysis"
                          >
                            OOT
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            startIcon={<AlertTriangle size={16} />}
                            sx={{ textTransform: 'none', minWidth: 'auto' }}
                            onClick={() => navigate(`/reports/${report.id}/oot-analysis?tab=1`)}
                            title="Out of Specification Analysis"
                          >
                            OOS
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {filteredReports.length > 0 && (
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={filteredReports.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        )}
      </Paper>

      <Dialog
        open={testDialogOpen}
        onClose={handleCloseTestDialog}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              Edit Test Cases - {selectedReport?.productName} (Batch: {selectedReport?.batchNo})
            </Typography>
            <IconButton onClick={handleCloseTestDialog} size="small">
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {testLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer sx={{ maxHeight: 600 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '5%' }}>S.No</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '25%' }}>Test</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '20%' }}>Result</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '25%' }}>Specification</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '15%' }}>Objection</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600, width: '10%' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {testResults.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        No test results found
                      </TableCell>
                    </TableRow>
                  ) : (
                    testResults.map((test) => (
                      <TableRow key={test.id} hover>
                        <TableCell>{test.sno}</TableCell>
                        <TableCell>{test.test}</TableCell>
                        <TableCell>
                          {editingTestId === test.id ? (
                            <TextField
                              fullWidth
                              size="small"
                              value={testEditData.result || ''}
                              onChange={(e) =>
                                setTestEditData({ ...testEditData, result: e.target.value })
                              }
                            />
                          ) : (
                            test.result || ''
                          )}
                        </TableCell>
                        <TableCell>
                          {editingTestId === test.id ? (
                            <TextField
                              fullWidth
                              size="small"
                              value={testEditData.specification || ''}
                              onChange={(e) =>
                                setTestEditData({ ...testEditData, specification: e.target.value })
                              }
                            />
                          ) : (
                            test.specification || ''
                          )}
                        </TableCell>
                        <TableCell>
                          {editingTestId === test.id ? (
                            <TextField
                              fullWidth
                              size="small"
                              value={testEditData.objection || ''}
                              onChange={(e) =>
                                setTestEditData({ ...testEditData, objection: e.target.value })
                              }
                            />
                          ) : (
                            test.objection || ''
                          )}
                        </TableCell>
                        <TableCell>
                          {editingTestId === test.id ? (
                            <>
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => handleSaveTest(test.id)}
                              >
                                <Save size={16} />
                              </IconButton>
                              <IconButton size="small" onClick={handleCancelTestEdit}>
                                <X size={16} />
                              </IconButton>
                            </>
                          ) : (
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleEditTest(test)}
                            >
                              <Edit size={16} />
                            </IconButton>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleOpenHistory}
            startIcon={<HistoryIcon size={18} />}
            variant="text"
            sx={{ mr: 'auto' }}
          >
            View History
          </Button>
          <Button onClick={handleCloseTestDialog} variant="outlined">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={historyDialogOpen}
        onClose={handleCloseHistory}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              Change History - {selectedReport?.productName} (Batch: {selectedReport?.batchNo})
            </Typography>
            <IconButton onClick={handleCloseHistory} size="small">
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {historyLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <TableContainer sx={{ maxHeight: 500 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Date & Time</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>User</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Entity</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Field</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Old Value</TableCell>
                      <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>New Value</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {historyData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          No change history found
                        </TableCell>
                      </TableRow>
                    ) : (
                      historyData
                        .slice(historyPage * historyRowsPerPage, historyPage * historyRowsPerPage + historyRowsPerPage)
                        .map((item, index) => (
                      <TableRow key={index} hover>
                        <TableCell>{formatDate(item.modifiedAt)}</TableCell>
                        <TableCell>{item.modifiedBy || 'System'}</TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {item.entityType}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                            {item.fieldName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              color: 'text.secondary',
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.oldValue || 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              color: 'success.main',
                              fontWeight: 500,
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.newValue || 'N/A'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {historyData.length > 0 && (
              <TablePagination
                rowsPerPageOptions={[5, 10, 25, 50]}
                component="div"
                count={historyData.length}
                rowsPerPage={historyRowsPerPage}
                page={historyPage}
                onPageChange={handleHistoryPageChange}
                onRowsPerPageChange={handleHistoryRowsPerPageChange}
              />
            )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseHistory} variant="outlined">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Evidence Upload Dialog */}
      <Dialog open={evidenceDialogOpen} onClose={handleCancelEvidence} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          Evidence Required for Changes
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Alert severity="warning" sx={{ mb: 3 }}>
            All changes to test results or specifications must be documented with remarks and supporting evidence for audit purposes.
          </Alert>

          <TextField
            label="Remarks *"
            value={evidenceRemarks}
            onChange={(e) => setEvidenceRemarks(e.target.value)}
            multiline
            rows={4}
            fullWidth
            margin="normal"
            required
            placeholder="Explain why this change is being made..."
            helperText="Required: Provide a detailed explanation for this modification"
          />

          <Box sx={{ mt: 3 }}>
            <Button
              variant="outlined"
              component="label"
              disabled={evidenceUploading}
              fullWidth
              sx={{ height: 56 }}
            >
              {evidenceFile ? `Selected: ${evidenceFile.name}` : 'Upload Evidence Document *'}
              <input
                type="file"
                hidden
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setEvidenceFile(e.target.files[0]);
                  }
                }}
              />
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Required: Upload PDF, image, or document as evidence
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelEvidence} disabled={evidenceUploading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmSaveWithEvidence}
            variant="contained"
            disabled={evidenceUploading || !evidenceRemarks.trim() || !evidenceFile}
          >
            {evidenceUploading ? 'Uploading...' : 'Confirm & Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {filteredReports.length > 0 && (
        <Paper sx={{ mt: 4, p: 3, backgroundColor: '#f5f5f5' }}>
          <Divider sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a237e' }}>
                {user?.companyName || 'Company Name'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Branch: {user?.branchName || 'Branch Name'}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="caption" color="text.secondary">
                Report Generated on {new Date().toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>
            </Box>
          </Box>
        </Paper>
      )}
    </Container>
  );
}
