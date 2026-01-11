import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import ModifyPage from './pages/ModifyPage';
import AnalyticsPage from './pages/AnalyticsPage';
import StabilityReportPage from './pages/StabilityReportPage';
import UserRegistrationPage from './pages/UserRegistrationPage';
import CompanyRegistrationPage from './pages/CompanyRegistrationPage';
import BranchRegistrationPage from './pages/BranchRegistrationPage';
import PasswordUpdatePage from './pages/PasswordUpdatePage';
import ReportsDisplayPage from './pages/ReportsDisplayPage';
import ChangeHistoryPage from './pages/ChangeHistoryPage';
import TestTrendsPage from './pages/TestTrendsPage';
import BatchComparisonPage from './pages/BatchComparisonPage';
import CertificateOfAnalysisPage from './pages/CertificateOfAnalysisPage';
import ApprovalTrackingPage from './pages/ApprovalTrackingPage';
import ProductsListPage from './pages/ProductsListPage';
import ProductRegistrationPage from './pages/ProductRegistrationPage';
import ProductBasedUploadPage from './pages/ProductBasedUploadPage';
import ManualTestEntryPage from './pages/ManualTestEntryPage';
import UserManagementPage from './pages/UserManagementPage';
import ManageProductsPage from './pages/ManageProductsPage';
import ProductOotConfigurationPage from './pages/ProductOotConfigurationPage';
import BulkOotConfigurationPage from './pages/BulkOotConfigurationPage';
import OotAnalysisPage from './pages/OotAnalysisPage';
import OotGraphsPage from './pages/OotGraphsPage';
import OotConfigurationStepPage from './pages/OotConfigurationStepPage';
import ReportSubmitPage from './pages/ReportSubmitPage';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout>
                    <DashboardPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <Layout>
                    <UploadPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload/configure-oot"
              element={
                <ProtectedRoute>
                  <Layout>
                    <OotConfigurationStepPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload/submit"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ReportSubmitPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/product-upload"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ProductBasedUploadPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/modify"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ModifyPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AnalyticsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/stability-report"
              element={
                <ProtectedRoute>
                  <Layout>
                    <StabilityReportPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/user-registration"
              element={
                <ProtectedRoute>
                  <Layout>
                    <UserRegistrationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/company-registration"
              element={
                <ProtectedRoute>
                  <Layout>
                    <CompanyRegistrationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/branch-registration"
              element={
                <ProtectedRoute>
                  <Layout>
                    <BranchRegistrationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/password-update"
              element={
                <ProtectedRoute>
                  <Layout>
                    <PasswordUpdatePage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports-display"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ReportsDisplayPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/change-history"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ChangeHistoryPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/test-trends"
              element={
                <ProtectedRoute>
                  <Layout>
                    <TestTrendsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/batch-comparison"
              element={
                <ProtectedRoute>
                  <Layout>
                    <BatchComparisonPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/certificate-of-analysis"
              element={
                <ProtectedRoute>
                  <Layout>
                    <CertificateOfAnalysisPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/approval-tracking"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ApprovalTrackingPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ProductsListPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/product-registration"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ProductRegistrationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/manual-test-entry"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ManualTestEntryPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/user-management"
              element={
                <ProtectedRoute>
                  <Layout>
                    <UserManagementPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage-products"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ManageProductsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products/:productId/oot-configuration"
              element={
                <ProtectedRoute>
                  <Layout>
                    <BulkOotConfigurationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products/:productId/oot-configuration-old"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ProductOotConfigurationPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/:reportId/oot-analysis"
              element={
                <ProtectedRoute>
                  <Layout>
                    <OotAnalysisPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/oot-graphs/:productId/:batchNo"
              element={
                <ProtectedRoute>
                  <Layout>
                    <OotGraphsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
