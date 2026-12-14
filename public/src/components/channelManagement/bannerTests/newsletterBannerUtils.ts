import { BannerDesign } from '../../../models/bannerDesign';

export const isNewsletterBannerDesign = (designName: string, designs: BannerDesign[]): boolean => {
  const design = designs.find((d) => d.name === designName);
  if (!design) {
    return false;
  }
  const colours = design.colours;
  return 'newsletterBanner' in colours && colours.newsletterBanner !== undefined;
};
