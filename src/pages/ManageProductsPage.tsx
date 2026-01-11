import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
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
  Button,
  TextField,
  Typography,
  Tooltip,
  Alert,
  Snackbar,
  CircularProgress,
  Chip,
  TablePagination,
  TableSortLabel,
} from '@mui/material';
import { Edit, Package } from 'lucide-react';
import { Settings } from '@mui/icons-material';
import api from '../services/api';

type Order = 'asc' | 'desc';

interface ProductDetails {
  id: number;
  productName: string;
  productCode: string;
  arNo: string;
  drugProductMfgLocation: string;
  drugSubstanceMfgLocation: string;
  drugSubstanceBatchNo: string;
  specificationId: string;
  batchSize: string;
  protocolId: string;
  stpNo: string;
  mfgDate: string;
  expDate: string;
  storageCondition: string;
  scheduleDate: string;
  sampleOrientation: string;
  packageType: string;
  packSize: string;
  hdpeCapDetails: string;
  ldpeNozzleDetails: string;
  ldpeBottleDetails: string;
  market: string;
  status: string;
}

const ManageProductsPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductDetails | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [order, setOrder] = useState<Order>('asc');
  const [orderBy, setOrderBy] = useState<keyof ProductDetails>('productName');

  const [formData, setFormData] = useState<Partial<ProductDetails>>({});

  useEffect(() => {
    fetchProducts();
  }, [page, rowsPerPage, order, orderBy]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/products', {
        params: {
          page,
          size: rowsPerPage,
          sortBy: orderBy,
          sortDirection: order,
        },
      });
      setProducts(response.data.content);
      setTotalElements(response.data.totalElements);
    } catch (error) {
      console.error('Error fetching products:', error);
      showSnackbar('Failed to fetch products', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (product: ProductDetails) => {
    setSelectedProduct(product);
    setFormData({ ...product });
    setEditDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setEditDialogOpen(false);
    setSelectedProduct(null);
    setFormData({});
  };

  const handleUpdateProduct = async () => {
    if (!selectedProduct) return;

    try {
      const updateData = {
        productName: formData.productName,
        productCode: formData.productCode,
        arNo: formData.arNo,
        drugProductMfgLocation: formData.drugProductMfgLocation,
        drugSubstanceMfgLocation: formData.drugSubstanceMfgLocation,
        drugSubstanceBatchNo: formData.drugSubstanceBatchNo,
        specificationId: formData.specificationId,
        batchSize: formData.batchSize,
        protocolId: formData.protocolId,
        stpNo: formData.stpNo,
        mfgDate: formData.mfgDate,
        expDate: formData.expDate,
        storageCondition: formData.storageCondition,
        scheduleDate: formData.scheduleDate,
        sampleOrientation: formData.sampleOrientation,
        packageType: formData.packageType,
        packSize: formData.packSize,
        hdpeCapDetails: formData.hdpeCapDetails,
        ldpeNozzleDetails: formData.ldpeNozzleDetails,
        ldpeBottleDetails: formData.ldpeBottleDetails,
        market: formData.market,
      };

      await api.put(`/products/${selectedProduct.id}`, updateData);
      showSnackbar('Product updated successfully', 'success');
      handleCloseDialog();
      fetchProducts();
    } catch (error: any) {
      console.error('Error updating product:', error);
      const errorMessage = error.response?.data?.message || 'Failed to update product';
      showSnackbar(errorMessage, 'error');
    }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleRequestSort = (property: keyof ProductDetails) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
    setPage(0);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  function descendingComparator<T>(a: T, b: T, orderBy: keyof T) {
    if (b[orderBy] < a[orderBy]) {
      return -1;
    }
    if (b[orderBy] > a[orderBy]) {
      return 1;
    }
    return 0;
  }

  function getComparator<Key extends keyof any>(
    order: Order,
    orderBy: Key,
  ): (a: { [key in Key]: number | string }, b: { [key in Key]: number | string }) => number {
    return order === 'desc'
      ? (a, b) => descendingComparator(a, b, orderBy)
      : (a, b) => -descendingComparator(a, b, orderBy);
  }

  const sortedProducts = [...products].sort(getComparator(order, orderBy));
  const paginatedProducts = sortedProducts.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  if (loading) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Package size={32} style={{ marginRight: '16px', color: '#1976d2' }} />
          <Typography variant="h4" sx={{ fontWeight: 600, color: 'primary.main' }}>
            Manage Registered Products
          </Typography>
        </Box>

        {products.length === 0 ? (
          <Alert severity="info">No products registered yet.</Alert>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'primary.main' }}>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'productName' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'productName'}
                        direction={orderBy === 'productName' ? order : 'asc'}
                        onClick={() => handleRequestSort('productName')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        Product Name
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'productCode' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'productCode'}
                        direction={orderBy === 'productCode' ? order : 'asc'}
                        onClick={() => handleRequestSort('productCode')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        Product Code
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'arNo' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'arNo'}
                        direction={orderBy === 'arNo' ? order : 'asc'}
                        onClick={() => handleRequestSort('arNo')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        AR No
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'batchSize' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'batchSize'}
                        direction={orderBy === 'batchSize' ? order : 'asc'}
                        onClick={() => handleRequestSort('batchSize')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        Batch Size
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'mfgDate' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'mfgDate'}
                        direction={orderBy === 'mfgDate' ? order : 'asc'}
                        onClick={() => handleRequestSort('mfgDate')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        MFG Date
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'expDate' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'expDate'}
                        direction={orderBy === 'expDate' ? order : 'asc'}
                        onClick={() => handleRequestSort('expDate')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        EXP Date
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'status' ? order : false}>
                      <TableSortLabel
                        active={orderBy === 'status'}
                        direction={orderBy === 'status' ? order : 'asc'}
                        onClick={() => handleRequestSort('status')}
                        sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                      >
                        Status
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id} sx={{ '&:hover': { backgroundColor: 'action.hover' } }}>
                      <TableCell>{product.productName}</TableCell>
                      <TableCell>{product.productCode}</TableCell>
                      <TableCell>{product.arNo}</TableCell>
                      <TableCell>{product.batchSize}</TableCell>
                      <TableCell>{product.mfgDate}</TableCell>
                      <TableCell>{product.expDate}</TableCell>
                      <TableCell>
                        <Chip
                          label={product.status}
                          color={product.status === 'ACTIVE' ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Tooltip title="Edit Product">
                          <IconButton size="small" color="primary" onClick={() => handleEditClick(product)}>
                            <Edit size={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Configure OOT">
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => navigate(`/products/${product.id}/oot-configuration`)}
                          >
                            <Settings fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={totalElements}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </>
        )}
      </Paper>

      <Dialog open={editDialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Package size={24} />
            <span>Edit Product</span>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mt: 2, mb: 2 }}>
            Note: Product Name cannot be changed
          </Alert>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Product Name"
              value={formData.productName || ''}
              fullWidth
              disabled
              helperText="Product name cannot be changed"
            />
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Product Code"
                value={formData.productCode || ''}
                onChange={(e) => setFormData({ ...formData, productCode: e.target.value })}
                fullWidth
              />
              <TextField
                label="AR No"
                value={formData.arNo || ''}
                onChange={(e) => setFormData({ ...formData, arNo: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Drug Product Mfg Location"
                value={formData.drugProductMfgLocation || ''}
                onChange={(e) => setFormData({ ...formData, drugProductMfgLocation: e.target.value })}
                fullWidth
              />
              <TextField
                label="Drug Substance Mfg Location"
                value={formData.drugSubstanceMfgLocation || ''}
                onChange={(e) => setFormData({ ...formData, drugSubstanceMfgLocation: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Drug Substance Batch No"
                value={formData.drugSubstanceBatchNo || ''}
                onChange={(e) => setFormData({ ...formData, drugSubstanceBatchNo: e.target.value })}
                fullWidth
              />
              <TextField
                label="Specification ID"
                value={formData.specificationId || ''}
                onChange={(e) => setFormData({ ...formData, specificationId: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Batch Size"
                value={formData.batchSize || ''}
                onChange={(e) => setFormData({ ...formData, batchSize: e.target.value })}
                fullWidth
              />
              <TextField
                label="Protocol ID"
                value={formData.protocolId || ''}
                onChange={(e) => setFormData({ ...formData, protocolId: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="STP No"
                value={formData.stpNo || ''}
                onChange={(e) => setFormData({ ...formData, stpNo: e.target.value })}
                fullWidth
              />
              <TextField
                label="Manufacturing Date"
                type="date"
                value={formData.mfgDate || ''}
                onChange={(e) => setFormData({ ...formData, mfgDate: e.target.value })}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Expiry Date"
                type="date"
                value={formData.expDate || ''}
                onChange={(e) => setFormData({ ...formData, expDate: e.target.value })}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Storage Condition"
                value={formData.storageCondition || ''}
                onChange={(e) => setFormData({ ...formData, storageCondition: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Schedule Date"
                type="date"
                value={formData.scheduleDate || ''}
                onChange={(e) => setFormData({ ...formData, scheduleDate: e.target.value })}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Sample Orientation"
                value={formData.sampleOrientation || ''}
                onChange={(e) => setFormData({ ...formData, sampleOrientation: e.target.value })}
                fullWidth
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField
                label="Package Type"
                value={formData.packageType || ''}
                onChange={(e) => setFormData({ ...formData, packageType: e.target.value })}
                fullWidth
              />
              <TextField
                label="Pack Size"
                value={formData.packSize || ''}
                onChange={(e) => setFormData({ ...formData, packSize: e.target.value })}
                fullWidth
              />
            </Box>
            <TextField
              label="Market"
              value={formData.market || ''}
              onChange={(e) => setFormData({ ...formData, market: e.target.value })}
              fullWidth
            />
            <TextField
              label="HDPE Cap Details"
              value={formData.hdpeCapDetails || ''}
              onChange={(e) => setFormData({ ...formData, hdpeCapDetails: e.target.value })}
              fullWidth
              multiline
              rows={2}
            />
            <TextField
              label="LDPE Nozzle Details"
              value={formData.ldpeNozzleDetails || ''}
              onChange={(e) => setFormData({ ...formData, ldpeNozzleDetails: e.target.value })}
              fullWidth
              multiline
              rows={2}
            />
            <TextField
              label="LDPE Bottle Details"
              value={formData.ldpeBottleDetails || ''}
              onChange={(e) => setFormData({ ...formData, ldpeBottleDetails: e.target.value })}
              fullWidth
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleUpdateProduct} variant="contained" color="primary">
            Update Product
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ManageProductsPage;
