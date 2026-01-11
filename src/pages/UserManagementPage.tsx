import React, { useState, useEffect } from 'react';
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
  MenuItem,
  Chip,
  Typography,
  Tooltip,
  Alert,
  Snackbar,
  Select,
  FormControl,
  InputLabel,
  Switch,
  FormControlLabel,
  TablePagination,
  TableSortLabel,
} from '@mui/material';
import { Edit, Check, X } from 'lucide-react';
import api from '../services/api';

type Order = 'asc' | 'desc';

interface User {
  id: number;
  empId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  mobileNumber: string;
  department: string;
  role: string;
  active: boolean;
  branch: {
    id: number;
    branchName: string;
  };
}

interface Branch {
  id: number;
  branchName: string;
}

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [order, setOrder] = useState<Order>('asc');
  const [orderBy, setOrderBy] = useState<keyof User>('empId');

  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    mobileNumber: '',
    department: '',
    role: '',
  });

  useEffect(() => {
    fetchUsers();
    fetchBranches();
  }, [page, rowsPerPage, order, orderBy]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users', {
        params: {
          page,
          size: rowsPerPage,
          sortBy: orderBy,
          sortDirection: order,
        },
      });
      setUsers(response.data.content);
      setTotalElements(response.data.totalElements);
    } catch (error) {
      console.error('Error fetching users:', error);
      showSnackbar('Failed to fetch users', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async () => {
    try {
      const response = await api.get('/branches');
      setBranches(response.data);
    } catch (error) {
      console.error('Error fetching branches:', error);
    }
  };

  const handleEditClick = (user: User) => {
    setSelectedUser(user);
    setFormData({
      firstName: user.firstName,
      middleName: user.middleName || '',
      lastName: user.lastName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      department: user.department,
      role: user.role,
    });
    setEditDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setEditDialogOpen(false);
    setSelectedUser(null);
    setFormData({
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      mobileNumber: '',
      department: '',
      role: '',
    });
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    try {
      await api.put(`/users/${selectedUser.id}`, formData);
      showSnackbar('User updated successfully', 'success');
      handleCloseDialog();
      fetchUsers();
    } catch (error: any) {
      console.error('Error updating user:', error);
      showSnackbar(error.response?.data?.error || 'Failed to update user', 'error');
    }
  };

  const handleToggleStatus = async (userId: number, currentStatus: boolean) => {
    try {
      await api.patch(`/users/${userId}/status`, { active: !currentStatus });
      showSnackbar(`User ${!currentStatus ? 'activated' : 'deactivated'} successfully`, 'success');
      fetchUsers();
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      showSnackbar(error.response?.data?.error || 'Failed to update user status', 'error');
    }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'error';
      case 'QC':
        return 'primary';
      case 'QA':
        return 'success';
      case 'MANAGEMENT':
        return 'warning';
      default:
        return 'default';
    }
  };

  const handleRequestSort = (property: keyof User) => {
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
    const aVal = a[orderBy];
    const bVal = b[orderBy];

    if (typeof aVal === 'object' && aVal !== null && 'branchName' in aVal) {
      return String(bVal) < String(aVal) ? -1 : String(bVal) > String(aVal) ? 1 : 0;
    }

    if (bVal < aVal) {
      return -1;
    }
    if (bVal > aVal) {
      return 1;
    }
    return 0;
  }

  function getComparator<Key extends keyof User>(
    order: Order,
    orderBy: Key,
  ): (a: User, b: User) => number {
    return order === 'desc'
      ? (a, b) => descendingComparator(a, b, orderBy)
      : (a, b) => -descendingComparator(a, b, orderBy);
  }

  const sortedUsers = [...users].sort(getComparator(order, orderBy));
  const paginatedUsers = sortedUsers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  if (loading) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Typography>Loading users...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom sx={{ mb: 3, fontWeight: 600, color: 'primary.main' }}>
          User Management
        </Typography>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'primary.main' }}>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'empId' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'empId'}
                    direction={orderBy === 'empId' ? order : 'asc'}
                    onClick={() => handleRequestSort('empId')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Employee ID
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'firstName' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'firstName'}
                    direction={orderBy === 'firstName' ? order : 'asc'}
                    onClick={() => handleRequestSort('firstName')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Name
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'email' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'email'}
                    direction={orderBy === 'email' ? order : 'asc'}
                    onClick={() => handleRequestSort('email')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Email
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'mobileNumber' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'mobileNumber'}
                    direction={orderBy === 'mobileNumber' ? order : 'asc'}
                    onClick={() => handleRequestSort('mobileNumber')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Mobile
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'department' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'department'}
                    direction={orderBy === 'department' ? order : 'asc'}
                    onClick={() => handleRequestSort('department')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Department
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Branch</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'role' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'role'}
                    direction={orderBy === 'role' ? order : 'asc'}
                    onClick={() => handleRequestSort('role')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Role
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }} sortDirection={orderBy === 'active' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'active'}
                    direction={orderBy === 'active' ? order : 'asc'}
                    onClick={() => handleRequestSort('active')}
                    sx={{ color: 'white !important', '&:hover': { color: 'white !important' }, '& .MuiTableSortLabel-icon': { color: 'white !important' } }}
                  >
                    Status
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} sx={{ '&:hover': { backgroundColor: 'action.hover' } }}>
                  <TableCell>{user.empId}</TableCell>
                  <TableCell>
                    {user.firstName} {user.middleName} {user.lastName}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.mobileNumber}</TableCell>
                  <TableCell>{user.department}</TableCell>
                  <TableCell>{user.branch?.branchName || 'N/A'}</TableCell>
                  <TableCell>
                    <Chip label={user.role} color={getRoleColor(user.role)} size="small" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={user.active ? 'Active' : 'Inactive'}
                      color={user.active ? 'success' : 'default'}
                      size="small"
                      icon={user.active ? <Check size={16} /> : <X size={16} />}
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="Edit User">
                        <IconButton size="small" color="primary" onClick={() => handleEditClick(user)}>
                          <Edit size={18} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={user.active ? 'Deactivate' : 'Activate'}>
                        <Switch
                          checked={user.active}
                          onChange={() => handleToggleStatus(user.id, user.active)}
                          size="small"
                          color={user.active ? 'success' : 'default'}
                        />
                      </Tooltip>
                    </Box>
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
      </Paper>

      <Dialog open={editDialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <TextField
              label="First Name"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Middle Name"
              value={formData.middleName}
              onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
              fullWidth
            />
            <TextField
              label="Last Name"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Mobile Number"
              value={formData.mobileNumber}
              onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              fullWidth
              required
            />
            <FormControl fullWidth required>
              <InputLabel>Role</InputLabel>
              <Select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                label="Role"
              >
                <MenuItem value="ADMIN">Admin</MenuItem>
                <MenuItem value="QC">QC</MenuItem>
                <MenuItem value="QA">QA</MenuItem>
                <MenuItem value="MANAGEMENT">Management</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleUpdateUser} variant="contained" color="primary">
            Update User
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

export default UserManagementPage;
