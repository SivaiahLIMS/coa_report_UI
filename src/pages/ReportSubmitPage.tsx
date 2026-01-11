import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Paper,
  IconButton,
} from '@mui/material';
import { ArrowBack, CheckCircle } from '@mui/icons-material';
import { ParsedPdfData } from '../types';
import { reportService, ootService } from '../services/api';

interface OotConfigRow {
  testName: string;
  specification: string;
  ootLowerLimit: string;
  ootUpperLimit: string;
  percentageThreshold: string;
  oosLowerLimit: string;
  oosUpperLimit: string;
}

export default function ReportSubmitPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { reportData, ootConfigurations } = location.state as {
    reportData: ParsedPdfData;
    ootConfigurations?: OotConfigRow[];
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportData) {
      navigate('/upload');
      return;
    }
    handleAutoSubmit();
  }, []);

  const handleAutoSubmit = async () => {
    try {
      setLoading(true);
      setError(null);

      const submittedReport = await reportService.submitReport(reportData);

      if (ootConfigurations && ootConfigurations.length > 0 && submittedReport.id) {
        const validConfigs = ootConfigurations.filter(
          (config) =>
            config.ootLowerLimit ||
            config.ootUpperLimit ||
            config.oosLowerLimit ||
            config.oosUpperLimit
        );

        if (validConfigs.length > 0) {
          for (const config of validConfigs) {
            try {
              await ootService.saveBatchOotOverride({
                reportId: submittedReport.id,
                testName: config.testName,
                ootLowerLimit: config.ootLowerLimit
                  ? parseFloat(config.ootLowerLimit)
                  : null,
                ootUpperLimit: config.ootUpperLimit
                  ? parseFloat(config.ootUpperLimit)
                  : null,
                percentageThreshold: config.percentageThreshold
                  ? parseFloat(config.percentageThreshold)
                  : 10.0,
              });
            } catch (err) {
              console.error(`Failed to save config for ${config.testName}:`, err);
            }
          }
        }
      }

      setTimeout(() => {
        navigate('/reports-display', {
          state: { message: 'Report submitted successfully with OOT/OOS configurations!' }
        });
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data || 'Failed to submit report. Please try again.');
      setLoading(false);
    }
  };

  if (!reportData) {
    return null;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="h4" sx={{ flex: 1 }}>
          Submitting Report
        </Typography>
      </Box>

      {loading && (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <CircularProgress size={60} sx={{ mb: 3 }} />
            <Typography variant="h6" gutterBottom>
              Submitting your report...
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Please wait while we save your report and OOT/OOS configurations
            </Typography>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="body1" fontWeight={600} gutterBottom>
            {error}
          </Typography>
          <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
            <Button variant="contained" onClick={() => navigate(-1)}>
              Go Back
            </Button>
            <Button variant="outlined" onClick={handleAutoSubmit}>
              Retry
            </Button>
          </Box>
        </Alert>
      )}
    </Box>
  );
}
