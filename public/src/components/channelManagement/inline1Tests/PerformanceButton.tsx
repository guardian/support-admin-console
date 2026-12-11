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
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useOpenable from '../../../hooks/useOpenable';
import { fetchSlotSpend } from '../../../utils/requests';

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
  const [spend, setSpend] = useState<number>();
  const [error, setError] = useState<string>();

  const openPerformance = (): void => {
    setChartData(undefined);
    setSpend(undefined);
    setError(undefined);
    open();
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();
    let isActive = true;

    const performanceRequest = fetch(
      `/frontend/inline1-tests/test/${encodeURIComponent(testName)}/performance`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Performance request failed (${response.status})`);
        }
        return response.json() as Promise<unknown>;
      })
      .then(parsePerformanceData);

    void Promise.all([performanceRequest, fetchSlotSpend('inline1', testName)])
      .then(([data, result]) => {
        if (isActive) {
          setChartData(data);
          setSpend(result.spend);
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
          {spend !== undefined && (
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
              Total spend: {formatSpend(spend)}
            </Typography>
          )}
          {chartData && chartData.length > 0 && (
            <>
              {(['impressions', 'spend'] as const).map((metric) => {
                const isSpend = metric === 'spend';
                const title = isSpend ? 'Spend' : 'Impressions';

                return (
                  <React.Fragment key={metric}>
                    <Typography variant="h6" component="h2" sx={{ mt: 2, mb: 1 }}>
                      {title}
                    </Typography>
                    <ResponsiveContainer width="100%" height={350}>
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
                          allowDecimals={isSpend}
                          tickFormatter={isSpend ? (value: number) => `£${value}` : undefined}
                          label={{
                            value: isSpend ? 'Spend (GBP)' : title,
                            angle: -90,
                            position: 'insideLeft',
                            offset: -16,
                          }}
                        />
                        <Tooltip
                          labelFormatter={(value) => formatDate(Number(value))}
                          formatter={(value) => [
                            isSpend
                              ? formatSpend(Number(value))
                              : Number(value).toLocaleString('en-GB'),
                            title,
                          ]}
                        />
                        <Line
                          type="monotone"
                          dataKey={metric}
                          name={title}
                          stroke={isSpend ? '#2e7d32' : '#1976d2'}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </React.Fragment>
                );
              })}
            </>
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
