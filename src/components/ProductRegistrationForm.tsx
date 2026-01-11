import React, { useState } from 'react';
import {
  Stepper,
  Step,
  StepLabel,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Paper,
  Typography,
  Alert,
  SelectChangeEvent,
  Stack
} from '@mui/material';
import { CheckCircle2 } from 'lucide-react';

interface ProductFormData {
  productName: string;
  productCode: string;
  batchNo: string;
  arNo: string;
  drugProductMfgLocation: string;
  drugSubstanceMfgLocation: string;
  drugSubstanceBatchNo: string;
  specificationId: string;
  batchSize: string;
  protocolId: string;
  stpNo: string;
  mfgDate: string;
  expDate: string;
  storageCondition: string;
  scheduleDate: string;
  sampleOrientation: string;
  packageType: string;
  packSize: string;
  hdpeCapDetails: string;
  ldpeNozzleDetails: string;
  ldpeBottleDetails: string;
  market: string;
  count: string;
}

interface ProductRegistrationFormProps {
  onSubmit: (data: ProductFormData) => Promise<void>;
  onSuccess?: () => void;
}

const steps = ['Product Information', 'Manufacturing Details', 'Dates & Storage', 'Packaging Details'];

const storageConditions = [
  '2-8°C (Refrigerated)',
  '15-25°C (Room Temperature)',
  '25°C ± 2°C / 60% RH ± 5% RH',
  '25°C ± 2°C / 40% RH ± 5% RH',
  '30°C ± 2°C / 65% RH ± 5% RH',
  '30°C ± 2°C / 75% RH ± 5% RH',
  '40°C ± 2°C / 75% RH ± 5% RH',
  'Below -20°C (Frozen)',
  'Controlled Room Temperature'
];

const sampleOrientations = [
  'Upright',
  'Inverted',
  'Horizontal',
  'On Side'
];

const ProductRegistrationForm: React.FC<ProductRegistrationFormProps> = ({ onSubmit, onSuccess }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState<ProductFormData>({
    productName: '',
    productCode: '',
    batchNo: '',
    arNo: '',
    drugProductMfgLocation: '',
    drugSubstanceMfgLocation: '',
    drugSubstanceBatchNo: '',
    specificationId: '',
    batchSize: '',
    protocolId: '',
    stpNo: '',
    mfgDate: '',
    expDate: '',
    storageCondition: '',
    scheduleDate: '',
    sampleOrientation: '',
    packageType: '',
    packSize: '',
    hdpeCapDetails: '',
    ldpeNozzleDetails: '',
    ldpeBottleDetails: '',
    market: '',
    count: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSelectChange = (e: SelectChangeEvent) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 0:
        if (!formData.productName.trim()) {
          setError('Product Name is required');
          return false;
        }
        if (!formData.productCode.trim()) {
          setError('Product Code is required');
          return false;
        }
        return true;
      case 1:
        if (!formData.batchNo.trim()) {
          setError('Batch Number is required');
          return false;
        }
        return true;
      case 2:
        if (!formData.mfgDate) {
          setError('Manufacturing Date is required');
          return false;
        }
        if (!formData.expDate) {
          setError('Expiry Date is required');
          return false;
        }
        if (!formData.storageCondition.trim()) {
          setError('Storage Condition is required');
          return false;
        }
        // Add "-01" to convert month format to full date for comparison
        if (new Date(`${formData.mfgDate}-01`) >= new Date(`${formData.expDate}-01`)) {
          setError('Manufacturing Date must be before Expiry Date');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep(prev => prev + 1);
      setError(null);
    }
  };

  const handleBack = () => {
    setActiveStep(prev => prev - 1);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!validateStep(activeStep)) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Transform month format (YYYY-MM) to full date format (YYYY-MM-DD) for backend
      const transformedData = {
        ...formData,
        mfgDate: formData.mfgDate ? `${formData.mfgDate}-01` : '',
        expDate: formData.expDate ? `${formData.expDate}-01` : ''
      };

      await onSubmit(transformedData);
      setSuccess(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register product');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Stack spacing={3}>
            <TextField
              fullWidth
              required
              label="Product Name"
              name="productName"
              value={formData.productName}
              onChange={handleInputChange}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
              <TextField
                fullWidth
                required
                label="Product Code"
                name="productCode"
                value={formData.productCode}
                onChange={handleInputChange}
              />
              <TextField
                fullWidth
                required
                label="Batch No"
                name="batchNo"
                value={formData.batchNo}
                onChange={handleInputChange}
              />
              <TextField
                fullWidth
                label="Specification ID"
                name="specificationId"
                value={formData.specificationId}
                onChange={handleInputChange}
              />
              <TextField
                fullWidth
                label="Stability Protocol ID"
                name="protocolId"
                value={formData.protocolId}
                onChange={handleInputChange}
              />
            </Box>
          </Stack>
        );

      case 1:
        return (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
            <TextField
              fullWidth
              label="AR No"
              name="arNo"
              value={formData.arNo}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Market"
              name="market"
              value={formData.market}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Count"
              name="count"
              value={formData.count}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Drug Product Mfg. Location"
              name="drugProductMfgLocation"
              value={formData.drugProductMfgLocation}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Drug Substance Mfg. Location"
              name="drugSubstanceMfgLocation"
              value={formData.drugSubstanceMfgLocation}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Drug Substance B.No"
              name="drugSubstanceBatchNo"
              value={formData.drugSubstanceBatchNo}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="Batch Size"
              name="batchSize"
              value={formData.batchSize}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              label="STP No"
              name="stpNo"
              value={formData.stpNo}
              onChange={handleInputChange}
            />
          </Box>
        );

      case 2:
        return (
          <Stack spacing={3}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
              <TextField
                fullWidth
                required
                type="month"
                label="Mfg Date (MMM-YYYY)"
                name="mfgDate"
                value={formData.mfgDate}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
                helperText="Format: MMM-YYYY (e.g., MAR-2023)"
              />
              <TextField
                fullWidth
                required
                type="month"
                label="Exp. Date (MMM-YYYY)"
                name="expDate"
                value={formData.expDate}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
                helperText="Format: MMM-YYYY (e.g., DEC-2025)"
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              <TextField
                fullWidth
                type="date"
                label="Schedule Date"
                name="scheduleDate"
                value={formData.scheduleDate}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
              />
              <FormControl fullWidth>
                <InputLabel>Sample Orientation</InputLabel>
                <Select
                  name="sampleOrientation"
                  value={formData.sampleOrientation}
                  onChange={handleSelectChange}
                  label="Sample Orientation"
                >
                  {sampleOrientations.map(orientation => (
                    <MenuItem key={orientation} value={orientation}>
                      {orientation}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth required>
                <InputLabel>Storage Condition</InputLabel>
                <Select
                  name="storageCondition"
                  value={formData.storageCondition}
                  onChange={handleSelectChange}
                  label="Storage Condition"
                  required
                >
                  {storageConditions.map(condition => (
                    <MenuItem key={condition} value={condition}>
                      {condition}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Stack>
        );

      case 3:
        return (
          <Stack spacing={3}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
              <TextField
                fullWidth
                label="Package Type"
                name="packageType"
                value={formData.packageType}
                onChange={handleInputChange}
              />
              <TextField
                fullWidth
                label="Pack Size"
                name="packSize"
                value={formData.packSize}
                onChange={handleInputChange}
              />
            </Box>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="HDPE Cap Details"
              name="hdpeCapDetails"
              value={formData.hdpeCapDetails}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="LDPE Nozzle Details"
              name="ldpeNozzleDetails"
              value={formData.ldpeNozzleDetails}
              onChange={handleInputChange}
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="LDPE Bottle Details"
              name="ldpeBottleDetails"
              value={formData.ldpeBottleDetails}
              onChange={handleInputChange}
            />
          </Stack>
        );

      default:
        return null;
    }
  };

  if (success) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Box sx={{ mb: 3 }}>
          <CheckCircle2 size={64} color="#10b981" />
        </Box>
        <Typography variant="h5" gutterBottom sx={{ color: '#10b981', fontWeight: 600 }}>
          Product Registered Successfully!
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          Product Code: <strong>{formData.productCode}</strong>
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Batch No: <strong>{formData.batchNo}</strong>
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          Redirecting to dashboard...
        </Typography>
      </Paper>
    );
  }

  return (
    <Box>
      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 3 }}>
        {renderStepContent(activeStep)}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            disabled={activeStep === 0}
            onClick={handleBack}
            variant="outlined"
          >
            Back
          </Button>

          {activeStep === steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Register Product'}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleNext}
            >
              Next
            </Button>
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default ProductRegistrationForm;
