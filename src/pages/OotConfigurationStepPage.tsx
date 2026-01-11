import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Alert,
  CircularProgress,
  Paper,
  IconButton,
} from '@mui/material';
import { ArrowBack, Save, CheckCircle } from '@mui/icons-material';
import { ParsedPdfData } from '../types';
import { ootService } from '../services/api';

interface OotConfigRow {
  testName: string;
  specification: string;
  ootLowerLimit: string;
  ootUpperLimit: string;
  percentageThreshold: string;
  oosLowerLimit: string;
  oosUpperLimit: string;
}

export default function OotConfigurationStepPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { reportData } = location.state as { reportData: ParsedPdfData };

  const [configs, setConfigs] = useState<OotConfigRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!reportData) {
      navigate('/upload');
      return;
    }

    const initialConfigs: OotConfigRow[] = reportData.tests.map((test) => ({
      testName: test.testName,
      specification: test.specification || '',
      ootLowerLimit: '',
      ootUpperLimit: '',
      percentageThreshold: '10.00',
      oosLowerLimit: '',
      oosUpperLimit: '',
    }));
    setConfigs(initialConfigs);

    loadExistingConfigs();
  }, [reportData]);

  const loadExistingConfigs = async () => {
    try {
      if (!reportData.productName) return;

      const productConfigs = await ootService.getProductOotConfigurations(reportData.productName);

      setConfigs((prevConfigs) =>
        prevConfigs.map((config) => {
          const existingConfig = productConfigs.find(
            (pc) => pc.testName.toLowerCase() === config.testName.toLowerCase()
          );
          if (existingConfig) {
            return {
              ...config,
              ootLowerLimit: existingConfig.ootLowerLimit?.toString() || '',
              ootUpperLimit: existingConfig.ootUpperLimit?.toString() || '',
              percentageThreshold: existingConfig.percentageThreshold?.toString() || '10.00',
              oosLowerLimit: existingConfig.specLowerLimit?.toString() || '',
              oosUpperLimit: existingConfig.specUpperLimit?.toString() || '',
            };
          }
          return config;
        })
      );
    } catch (err) {
      console.log('No existing configurations found');
    }
  };

  const handleConfigChange = (index: number, field: keyof OotConfigRow, value: string) => {
    setConfigs((prevConfigs) =>
      prevConfigs.map((config, i) =>
        i === index ? { ...config, [field]: value } : config
      )
    );
  };

  const handleSkip = () => {
    navigate('/upload/submit', { state: { reportData } });
  };

  const handleSaveAndContinue = async () => {
    try {
      setLoading(true);
      setError(null);

      const validConfigs = configs.filter(
        (config) =>
          config.ootLowerLimit || config.ootUpperLimit || config.oosLowerLimit || config.oosUpperLimit
      );

      if (validConfigs.length === 0) {
        setError('Please configure at least one test or click Skip to continue without configuration');
        return;
      }

      navigate('/upload/submit', {
        state: {
          reportData,
          ootConfigurations: configs
        }
      });
    } catch (err) {
      setError('Failed to save OOT configurations');
      console.error('Error saving configs:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!reportData) {
    return null;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <ArrowBack />
        </IconButton>
        <Typography variant="h4" sx={{ flex: 1 }}>
          Configure OOT/OOS Limits
        </Typography>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body1" fontWeight={600} gutterBottom>
          Configure Out-of-Trend and Out-of-Specification Limits
        </Typography>
        <Typography variant="body2">
          Set OOT limits (for trend analysis) and OOS limits (specification limits) for each test.
          These configurations will be used for analysis. You can skip this step and configure later.
        </Typography>
      </Alert>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(false)}>
          OOT/OOS configurations saved successfully
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Report Details
          </Typography>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="body2" color="text.secondary">Product Name:</Typography>
              <Typography variant="body1" fontWeight={600}>{reportData.productName}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Batch Number:</Typography>
              <Typography variant="body1" fontWeight={600}>{reportData.batchNo}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Storage Condition:</Typography>
              <Typography variant="body1" fontWeight={600}>{reportData.storageCondition}</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 200 }}>Test Name</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 150 }}>Specification</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOT Lower</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOT Upper</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>% Threshold</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOS Lower</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 600, minWidth: 120 }}>OOS Upper</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {configs.map((config, index) => (
              <TableRow key={index} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {config.testName}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {config.specification}
                  </Typography>
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={config.ootLowerLimit}
                    onChange={(e) => handleConfigChange(index, 'ootLowerLimit', e.target.value)}
                    placeholder="e.g., 90"
                    fullWidth
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={config.ootUpperLimit}
                    onChange={(e) => handleConfigChange(index, 'ootUpperLimit', e.target.value)}
                    placeholder="e.g., 110"
                    fullWidth
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={config.percentageThreshold}
                    onChange={(e) => handleConfigChange(index, 'percentageThreshold', e.target.value)}
                    placeholder="10.00"
                    fullWidth
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={config.oosLowerLimit}
                    onChange={(e) => handleConfigChange(index, 'oosLowerLimit', e.target.value)}
                    placeholder="e.g., 95"
                    fullWidth
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    value={config.oosUpperLimit}
                    onChange={(e) => handleConfigChange(index, 'oosUpperLimit', e.target.value)}
                    placeholder="e.g., 105"
                    fullWidth
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
        <Button
          variant="outlined"
          onClick={handleSkip}
          disabled={loading}
        >
          Skip Configuration
        </Button>
        <Button
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} /> : <CheckCircle />}
          onClick={handleSaveAndContinue}
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save & Continue to Submit'}
        </Button>
      </Box>
    </Box>
  );
}
