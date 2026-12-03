import { InputAdornment, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { useEffect, useState } from 'react';

const Container = styled('div')({
  marginTop: 16,
  width: 160,
});

const Heading = styled(Typography)(({ theme }) => ({
  fontSize: 16,
  color: theme.palette.grey[900],
  fontWeight: 500,
  marginBottom: theme.spacing(1),
}));

interface BudgetEditorProps {
  selectedBudget?: number;
  onBudgetChange: (budget: number | undefined) => void;
  onValidationChange: (isValid: boolean) => void;
  isDisabled: boolean;
}

const BudgetEditor: React.FC<BudgetEditorProps> = ({
  selectedBudget,
  onBudgetChange,
  onValidationChange,
  isDisabled,
}) => {
  const [inputValue, setInputValue] = useState(selectedBudget?.toString() ?? '');

  const parsedBudget = Number(inputValue);
  const isBlank = inputValue.trim() === '';
  const hasError = isBlank || !Number.isFinite(parsedBudget) || parsedBudget < 0;

  useEffect(() => {
    onValidationChange(!hasError);
  }, [hasError, onValidationChange]);

  const updateBudget = (value: string): void => {
    setInputValue(value);
    const updatedBudget = Number(value);
    onBudgetChange(
      value.trim() !== '' && Number.isFinite(updatedBudget) && updatedBudget >= 0
        ? updatedBudget
        : undefined,
    );
  };

  return (
    <Container>
      <Heading>Budget(in GBP /£)</Heading>
      <TextField
        aria-label="Budget in GBP"
        value={inputValue}
        onChange={(event) => updateBudget(event.target.value)}
        error={hasError}
        helperText={
          isBlank ? 'Budget is required' : hasError ? 'Budget must be zero or greater' : ' '
        }
        required
        type="number"
        InputProps={{ startAdornment: <InputAdornment position="start">£</InputAdornment> }}
        disabled={isDisabled}
        size="small"
      />
    </Container>
  );
};

export default BudgetEditor;
