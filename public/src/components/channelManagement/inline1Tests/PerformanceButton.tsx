import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import React, { useId, useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useOpenable from '../../../hooks/useOpenable';

// Placeholder daily totals until a performance API is available.
const MOCK_PERFORMANCE_DATA = [
  { timestamp: Date.UTC(2026, 11, 1), impressions: 12000, spend: 24 },
  { timestamp: Date.UTC(2026, 11, 2), impressions: 18500, spend: 37 },
  { timestamp: Date.UTC(2026, 11, 3), impressions: 15200, spend: 30.4 },
  { timestamp: Date.UTC(2026, 11, 4), impressions: 24000, spend: 52.8 },
  { timestamp: Date.UTC(2026, 11, 5), impressions: 21800, spend: 43.6 },
  { timestamp: Date.UTC(2026, 11, 6), impressions: 29000, spend: 63.8 },
  { timestamp: Date.UTC(2026, 11, 7), impressions: 32500, spend: 65 },
];

// Keep each test's preview stable across renders without implying these are real metrics.
const buildMockPerformanceData = (testName: string) => {
  const seed = Array.from(testName).reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) % 1000003,
    0,
  );

  return MOCK_PERFORMANCE_DATA.map((sample, index) => {
    const multiplier = 0.5 + ((seed * (index + 1)) % 1000) / 1000;
    return {
      timestamp: sample.timestamp,
      impressions: Math.round(sample.impressions * multiplier),
      spend: Math.round(sample.spend * multiplier * 100) / 100,
    };
  });
};

const formatDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const formatSpend = (value: number): string =>
  value.toLocaleString('en-GB', { style: 'currency', currency: 'GBP' });

interface PerformanceButtonProps {
  testName: string;
}

const PerformanceButton: React.FC<PerformanceButtonProps> = ({ testName }) => {
  const [isOpen, open, close] = useOpenable();
  const titleId = useId();
  const chartData = useMemo(() => buildMockPerformanceData(testName), [testName]);

  return (
    <>
      <Button variant="outlined" onClick={open} sx={{ marginTop: 2, whiteSpace: 'nowrap' }}>
        View Test Performance
      </Button>
      <Dialog open={isOpen} onClose={close} fullWidth maxWidth="lg" aria-labelledby={titleId}>
        <DialogTitle id={titleId}>Inline1 test performance: {testName}</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ marginBottom: 3 }}>
            Mock preview for test {testName} — daily impressions and spend for 1–7 December 2026.
            These are generated sample values, not actual performance data.
          </Alert>
          <ResponsiveContainer width="100%" height={450}>
            <LineChart
              data={chartData}
              margin={{ top: 16, right: 32, bottom: 32, left: 32 }}
              accessibilityLayer
            >
              <CartesianGrid stroke="#eee" strokeDasharray="5 5" />
              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                ticks={chartData.map(({ timestamp }) => timestamp)}
                tickFormatter={formatDate}
                label={{ value: 'Time period (UTC)', position: 'bottom', offset: 12 }}
              />
              <YAxis
                yAxisId="impressions"
                allowDecimals={false}
                label={{ value: 'Impressions', angle: -90, position: 'insideLeft', offset: -16 }}
              />
              <YAxis
                yAxisId="spend"
                orientation="right"
                tickFormatter={(value: number) => `£${value}`}
                label={{ value: 'Spend (GBP)', angle: 90, position: 'insideRight', offset: -16 }}
              />
              <Tooltip
                labelFormatter={(value) => formatDate(Number(value))}
                formatter={(value, name) => [
                  name === 'Spend'
                    ? formatSpend(Number(value))
                    : Number(value).toLocaleString('en-GB'),
                  name,
                ]}
              />
              <Legend verticalAlign="top" />
              <Line
                yAxisId="impressions"
                type="monotone"
                dataKey="impressions"
                name="Impressions"
                stroke="#1976d2"
              />
              <Line yAxisId="spend" type="monotone" dataKey="spend" name="Spend" stroke="#2e7d32" />
            </LineChart>
          </ResponsiveContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PerformanceButton;
