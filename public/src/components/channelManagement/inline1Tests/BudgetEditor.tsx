import { TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { useState } from 'react';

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
  onBudgetChange: (budget: number) => void;
  isDisabled: boolean;
}

const BudgetEditor: React.FC<BudgetEditorProps> = ({
  selectedBudget,
  onBudgetChange,
  isDisabled,
}) => {
  const budget = selectedBudget ?? 0;
  const [inputValue, setInputValue] = useState(budget.toString());

  const parsedBudget = Number(inputValue);
  const hasError = inputValue === '' || !Number.isFinite(parsedBudget) || parsedBudget < 0;

  const updateBudget = (value: string): void => {
    setInputValue(value);
    const updatedBudget = Number(value);
    if (value !== '' && Number.isFinite(updatedBudget) && updatedBudget >= 0) {
      onBudgetChange(updatedBudget);
    }
  };

  return (
    <Container>
      <Heading>Budget</Heading>
      <TextField
        aria-label="Budget"
        value={inputValue}
        onChange={(event) => updateBudget(event.target.value)}
        onBlur={() => {
          if (hasError) {
            setInputValue(budget.toString());
          }
        }}
        error={hasError}
        helperText={hasError ? 'Budget must be zero or greater' : ' '}
        type="number"
        inputProps={{ min: 0, step: 'any' }}
        disabled={isDisabled}
        size="small"
      />
    </Container>
  );
};

export default BudgetEditor;
