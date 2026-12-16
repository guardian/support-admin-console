import { BannerTest } from '../../../models/banner';
import { BannerDesign } from '../../../models/bannerDesign';

export interface Newsletter {
  identityName: string;
  name: string;
  status: string;
  signUpHeadline?: string | null;
  signUpDescription?: string | null;
}

export const newsletterCopy = (newsletter: Newsletter): { heading: string; body: string } => {
  const headline = newsletter.signUpHeadline?.trim();
  return {
    heading: headline === '' ? newsletter.name : (headline ?? newsletter.name),
    body: newsletter.signUpDescription ?? '',
  };
};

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
      'name' in value &&
      typeof value.name === 'string' &&
      'status' in value &&
      typeof value.status === 'string' &&
      (!('signUpHeadline' in value) ||
        value.signUpHeadline == null ||
        typeof value.signUpHeadline === 'string') &&
      (!('signUpDescription' in value) ||
        value.signUpDescription == null ||
        typeof value.signUpDescription === 'string')
    );
  };
  if (!newsletters.every(isNewsletter)) {
    throw new Error('Invalid newsletter data');
  }
  return newsletters
    .filter((newsletter) => newsletter.status !== 'cancelled')
    .sort((a, b) => a.identityName.localeCompare(b.identityName));
};

export const isNewsletterBannerDesign = (designName: string, designs: BannerDesign[]): boolean => {
  const design = designs.find((d) => d.name === designName);
  if (!design) {
    return false;
  }
  const colours = design.colours;
  return 'newsletterBanner' in colours && colours.newsletterBanner !== undefined;
};
