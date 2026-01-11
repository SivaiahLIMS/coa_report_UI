export interface SpecificationLimits {
  min?: number;
  max?: number;
  hasLimits: boolean;
}

export const parseSpecification = (spec: string): SpecificationLimits => {
  if (!spec || spec === 'N/A' || spec === 'NA') {
    return { hasLimits: false };
  }

  const cleanSpec = spec.trim().toUpperCase();

  const rangeMatch = cleanSpec.match(/(\d+\.?\d*)\s*[-–—TO]+\s*(\d+\.?\d*)/);
  if (rangeMatch) {
    return {
      min: parseFloat(rangeMatch[1]),
      max: parseFloat(rangeMatch[2]),
      hasLimits: true,
    };
  }

  const greaterThanMatch = cleanSpec.match(/(?:>|GREATER\s+THAN|GT|MORE\s+THAN|MT)\s*(\d+\.?\d*)/);
  if (greaterThanMatch) {
    const value = parseFloat(greaterThanMatch[1]);
    return {
      min: value,
      max: value * 2,
      hasLimits: true,
    };
  }

  const lessThanMatch = cleanSpec.match(/(?:<|LESS\s+THAN|LT|NMT|NOT\s+MORE\s+THAN)\s*(\d+\.?\d*)/);
  if (lessThanMatch) {
    const value = parseFloat(lessThanMatch[1]);
    return {
      min: 0,
      max: value,
      hasLimits: true,
    };
  }

  const minMaxMatch = cleanSpec.match(/MIN[:\s]*(\d+\.?\d*).*MAX[:\s]*(\d+\.?\d*)/);
  if (minMaxMatch) {
    return {
      min: parseFloat(minMaxMatch[1]),
      max: parseFloat(minMaxMatch[2]),
      hasLimits: true,
    };
  }

  const percentMatch = cleanSpec.match(/(\d+\.?\d*)\s*%\s*[-–—TO]+\s*(\d+\.?\d*)\s*%/);
  if (percentMatch) {
    return {
      min: parseFloat(percentMatch[1]),
      max: parseFloat(percentMatch[2]),
      hasLimits: true,
    };
  }

  const singleValueMatch = cleanSpec.match(/^(\d+\.?\d*)$/);
  if (singleValueMatch) {
    const value = parseFloat(singleValueMatch[1]);
    const buffer = value * 0.1;
    return {
      min: value - buffer,
      max: value + buffer,
      hasLimits: true,
    };
  }

  return { hasLimits: false };
};

export const calculateYAxisDomain = (
  data: Array<{ value: number | null }>,
  specification?: string
): [number | 'auto', number | 'auto'] => {
  if (!data || data.length === 0) {
    return ['auto', 'auto'];
  }

  const values = data
    .map(d => d.value)
    .filter((v): v is number => v !== null && !isNaN(v));

  if (values.length === 0) {
    return ['auto', 'auto'];
  }

  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);

  if (specification) {
    const limits = parseSpecification(specification);

    if (limits.hasLimits) {
      const min = limits.min !== undefined ? limits.min : dataMin;
      const max = limits.max !== undefined ? limits.max : dataMax;

      const buffer = (max - min) * 0.1;
      const finalMin = Math.min(min, dataMin) - buffer;
      const finalMax = Math.max(max, dataMax) + buffer;

      return [
        Math.max(0, finalMin),
        finalMax
      ];
    }
  }

  const buffer = (dataMax - dataMin) * 0.15;
  return [
    Math.max(0, dataMin - buffer),
    dataMax + buffer
  ];
};

export const formatYAxisTick = (value: number): string => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  if (value < 0.01 && value > 0) {
    return value.toExponential(2);
  }
  if (value % 1 === 0) {
    return value.toString();
  }
  return value.toFixed(2);
};
