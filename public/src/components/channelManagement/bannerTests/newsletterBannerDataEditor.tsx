import { Stack, TextField } from '@mui/material';
import React, { useState } from 'react';
import { Newsletter, validImageUrl } from './newsletterBannerUtils';
import { NewsletterSelector } from './NewsletterSelector';

interface NewsletterBannerDataEditorProps {
  newsletterBannerData?: {
    identityName: string;
    image?: {
      desktop: string;
      mobile: string;
      tablet?: string;
    };
    altText?: string;
  };
  onNewsletterBannerDataChange: (data: {
    identityName: string;
    image?: {
      desktop: string;
      mobile: string;
      tablet?: string;
    };
    altText?: string;
  }) => void;
  isDisabled: boolean;
}

export const NewsletterBannerDataEditor: React.FC<NewsletterBannerDataEditorProps> = ({
  newsletterBannerData,
  onNewsletterBannerDataChange,
  isDisabled,
}) => {
  const [newsletterTouched, setNewsletterTouched] = useState<Set<string>>(new Set());

  const touchField = (field: string) =>
    setNewsletterTouched((current) => new Set(current).add(field));

  const handleNewsletterChange = (newsletter: Newsletter | null) => {
    if (newsletterBannerData) {
      onNewsletterBannerDataChange({
        ...newsletterBannerData,
        identityName: newsletter?.identityName ?? '',
      });
    }
  };

  return (
    <Stack spacing={2}>
      <NewsletterSelector
        identityName={newsletterBannerData?.identityName}
        onChange={handleNewsletterChange}
        disabled={isDisabled}
      />

      {(
        [
          ['Desktop image URL', 'desktop', true],
          ['Mobile image URL', 'mobile', true],
          ['Tablet image URL', 'tablet', false],
        ] as const
      ).map(([label, key, required]) => {
        const imageUrl =
          key === 'desktop'
            ? newsletterBannerData?.image?.desktop
            : key === 'mobile'
              ? newsletterBannerData?.image?.mobile
              : newsletterBannerData?.image?.tablet;

        return (
          <TextField
            key={label}
            label={label}
            required={required}
            value={imageUrl ?? ''}
            onChange={(event) => {
              if (newsletterBannerData) {
                const currentImage = newsletterBannerData.image ?? {
                  desktop: '',
                  mobile: '',
                };
                const newImage =
                  key === 'desktop'
                    ? { ...currentImage, desktop: event.target.value }
                    : key === 'mobile'
                      ? { ...currentImage, mobile: event.target.value }
                      : { ...currentImage, tablet: event.target.value };
                onNewsletterBannerDataChange({
                  ...newsletterBannerData,
                  image: newImage,
                });
              }
            }}
            onBlur={() => touchField(label)}
            disabled={isDisabled}
            error={newsletterTouched.has(label) && !validImageUrl(imageUrl ?? '', required)}
            helperText={
              newsletterTouched.has(label) && !validImageUrl(imageUrl ?? '', required)
                ? 'Enter a valid HTTPS URL'
                : required
                  ? undefined
                  : 'Defaults to the desktop image'
            }
          />
        );
      })}

      <TextField
        label="Image alt text"
        value={newsletterBannerData?.altText ?? ''}
        onChange={(e) => {
          if (newsletterBannerData) {
            onNewsletterBannerDataChange({
              ...newsletterBannerData,
              altText: e.target.value,
            });
          }
        }}
        disabled={isDisabled}
      />
    </Stack>
  );
};
