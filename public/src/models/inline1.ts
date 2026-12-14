import { ControlProportionSettings } from '../components/channelManagement/helpers/controlProportionSettings';
import {
  ArticlesViewedSettings,
  Cta,
  DeviceType,
  PageContextTargeting,
  RegionTargeting,
  Status,
  Test,
  UserCohort,
  Variant,
} from '../components/channelManagement/helpers/shared';
import { BasicColours, CtaDesign } from './bannerDesign';
import { MaxViews, ResponsiveImage } from './shared';

interface Inline1SupportMessageDesign {
  style: string;
  colourTheme: string;
  colours: {
    basic: BasicColours;
    primaryCta: CtaDesign;
  };
}

interface Inline1SupportMessage {
  type: 'Inline1SupportMessage';
  heading?: string;
  body: string;
  primaryCta: Cta;
  image?: ResponsiveImage;
  design: Inline1SupportMessageDesign;
}
interface Inline1PuzzlesMessage {
  type: 'Inline1PuzzlesMessage';
  // The puzzles message is not configurable
}
interface Inline1NewsletterMessage {
  type: 'Inline1NewsletterMessage';
  newsletterId: string;
  newsletterListId?: string; // optional fields set in SDC
  newsletterName?: string;
  frequency?: string;
  heading: string;
  body: string;
  imageUrl?: string;
}

export type Inline1Message =
  Inline1SupportMessage | Inline1PuzzlesMessage | Inline1NewsletterMessage;

export type Inline1MessageType = Inline1Message['type'];

export interface Inline1Variant extends Variant {
  uuid: string;
  message: Inline1Message;
  bidScore?: number;
  budget?: number;
}

export interface Inline1Test extends Test {
  name: string;
  nickname?: string;
  status: Status;
  regionTargeting: RegionTargeting;
  userCohort?: UserCohort;
  articlesViewedSettings?: ArticlesViewedSettings;
  deviceType?: DeviceType;
  contextTargeting: PageContextTargeting;
  mParticleAudience?: number;
  mParticleExcludeAudience?: number;
  variants: Inline1Variant[];
  controlProportionSettings?: ControlProportionSettings;
  alwaysAsk: boolean;
  maxViews?: MaxViews;
  useLocalViewLog: boolean;
}
