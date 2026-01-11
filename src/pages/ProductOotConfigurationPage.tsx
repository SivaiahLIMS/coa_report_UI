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
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Alert,
  Snackbar,
  CircularProgress,
} from '@mui/material';
import { Edit, Delete, Add, ArrowBack, CheckCircle, Pending } from '@mui/icons-material';
import { ootService, getAllProducts } from '../services/api';
import { OotConfiguration, Product } from '../types';

const ProductOotConfigurationPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [configurations, setConfigurations] = useState<OotConfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingConfig, setEditingConfig] = useState<OotConfiguration | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const [formData, setFormData] = useState({
    sno: '',
    testName: '',
    specification: '',
    ootLowerLimit: '',
    ootUpperLimit: '',
    percentageThreshold: '10.00',
  });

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
        const configs = await ootService.getOotConfigurationsByProduct(Number(productId));
        setConfigurations(configs);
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

  const handleOpenDialog = (config?: OotConfiguration) => {
    if (config) {
      setEditingConfig(config);
      setFormData({
        sno: config.sno,
        testName: config.testName,
        specification: config.specification || '',
        ootLowerLimit: config.ootLowerLimit?.toString() || '',
        ootUpperLimit: config.ootUpperLimit?.toString() || '',
        percentageThreshold: config.percentageThreshold.toString(),
      });
    } else {
      setEditingConfig(null);
      setFormData({
        sno: '',
        testName: '',
        specification: '',
        ootLowerLimit: '',
        ootUpperLimit: '',
        percentageThreshold: '10.00',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingConfig(null);
  };

  const handleSaveConfiguration = async () => {
    try {
      const configData: OotConfiguration = {
        productId: Number(productId),
        sno: formData.sno,
        testName: formData.testName,
        specification: formData.specification || undefined,
        ootLowerLimit: formData.ootLowerLimit ? parseFloat(formData.ootLowerLimit) : undefined,
        ootUpperLimit: formData.ootUpperLimit ? parseFloat(formData.ootUpperLimit) : undefined,
        percentageThreshold: parseFloat(formData.percentageThreshold),
        isActive: true,
        approvalStatus: 'PENDING',
      };

      if (editingConfig?.id) {
        await ootService.updateOotConfiguration(editingConfig.id, configData);
        showSnackbar('Configuration updated successfully', 'success');
      } else {
        await ootService.createOotConfiguration(configData);
        showSnackbar('Configuration created successfully', 'success');
      }

      handleCloseDialog();
      loadData();
    } catch (error) {
      console.error('Error saving configuration:', error);
      showSnackbar('Failed to save configuration', 'error');
    }
  };

  const handleDeleteConfiguration = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this configuration?')) {
      try {
        await ootService.deleteOotConfiguration(id);
        showSnackbar('Configuration deleted successfully', 'success');
        loadData();
      } catch (error) {
        console.error('Error deleting configuration:', error);
        showSnackbar('Failed to delete configuration', 'error');
      }
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await ootService.approveOotConfiguration(id);
      showSnackbar('Configuration approved successfully', 'success');
      loadData();
    } catch (error) {
      console.error('Error approving configuration:', error);
      showSnackbar('Failed to approve configuration', 'error');
    }
  };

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
            OOT Configuration
          </Typography>
          {product && (
            <Typography variant="subtitle1" color="text.secondary">
              Product: {product.name} ({product.productCode})
            </Typography>
          )}
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Add Test Configuration
        </Button>
      </Box>

      {configurations.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No OOT configurations found for this product.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Click "Add Test Configuration" to define OOT limits for tests.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell><strong>S.No</strong></TableCell>
                <TableCell><strong>Test Name</strong></TableCell>
                <TableCell><strong>Specification</strong></TableCell>
                <TableCell align="right"><strong>Lower Limit</strong></TableCell>
                <TableCell align="right"><strong>Upper Limit</strong></TableCell>
                <TableCell align="right"><strong>% Threshold</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {configurations.map((config) => (
                <TableRow key={config.id}>
                  <TableCell>{config.sno}</TableCell>
                  <TableCell>{config.testName}</TableCell>
                  <TableCell>{config.specification || '-'}</TableCell>
                  <TableCell align="right">{config.ootLowerLimit || '-'}</TableCell>
                  <TableCell align="right">{config.ootUpperLimit || '-'}</TableCell>
                  <TableCell align="right">{config.percentageThreshold}%</TableCell>
                  <TableCell>
                    {config.approvalStatus === 'APPROVED' ? (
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
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(config)}
                      color="primary"
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteConfiguration(config.id!)}
                      color="error"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                    {config.approvalStatus === 'PENDING' && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleApprove(config.id!)}
                        sx={{ ml: 1 }}
                      >
                        Approve
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingConfig ? 'Edit OOT Configuration' : 'Add OOT Configuration'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <TextField
              label="S.No"
              value={formData.sno}
              onChange={(e) => setFormData({ ...formData, sno: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Test Name"
              value={formData.testName}
              onChange={(e) => setFormData({ ...formData, testName: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Specification"
              value={formData.specification}
              onChange={(e) => setFormData({ ...formData, specification: e.target.value })}
              fullWidth
            />
            <TextField
              label="OOT Lower Limit"
              type="number"
              value={formData.ootLowerLimit}
              onChange={(e) => setFormData({ ...formData, ootLowerLimit: e.target.value })}
              fullWidth
              helperText="Leave empty if not applicable"
            />
            <TextField
              label="OOT Upper Limit"
              type="number"
              value={formData.ootUpperLimit}
              onChange={(e) => setFormData({ ...formData, ootUpperLimit: e.target.value })}
              fullWidth
              helperText="Leave empty if not applicable"
            />
            <TextField
              label="Percentage Threshold (%)"
              type="number"
              value={formData.percentageThreshold}
              onChange={(e) => setFormData({ ...formData, percentageThreshold: e.target.value })}
              fullWidth
              required
              helperText="Default: 10%. Triggers OOT if % change exceeds this value"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveConfiguration}
            variant="contained"
            disabled={!formData.sno || !formData.testName || !formData.percentageThreshold}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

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

export default ProductOotConfigurationPage;
