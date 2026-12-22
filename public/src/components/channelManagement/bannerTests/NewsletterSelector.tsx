import { Alert, Autocomplete, Box, Button, TextField } from '@mui/material';
import React, { useEffect, useState } from 'react';

export interface Newsletter {
  identityName: string;
  status: string;
}

export const getNewsletters = (data: unknown): Newsletter[] => {
  if (typeof data === 'object' && data !== null && 'ok' in data && data.ok === false) {
    throw new Error('Newsletter API returned an error');
  }
  if (typeof data !== 'object' || data === null || !('data' in data) || !Array.isArray(data.data)) {
    throw new Error('Invalid newsletters response');
  }
  const newsletters: unknown[] = data.data;
  const isNewsletter = (value: unknown): value is Newsletter => {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    return (
      'identityName' in value &&
      typeof value.identityName === 'string' &&
      'status' in value &&
      typeof value.status === 'string'
    );
  };
  if (!newsletters.every(isNewsletter)) {
    throw new Error('Invalid newsletter data');
  }
  return newsletters
    .filter((newsletter) => newsletter.status !== 'cancelled')
    .sort((a, b) => a.identityName.localeCompare(b.identityName));
};

interface NewsletterSelectorProps {
  identityName?: string;
  onChange: (newsletter: Newsletter | null) => void;
  onTouched?: () => void;
  disabled?: boolean;
  showValidationError?: boolean;
}

export const NewsletterSelector: React.FC<NewsletterSelectorProps> = ({
  identityName,
  onChange,
  onTouched,
  disabled = false,
  showValidationError = true,
}) => {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/newsletters', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        setNewsletters(getNewsletters(data));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : 'Unable to load newsletters';
          setFetchError(message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [attempt]);

  const value = identityName?.trim()
    ? (newsletters.find((newsletter) => newsletter.identityName === identityName) ?? {
        identityName,
        status: 'unavailable',
      })
    : null;

  return (
    <Box>
      {fetchError && (
        <Alert
          severity="error"
          action={
            <Button
              onClick={() => {
                setLoading(true);
                setFetchError('');
                setAttempt((n) => n + 1);
              }}
            >
              Retry
            </Button>
          }
        >
          Could not load newsletters: {fetchError}
        </Alert>
      )}
      <Autocomplete
        options={newsletters}
        value={value}
        loading={loading}
        getOptionLabel={(option) => option.identityName}
        isOptionEqualToValue={(option, val) => option.identityName === val.identityName}
        onChange={(_, selected) => onChange(selected)}
        onBlur={onTouched}
        onClose={onTouched}
        disabled={disabled || loading || !!fetchError}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Newsletter"
            required
            error={showValidationError && !value && !loading}
            helperText={
              showValidationError && !value && !loading ? 'Select a newsletter' : undefined
            }
          />
        )}
      />
      {value && value.status !== 'live' && !loading && !fetchError && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          This newsletter&apos;s status is {value.status}.
        </Alert>
      )}
    </Box>
  );
};
