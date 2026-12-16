import { Alert, Autocomplete, Box, Button, TextField } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { getNewsletters, Newsletter } from './newsletterBannerUtils';

interface NewsletterSelectorProps {
  identityName?: string;
  onChange: (newsletter: Newsletter | null) => void;
  onTouched?: () => void;
  onValidationChange?: (isValid: boolean) => void;
  disabled?: boolean;
  label?: string;
  required?: boolean;
  showValidationError?: boolean;
}

export const NewsletterSelector: React.FC<NewsletterSelectorProps> = ({
  identityName,
  onChange,
  onTouched,
  onValidationChange,
  disabled = false,
  label = 'Newsletter',
  required = true,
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
        onValidationChange?.(true);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : 'Unable to load newsletters';
          setFetchError(message);
          onValidationChange?.(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [attempt, onValidationChange]);

  const value = identityName?.trim()
    ? (newsletters.find((newsletter) => newsletter.identityName === identityName) ?? {
        identityName,
        name: identityName,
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
            label={label}
            required={required}
            error={showValidationError && required && !value && !loading}
            helperText={
              showValidationError && required && !value && !loading
                ? `Select a ${label.toLowerCase()}`
                : undefined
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
