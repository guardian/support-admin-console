import { isNewsletterBannerDesign } from '../../../models/bannerDesign';
import {
  applyNewsletterBannerTheme,
  createDefaultBannerDesign,
  defaultNewsletterBannerColours,
} from '../bannerDesigns/utils/defaults';
import { getNewsletters, newsletterBannerValidation } from './newsletterBannerUtils';

const completeData = {
  identityName: 'daily',
  image: {
    desktop: 'https://example.com/desktop.jpg',
    mobile: 'https://example.com/mobile.jpg',
  },
};

describe('newsletter banner design detection', () => {
  it('stores newsletter-specific colours on the visual', () => {
    const standard = createDefaultBannerDesign('standard');
    const newsletter = applyNewsletterBannerTheme(createDefaultBannerDesign('newsletter'));

    expect(isNewsletterBannerDesign(standard)).toBe(false);
    expect(newsletter.visual).toEqual({ kind: 'Newsletter', ...defaultNewsletterBannerColours });
    expect(newsletter.colours).not.toHaveProperty('newsletterBanner');
    expect(isNewsletterBannerDesign(newsletter)).toBe(true);
    expect(isNewsletterBannerDesign({ ...standard, visual: undefined })).toBe(false);
  });

  it('does not classify a design without a newsletter visual as a newsletter', () => {
    const newsletter = applyNewsletterBannerTheme(createDefaultBannerDesign('newsletter'));

    expect(isNewsletterBannerDesign({ ...newsletter, visual: undefined })).toBe(false);
  });
});

describe('newsletter banner validation', () => {
  it('does not require newsletter data when the mode is off', () => {
    expect(Object.values(newsletterBannerValidation({})).every(Boolean)).toBe(true);
    expect(
      Object.values(
        newsletterBannerValidation({
          isNewsletterBanner: false,
          newsletterBannerData: { identityName: ' ' },
        }),
      ).every(Boolean),
    ).toBe(true);
  });

  describe('newsletter API response', () => {
    it('uses only identity and status while filtering and sorting newsletters', () => {
      const data = {
        data: [
          { identityName: 'z-newsletter', status: 'live', signUpHeadline: 123 },
          { identityName: 'cancelled', status: 'cancelled' },
          { identityName: 'a-newsletter', status: 'draft', signUpDescription: {} },
        ],
      };

      expect(getNewsletters(data).map((newsletter) => newsletter.identityName)).toEqual([
        'a-newsletter',
        'z-newsletter',
      ]);
    });

    it('rejects invalid responses and newsletters missing required fields', () => {
      expect(() => getNewsletters({ ok: false })).toThrow('Newsletter API returned an error');
      expect(() => getNewsletters({ data: [{ identityName: 'daily' }] })).toThrow(
        'Invalid newsletter data',
      );
      expect(() => getNewsletters({ data: null })).toThrow('Invalid newsletters response');
    });
  });

  it('requires a newsletter and desktop and mobile images when the mode is on', () => {
    expect(newsletterBannerValidation({ isNewsletterBanner: true })).toEqual({
      newsletter: false,
      desktop: false,
      mobile: false,
      tablet: true,
    });
    expect(
      newsletterBannerValidation({
        isNewsletterBanner: true,
        newsletterBannerData: {
          identityName: '  ',
          image: { desktop: ' ', mobile: '' },
        },
      }),
    ).toEqual({ newsletter: false, desktop: false, mobile: false, tablet: true });
  });

  it('accepts complete data but rejects invalid image URLs, including an optional tablet image', () => {
    expect(
      Object.values(
        newsletterBannerValidation({
          isNewsletterBanner: true,
          newsletterBannerData: completeData,
        }),
      ).every(Boolean),
    ).toBe(true);
    expect(
      newsletterBannerValidation({
        isNewsletterBanner: true,
        newsletterBannerData: {
          ...completeData,
          image: { desktop: 'http://example.com/a', mobile: 'invalid', tablet: 'invalid' },
        },
      }),
    ).toEqual({ newsletter: true, desktop: false, mobile: false, tablet: false });
  });
});
