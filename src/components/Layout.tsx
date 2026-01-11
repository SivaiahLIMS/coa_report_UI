import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import { LogOut, Menu as MenuIcon, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuAnchor, setMobileMenuAnchor] = React.useState<null | HTMLElement>(null);
  const [adminMenuAnchor, setAdminMenuAnchor] = React.useState<null | HTMLElement>(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMenuClick = (path: string) => {
    navigate(path);
    setMobileMenuAnchor(null);
    setAdminMenuAnchor(null);
  };

  const canUpload = user?.role === 'ADMIN' || user?.role === 'BRANCH_ADMIN' || user?.role === 'MANAGER' || user?.role === 'QC' || user?.role === 'DATA_ENTRY';
  const canModify = user?.role === 'ADMIN' || user?.role === 'BRANCH_ADMIN' || user?.role === 'MANAGER' || user?.role === 'QA';
  const isAdmin = user?.role === 'ADMIN';
  const isQA = user?.role === 'QA';
  const canManageUsers = isAdmin || isQA;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ top: 0, zIndex: 1100 }}>
        <Toolbar sx={{ gap: 0.5 }}>
          <Typography variant="h6" component="div" sx={{ mr: 2 }}>
            COA Report Management
          </Typography>

          <Box sx={{ display: { xs: 'none', lg: 'flex' }, gap: 0.5, flexGrow: 1 }}>
            <Button
              color="inherit"
              onClick={() => navigate('/')}
              sx={{
                backgroundColor: location.pathname === '/' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Dashboard
            </Button>
            {canUpload && (
              <Button
                color="inherit"
                onClick={() => navigate('/product-upload')}
                sx={{
                  backgroundColor: location.pathname === '/product-upload' ? 'rgba(255,255,255,0.1)' : 'transparent',
                  fontSize: '0.875rem',
                  px: 1.5,
                }}
              >
                Product Upload
              </Button>
            )}
            <Button
              color="inherit"
              onClick={() => navigate('/analytics')}
              sx={{
                backgroundColor: location.pathname === '/analytics' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Analytics
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/stability-report')}
              sx={{
                backgroundColor: location.pathname === '/stability-report' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Stability Report
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/test-trends')}
              sx={{
                backgroundColor: location.pathname === '/test-trends' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Test Trends
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/batch-comparison')}
              sx={{
                backgroundColor: location.pathname === '/batch-comparison' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Batch Analysis
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/reports-display')}
              sx={{
                backgroundColor: location.pathname.includes('/reports') ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Reports
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/products')}
              sx={{
                backgroundColor: location.pathname === '/products' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Products
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/product-registration')}
              sx={{
                backgroundColor: location.pathname === '/product-registration' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Register Product
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/approval-tracking')}
              sx={{
                backgroundColor: location.pathname === '/approval-tracking' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Approvals
            </Button>
            {canModify && (
              <Button
                color="inherit"
                onClick={() => navigate('/change-history')}
                sx={{
                  backgroundColor: location.pathname === '/change-history' ? 'rgba(255,255,255,0.1)' : 'transparent',
                  fontSize: '0.875rem',
                  px: 1.5,
                }}
              >
                History
              </Button>
            )}
            {canManageUsers && !isAdmin && (
              <Button
                color="inherit"
                onClick={() => navigate('/user-management')}
                sx={{
                  backgroundColor: location.pathname === '/user-management' ? 'rgba(255,255,255,0.1)' : 'transparent',
                  fontSize: '0.875rem',
                  px: 1.5,
                }}
              >
                Users
              </Button>
            )}
            {isAdmin && (
              <>
                <Button
                  color="inherit"
                  onClick={(e) => setAdminMenuAnchor(e.currentTarget)}
                  endIcon={<ChevronDown size={16} />}
                  sx={{
                    fontSize: '0.875rem',
                    px: 1.5,
                  }}
                >
                  Admin
                </Button>
                <Menu
                  anchorEl={adminMenuAnchor}
                  open={Boolean(adminMenuAnchor)}
                  onClose={() => setAdminMenuAnchor(null)}
                >
                  <MenuItem onClick={() => handleMenuClick('/user-registration')}>User Registration</MenuItem>
                  <MenuItem onClick={() => handleMenuClick('/user-management')}>User Management</MenuItem>
                  <MenuItem onClick={() => handleMenuClick('/company-registration')}>Company Registration</MenuItem>
                  <MenuItem onClick={() => handleMenuClick('/branch-registration')}>Branch Registration</MenuItem>
                  <MenuItem onClick={() => handleMenuClick('/manage-products')}>Manage Products</MenuItem>
                  <MenuItem onClick={() => handleMenuClick('/reports-display')}>View All Reports (OOT/OOS)</MenuItem>
                </Menu>
              </>
            )}
            <Button
              color="inherit"
              onClick={() => navigate('/password-update')}
              sx={{
                backgroundColor: location.pathname === '/password-update' ? 'rgba(255,255,255,0.1)' : 'transparent',
                fontSize: '0.875rem',
                px: 1.5,
              }}
            >
              Password
            </Button>
          </Box>

          <Box sx={{ display: { xs: 'flex', lg: 'none' }, flexGrow: 1, justifyContent: 'flex-end' }}>
            <IconButton
              color="inherit"
              onClick={(e) => setMobileMenuAnchor(e.currentTarget)}
            >
              <MenuIcon size={24} />
            </IconButton>
            <Menu
              anchorEl={mobileMenuAnchor}
              open={Boolean(mobileMenuAnchor)}
              onClose={() => setMobileMenuAnchor(null)}
            >
              <MenuItem onClick={() => handleMenuClick('/')}>Dashboard</MenuItem>
              {canUpload && <MenuItem onClick={() => handleMenuClick('/product-upload')}>Product Upload</MenuItem>}
              <MenuItem onClick={() => handleMenuClick('/analytics')}>Analytics</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/stability-report')}>Stability Report</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/test-trends')}>Test Trends</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/batch-comparison')}>Batch Analysis</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/reports-display')}>Reports</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/products')}>Products</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/product-registration')}>Register Product</MenuItem>
              <MenuItem onClick={() => handleMenuClick('/approval-tracking')}>Approvals</MenuItem>
              {canModify && <MenuItem onClick={() => handleMenuClick('/change-history')}>History</MenuItem>}
              {canManageUsers && <MenuItem onClick={() => handleMenuClick('/user-management')}>User Management</MenuItem>}
              {isAdmin && <MenuItem onClick={() => handleMenuClick('/user-registration')}>User Registration</MenuItem>}
              {isAdmin && <MenuItem onClick={() => handleMenuClick('/company-registration')}>Company Registration</MenuItem>}
              {isAdmin && <MenuItem onClick={() => handleMenuClick('/branch-registration')}>Branch Registration</MenuItem>}
              {isAdmin && <MenuItem onClick={() => handleMenuClick('/manage-products')}>Manage Products</MenuItem>}
              {isAdmin && <MenuItem onClick={() => handleMenuClick('/reports-display')}>View All Reports (OOT/OOS)</MenuItem>}
              <MenuItem onClick={() => handleMenuClick('/password-update')}>Password Update</MenuItem>
            </Menu>
          </Box>

          <Button
            color="inherit"
            onClick={handleLogout}
            startIcon={<LogOut size={20} />}
            sx={{ ml: 1, fontSize: '0.875rem' }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ flexGrow: 1, bgcolor: '#f5f5f5', pt: 8 }}>
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
