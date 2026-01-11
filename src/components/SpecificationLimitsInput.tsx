import { useState, useEffect } from 'react';
import { Switch, TextField, Button, Alert, Chip, Divider } from '@mui/material';
import { CloudSync, Edit, Save, X } from 'lucide-react';

interface SpecLimitsData {
  id?: number;
  testName: string;
  specification?: string;
  specLowerLimit?: number;
  specUpperLimit?: number;
  specUnit?: string;
  targetValue?: number;
  ootLowerLimit?: number;
  ootUpperLimit?: number;
  percentageThreshold?: number;
  limsIntegrationEnabled?: boolean;
  limsSpecId?: string;
}

interface SpecificationLimitsInputProps {
  data: SpecLimitsData;
  onSave: (data: SpecLimitsData) => Promise<void>;
  onCancel?: () => void;
  readonly?: boolean;
}

export function SpecificationLimitsInput({
  data,
  onSave,
  onCancel,
  readonly = false
}: SpecificationLimitsInputProps) {
  const [formData, setFormData] = useState<SpecLimitsData>(data);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setFormData(data);
  }, [data]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (formData.specLowerLimit !== undefined && formData.specUpperLimit !== undefined) {
      if (formData.specLowerLimit >= formData.specUpperLimit) {
        errors.specUpperLimit = 'Upper limit must be greater than lower limit';
      }
    }

    if (formData.ootLowerLimit !== undefined && formData.ootUpperLimit !== undefined) {
      if (formData.ootLowerLimit >= formData.ootUpperLimit) {
        errors.ootUpperLimit = 'OOT upper limit must be greater than lower limit';
      }

      if (formData.specLowerLimit !== undefined && formData.ootLowerLimit < formData.specLowerLimit) {
        errors.ootLowerLimit = 'OOT lower limit should be within specification range';
      }

      if (formData.specUpperLimit !== undefined && formData.ootUpperLimit > formData.specUpperLimit) {
        errors.ootUpperLimit = 'OOT upper limit should be within specification range';
      }
    }

    if (formData.percentageThreshold !== undefined) {
      if (formData.percentageThreshold <= 0 || formData.percentageThreshold > 100) {
        errors.percentageThreshold = 'Threshold must be between 0 and 100';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave(formData);
    } catch (err: any) {
      setError(err.message || 'Failed to save specification limits');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: keyof SpecLimitsData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const autoCalculateOOT = () => {
    if (formData.specLowerLimit !== undefined && formData.specUpperLimit !== undefined) {
      const range = formData.specUpperLimit - formData.specLowerLimit;
      const margin = range * 0.15;

      handleChange('ootLowerLimit', Number((formData.specLowerLimit + margin).toFixed(4)));
      handleChange('ootUpperLimit', Number((formData.specUpperLimit - margin).toFixed(4)));
    }
  };

  return (
    <div className="space-y-6 p-6 bg-white rounded-lg border border-gray-200">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{formData.testName}</h3>
          {formData.specification && (
            <p className="text-sm text-gray-600 mt-1">{formData.specification}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {formData.limsIntegrationEnabled ? (
            <Chip
              icon={<CloudSync size={14} />}
              label="LIMS Synced"
              size="small"
              color="primary"
              variant="outlined"
            />
          ) : (
            <Chip
              icon={<Edit size={14} />}
              label="Manual Entry"
              size="small"
              color="default"
              variant="outlined"
            />
          )}
        </div>
      </div>

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="space-y-4">
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="text-sm font-semibold text-blue-900 mb-3">Specification Limits (from Filing)</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <TextField
              label="Lower Spec Limit (LSL)"
              type="number"
              value={formData.specLowerLimit ?? ''}
              onChange={(e) => handleChange('specLowerLimit', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly || formData.limsIntegrationEnabled}
              error={!!validationErrors.specLowerLimit}
              helperText={validationErrors.specLowerLimit || 'Minimum acceptable value'}
              size="small"
              fullWidth
            />
            <TextField
              label="Upper Spec Limit (USL)"
              type="number"
              value={formData.specUpperLimit ?? ''}
              onChange={(e) => handleChange('specUpperLimit', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly || formData.limsIntegrationEnabled}
              error={!!validationErrors.specUpperLimit}
              helperText={validationErrors.specUpperLimit || 'Maximum acceptable value'}
              size="small"
              fullWidth
            />
            <TextField
              label="Unit"
              value={formData.specUnit ?? ''}
              onChange={(e) => handleChange('specUnit', e.target.value)}
              disabled={readonly || formData.limsIntegrationEnabled}
              placeholder="%, mg/ml, pH"
              helperText="e.g., %, mg/ml, pH units"
              size="small"
              fullWidth
            />
          </div>
          <div className="mt-3">
            <TextField
              label="Target Value (Optional)"
              type="number"
              value={formData.targetValue ?? ''}
              onChange={(e) => handleChange('targetValue', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly || formData.limsIntegrationEnabled}
              helperText="Nominal/target value from specification"
              size="small"
              fullWidth
            />
          </div>
        </div>

        <Divider />

        <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-orange-900">OOT Warning Limits (Internal)</h4>
            <Button
              size="small"
              onClick={autoCalculateOOT}
              disabled={readonly || !formData.specLowerLimit || !formData.specUpperLimit}
              variant="outlined"
              color="warning"
            >
              Auto-Calculate (85%)
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <TextField
              label="OOT Lower Limit"
              type="number"
              value={formData.ootLowerLimit ?? ''}
              onChange={(e) => handleChange('ootLowerLimit', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly}
              error={!!validationErrors.ootLowerLimit}
              helperText={validationErrors.ootLowerLimit || 'Warning limit for trend detection'}
              size="small"
              fullWidth
            />
            <TextField
              label="OOT Upper Limit"
              type="number"
              value={formData.ootUpperLimit ?? ''}
              onChange={(e) => handleChange('ootUpperLimit', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly}
              error={!!validationErrors.ootUpperLimit}
              helperText={validationErrors.ootUpperLimit || 'Warning limit for trend detection'}
              size="small"
              fullWidth
            />
          </div>
          <div className="mt-3">
            <TextField
              label="Percentage Change Threshold"
              type="number"
              value={formData.percentageThreshold ?? 10}
              onChange={(e) => handleChange('percentageThreshold', e.target.value ? Number(e.target.value) : undefined)}
              disabled={readonly}
              error={!!validationErrors.percentageThreshold}
              helperText={validationErrors.percentageThreshold || 'Period-to-period % change threshold'}
              size="small"
              fullWidth
              InputProps={{
                endAdornment: <span className="text-gray-500">%</span>
              }}
            />
          </div>
        </div>

        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">LIMS Integration</h4>
              <p className="text-xs text-gray-600 mt-1">
                {formData.limsIntegrationEnabled
                  ? 'Specification limits are synchronized from LIMS'
                  : 'Specification limits are entered manually'}
              </p>
            </div>
            <Switch
              checked={formData.limsIntegrationEnabled ?? false}
              onChange={(e) => handleChange('limsIntegrationEnabled', e.target.checked)}
              disabled={readonly}
              color="primary"
            />
          </div>
          {formData.limsIntegrationEnabled && (
            <div className="mt-3">
              <TextField
                label="LIMS Specification ID"
                value={formData.limsSpecId ?? ''}
                onChange={(e) => handleChange('limsSpecId', e.target.value)}
                disabled={readonly}
                placeholder="SPEC-2024-001"
                helperText="Reference ID from LIMS system"
                size="small"
                fullWidth
              />
            </div>
          )}
        </div>
      </div>

      {!readonly && (
        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          {onCancel && (
            <Button
              onClick={onCancel}
              disabled={saving}
              startIcon={<X size={16} />}
              variant="outlined"
            >
              Cancel
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={saving}
            startIcon={<Save size={16} />}
            variant="contained"
            color="primary"
          >
            {saving ? 'Saving...' : 'Save Limits'}
          </Button>
        </div>
      )}

      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
        <strong>Important:</strong> Specification limits define acceptable quality standards.
        OOT limits are internal warning thresholds (typically 80-90% of spec range) for early detection of trends.
      </div>
    </div>
  );
}
