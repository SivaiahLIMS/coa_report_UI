import React from 'react';
import { Box, Typography, Paper, Divider } from '@mui/material';
import { formatTimestamp } from '../utils/exportUtils';

interface ChartExportHeaderProps {
  productName: string;
  batchNumber?: string;
  storageCondition?: string;
  specification?: string;
  reportType: string;
  companyName?: string;
  branchName?: string;
  showTimestamp?: boolean;
}

const ChartExportHeader: React.FC<ChartExportHeaderProps> = ({
  productName,
  batchNumber,
  storageCondition,
  specification,
  reportType,
  companyName,
  branchName,
  showTimestamp = true,
}) => {
  return (
    <Paper sx={{ p: 3, mb: 3, backgroundColor: '#f8f9fa', border: '1px solid #e0e0e0' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a237e', mb: 2 }}>
            {reportType}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 1, maxWidth: 600 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
              Product Name:
            </Typography>
            <Typography variant="body2" sx={{ color: '#616161' }}>
              {productName}
            </Typography>

            {batchNumber && (
              <>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
                  Batch Number:
                </Typography>
                <Typography variant="body2" sx={{ color: '#616161' }}>
                  {batchNumber}
                </Typography>
              </>
            )}

            {storageCondition && (
              <>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
                  Storage Condition:
                </Typography>
                <Typography variant="body2" sx={{ color: '#616161' }}>
                  {storageCondition}
                </Typography>
              </>
            )}

            {specification && (
              <>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
                  Specification:
                </Typography>
                <Typography variant="body2" sx={{ color: '#616161' }}>
                  {specification}
                </Typography>
              </>
            )}

            {companyName && (
              <>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
                  Company:
                </Typography>
                <Typography variant="body2" sx={{ color: '#616161' }}>
                  {companyName}
                </Typography>
              </>
            )}

            {branchName && (
              <>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#424242' }}>
                  Branch:
                </Typography>
                <Typography variant="body2" sx={{ color: '#616161' }}>
                  {branchName}
                </Typography>
              </>
            )}
          </Box>
        </Box>

        {showTimestamp && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ color: '#757575', display: 'block', mb: 0.5 }}>
              Generated On:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#1976d2' }}>
              {formatTimestamp()}
            </Typography>
          </Box>
        )}
      </Box>
      <Divider sx={{ mt: 2 }} />
    </Paper>
  );
};

export default ChartExportHeader;
