import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Stack,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { approvalService, getAllProducts } from '../services/api';
import { ApprovalTracking } from '../types';
import { useAuth } from '../context/AuthContext';
import { Upload, CheckCircle, Clock, XCircle, FileText, Package } from 'lucide-react';

console.log('DashboardPage loaded - v2.0 with defensive array checks');

const DashboardPage: React.FC = () => {
  const [pendingReports, setPendingReports] = useState<ApprovalTracking[]>([]);
  const [allReports, setAllReports] = useState<ApprovalTracking[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await approvalService.getApprovalTracking(0, 1000);
      console.log('API Response:', data);

      if (!data || !data.content || !Array.isArray(data.content)) {
        console.error('Invalid API response format:', data);
        setAllReports([]);
        setPendingReports([]);
      } else {
        setAllReports(data.content);
        const pending = data.content.filter(r => r.approvalStatus === 'pending');
        setPendingReports(pending);
      }

      const productsData = await getAllProducts(0, 1000);
      console.log('Products Response:', productsData);

      if (!productsData || !productsData.content || !Array.isArray(productsData.content)) {
        console.error('Invalid products response format:', productsData);
        setProducts([]);
      } else {
        setProducts(productsData.content);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setAllReports([]);
      setPendingReports([]);
      setProducts([]);
    }
  };

  const getMyUploads = () => {
    return Array.isArray(allReports) ? allReports.filter(r => r.uploadedBy === user?.username) : [];
  };

  const getMyApprovals = () => {
    return Array.isArray(allReports) ? allReports.filter(r => r.approvedBy === user?.username) : [];
  };

  const getApprovedCount = () => {
    return Array.isArray(allReports) ? allReports.filter(r => r.approvalStatus === 'approved').length : 0;
  };

  const getRejectedCount = () => {
    return Array.isArray(allReports) ? allReports.filter(r => r.approvalStatus === 'rejected').length : 0;
  };

  const renderProductsTable = () => {
    return (
      <Box sx={{ width: '100%' }}>
        <Paper elevation={2} sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Package size={24} style={{ color: '#1976d2' }} />
              <Typography variant="h6">
                Registered Products
              </Typography>
            </Box>
            <Button
              variant="contained"
              size="small"
              onClick={() => navigate('/product-registration')}
            >
              Register New Product
            </Button>
          </Box>
          {products.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No products registered yet. Click "Register New Product" to get started.
            </Typography>
          ) : (
            <TableContainer sx={{ maxHeight: 500 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Product Name</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Product Code</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Batch No</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Mfg Date</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Exp Date</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Storage Condition</TableCell>
                    <TableCell sx={{ backgroundColor: '#f5f5f5', fontWeight: 600 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.slice(0, 10).map((product) => (
                    <TableRow key={product.id} hover>
                      <TableCell>{product.productName}</TableCell>
                      <TableCell>{product.productCode}</TableCell>
                      <TableCell>{product.batchNo}</TableCell>
                      <TableCell>{new Date(product.mfgDate).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(product.expDate).toLocaleDateString()}</TableCell>
                      <TableCell>{product.storageCondition || '-'}</TableCell>
                      <TableCell>
                        <Chip
                          label={product.status}
                          color={product.status === 'Active' ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {products.length > 10 && (
            <Typography
              variant="body2"
              color="primary"
              sx={{ mt: 2, cursor: 'pointer', textAlign: 'center' }}
            >
              Showing 10 of {products.length} products
            </Typography>
          )}
        </Paper>
      </Box>
    );
  };

  const renderQCDashboard = () => {
    const myUploads = getMyUploads();
    const myPending = myUploads.filter(r => r.approvalStatus === 'pending');
    const myApproved = myUploads.filter(r => r.approvalStatus === 'approved');
    const myRejected = myUploads.filter(r => r.approvalStatus === 'rejected');

    return (
      <Stack spacing={3}>
        <Paper elevation={2} sx={{ p: 3, bgcolor: 'primary.main', color: 'white' }}>
          <Typography variant="h5" gutterBottom>
            Welcome, {user?.username}
          </Typography>
          <Typography variant="body1">
            Quality Control Dashboard
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
            Branch: {user?.branchName}
          </Typography>
        </Paper>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
          <Card
            sx={{ cursor: 'pointer', '&:hover': { boxShadow: 6 } }}
            onClick={() => navigate('/upload')}
          >
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <Upload size={24} style={{ marginRight: 8, color: '#1976d2' }} />
                <Typography variant="h6">Upload Report</Typography>
              </Box>
              <Typography variant="h4">{myUploads.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Uploaded
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <Clock size={24} style={{ marginRight: 8, color: '#ff9800' }} />
                <Typography variant="h6">Pending</Typography>
              </Box>
              <Typography variant="h4">{myPending.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Awaiting Approval
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <CheckCircle size={24} style={{ marginRight: 8, color: '#4caf50' }} />
                <Typography variant="h6">Approved</Typography>
              </Box>
              <Typography variant="h4">{myApproved.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Successfully Approved
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <XCircle size={24} style={{ marginRight: 8, color: '#f44336' }} />
                <Typography variant="h6">Rejected</Typography>
              </Box>
              <Typography variant="h4">{myRejected.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Need Revision
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent Uploads
            </Typography>
            {myUploads.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No uploads yet. Click "Upload Report" to get started.
              </Typography>
            ) : (
              <Box sx={{ mt: 2 }}>
                {myUploads.slice(0, 5).map((report) => (
                  <Box
                    key={report.id}
                    sx={{
                      p: 2,
                      mb: 1,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Box>
                      <Typography variant="body1" fontWeight="medium">
                        {report.productName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Batch: {report.batchNo} | Uploaded: {new Date(report.uploadedAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Box>
                      {report.approvalStatus === 'pending' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Pending
                        </span>
                      )}
                      {report.approvalStatus === 'approved' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Approved
                        </span>
                      )}
                      {report.approvalStatus === 'rejected' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Rejected
                        </span>
                      )}
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Box>

        {renderProductsTable()}
      </Stack>
    );
  };

  const renderQADashboard = () => {
    const myApprovals = getMyApprovals();

    return (
      <Stack spacing={3}>
        <Paper elevation={2} sx={{ p: 3, bgcolor: 'success.main', color: 'white' }}>
          <Typography variant="h5" gutterBottom>
            Welcome, {user?.username}
          </Typography>
          <Typography variant="body1">
            Quality Assurance Dashboard
          </Typography>
          <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
            Branch: {user?.branchName}
          </Typography>
        </Paper>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
          <Card
            sx={{ cursor: 'pointer', '&:hover': { boxShadow: 6 } }}
            onClick={() => navigate('/approval-tracking')}
          >
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <Clock size={24} style={{ marginRight: 8, color: '#ff9800' }} />
                <Typography variant="h6">Pending Review</Typography>
              </Box>
              <Typography variant="h4">{pendingReports.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Awaiting Your Review
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <CheckCircle size={24} style={{ marginRight: 8, color: '#4caf50' }} />
                <Typography variant="h6">Approved</Typography>
              </Box>
              <Typography variant="h4">{getApprovedCount()}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Approved
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <XCircle size={24} style={{ marginRight: 8, color: '#f44336' }} />
                <Typography variant="h6">Rejected</Typography>
              </Box>
              <Typography variant="h4">{getRejectedCount()}</Typography>
              <Typography variant="body2" color="text.secondary">
                Total Rejected
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <FileText size={24} style={{ marginRight: 8, color: '#1976d2' }} />
                <Typography variant="h6">My Reviews</Typography>
              </Box>
              <Typography variant="h4">{myApprovals.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Reports Reviewed
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Box>
          <Paper elevation={2} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Pending Approvals
            </Typography>
            {pendingReports.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No pending approvals at this time.
              </Typography>
            ) : (
              <Box sx={{ mt: 2 }}>
                {pendingReports.slice(0, 5).map((report) => (
                  <Box
                    key={report.id}
                    sx={{
                      p: 2,
                      mb: 1,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                    onClick={() => navigate('/approval-tracking')}
                  >
                    <Box>
                      <Typography variant="body1" fontWeight="medium">
                        {report.productName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Batch: {report.batchNo} | Uploaded by: {report.uploadedBy} on {new Date(report.uploadedAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Box>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        Pending Review
                      </span>
                    </Box>
                  </Box>
                ))}
                {pendingReports.length > 5 && (
                  <Typography
                    variant="body2"
                    color="primary"
                    sx={{ mt: 2, cursor: 'pointer', textAlign: 'center' }}
                    onClick={() => navigate('/approval-tracking')}
                  >
                    View all {pendingReports.length} pending reports →
                  </Typography>
                )}
              </Box>
            )}
          </Paper>
        </Box>

        {renderProductsTable()}
      </Stack>
    );
  };

  const renderDefaultDashboard = () => {
    return (
      <Stack spacing={3}>
        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>
            Welcome, {user?.username}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Role: {user?.role}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Branch: {user?.branchName}
          </Typography>
        </Paper>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <FileText size={24} style={{ marginRight: 8, color: '#1976d2' }} />
                <Typography variant="h6">Total Reports</Typography>
              </Box>
              <Typography variant="h4">{allReports.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                All Reports
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <Clock size={24} style={{ marginRight: 8, color: '#ff9800' }} />
                <Typography variant="h6">Pending</Typography>
              </Box>
              <Typography variant="h4">{pendingReports.length}</Typography>
              <Typography variant="body2" color="text.secondary">
                Awaiting Approval
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <CheckCircle size={24} style={{ marginRight: 8, color: '#4caf50' }} />
                <Typography variant="h6">Approved</Typography>
              </Box>
              <Typography variant="h4">{getApprovedCount()}</Typography>
              <Typography variant="body2" color="text.secondary">
                Approved Reports
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={1}>
                <XCircle size={24} style={{ marginRight: 8, color: '#f44336' }} />
                <Typography variant="h6">Rejected</Typography>
              </Box>
              <Typography variant="h4">{getRejectedCount()}</Typography>
              <Typography variant="body2" color="text.secondary">
                Rejected Reports
              </Typography>
            </CardContent>
          </Card>
        </Box>

        {renderProductsTable()}
      </Stack>
    );
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {user?.role === 'QC' ? renderQCDashboard() : user?.role === 'QA' ? renderQADashboard() : renderDefaultDashboard()}
    </Container>
  );
};

export default DashboardPage;
