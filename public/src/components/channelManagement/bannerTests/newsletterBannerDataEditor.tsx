import { Stack, TextField } from '@mui/material';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { BannerTest } from '../../../models/banner';
import { Newsletter, newsletterBannerValidation } from './newsletterBannerUtils';
import { NewsletterSelector } from './NewsletterSelector';

interface NewsletterBannerDataEditorProps {
  newsletterBannerData?: BannerTest['newsletterBannerData'];
  onNewsletterBannerDataChange: (data: NonNullable<BannerTest['newsletterBannerData']>) => void;
  isDisabled: boolean;
}

interface NewsletterFormFields {
  identityName: string;
  desktop: string;
  mobile: string;
  tablet: string;
}

export const NewsletterBannerDataEditor: React.FC<NewsletterBannerDataEditorProps> = ({
  newsletterBannerData,
  onNewsletterBannerDataChange,
  isDisabled,
}) => {
  const data: NonNullable<BannerTest['newsletterBannerData']> = newsletterBannerData ?? {
    identityName: '',
  };
  const validation = newsletterBannerValidation({ isNewsletterBanner: true, newsletterBannerData });
  const {
    control,
    formState: { touchedFields },
  } = useForm<NewsletterFormFields>();

  const handleNewsletterChange = (newsletter: Newsletter | null) => {
    onNewsletterBannerDataChange({
      ...data,
      identityName: newsletter?.identityName ?? '',
    });
  };

  return (
    <Stack spacing={2}>
      <Controller
        name="identityName"
        control={control}
        render={({ field }) => (
          <NewsletterSelector
            identityName={data.identityName}
            onChange={handleNewsletterChange}
            onTouched={field.onBlur}
            disabled={isDisabled}
            showValidationError={!!touchedFields.identityName}
          />
        )}
      />

      {(
        [
          ['Desktop image URL', 'desktop', true],
          ['Mobile image URL', 'mobile', true],
          ['Tablet image URL', 'tablet', false],
        ] as const
      ).map(([label, key, required]) => {
        return (
          <Controller
            key={key}
            name={key}
            control={control}
            render={({ field: { ref, name, onBlur } }) => (
              <TextField
                inputRef={ref}
                name={name}
                onBlur={onBlur}
                label={label}
                required={required}
                value={data.image?.[key] ?? ''}
                onChange={(event) => {
                  const currentImage = data.image ?? { desktop: '', mobile: '' };
                  onNewsletterBannerDataChange({
                    ...data,
                    image: { ...currentImage, [key]: event.target.value },
                  });
                }}
                disabled={isDisabled}
                error={!!touchedFields[key] && !validation[key]}
                helperText={
                  touchedFields[key] && !validation[key]
                    ? 'Enter a valid HTTPS URL'
                    : required
                      ? undefined
                      : 'Defaults to the desktop image'
                }
              />
            )}
          />
        );
      })}

      <TextField
        label="Image alt text"
        value={newsletterBannerData?.altText ?? ''}
        onChange={(e) => {
          onNewsletterBannerDataChange({
            ...data,
            altText: e.target.value,
          });
        }}
        disabled={isDisabled}
      />
    </Stack>
  );
};
