import React, { useState, useEffect } from 'react';

interface QuantityInputProps {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  min?: number;
  step?: number;
  className?: string;
  placeholder?: string;
}

/**
 * QuantityInput - A controlled number input that allows free-form typing
 * including intermediate states like "1." or "" while the user is typing.
 * Supports up to 4 decimal places.
 */
export const QuantityInput: React.FC<QuantityInputProps> = ({
  value,
  onChange,
  max,
  min = 0,
  step = 0.0001,
  className = '',
  placeholder = '0',
}) => {
  const [localValue, setLocalValue] = useState<string>(value.toString());

  // Sync local state when external value changes (e.g. +/- buttons clicked)
  useEffect(() => {
    setLocalValue(value.toString());
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalValue(raw);

    // Allow empty or incomplete decimal input while typing
    if (raw === '' || raw === '.' || raw === '-') {
      return;
    }

    const parsed = parseFloat(raw);
    if (isNaN(parsed)) return;

    // Validate against min/max
    if (parsed < min) return;
    if (max !== undefined && parsed > max) return;

    // Round to 4 decimal places to avoid floating-point issues
    const rounded = parseFloat(parsed.toFixed(4));
    onChange(rounded);
  };

  const handleBlur = () => {
    // On blur, reset to the valid value if input is empty or invalid
    if (localValue === '' || localValue === '.' || isNaN(parseFloat(localValue))) {
      setLocalValue(value.toString());
    } else {
      const parsed = parseFloat(localValue);
      const rounded = parseFloat(parsed.toFixed(4));
      setLocalValue(rounded.toString());
    }
  };

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={localValue}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
      placeholder={placeholder}
      title="Supports up to 4 decimal places (e.g. 1.2345)"
    />
  );
};
