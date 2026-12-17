import { LockStatus } from '../components/channelManagement/helpers/shared';
import { ResponsiveImage } from './shared';

export interface HexColour {
  r: string;
  g: string;
  b: string;
  kind: 'hex';
}

export interface BasicColours {
  background: HexColour;
  bodyText: HexColour;
  headerText: HexColour;
  articleCountText: HexColour;
  logo: HexColour;
}

export interface HighlightedTextColours {
  text: HexColour;
  highlight: HexColour;
}

interface CtaStateDesign {
  text: HexColour;
  background: HexColour;
  border?: HexColour;
}
export interface CtaDesign {
  default: CtaStateDesign;
}

export interface TickerDesign {
  filledProgress: HexColour;
  progressBarBackground: HexColour;
  headlineColour: HexColour; //new
  totalColour: HexColour; //new
  goalColour: HexColour; //new
}

export interface NewsletterBannerColours {
  divider?: HexColour;
  actionColor?: HexColour;
  frequencyIconColor?: HexColour;
  emailInputTextColor?: HexColour;
  emailInputBackgroundColor?: HexColour;
  emailInputBorderColor?: HexColour;
  signupButtonBackgroundColor?: HexColour;
  signupButtonTextColor?: HexColour;
  errorColor?: HexColour;
  privacyTextColor?: HexColour;
  borderColor?: HexColour;
  toggleActiveColor?: HexColour;
  successIconColor?: HexColour;
  browseButtonColor?: HexColour;
}

export type BannerDesignHeaderImage = ResponsiveImage;

export interface BannerDesignImage extends BannerDesignHeaderImage {
  kind: 'Image';
}

export interface ChoiceCardsDesign {
  kind: 'ChoiceCards';
  buttonColour?: HexColour;
  buttonOpacity?: number;
  buttonTextColour?: HexColour;
  buttonBorderColour?: HexColour;
  buttonSelectColour?: HexColour;
  buttonSelectOpacity?: number;
  buttonSelectTextColour?: HexColour;
  buttonSelectBorderColour?: HexColour;
  buttonSelectMarkerColour?: HexColour;
  pillTextColour?: HexColour;
  pillBackgroundColour?: HexColour;
}

export interface NewsletterBannerVisual {
  kind: 'Newsletter';
}

export type BannerDesignVisual = BannerDesignImage | ChoiceCardsDesign | NewsletterBannerVisual;

export type FontSize = 'small' | 'medium' | 'large';

export interface Font {
  size?: FontSize;
}

export interface StandardBannerDesignColours {
  basic: BasicColours;
  newsletterBanner?: NewsletterBannerColours;
  highlightedText: HighlightedTextColours;
  primaryCta: CtaDesign;
  secondaryCta: CtaDesign;
  closeButton: CtaDesign;
  ticker: TickerDesign;
}

export interface NewsletterBannerDesignColours {
  basic: BasicColours;
  newsletterBanner: NewsletterBannerColours;
  closeButton: CtaDesign;
}

export type BannerDesignProps = {
  style?: string;
  colourTheme?: string;
  visual?: BannerDesignVisual;
  headerImage?: BannerDesignHeaderImage;
  fonts?: {
    heading?: Font;
  };
  colours: StandardBannerDesignColours | NewsletterBannerDesignColours;
};

export type Status = 'Live' | 'Draft';

export type BannerDesign = {
  name: string;
  status: Status;
  isNew?: boolean;
  lockStatus?: LockStatus;
} & BannerDesignProps;

export const isNewsletterBannerDesign = (design: BannerDesign): boolean =>
  design.visual?.kind === 'Newsletter' ||
  (design.visual == null && design.colours.newsletterBanner != null);
