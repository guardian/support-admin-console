import { Chip, InputAdornment, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { useEffect, useState } from 'react';
import { fetchSlotSpend } from '../../../utils/requests';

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

const Spend = styled(Chip)(() => ({
  fontSize: 16,
  fontWeight: 500,
}));

interface BudgetEditorProps {
  selectedBudget?: number;
  onBudgetChange: (budget: number | undefined) => void;
  onValidationChange: (isValid: boolean) => void;
  isDisabled: boolean;
  testName: string;
}

const BudgetEditor: React.FC<BudgetEditorProps> = ({
  selectedBudget,
  onBudgetChange,
  onValidationChange,
  isDisabled,
  testName,
}) => {
  const [inputValue, setInputValue] = useState(selectedBudget?.toString() ?? '');
  const [spend, setSpend] = useState<number>(0);

  const roundTo2Dp = (input: number | string): number => Number(Number(input).toFixed(2));

  const parsedBudget = roundTo2Dp(inputValue);
  const isBlank = inputValue.trim() === '';
  const hasError = isBlank || !Number.isFinite(parsedBudget) || parsedBudget < 0;

  useEffect(() => {
    onValidationChange(!hasError);
  }, [hasError, onValidationChange]);

  useEffect(() => {
    void fetchSlotSpend('inline1', testName).then((result) => setSpend(roundTo2Dp(result.spend)));
  }, [testName]);

  const updateBudget = (value: string): void => {
    setInputValue(value);
    const updatedBudget = Number(value);
    onBudgetChange(
      value.trim() !== '' && Number.isFinite(updatedBudget) && updatedBudget >= 0
        ? roundTo2Dp(updatedBudget)
        : undefined,
    );
  };

  return (
    <Container>
      <Heading>Budget (in £s)</Heading>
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
      <div>
        <Heading>Total spend so far:</Heading>
        <Spend label={`£${spend}`} color={spend < parsedBudget ? 'success' : 'error'} />
      </div>
    </Container>
  );
};

export default BudgetEditor;
