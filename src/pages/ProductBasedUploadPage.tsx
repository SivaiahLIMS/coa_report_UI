import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  Card,
  CardContent,
  LinearProgress,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Collapse,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TablePagination,
  Autocomplete,
} from '@mui/material';
import { Upload, CheckCircle2, FileText, Search, ChevronDown, ChevronUp, Edit3 } from 'lucide-react';
import { getAllProducts } from '../services/api';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ManualEntryDialog from '../components/ManualEntryDialog';

interface Product {
  id: number;
  productName: string;
  productCode: string;
  batchNo: string;
  arNo: string;
  specificationId: string;
  batchSize: string;
  storageCondition: string;
  sampleOrientation: string;
  mfgDate: string;
  expDate: string;
}

interface ProductWithSchedules extends Product {
  uploadedSchedules: string[];
}

interface TestResultPreview {
  sNo: string;
  test: string;
  result: string;
  specification: string;
}

interface PreviewData {
  testResults: TestResultPreview[];
}

const COMMON_SCHEDULES = [
  'Initial',
  '1 Month',
  '2 Months',
  '3 Months',
  '6 Months',
  '9 Months',
  '12 Months',
  '18 Months',
  '24 Months',
  '36 Months',
];

const ProductBasedUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductWithSchedules[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductWithSchedules[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithSchedules | null>(null);
  const [schedulePeriod, setSchedulePeriod] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [manualEntryDialogOpen, setManualEntryDialogOpen] = useState(false);
  const [selectedProductForManual, setSelectedProductForManual] = useState<ProductWithSchedules | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { user } = useAuth();

  useEffect(() => {
    loadProductsWithSchedules();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchQuery, products]);

  const loadProductsWithSchedules = async () => {
    try {
      const productsResponse = await getAllProducts(0, 1000);

      if (!productsResponse || !productsResponse.content || !Array.isArray(productsResponse.content)) {
        console.error('Invalid products data:', productsResponse);
        setError('Invalid response from server');
        return;
      }

      const productsData = productsResponse.content;

      const productsWithSchedules = await Promise.all(
        productsData.map(async (product) => {
          try {
            const response = await api.get('/reports', {
              params: {
                page: 0,
                size: 1000,
                productName: product.productName,
                productCode: product.productCode,
                batchNo: product.batchNo,
              },
            });

            const schedules = response.data.content
              .filter((report: any) =>
                report.productName === product.productName &&
                report.productCode === product.productCode &&
                report.batchNo === product.batchNo &&
                report.storageCondition === product.storageCondition
              )
              .map((report: any) => report.schedulePeriod)
              .filter((schedule: string) => schedule);

            return {
              ...product,
              uploadedSchedules: [...new Set(schedules)],
            };
          } catch (err) {
            return {
              ...product,
              uploadedSchedules: [],
            };
          }
        })
      );

      setProducts(productsWithSchedules);
      setFilteredProducts(productsWithSchedules);
    } catch (err) {
      console.error('Error loading products:', err);
      setError('Failed to load products');
    }
  };

  const filterProducts = () => {
    if (!searchQuery.trim()) {
      setFilteredProducts(products);
      setPage(0);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = products.filter(
      (product) =>
        product.productName.toLowerCase().includes(query) ||
        product.productCode.toLowerCase().includes(query) ||
        product.batchNo.toLowerCase().includes(query) ||
        product.storageCondition.toLowerCase().includes(query)
    );
    setFilteredProducts(filtered);
    setPage(0);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedProducts = filteredProducts.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError('Please select a PDF file');
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!selectedProduct) {
      setError('Please select a product from the table');
      return;
    }

    if (!schedulePeriod.trim()) {
      setError('Please enter schedule period');
      return;
    }

    if (!file) {
      setError('Please select a PDF file to upload');
      return;
    }

    if (selectedProduct.uploadedSchedules.includes(schedulePeriod)) {
      setError(`Schedule period "${schedulePeriod}" has already been uploaded for this product. Please choose a different schedule period.`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/reports/product-based-preview', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setPreviewData(response.data);
      setPreviewDialogOpen(true);
      setDialogOpen(false);
    } catch (err: any) {
      console.error('Preview error:', err);
      const errorData = err.response?.data;
      let errorMessage = 'Failed to process PDF';

      if (errorData?.error === 'SCANNED_PDF_NOT_SUPPORTED') {
        errorMessage = errorData.message + '\n\nSuggestion: ' + errorData.suggestion;
      } else if (typeof errorData === 'string') {
        errorMessage = errorData;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmUpload = async () => {
    if (!selectedProduct || !previewData || !file) return;

    setUploadProgress(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('productName', selectedProduct.productName);
      formData.append('productCode', selectedProduct.productCode);
      formData.append('batchNo', selectedProduct.batchNo);
      formData.append('arNo', selectedProduct.arNo || '');
      formData.append('specificationId', selectedProduct.specificationId || '');
      formData.append('batchSize', selectedProduct.batchSize || '');
      formData.append('storageCondition', selectedProduct.storageCondition || '');
      formData.append('sampleOrientation', selectedProduct.sampleOrientation || '');
      formData.append('schedulePeriod', schedulePeriod);
      formData.append('companyId', user?.companyId?.toString() || '');
      formData.append('branchId', user?.branchId?.toString() || '');

      const response = await api.post('/reports/product-based-upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const reportId = response.data?.id || response.data?.reportId || response.data;

      setPreviewDialogOpen(false);
      setPreviewData(null);
      setSchedulePeriod('');
      setFile(null);
      setSelectedProduct(null);

      navigate(`/reports/${reportId}/oot-analysis`, {
        state: { returnPath: '/product-upload' },
      });
    } catch (err: any) {
      console.error('Upload error:', err);
      const errorData = err.response?.data;
      let errorMessage = 'Failed to upload report';

      if (errorData?.error === 'SCANNED_PDF_NOT_SUPPORTED') {
        errorMessage = errorData.message + '\n\nSuggestion: ' + errorData.suggestion;
      } else if (typeof errorData === 'string') {
        errorMessage = errorData;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      }

      setError(errorMessage);
    } finally {
      setUploadProgress(false);
    }
  };

  const handleCancelPreview = () => {
    setPreviewDialogOpen(false);
    setPreviewData(null);
    setDialogOpen(true);
  };

  const handleTestResultChange = (index: number, field: keyof TestResultPreview, value: string) => {
    if (previewData) {
      const updatedTestResults = [...previewData.testResults];
      updatedTestResults[index] = { ...updatedTestResults[index], [field]: value };
      setPreviewData({ ...previewData, testResults: updatedTestResults });
    }
  };

  const toggleRowExpansion = (productId: number) => {
    setExpandedRow(expandedRow === productId ? null : productId);
  };

  const handleSelectProduct = (product: ProductWithSchedules) => {
    setSelectedProduct(product);
    setDialogOpen(true);
    setError(null);
    setSchedulePeriod('');
    setFile(null);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSchedulePeriod('');
    setFile(null);
    setError(null);
  };

  const handleOpenManualEntry = (product: ProductWithSchedules) => {
    setSelectedProductForManual(product);
    setManualEntryDialogOpen(true);
  };

  const handleCloseManualEntry = () => {
    setManualEntryDialogOpen(false);
    setSelectedProductForManual(null);
  };

  const handleManualEntrySubmit = async (data: any) => {
    try {
      const payload = {
        productName: data.productName,
        productCode: data.productCode,
        specificationId: data.specificationId,
        storageCondition: data.storageCondition,
        sampleOrientation: data.sampleOrientation,
        batchNo: data.batchNo,
        batchSize: data.batchSize,
        mfgDate: data.mfgDate,
        schedulePeriod: data.schedulePeriod,
        arNo: data.arNo,
        branchName: user?.branchName || '',
        companyName: user?.companyName || '',
        testResults: data.testResults,
      };

      await api.post('/reports/manual', payload);
      setSuccess(true);
      loadProductsWithSchedules();

      setTimeout(() => {
        setSuccess(false);
      }, 5000);
    } catch (err: any) {
      throw err;
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
          Upload Report for Registered Product
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Select a product from the table, then choose to upload a PDF report or enter test data manually
        </Typography>
      </Box>

      {uploadProgress && (
        <Box sx={{ mb: 3 }}>
          <LinearProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 3 }}
          icon={<CheckCircle2 />}
          onClose={() => setSuccess(false)}
        >
          Report uploaded successfully! The data has been submitted for review.
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', lg: 'row' } }}>
        <Box sx={{ flex: { lg: 2 } }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6">Registered Products</Typography>
              <TextField
                size="small"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search size={20} />
                    </InputAdornment>
                  ),
                }}
                sx={{ width: 300 }}
              />
            </Box>

            <TableContainer sx={{ maxHeight: 500 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell width={40}></TableCell>
                    <TableCell><strong>Product Name</strong></TableCell>
                    <TableCell><strong>Code</strong></TableCell>
                    <TableCell><strong>Batch No</strong></TableCell>
                    <TableCell><strong>Storage</strong></TableCell>
                    <TableCell><strong>Uploaded Schedules</strong></TableCell>
                    <TableCell align="center"><strong>Action</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          {filteredProducts.length === 0 ? 'No products found. Register a product first.' : 'No products match your search.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedProducts.map((product) => (
                      <React.Fragment key={product.id}>
                        <TableRow hover>
                          <TableCell>
                            <IconButton
                              size="small"
                              onClick={() => toggleRowExpansion(product.id)}
                            >
                              {expandedRow === product.id ? (
                                <ChevronUp size={18} />
                              ) : (
                                <ChevronDown size={18} />
                              )}
                            </IconButton>
                          </TableCell>
                          <TableCell>{product.productName}</TableCell>
                          <TableCell>{product.productCode}</TableCell>
                          <TableCell>{product.batchNo}</TableCell>
                          <TableCell>{product.storageCondition || '-'}</TableCell>
                          <TableCell>
                            {product.uploadedSchedules.length > 0 ? (
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {product.uploadedSchedules.map((schedule, idx) => (
                                  <Chip
                                    key={idx}
                                    label={schedule}
                                    size="small"
                                    color="success"
                                    variant="outlined"
                                  />
                                ))}
                              </Box>
                            ) : (
                              <Typography variant="body2" color="text.secondary">
                                None
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="center">
                            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                              <Button
                                variant="contained"
                                size="small"
                                onClick={() => handleSelectProduct(product)}
                              >
                                Upload
                              </Button>
                              <Button
                                variant="outlined"
                                size="small"
                                startIcon={<Edit3 size={16} />}
                                onClick={() => handleOpenManualEntry(product)}
                                sx={{
                                  bgcolor: 'warning.light',
                                  color: 'white',
                                  borderColor: 'warning.main',
                                  '&:hover': {
                                    bgcolor: 'warning.main',
                                    borderColor: 'warning.dark',
                                  }
                                }}
                              >
                                Manual
                              </Button>
                            </Box>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={7}>
                            <Collapse in={expandedRow === product.id} timeout="auto" unmountOnExit>
                              <Box sx={{ py: 2, px: 2, bgcolor: 'grey.50' }}>
                                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                  Full Product Details
                                </Typography>
                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
                                  <Box>
                                    <Typography variant="caption" color="text.secondary">A.R No</Typography>
                                    <Typography variant="body2">{product.arNo || '-'}</Typography>
                                  </Box>
                                  <Box>
                                    <Typography variant="caption" color="text.secondary">Specification ID</Typography>
                                    <Typography variant="body2">{product.specificationId || '-'}</Typography>
                                  </Box>
                                  <Box>
                                    <Typography variant="caption" color="text.secondary">Batch Size</Typography>
                                    <Typography variant="body2">{product.batchSize || '-'}</Typography>
                                  </Box>
                                  <Box>
                                    <Typography variant="caption" color="text.secondary">Sample Orientation</Typography>
                                    <Typography variant="body2">{product.sampleOrientation || '-'}</Typography>
                                  </Box>
                                </Box>
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={filteredProducts.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </Paper>
        </Box>

        <Box sx={{ flex: { lg: 1 } }}>
          <Paper sx={{ p: 3, bgcolor: 'grey.50', position: 'sticky', top: 20 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              How It Works
            </Typography>
            <Box component="ol" sx={{ pl: 2, '& li': { mb: 1.5 } }}>
              <li>
                <Typography variant="body2">
                  <strong>Browse Products:</strong> View all registered products in the table
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Check Schedules:</strong> See which periods are already uploaded (green chips)
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Expand Details:</strong> Click arrow to see full product information
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Click Upload:</strong> Opens PDF upload dialog
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Click Manual:</strong> Opens manual entry dialog (no PDF needed)
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Enter Schedule:</strong> Type or select schedule period
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>For PDF Upload:</strong> Select report file and submit
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>For Manual Entry:</strong> Add test results manually and save
                </Typography>
              </li>
            </Box>

            <Box sx={{ mt: 3, p: 2, bgcolor: 'info.lighter', borderRadius: 1, border: '1px solid', borderColor: 'info.light' }}>
              <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                Duplicate Prevention
              </Typography>
              <Typography variant="caption" color="text.secondary">
                The system prevents uploading the same schedule period twice for the same product. Already uploaded schedules are displayed for your reference.
              </Typography>
            </Box>

            <Box sx={{ mt: 2, p: 2, bgcolor: 'warning.lighter', borderRadius: 1, border: '1px solid', borderColor: 'warning.light' }}>
              <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                No Products?
              </Typography>
              <Typography variant="caption" color="text.secondary">
                If you don't see any products, go to the Product Registration page to register them first.
              </Typography>
            </Box>
          </Paper>
        </Box>
      </Box>

      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Typography variant="h6" component="span">
            Upload Report
          </Typography>
          {selectedProduct && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {selectedProduct.productName} - {selectedProduct.productCode} - Batch {selectedProduct.batchNo}
            </Typography>
          )}
        </DialogTitle>

        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {selectedProduct && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                Please verify that you are uploading for the correct product below
              </Alert>
              <Card sx={{ mb: 3, bgcolor: 'primary.50', border: '2px solid', borderColor: 'primary.main' }}>
                <CardContent>
                  <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700, color: 'primary.main' }}>
                    Product Details - Please Confirm
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Product Name</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.productName}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Product Code</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.productCode}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Batch Number</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.batchNo}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">AR No</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.arNo || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Specification ID</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.specificationId || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Batch Size</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.batchSize || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Storage Condition</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.storageCondition || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">Sample Orientation</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.sampleOrientation || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">MFG Date</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.mfgDate || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight="600">EXP Date</Typography>
                      <Typography variant="body2" fontWeight="medium">{selectedProduct.expDate || '-'}</Typography>
                    </Box>
                  </Box>

                  {selectedProduct.uploadedSchedules.length > 0 && (
                    <Box sx={{ mt: 2, p: 1.5, bgcolor: 'success.lighter', borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                        Already Uploaded:
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {selectedProduct.uploadedSchedules.map((schedule, idx) => (
                          <Chip
                            key={idx}
                            label={schedule}
                            size="small"
                            color="success"
                            variant="filled"
                          />
                        ))}
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>

              <Box sx={{ mb: 3 }}>
                <Autocomplete
                  freeSolo
                  options={COMMON_SCHEDULES}
                  value={schedulePeriod}
                  onInputChange={(_event, newValue) => {
                    setSchedulePeriod(newValue);
                    setError(null);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      required
                      label="New Schedule Period"
                      placeholder="Select or type custom schedule"
                      helperText="Enter a schedule period that hasn't been uploaded yet"
                      autoFocus
                    />
                  )}
                />
              </Box>

              <Box>
                <input
                  accept="application/pdf"
                  style={{ display: 'none' }}
                  id="pdf-file-upload-dialog"
                  type="file"
                  onChange={handleFileChange}
                />
                <label htmlFor="pdf-file-upload-dialog">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<Upload size={20} />}
                    fullWidth
                    sx={{ py: 1.5 }}
                  >
                    {file ? 'Change PDF File' : 'Select PDF File'}
                  </Button>
                </label>
                {file && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <FileText size={20} color="#1976d2" />
                    <Box>
                      <Typography variant="body2" fontWeight="medium">
                        {file.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </Typography>
                    </Box>
                  </Box>
                )}
              </Box>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={handleCloseDialog}
            disabled={loading}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !schedulePeriod || !file}
            variant="contained"
            startIcon={loading ? <CircularProgress size={18} /> : <Upload size={18} />}
          >
            {loading ? 'Processing...' : 'Preview Report'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={previewDialogOpen}
        onClose={handleCancelPreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">Review Extracted Test Results</Typography>
            <Typography variant="caption" color="text.secondary">
              {selectedProduct?.productName} - {schedulePeriod}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {selectedProduct && (
            <Card sx={{ mb: 3, bgcolor: 'success.50', border: '2px solid', borderColor: 'success.main' }}>
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700, color: 'success.main' }}>
                  Confirm Product Details Before Upload
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Product Name</Typography>
                    <Typography variant="body2" fontWeight="medium">{selectedProduct.productName}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Product Code</Typography>
                    <Typography variant="body2" fontWeight="medium">{selectedProduct.productCode}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Batch Number</Typography>
                    <Typography variant="body2" fontWeight="medium">{selectedProduct.batchNo}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Schedule Period</Typography>
                    <Typography variant="body2" fontWeight="medium">{schedulePeriod}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Storage Condition</Typography>
                    <Typography variant="body2" fontWeight="medium">{selectedProduct.storageCondition || '-'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight="600">Sample Orientation</Typography>
                    <Typography variant="body2" fontWeight="medium">{selectedProduct.sampleOrientation || '-'}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Please review the extracted test results below. You can edit any field before uploading.
          </Typography>

          {previewData && previewData.testResults.length === 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              No test results were extracted from the PDF. Please check the PDF format or enter data manually.
            </Alert>
          )}

          {previewData && previewData.testResults.length > 0 && (
            <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 600 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600, width: '80px' }}>S.No</TableCell>
                    <TableCell sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600 }}>Test Name</TableCell>
                    <TableCell sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600 }}>Result</TableCell>
                    <TableCell sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600 }}>Specification</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {previewData.testResults.map((test, index) => (
                    <TableRow key={index} hover>
                      <TableCell>
                        <TextField
                          value={test.sNo}
                          onChange={(e) => handleTestResultChange(index, 'sNo', e.target.value)}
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
                          multiline
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          value={test.result}
                          onChange={(e) => handleTestResultChange(index, 'result', e.target.value)}
                          size="small"
                          fullWidth
                          multiline
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          value={test.specification}
                          onChange={(e) => handleTestResultChange(index, 'specification', e.target.value)}
                          size="small"
                          fullWidth
                          multiline
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={handleCancelPreview}
            disabled={uploadProgress}
            variant="outlined"
          >
            Back to Edit
          </Button>
          <Button
            onClick={handleConfirmUpload}
            disabled={uploadProgress || !previewData || previewData.testResults.length === 0}
            variant="contained"
            color="primary"
            startIcon={uploadProgress ? <CircularProgress size={18} /> : <CheckCircle2 size={18} />}
          >
            {uploadProgress ? 'Uploading...' : 'Confirm & Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      <ManualEntryDialog
        open={manualEntryDialogOpen}
        onClose={handleCloseManualEntry}
        product={selectedProductForManual}
        onSubmit={handleManualEntrySubmit}
      />
    </Container>
  );
};

export default ProductBasedUploadPage;
