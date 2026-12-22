import { useEffect, useRef } from 'react';
import { BannerStepMode, BannerTest, BannerVariant } from '../../../models/banner';

export const validImageUrl = (value: string, required: boolean): boolean => {
  if (!value.trim()) {
    return !required;
  }
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch {
    return false;
  }
};

export const newsletterBannerValidation = (
  test: Pick<BannerTest, 'newsletterBannerData'>,
): { newsletter: boolean; desktop: boolean; mobile: boolean; tablet: boolean } => {
  const data = test.newsletterBannerData;
  return {
    newsletter: !data || Boolean(data.identityName.trim()),
    desktop: !data || validImageUrl(data.image.desktop, true),
    mobile: !data || validImageUrl(data.image.mobile, true),
    tablet: !data || validImageUrl(data.image.tablet ?? '', false),
  };
};

const asNewsletterVariant = (variant: BannerVariant): BannerVariant => ({
  ...variant,
  bannerStepMode: BannerStepMode.OneStep,
  isCollapsible: false,
});

export const useNewsletterBanner = (
  test: BannerTest,
  updateTest: (update: (current: BannerTest) => BannerTest) => void,
  setValidationStatusForField: (field: string, isValid: boolean) => void,
) => {
  const newsletterBannerDataRef = useRef(test.newsletterBannerData);
  const standardStepSettingsRef = useRef(
    new Map<string, Pick<BannerVariant, 'bannerStepMode' | 'isCollapsible'>>(),
  );
  const newsletterIsValid = Object.values(newsletterBannerValidation(test)).every(Boolean);

  useEffect(() => {
    setValidationStatusForField('newsletterBannerData', newsletterIsValid);
  }, [newsletterIsValid, setValidationStatusForField]);

  const onVariantsChange = (update: (current: BannerVariant[]) => BannerVariant[]): void => {
    updateTest((current) => {
      const variants = update(current.variants);
      return {
        ...current,
        variants: current.newsletterBannerData ? variants.map(asNewsletterVariant) : variants,
      };
    });
  };

  const forgetVariant = (name: string): void => {
    standardStepSettingsRef.current.delete(name);
  };

  const onNewsletterBannerModeChange = (isNewsletterBanner: boolean): void => {
    updateTest((current) => {
      if (isNewsletterBanner && !current.newsletterBannerData) {
        standardStepSettingsRef.current = new Map(
          current.variants.map((variant) => [
            variant.name,
            {
              bannerStepMode: variant.bannerStepMode,
              isCollapsible: variant.isCollapsible,
            },
          ]),
        );
      }

      const variants = isNewsletterBanner
        ? current.variants.map(asNewsletterVariant)
        : current.variants.map((variant) => {
            const settings = standardStepSettingsRef.current.get(variant.name);
            return settings ? { ...variant, ...settings } : variant;
          });
      if (!isNewsletterBanner) {
        standardStepSettingsRef.current.clear();
      }

      return {
        ...current,
        variants,
        newsletterBannerData: isNewsletterBanner
          ? (current.newsletterBannerData ??
            newsletterBannerDataRef.current ?? {
              identityName: '',
              image: { desktop: '', mobile: '' },
              altText: '',
            })
          : undefined,
      };
    });
  };

  const onNewsletterBannerDataChange = (
    data: NonNullable<BannerTest['newsletterBannerData']>,
  ): void => {
    newsletterBannerDataRef.current = data;
    updateTest((current) => ({
      ...current,
      newsletterBannerData: data,
    }));
  };

  return {
    onVariantsChange,
    forgetVariant,
    onNewsletterBannerModeChange,
    onNewsletterBannerDataChange,
  };
};
