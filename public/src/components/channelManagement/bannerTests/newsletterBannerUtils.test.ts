import { newsletterBannerValidation } from './newsletterBannerUtils';

const completeData = {
  identityName: 'daily',
  image: {
    desktop: 'https://example.com/desktop.jpg',
    mobile: 'https://example.com/mobile.jpg',
  },
};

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
