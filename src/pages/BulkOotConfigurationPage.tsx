import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  Snackbar,
  CircularProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import { ArrowBack, Save, CheckCircle, Pending, Settings } from '@mui/icons-material';
import { ootService, getAllProducts } from '../services/api';
import { OotConfiguration, Product } from '../types';

const BulkOotConfigurationPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [tests, setTests] = useState<OotConfiguration[]>([]);
  const [editedTests, setEditedTests] = useState<{ [key: number]: Partial<OotConfiguration> }>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const products = await getAllProducts();
      const currentProduct = products.find((p: Product) => p.id === Number(productId));
      setProduct(currentProduct || null);

      if (productId) {
        const testsData = await ootService.getUniqueTestsByProduct(Number(productId));
        setTests(testsData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      showSnackbar('Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleFieldChange = (index: number, field: string, value: any) => {
    setEditedTests((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        [field]: value,
      },
    }));
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      const promises: Promise<any>[] = [];

      Object.keys(editedTests).forEach((indexStr) => {
        const index = parseInt(indexStr);
        const test = tests[index];
        const edits = editedTests[index];

        if (Object.keys(edits).length > 0) {
          const updatedConfig: OotConfiguration = {
            ...test,
            ...edits,
            productId: Number(productId),
            isActive: true,
          };

          if (test.id) {
            promises.push(ootService.updateOotConfiguration(test.id, updatedConfig));
          } else {
            promises.push(ootService.createOotConfiguration(updatedConfig));
          }
        }
      });

      await Promise.all(promises);
      showSnackbar(`Successfully saved ${promises.length} test configurations`, 'success');
      setEditedTests({});
      loadData();
    } catch (error) {
      console.error('Error saving configurations:', error);
      showSnackbar('Failed to save some configurations', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: number, index: number) => {
    try {
      await ootService.approveOotConfiguration(id);
      showSnackbar('Configuration approved successfully', 'success');
      loadData();
    } catch (error) {
      console.error('Error approving configuration:', error);
      showSnackbar('Failed to approve configuration', 'error');
    }
  };

  const getDisplayValue = (test: OotConfiguration, index: number, field: keyof OotConfiguration) => {
    if (editedTests[index] && editedTests[index][field] !== undefined) {
      return editedTests[index][field];
    }
    return test[field];
  };

  const hasChanges = Object.keys(editedTests).length > 0;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton onClick={() => navigate('/manage-products')} size="small">
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h4" gutterBottom>
            Bulk OOT/OOS Configuration
          </Typography>
          {product && (
            <Typography variant="subtitle1" color="text.secondary">
              Product: {product.name} ({product.productCode})
            </Typography>
          )}
        </Box>
        <Button
          variant="contained"
          startIcon={<Save />}
          onClick={handleSaveAll}
          disabled={!hasChanges || saving}
          color="primary"
        >
          {saving ? 'Saving...' : `Save All Changes ${hasChanges ? `(${Object.keys(editedTests).length})` : ''}`}
        </Button>
      </Box>

      {tests.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No tests found for this product.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Upload at least one report for this product to configure OOT/OOS limits.
          </Typography>
        </Paper>
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            <strong>Instructions:</strong> Configure OOT (Out-of-Trend) and OOS (Out-of-Specification) limits for each test.
            All test names and specifications are automatically populated from uploaded reports.
            Modified fields are highlighted. Click "Save All Changes" when done.
          </Alert>

          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#1976d2' }}>
                  <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 60 }}>S.No</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 200 }}>Test Name</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 150 }}>Specification</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOT Lower</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOT Upper</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600, minWidth: 100 }}>% Threshold</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOS Lower</TableCell>
                  <TableCell align="right" sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOS Upper</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 100 }}>Status</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 80 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tests.map((test, index) => {
                  const isModified = editedTests[index] && Object.keys(editedTests[index]).length > 0;
                  return (
                    <TableRow
                      key={index}
                      sx={{
                        backgroundColor: isModified ? '#fff3e0' : 'inherit',
                        '&:hover': { backgroundColor: isModified ? '#ffe0b2' : '#f5f5f5' }
                      }}
                    >
                      <TableCell>{test.sno}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {test.testName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontSize="0.8rem">
                          {test.specification || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={getDisplayValue(test, index, 'ootLowerLimit') || ''}
                          onChange={(e) =>
                            handleFieldChange(index, 'ootLowerLimit', e.target.value ? parseFloat(e.target.value) : null)
                          }
                          sx={{ width: 100 }}
                          inputProps={{ step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={getDisplayValue(test, index, 'ootUpperLimit') || ''}
                          onChange={(e) =>
                            handleFieldChange(index, 'ootUpperLimit', e.target.value ? parseFloat(e.target.value) : null)
                          }
                          sx={{ width: 100 }}
                          inputProps={{ step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={getDisplayValue(test, index, 'percentageThreshold') || 10}
                          onChange={(e) =>
                            handleFieldChange(index, 'percentageThreshold', e.target.value ? parseFloat(e.target.value) : 10)
                          }
                          sx={{ width: 80 }}
                          inputProps={{ step: 0.1, min: 0, max: 100 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={getDisplayValue(test, index, 'specLowerLimit') || ''}
                          onChange={(e) =>
                            handleFieldChange(index, 'specLowerLimit', e.target.value ? parseFloat(e.target.value) : null)
                          }
                          sx={{ width: 100 }}
                          inputProps={{ step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={getDisplayValue(test, index, 'specUpperLimit') || ''}
                          onChange={(e) =>
                            handleFieldChange(index, 'specUpperLimit', e.target.value ? parseFloat(e.target.value) : null)
                          }
                          sx={{ width: 100 }}
                          inputProps={{ step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell>
                        {test.approvalStatus === 'APPROVED' ? (
                          <Chip
                            icon={<CheckCircle />}
                            label="Approved"
                            color="success"
                            size="small"
                          />
                        ) : (
                          <Chip
                            icon={<Pending />}
                            label="Pending"
                            color="warning"
                            size="small"
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {test.id && test.approvalStatus === 'PENDING' && (
                          <Tooltip title="Approve Configuration">
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => handleApprove(test.id!, index)}
                            >
                              Approve
                            </Button>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {hasChanges && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              You have unsaved changes. Click "Save All Changes" to apply them.
            </Alert>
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

export default BulkOotConfigurationPage;
