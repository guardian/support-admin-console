import { BannerTest } from '../../../models/banner';

export interface Newsletter {
  identityName: string;
  status: string;
}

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
  test: Pick<BannerTest, 'isNewsletterBanner' | 'newsletterBannerData'>,
): { newsletter: boolean; desktop: boolean; mobile: boolean; tablet: boolean } => {
  const data = test.newsletterBannerData;
  return {
    newsletter: !test.isNewsletterBanner || Boolean(data?.identityName.trim()),
    desktop: !test.isNewsletterBanner || validImageUrl(data?.image?.desktop ?? '', true),
    mobile: !test.isNewsletterBanner || validImageUrl(data?.image?.mobile ?? '', true),
    tablet: !test.isNewsletterBanner || validImageUrl(data?.image?.tablet ?? '', false),
  };
};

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
