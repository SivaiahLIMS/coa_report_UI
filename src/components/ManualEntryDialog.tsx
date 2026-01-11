import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
} from '@mui/material';
import { Plus, Trash2, Save } from 'lucide-react';

interface TestResultRow {
  id: string;
  sno: string;
  test: string;
  result: string;
  specification: string;
}

interface Product {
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

interface ManualEntryDialogProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
  onSubmit: (data: any) => Promise<void>;
}

const schedulePeriods = [
  'Initial',
  '1 Month(s)',
  '2 Month(s)',
  '3 Month(s)',
  '6 Month(s)',
  '9 Month(s)',
  '12 Month(s)',
  '18 Month(s)',
  '24 Month(s)',
  '36 Month(s)',
];

const ManualEntryDialog: React.FC<ManualEntryDialogProps> = ({
  open,
  onClose,
  product,
  onSubmit,
}) => {
  const [schedulePeriod, setSchedulePeriod] = useState('');
  const [testResults, setTestResults] = useState<TestResultRow[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddTestRow = () => {
    const newRow: TestResultRow = {
      id: `test-${Date.now()}`,
      sno: (testResults.length + 1).toString(),
      test: '',
      result: '',
      specification: '',
    };
    setTestResults([...testResults, newRow]);
  };

  const handleRemoveTestRow = (id: string) => {
    setTestResults(testResults.filter((row) => row.id !== id));
  };

  const handleTestResultChange = (
    id: string,
    field: keyof TestResultRow,
    value: string
  ) => {
    setTestResults(
      testResults.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = async () => {
    setError('');

    if (!schedulePeriod) {
      setError('Please select a schedule period');
      return;
    }

    if (testResults.length === 0) {
      setError('Please add at least one test result');
      return;
    }

    const hasEmptyTests = testResults.some(
      (row) => !row.test || !row.result || !row.specification
    );
    if (hasEmptyTests) {
      setError('All test fields (Test, Result, Specification) must be filled');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...product,
        schedulePeriod,
        testResults: testResults.map((row) => ({
          sNo: row.sno,
          test: row.test,
          result: row.result,
          specification: row.specification,
        })),
      };

      await onSubmit(payload);
      handleClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create test entry');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSchedulePeriod('');
    setTestResults([]);
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Manual Test Entry
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {product?.productName} - {product?.batchNo}
        </Typography>
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
            Product Information (Pre-filled)
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' },
              gap: 2,
              p: 2,
              bgcolor: 'grey.50',
              borderRadius: 1,
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary">
                Product Name
              </Typography>
              <Typography variant="body2">{product?.productName}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Product Code
              </Typography>
              <Typography variant="body2">{product?.productCode || '-'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Batch No
              </Typography>
              <Typography variant="body2">{product?.batchNo}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Storage Condition
              </Typography>
              <Typography variant="body2">
                {product?.storageCondition || '-'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Sample Orientation
              </Typography>
              <Typography variant="body2">
                {product?.sampleOrientation || '-'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Batch Size
              </Typography>
              <Typography variant="body2">{product?.batchSize || '-'}</Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ mb: 3 }}>
          <FormControl fullWidth required>
            <InputLabel>Schedule Period</InputLabel>
            <Select
              value={schedulePeriod}
              onChange={(e) => setSchedulePeriod(e.target.value)}
              label="Schedule Period"
            >
              {schedulePeriods.map((period) => (
                <MenuItem key={period} value={period}>
                  {period}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Test Results
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Plus size={18} />}
              onClick={handleAddTestRow}
            >
              Add Test
            </Button>
          </Box>

          {testResults.length > 0 && (
            <TableContainer sx={{ maxHeight: 400 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ backgroundColor: '#fff', fontWeight: 600 }}>S.No</TableCell>
                    <TableCell sx={{ backgroundColor: '#fff', fontWeight: 600 }}>Test</TableCell>
                    <TableCell sx={{ backgroundColor: '#fff', fontWeight: 600 }}>Result</TableCell>
                    <TableCell sx={{ backgroundColor: '#fff', fontWeight: 600 }}>Specification</TableCell>
                    <TableCell sx={{ backgroundColor: '#fff', fontWeight: 600 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {testResults.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <TextField
                          size="small"
                          value={row.sno}
                          onChange={(e) =>
                            handleTestResultChange(row.id, 'sno', e.target.value)
                          }
                          sx={{ width: 60 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          value={row.test}
                          onChange={(e) =>
                            handleTestResultChange(row.id, 'test', e.target.value)
                          }
                          required
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          value={row.result}
                          onChange={(e) =>
                            handleTestResultChange(row.id, 'result', e.target.value)
                          }
                          required
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          value={row.specification}
                          onChange={(e) =>
                            handleTestResultChange(
                              row.id,
                              'specification',
                              e.target.value
                            )
                          }
                          required
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveTestRow(row.id)}
                        >
                          <Trash2 size={18} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {testResults.length === 0 && (
            <Box
              sx={{
                p: 3,
                textAlign: 'center',
                border: '2px dashed',
                borderColor: 'grey.300',
                borderRadius: 1,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                No test results added. Click "Add Test" to add test entries.
              </Typography>
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<Save size={20} />}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save Entry'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ManualEntryDialog;
