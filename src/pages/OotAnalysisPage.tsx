import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Chip,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Snackbar,
  Tabs,
  Tab,
  IconButton,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Remove,
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  ArrowBack,
} from '@mui/icons-material';
import { ootService } from '../services/api';
import { OotAnalysisResponse, OotTestResult } from '../types';

const OotAnalysisPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = parseInt(searchParams.get('tab') || '0');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [analysis, setAnalysis] = useState<OotAnalysisResponse | null>(null);
  const [oosAnalysis, setOosAnalysis] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [oosLoading, setOosLoading] = useState(false);
  const [justifications, setJustifications] = useState<{ [key: number]: string }>({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadOotAnalysis();
  }, [reportId]);

  useEffect(() => {
    if (activeTab === 1 && !oosAnalysis && !oosLoading) {
      loadOosAnalysis();
    }
  }, [activeTab]);

  const loadOotAnalysis = async () => {
    try {
      setLoading(true);
      const data = await ootService.performOotAnalysis(Number(reportId));
      setAnalysis(data);

      const initialJustifications: { [key: number]: string } = {};
      data.testResults.forEach((test) => {
        if (test.ootJustification) {
          initialJustifications[test.testResultId] = test.ootJustification;
        }
      });
      setJustifications(initialJustifications);
    } catch (error) {
      console.error('Error loading OOT analysis:', error);
      showSnackbar('Failed to load OOT analysis', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadOosAnalysis = async () => {
    try {
      setOosLoading(true);
      const data = await ootService.performOosAnalysis(Number(reportId));
      setOosAnalysis(data);
    } catch (error) {
      console.error('Error loading OOS analysis:', error);
      showSnackbar('Failed to load OOS analysis', 'error');
    } finally {
      setOosLoading(false);
    }
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleJustificationChange = (testResultId: number, value: string) => {
    setJustifications((prev) => ({
      ...prev,
      [testResultId]: value,
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'IN_TREND':
        return <CheckCircle sx={{ color: '#4caf50' }} />;
      case 'OOT_WARNING':
        return <Warning sx={{ color: '#ff9800' }} />;
      case 'OOT':
        return <ErrorIcon sx={{ color: '#d32f2f' }} />;
      case 'OOT_JUSTIFIED':
        return <CheckCircle sx={{ color: '#2196f3' }} />;
      default:
        return <Remove sx={{ color: '#9e9e9e' }} />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'IN_TREND':
        return 'In Trend';
      case 'OOT_WARNING':
        return 'Warning';
      case 'OOT':
        return 'Out of Trend';
      case 'OOT_JUSTIFIED':
        return 'Justified';
      default:
        return 'Pending';
    }
  };

  const getStatusColor = (status: string): 'success' | 'warning' | 'error' | 'info' | 'default' => {
    switch (status) {
      case 'IN_TREND':
        return 'success';
      case 'OOT_WARNING':
        return 'warning';
      case 'OOT':
        return 'error';
      case 'OOT_JUSTIFIED':
        return 'info';
      default:
        return 'default';
    }
  };

  const getTrendIcon = (percentageChange: number | null) => {
    if (percentageChange === null) return <Remove />;
    if (percentageChange > 0) return <TrendingUp sx={{ color: '#d32f2f' }} />;
    if (percentageChange < 0) return <TrendingDown sx={{ color: '#2196f3' }} />;
    return <Remove sx={{ color: '#9e9e9e' }} />;
  };

  const handleSubmit = async () => {
    if (!analysis) return;

    const testsRequiringJustification = analysis.testResults.filter(
      (test) => test.requiresJustification && !test.ootJustification
    );

    const missingJustifications = testsRequiringJustification.filter(
      (test) => !justifications[test.testResultId] || justifications[test.testResultId].trim() === ''
    );

    if (missingJustifications.length > 0) {
      showSnackbar(
        `Please provide justifications for all OOT tests (${missingJustifications.length} missing)`,
        'error'
      );
      return;
    }

    try {
      setSubmitting(true);

      const testJustifications = Object.entries(justifications)
        .filter(([_, justification]) => justification.trim() !== '')
        .map(([testResultId, justification]) => ({
          testResultId: Number(testResultId),
          justification,
        }));

      if (testJustifications.length > 0) {
        await ootService.submitOotJustifications({
          reportId: Number(reportId),
          testJustifications,
        });
      }

      showSnackbar('OOT analysis completed successfully', 'success');

      setTimeout(() => {
        const returnPath = location.state?.returnPath || '/dashboard';
        navigate(returnPath);
      }, 1500);
    } catch (error) {
      console.error('Error submitting justifications:', error);
      showSnackbar('Failed to submit justifications', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!analysis) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Failed to load OOT analysis data</Alert>
      </Box>
    );
  }

  const ootCount = analysis.testResults?.filter((t) => t.ootStatus === 'OOT').length || 0;
  const warningCount = analysis.testResults?.filter((t) => t.ootStatus === 'OOT_WARNING').length || 0;
  const inTrendCount = analysis.testResults?.filter((t) => t.ootStatus === 'IN_TREND').length || 0;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <ArrowBack />
        </IconButton>
        <Typography variant="h4" sx={{ flex: 1 }}>
          {activeTab === 0 ? 'Out-of-Trend (OOT) Analysis' : 'Out-of-Specification (OOS) Analysis'}
        </Typography>
      </Box>

      <Box sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="OOT Analysis" />
          <Tab label="OOS Analysis" />
        </Tabs>
      </Box>

      {activeTab === 0 && analysis && analysis.productNotConfigured && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="body1" fontWeight={600} gutterBottom>
            {analysis.configurationMessage}
          </Typography>
          <Typography variant="body2" sx={{ mt: 2, mb: 2 }}>
            To perform OOT analysis, you need to:
          </Typography>
          <ol style={{ margin: 0, paddingLeft: '20px' }}>
            <li>Register the product "{analysis.productName}" in Admin → Product Registration</li>
            <li>Configure OOT limits in Admin → Manage Products → Configure OOT/OOS</li>
          </ol>
          <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
            <Button variant="contained" onClick={() => navigate('/register-product')}>
              Register Product
            </Button>
            {analysis.productId && (
              <Button variant="contained" color="secondary" onClick={() => navigate(`/products/${analysis.productId}/oot-configuration`)}>
                Configure Limits
              </Button>
            )}
            <Button variant="outlined" onClick={() => navigate('/manage-products')}>
              Manage Products
            </Button>
          </Box>
        </Alert>
      )}

      {activeTab === 0 && analysis && !analysis.productNotConfigured && (
      <>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, mb: 3 }}>
        <Box sx={{ flex: { xs: '1', md: '2' } }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Report Information
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 45%' } }}>
                  <Typography variant="body2" color="text.secondary">
                    Product:
                  </Typography>
                  <Typography variant="body1">{analysis.productName}</Typography>
                </Box>
                <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 45%' } }}>
                  <Typography variant="body2" color="text.secondary">
                    Batch No:
                  </Typography>
                  <Typography variant="body1">{analysis.batchNo}</Typography>
                </Box>
                <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 45%' } }}>
                  <Typography variant="body2" color="text.secondary">
                    Storage Condition:
                  </Typography>
                  <Typography variant="body1">{analysis.storageCondition}</Typography>
                </Box>
                <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 45%' } }}>
                  <Typography variant="body2" color="text.secondary">
                    Current Period:
                  </Typography>
                  <Typography variant="body1">{analysis.schedulePeriod}</Typography>
                </Box>
                <Box sx={{ flex: '1 1 100%' }}>
                  <Typography variant="body2" color="text.secondary">
                    Previous Period:
                  </Typography>
                  <Typography variant="body1">
                    {analysis.previousSchedulePeriod || 'No previous period found'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: '1' }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                OOT Summary
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">In Trend:</Typography>
                  <Chip label={inTrendCount} color="success" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Warning:</Typography>
                  <Chip label={warningCount} color="warning" size="small" />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Out of Trend:</Typography>
                  <Chip label={ootCount} color="error" size="small" />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>

      {!analysis.previousSchedulePeriod && (
        <Alert severity="info" sx={{ mb: 3 }}>
          No previous period data found for comparison. OOT analysis requires at least one previous period with the same product, batch, and storage condition.
        </Alert>
      )}

      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell><strong>S.No</strong></TableCell>
              <TableCell><strong>Test Name</strong></TableCell>
              <TableCell><strong>Specification</strong></TableCell>
              <TableCell align="right"><strong>Current Value</strong></TableCell>
              <TableCell align="right"><strong>Previous Value</strong></TableCell>
              <TableCell align="center"><strong>% Change</strong></TableCell>
              <TableCell align="center"><strong>Status</strong></TableCell>
              <TableCell><strong>Justification</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {analysis.testResults.map((test: OotTestResult) => (
              <TableRow
                key={test.testResultId}
                sx={{
                  backgroundColor: test.requiresJustification ? '#fff3e0' : 'inherit',
                }}
              >
                <TableCell>{test.sno}</TableCell>
                <TableCell>{test.testName}</TableCell>
                <TableCell>{test.specification}</TableCell>
                <TableCell align="right">
                  <Box
                    sx={{
                      display: 'inline-block',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      backgroundColor: test.colorCode + '20',
                      color: test.colorCode,
                      fontWeight: 'bold',
                    }}
                  >
                    {test.currentValue !== null ? test.currentValue : '-'}
                  </Box>
                </TableCell>
                <TableCell align="right">
                  {test.previousValue !== null ? test.previousValue : '-'}
                </TableCell>
                <TableCell align="center">
                  {test.percentageChange !== null ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      {getTrendIcon(test.percentageChange)}
                      <Typography
                        variant="body2"
                        sx={{ color: test.colorCode, fontWeight: 'bold' }}
                      >
                        {Math.abs(test.percentageChange).toFixed(2)}%
                      </Typography>
                    </Box>
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell align="center">
                  <Chip
                    icon={getStatusIcon(test.ootStatus)}
                    label={getStatusLabel(test.ootStatus)}
                    color={getStatusColor(test.ootStatus)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {test.requiresJustification ? (
                    <TextField
                      size="small"
                      multiline
                      rows={2}
                      fullWidth
                      placeholder="Required: Provide justification for OOT value"
                      value={justifications[test.testResultId] || ''}
                      onChange={(e) =>
                        handleJustificationChange(test.testResultId, e.target.value)
                      }
                      required
                      error={
                        !justifications[test.testResultId] ||
                        justifications[test.testResultId].trim() === ''
                      }
                    />
                  ) : test.ootJustification ? (
                    <Typography variant="body2" color="text.secondary">
                      {test.ootJustification}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      -
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button variant="outlined" onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={submitting}
          size="large"
        >
          {submitting ? <CircularProgress size={24} /> : 'Submit & Complete'}
        </Button>
      </Box>

      </>
      )}

      {activeTab === 1 && (
        <>
          {oosLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="40vh">
              <CircularProgress />
            </Box>
          ) : oosAnalysis && oosAnalysis.productNotConfigured ? (
            <Alert severity="warning" sx={{ mb: 3 }}>
              <Typography variant="body1" fontWeight={600} gutterBottom>
                {oosAnalysis.configurationMessage}
              </Typography>
              <Typography variant="body2" sx={{ mt: 2, mb: 2 }}>
                To perform OOS analysis, you need to:
              </Typography>
              <ol style={{ margin: 0, paddingLeft: '20px' }}>
                <li>Register the product "{oosAnalysis.productName}" in Admin → Product Registration</li>
                <li>Configure OOS specification limits in Admin → Manage Products → Configure OOT/OOS</li>
              </ol>
              <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                <Button variant="contained" onClick={() => navigate('/register-product')}>
                  Register Product
                </Button>
                {oosAnalysis.productId && (
                  <Button variant="contained" color="secondary" onClick={() => navigate(`/products/${oosAnalysis.productId}/oot-configuration`)}>
                    Configure Limits
                  </Button>
                )}
                <Button variant="outlined" onClick={() => navigate('/manage-products')}>
                  Manage Products
                </Button>
              </Box>
            </Alert>
          ) : oosAnalysis ? (
            <>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: 3 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Report Information
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                      <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 30%' } }}>
                        <Typography variant="body2" color="text.secondary">Product:</Typography>
                        <Typography variant="body1">{oosAnalysis.productName}</Typography>
                      </Box>
                      <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 30%' } }}>
                        <Typography variant="body2" color="text.secondary">Batch No:</Typography>
                        <Typography variant="body1">{oosAnalysis.batchNo}</Typography>
                      </Box>
                      <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 30%' } }}>
                        <Typography variant="body2" color="text.secondary">Storage Condition:</Typography>
                        <Typography variant="body1">{oosAnalysis.storageCondition}</Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>

                <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                  <Card sx={{ flex: 1, bgcolor: '#e3f2fd' }}>
                    <CardContent>
                      <Typography variant="h6">Total Tests</Typography>
                      <Typography variant="h3">{oosAnalysis.summary.totalTests}</Typography>
                    </CardContent>
                  </Card>
                  <Card sx={{ flex: 1, bgcolor: '#fff3e0' }}>
                    <CardContent>
                      <Typography variant="h6">OOS Count</Typography>
                      <Typography variant="h3" color="error">{oosAnalysis.summary.oosCount}</Typography>
                    </CardContent>
                  </Card>
                  <Card sx={{ flex: 1, bgcolor: '#f3e5f5' }}>
                    <CardContent>
                      <Typography variant="h6">OOS Rate</Typography>
                      <Typography variant="h3">{oosAnalysis.summary.oosRate.toFixed(2)}%</Typography>
                    </CardContent>
                  </Card>
                </Box>
              </Box>

              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  OOS Test Results
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#1976d2' }}>
                        <TableCell sx={{ color: 'white' }}><strong>S.No</strong></TableCell>
                        <TableCell sx={{ color: 'white' }}><strong>Test</strong></TableCell>
                        <TableCell sx={{ color: 'white' }}><strong>Value</strong></TableCell>
                        <TableCell sx={{ color: 'white' }}><strong>Spec Limits</strong></TableCell>
                        <TableCell sx={{ color: 'white' }}><strong>Distance</strong></TableCell>
                        <TableCell sx={{ color: 'white' }}><strong>Status</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {oosAnalysis.testResults.map((test: any) => (
                        <TableRow key={test.testResultId} sx={{ backgroundColor: test.colorCode + '20' }}>
                          <TableCell>{test.sno}</TableCell>
                          <TableCell>{test.testName}</TableCell>
                          <TableCell>{test.value?.toFixed(2)}</TableCell>
                          <TableCell>
                            {test.specLowerLimit?.toFixed(2)} - {test.specUpperLimit?.toFixed(2)} {test.specUnit}
                          </TableCell>
                          <TableCell>{test.specDistancePercent?.toFixed(2)}%</TableCell>
                          <TableCell>
                            <Chip
                              label={test.oosStatus}
                              color={
                                test.oosStatus === 'IN_SPEC' ? 'success' :
                                test.oosStatus === 'OOS_WARNING' ? 'warning' :
                                test.oosStatus === 'OOS' ? 'error' : 'info'
                              }
                              size="small"
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          ) : (
            <Alert severity="info">Click "Load OOS Analysis" to view out-of-specification analysis</Alert>
          )}
        </>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default OotAnalysisPage;
