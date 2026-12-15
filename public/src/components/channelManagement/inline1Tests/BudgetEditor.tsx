import { Chip, InputAdornment, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { useEffect, useState } from 'react';
import { fetchSlotSpend } from '../../../utils/requests';
import AnalyticsButton from './AnalyticsButton';

const Container = styled('div')(({ theme }) => ({
  marginTop: 16,
  width: 324,
  flexShrink: 0,
  display: 'flex',
  alignItems: 'flex-start',
  columnGap: theme.spacing(3),
}));

const BudgetDetails = styled('div')({
  width: 160,
  flexShrink: 0,
});

const ChartSummary = styled('div')({
  width: 140,
  flexShrink: 0,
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

const BudgetPie = styled('div', {
  shouldForwardProp: (prop) => prop !== 'percentage' && prop !== 'isOverBudget',
})<{ percentage: number; isOverBudget: boolean }>(({ theme, percentage, isOverBudget }) => ({
  width: 100,
  height: 100,
  borderRadius: '50%',
  margin: theme.spacing(0, 'auto', 1),
  background: `conic-gradient(${isOverBudget ? theme.palette.error.main : theme.palette.success.main} ${percentage}%, ${theme.palette.grey[200]} ${percentage}% 100%)`,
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
  const [slotSpend, setSlotSpend] = useState<{ testName: string; spend: number }>();
  const totalSpend = slotSpend?.testName === testName ? slotSpend.spend : undefined;

  const roundTo2Dp = (input: number | string): number => Number(Number(input).toFixed(2));
  const spend = roundTo2Dp(totalSpend ?? 0);

  const formatSpend = (value: number): string =>
    value.toLocaleString('en-GB', {
      style: 'currency',
      currency: 'GBP',
      maximumFractionDigits: 2,
    });

  const parsedBudget = roundTo2Dp(inputValue);
  const isBlank = inputValue.trim() === '';
  const hasError = isBlank || !Number.isFinite(parsedBudget) || parsedBudget < 0;
  const spentPercentage = !hasError && parsedBudget > 0 ? (spend / parsedBudget) * 100 : null;
  const percentageLabel =
    spentPercentage === null
      ? 'Set a budget above £0 to see the percentage spent'
      : spentPercentage > 100
        ? `Budget hit and spend has exceeded the allocated budget by ${Number((spentPercentage - 100).toFixed(1))}%.`
        : `${Number(spentPercentage.toFixed(1))}% of budget spent`;

  useEffect(() => {
    onValidationChange(!hasError);
  }, [hasError, onValidationChange]);

  useEffect(() => {
    let isActive = true;

    void fetchSlotSpend('inline1', testName)
      .then(({ spend: totalSpend }) => {
        if (isActive) {
          setSlotSpend({ testName, spend: totalSpend });
        }
      })
      .catch(() => {
        if (isActive) {
          setSlotSpend(undefined);
        }
      });

    return () => {
      isActive = false;
    };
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
    <>
      <Container>
        <BudgetDetails>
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
            sx={{ width: 160 }}
          />
          <div>
            <Heading>Total spend so far:</Heading>
            <Spend label={formatSpend(spend)} color={spend < parsedBudget ? 'success' : 'error'} />
          </div>
        </BudgetDetails>
        <ChartSummary>
          <BudgetPie
            role="img"
            aria-label={percentageLabel}
            percentage={Math.min(100, Math.max(0, spentPercentage ?? 0))}
            isOverBudget={!hasError && spend >= parsedBudget}
          />
          <Typography variant="body2" align="center">
            {percentageLabel}
          </Typography>
        </ChartSummary>
      </Container>
      <AnalyticsButton key={testName} testName={testName} spend={totalSpend} />
    </>
  );
};

export default BudgetEditor;
