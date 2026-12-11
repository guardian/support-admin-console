import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import React, { useEffect, useId, useState } from 'react';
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

interface PerformanceSample {
  timestamp: number;
  impressions: number;
  spend: number;
}

const parsePerformanceData = (data: unknown): PerformanceSample[] => {
  if (!Array.isArray(data)) {
    throw new Error('Invalid performance response');
  }

  return data
    .map((row: unknown) => {
      if (
        typeof row !== 'object' ||
        row === null ||
        !('dateHour' in row) ||
        !('views' in row) ||
        !('totalSpend' in row)
      ) {
        throw new Error('Invalid performance sample');
      }

      const toNumber = (value: unknown): number => {
        if (
          (typeof value !== 'string' && typeof value !== 'number') ||
          (typeof value === 'string' && value.trim() === '') ||
          !Number.isFinite(Number(value))
        ) {
          throw new Error('Invalid performance value');
        }
        return Number(value);
      };

      const timestamp = toNumber(row.dateHour) * 1000;
      if (!Number.isFinite(new Date(timestamp).getTime())) {
        throw new Error('Invalid performance timestamp');
      }

      return {
        timestamp,
        impressions: toNumber(row.views),
        spend: toNumber(row.totalSpend),
      };
    })
    .sort((a, b) => a.timestamp - b.timestamp);
};

const formatAxisDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const formatDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  });

const formatSpend = (value: number): string =>
  value.toLocaleString('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 6,
  });

interface PerformanceButtonProps {
  testName: string;
}

const PerformanceButton: React.FC<PerformanceButtonProps> = ({ testName }) => {
  const [isOpen, open, close] = useOpenable();
  const titleId = useId();
  const [chartData, setChartData] = useState<PerformanceSample[]>();
  const [error, setError] = useState<string>();

  const openPerformance = (): void => {
    setChartData(undefined);
    setError(undefined);
    open();
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();
    let isActive = true;

    void fetch(`/frontend/inline1-tests/test/${encodeURIComponent(testName)}/performance`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Performance request failed (${response.status})`);
        }
        return response.json() as Promise<unknown>;
      })
      .then(parsePerformanceData)
      .then((data) => {
        if (isActive) {
          setChartData(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setError('Unable to load performance data. Please close the dialog and try again.');
        }
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [isOpen, testName]);

  const totalSpend = chartData?.reduce((total, sample) => total + sample.spend, 0) ?? 0;

  return (
    <>
      <Button
        variant="outlined"
        onClick={openPerformance}
        sx={{ marginTop: 2, whiteSpace: 'nowrap' }}
      >
        View Test Performance
      </Button>
      <Dialog open={isOpen} onClose={close} fullWidth maxWidth="lg" aria-labelledby={titleId}>
        <DialogTitle id={titleId}>Inline1 test performance: {testName}</DialogTitle>
        <DialogContent>
          {!chartData && !error && <Typography role="status">Loading...</Typography>}
          {error && <Alert severity="error">{error}</Alert>}
          {chartData?.length === 0 && (
            <Alert severity="info">No performance data is available for this test.</Alert>
          )}
          {chartData && chartData.length > 0 && (
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Total spend: {formatSpend(totalSpend)}
            </Typography>
          )}
          {chartData && chartData.length > 0 && (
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
                  tickFormatter={formatAxisDate}
                  label={{ value: 'Date (UTC)', position: 'bottom', offset: 12 }}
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
                <Line
                  yAxisId="spend"
                  type="monotone"
                  dataKey="spend"
                  name="Spend"
                  stroke="#2e7d32"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PerformanceButton;
