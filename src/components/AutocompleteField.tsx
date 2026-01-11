import { Autocomplete, TextField } from '@mui/material';

interface AutocompleteFieldProps {
  label: string;
  value: string | string[] | null;
  options: string[];
  onChange: (value: string | string[] | null) => void;
  multiple?: boolean;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
}

export default function AutocompleteField({
  label,
  value,
  options,
  onChange,
  multiple = false,
  disabled = false,
  required = false,
  placeholder,
}: AutocompleteFieldProps) {
  return (
    <Autocomplete
      multiple={multiple}
      disabled={disabled}
      options={options}
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          placeholder={placeholder}
          variant="outlined"
        />
      )}
      isOptionEqualToValue={(option, value) => option === value}
      noOptionsText="No options available"
      loading={options.length === 0}
      disableCloseOnSelect={multiple}
      filterSelectedOptions={multiple}
    />
  );
}
