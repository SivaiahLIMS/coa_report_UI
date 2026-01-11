import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Divider,
  Chip,
  Paper,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { Download, FileText, Image, MoreVert } from 'lucide-react';
import { TrendChartWithLimits } from '../components/TrendChartWithLimits';
import { PercentChangeChart } from '../components/PercentChangeChart';
import { OosParetoChart } from '../components/OosParetoChart';
import { SpecDistanceGauge } from '../components/SpecDistanceGauge';
import { exportMultiPagePDF, exportChartToPNG, exportSinglePagePDF } from '../utils/multiPagePdfExport';
import api from '../services/api';

interface OotConfigData {
  testName: string;
  specification?: string;
  specLowerLimit?: number;
  specUpperLimit?: number;
  specUnit?: string;
  targetValue?: number;
  ootLowerLimit?: number;
  ootUpperLimit?: number;
  percentageThreshold?: number;
}

interface TestTrendData {
  period: string;
  value: number;
  ootStatus?: string;
}

interface PercentChangeData {
  period: string;
  percentChange: number;
  fromPeriod: string;
  toPeriod: string;
  value: number;
  previousValue: number;
}

interface OotGraphsData {
  productName: string;
  batchNo: string;
  storageCondition: string;
  ootConfig: OotConfigData[];
  testTrends: Record<string, TestTrendData[]>;
  percentChanges: Record<string, PercentChangeData[]>;
}

interface OosParetoData {
  testName: string;
  oosCount: number;
  totalTestCount: number;
  oosRate: number;
  cumulativePercent: number;
}

interface ExportPage {
  title: string;
  elementId: string;
  description?: string;
}

const OotGraphsPage = () => {
  const { productId, batchNo } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<OotGraphsData | null>(null);
  const [paretoData, setParetoData] = useState<OosParetoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportMenuAnchor, setExportMenuAnchor] = useState<null | HTMLElement>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadGraphData();
    loadOosPareto();
  }, [productId, batchNo]);

  const loadGraphData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/api/oot/graphs/${productId}/${batchNo}`);
      setData(response.data);
    } catch (err: any) {
      console.error('Error loading OOT graphs data:', err);
      setError(err.response?.data?.message || 'Failed to load OOT graphs data');
    } finally {
      setLoading(false);
    }
  };

  const loadOosPareto = async () => {
    try {
      const response = await api.get(`/api/oot/oos/pareto/${productId}?days=90`);
      setParetoData(response.data.paretoData || []);
    } catch (err: any) {
      console.error('Error loading OOS Pareto data:', err);
    }
  };

  const handleExportAllPDF = async () => {
    if (!data) return;

    setExporting(true);
    try {
      const pages: ExportPage[] = [];

      data.ootConfig.forEach((config, index) => {
        const testId = config.testName.replace(/[^a-zA-Z0-9]/g, '_');

        pages.push({
          title: `Trend Analysis: ${config.testName}`,
          elementId: `trend-chart-${testId}`,
          description: `${config.specification || ''} | ${data.storageCondition}`
        });

        pages.push({
          title: `Percent Change: ${config.testName}`,
          elementId: `percent-change-${testId}`,
          description: `Period-to-period change analysis`
        });
      });

      await exportMultiPagePDF({
        fileName: `OOT_Analysis_${data.productName}_${data.batchNo}_${new Date().toISOString().split('T')[0]}.pdf`,
        pages,
        headerText: `OOT Analysis - ${data.productName}`,
        orientation: 'landscape',
        includeTimestamp: true,
        includePageNumbers: true
      });

      alert('PDF exported successfully!');
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Failed to export PDF');
    } finally {
      setExporting(false);
      setExportMenuAnchor(null);
    }
  };

  const handleExportSingleChartPDF = async (testName: string, chartType: 'trend' | 'percent') => {
    const testId = testName.replace(/[^a-zA-Z0-9]/g, '_');
    const elementId = chartType === 'trend' ? `trend-chart-${testId}` : `percent-change-${testId}`;
    const title = chartType === 'trend' ? `Trend Analysis: ${testName}` : `Percent Change: ${testName}`;

    try {
      await exportSinglePagePDF(
        elementId,
        `${testName}_${chartType}_${new Date().toISOString().split('T')[0]}.pdf`,
        title,
        `OOT Analysis - ${data?.productName}`
      );
    } catch (err) {
      console.error('Error exporting chart:', err);
      alert('Failed to export chart');
    }
  };

  const handleExportSingleChartPNG = async (testName: string, chartType: 'trend' | 'percent') => {
    const testId = testName.replace(/[^a-zA-Z0-9]/g, '_');
    const elementId = chartType === 'trend' ? `trend-chart-${testId}` : `percent-change-${testId}`;

    try {
      await exportChartToPNG(
        elementId,
        `${testName}_${chartType}_${new Date().toISOString().split('T')[0]}.png`
      );
    } catch (err) {
      console.error('Error exporting chart:', err);
      alert('Failed to export chart');
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error || 'No data available'}</Alert>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ mt: 2 }}
        >
          Go Back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: '1600px', mx: 'auto' }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={() => navigate(-1)} size="small">
            <ArrowBack />
          </IconButton>
          <div>
            <Typography variant="h4">OOT Graph Analysis</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {data.productName} - Batch {data.batchNo}
            </Typography>
          </div>
        </Box>

        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <FileText size={16} />}
            onClick={handleExportAllPDF}
            disabled={exporting}
          >
            Export All as PDF
          </Button>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" color="text.secondary">Product</Typography>
              <Typography variant="body1" fontWeight="medium">{data.productName}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" color="text.secondary">Batch Number</Typography>
              <Typography variant="body1" fontWeight="medium">{data.batchNo}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" color="text.secondary">Storage Condition</Typography>
              <Typography variant="body1" fontWeight="medium">{data.storageCondition}</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {data.ootConfig.map((config, index) => {
        const testId = config.testName.replace(/[^a-zA-Z0-9]/g, '_');
        const trendData = data.testTrends[config.testName] || [];
        const percentData = data.percentChanges[config.testName] || [];

        return (
          <Card key={index} sx={{ mb: 4 }}>
            <CardContent>
              <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <Typography variant="h6">{config.testName}</Typography>
                  {config.specification && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      Specification: {config.specification}
                    </Typography>
                  )}
                </div>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {config.specLowerLimit && config.specUpperLimit && (
                    <Chip
                      label={`Spec: ${config.specLowerLimit} - ${config.specUpperLimit} ${config.specUnit || ''}`}
                      size="small"
                      color="error"
                      variant="outlined"
                    />
                  )}
                  {config.ootLowerLimit && config.ootUpperLimit && (
                    <Chip
                      label={`OOT: ${config.ootLowerLimit} - ${config.ootUpperLimit} ${config.specUnit || ''}`}
                      size="small"
                      color="warning"
                      variant="outlined"
                    />
                  )}
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Box id={`trend-chart-${testId}`} sx={{ mb: 4, p: 2, bgcolor: '#ffffff', borderRadius: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight="medium">Trend Chart with Specification Limits</Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      startIcon={<FileText size={14} />}
                      onClick={() => handleExportSingleChartPDF(config.testName, 'trend')}
                    >
                      PDF
                    </Button>
                    <Button
                      size="small"
                      startIcon={<Image size={14} />}
                      onClick={() => handleExportSingleChartPNG(config.testName, 'trend')}
                    >
                      PNG
                    </Button>
                  </Box>
                </Box>
                <TrendChartWithLimits
                  data={trendData}
                  title=""
                  specLowerLimit={config.specLowerLimit}
                  specUpperLimit={config.specUpperLimit}
                  ootLowerLimit={config.ootLowerLimit}
                  ootUpperLimit={config.ootUpperLimit}
                  targetValue={config.targetValue}
                  unit={config.specUnit}
                  height={400}
                  showPrediction={false}
                />
              </Box>

              {percentData.length > 0 && (
                <Box id={`percent-change-${testId}`} sx={{ p: 2, bgcolor: '#ffffff', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle1" fontWeight="medium">Period-to-Period Percent Change</Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        size="small"
                        startIcon={<FileText size={14} />}
                        onClick={() => handleExportSingleChartPDF(config.testName, 'percent')}
                      >
                        PDF
                      </Button>
                      <Button
                        size="small"
                        startIcon={<Image size={14} />}
                        onClick={() => handleExportSingleChartPNG(config.testName, 'percent')}
                      >
                        PNG
                      </Button>
                    </Box>
                  </Box>
                  <PercentChangeChart
                    data={percentData}
                    threshold={config.percentageThreshold || 10}
                    title=""
                    height={400}
                  />
                </Box>
              )}
            </CardContent>
          </Card>
        );
      })}

      {data.ootConfig.length === 0 && (
        <Alert severity="info">
          No OOT configuration found for this product. Please configure specification limits first.
        </Alert>
      )}

      {paretoData.length > 0 && (
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Box id="oos-pareto-chart" sx={{ p: 2, bgcolor: '#ffffff', borderRadius: 1 }}>
              <OosParetoChart
                data={paretoData}
                title="OOS Pareto Analysis (Last 90 Days)"
                height={500}
              />
            </Box>
          </CardContent>
        </Card>
      )}

      {data.ootConfig.length > 0 && data.testTrends && (
        <Card sx={{ mb: 4 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 3 }}>
              Current Specification Distance (Latest Period)
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {data.ootConfig.map((config) => {
                const trendData = data.testTrends[config.testName] || [];
                const latestData = trendData[trendData.length - 1];

                if (!latestData || !config.specLowerLimit || !config.specUpperLimit) {
                  return null;
                }

                return (
                  <Box key={config.testName} sx={{ flex: { xs: '1 1 100%', sm: '1 1 calc(50% - 12px)', md: '1 1 calc(33.333% - 16px)' }, minWidth: 250 }}>
                    <Paper elevation={1} sx={{ p: 2, height: '100%' }}>
                      <SpecDistanceGauge
                        value={latestData.value}
                        specLower={config.specLowerLimit}
                        specUpper={config.specUpperLimit}
                        targetValue={config.targetValue}
                        unit={config.specUnit || ''}
                        testName={config.testName}
                        size={200}
                      />
                    </Paper>
                  </Box>
                );
              })}
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default OotGraphsPage;
