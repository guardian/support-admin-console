import CloseIcon from '@mui/icons-material/Close';
import EmailIcon from '@mui/icons-material/Email';
import { styled } from '@mui/material/styles';
import React from 'react';
import { BannerDesign, HexColour } from '../../../models/bannerDesign';
import { hexColourToString } from '../../../utils/bannerDesigns';
import { withPreviewStyles } from '../previewContainer';
import { defaultBannerImage, defaultNewsletterBannerColours } from './utils/defaults';

const Frame = styled('div')({
  containerType: 'inline-size',
  marginTop: 16,
});

const Banner = styled('div')({
  position: 'relative',
  overflow: 'hidden',
  fontFamily: 'GuardianTextSans, sans-serif',
  fontSize: 15,
  lineHeight: '20px',
  '& *': { boxSizing: 'border-box' },
  '@container (min-width: 660px)': {
    borderTop: '1px solid #000000',
  },
});

const Layout = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  margin: '0 auto',
  maxWidth: 660,
  position: 'relative',
  '@container (min-width: 660px)': { maxWidth: 740 },
  '@container (min-width: 980px)': {
    gridTemplateColumns: 'minmax(0, 1fr) 380px 40px',
    gap: 20,
    maxWidth: 980,
    padding: '0 12px',
  },
  '@container (min-width: 1140px)': {
    gridTemplateColumns: '140px 1px minmax(0, 460px) 380px 40px',
    gap: 10,
    maxWidth: 1140,
  },
  '@container (min-width: 1300px)': {
    gridTemplateColumns: '219px 1px minmax(0, 491px) 400px 40px',
    maxWidth: 1300,
  },
});

const Logo = styled('div')({
  display: 'none',
  '@container (min-width: 1140px)': {
    display: 'block',
    justifySelf: 'end',
    marginTop: 28,
    fontFamily: '"GH Guardian Headline", Georgia, serif',
    fontSize: 28,
    fontWeight: 700,
    lineHeight: '29px',
    letterSpacing: '-1.5px',
    textAlign: 'right',
  },
});

const VerticalDivider = styled('div')({
  display: 'none',
  '@container (min-width: 1140px)': {
    display: 'block',
    marginTop: 36,
  },
});

const Content = styled('div')({
  minWidth: 0,
  margin: '0 auto 12px',
  width: '100%',
  '@container (min-width: 660px)': { maxWidth: 492, margin: '12px auto' },
  '@container (min-width: 980px)': { maxWidth: 'none', margin: '28px 0' },
  '@container (min-width: 1140px)': { paddingLeft: 10 },
});

const Frequency = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '18px 68px 14px 10px',
  fontWeight: 700,
  '@container (min-width: 740px)': { padding: '12px 0 8px' },
  '@container (min-width: 980px)': { padding: '8px 0' },
});

const Badge = styled('span')({
  display: 'inline-flex',
  justifyContent: 'center',
  alignItems: 'center',
  flexShrink: 0,
  width: 24,
  height: 24,
  borderRadius: '50%',
  '& svg': { width: 18, height: 18 },
});

const Divider = styled('div')({ height: 1, width: '100%' });

const TextAndImage = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 90px',
  alignItems: 'start',
  gap: 12,
  margin: '8px 10px 0',
  '@container (min-width: 740px)': { margin: '8px 0 0' },
  '@container (min-width: 980px)': { display: 'block' },
});

const Heading = styled('h2')({
  fontFamily: '"GH Guardian Headline", Georgia, serif',
  fontWeight: 500,
  fontSize: 28,
  lineHeight: '30px',
  margin: '0 0 8px',
  '@container (min-width: 660px)': { fontSize: 34, lineHeight: '36px' },
  '@container (min-width: 1140px)': { fontSize: 42, lineHeight: '44px' },
});

const Body = styled('p')({
  margin: '0 0 16px',
  fontSize: 15,
  lineHeight: '20px',
});

const CompactImage = styled('div')({
  width: 90,
  height: 90,
  overflow: 'hidden',
  '& img': { width: '100%', height: '100%', objectFit: 'cover' },
  '& .tablet-image': { display: 'none' },
  '@container (min-width: 740px)': {
    '& .mobile-image': { display: 'none' },
    '& .tablet-image': { display: 'block' },
  },
  '@container (min-width: 980px)': { display: 'none' },
});

const DesktopImage = styled('div')({
  display: 'none',
  '@container (min-width: 980px)': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '24px 0',
    '& img': { display: 'block', width: '100%', objectFit: 'contain' },
  },
});

const Form = styled('div')({
  display: 'grid',
  gap: 12,
  padding: '0 10px',
  '@container (min-width: 740px)': { padding: 0 },
  '@container (min-width: 980px)': {
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'end',
    gap: 12,
  },
});

const InputLabel = styled('div')({ fontSize: 14, fontWeight: 700 });
const Input = styled('div')({ height: 40, marginTop: 4, border: '2px solid', width: '100%' });
const Signup = styled('div')({
  borderRadius: 24,
  minHeight: 40,
  padding: '10px 20px',
  textAlign: 'center',
  fontWeight: 700,
});

const Close = styled('div')({
  position: 'absolute',
  top: 8,
  right: 12,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  width: 40,
  height: 40,
  borderRadius: '50%',
  border: '1px solid',
  '& svg': { width: 24, height: 24 },
  '@container (min-width: 980px)': { top: 24 },
});

const cssColour = (colour: HexColour): string => `#${hexColourToString(colour)}`;

const NewsletterBannerPreview: React.FC<{ design: BannerDesign }> = ({ design }) => {
  const newsletter = design.visual?.kind === 'Newsletter' ? design.visual : undefined;
  const image = design.headerImage ?? defaultBannerImage;
  const basic = design.colours.basic;
  const close = design.colours.closeButton.default;
  const action = cssColour(newsletter?.actionColor ?? defaultNewsletterBannerColours.actionColor);
  const divider = cssColour(newsletter?.divider ?? defaultNewsletterBannerColours.divider);

  return (
    <Frame role="img" aria-label="Newsletter banner preview">
      <Banner
        style={{ backgroundColor: cssColour(basic.background), color: cssColour(basic.bodyText) }}
      >
        <Layout>
          <Logo style={{ color: cssColour(basic.logo) }}>
            the
            <br />
            guardian
          </Logo>
          <VerticalDivider style={{ backgroundColor: divider }} />
          <Content>
            <Frequency style={{ color: action }}>
              <Badge
                style={{
                  backgroundColor: action,
                  color: cssColour(
                    newsletter?.frequencyIconColor ??
                      defaultNewsletterBannerColours.frequencyIconColor,
                  ),
                }}
              >
                <EmailIcon />
              </Badge>
              Free newsletter
            </Frequency>
            <Divider style={{ backgroundColor: divider }} />
            <TextAndImage>
              <div>
                <Heading style={{ color: cssColour(basic.headerText) }}>Newsletter title</Heading>
                <Body>Newsletter description</Body>
              </div>
              <CompactImage>
                <img className="mobile-image" src={image.mobileUrl} alt="" />
                <img className="tablet-image" src={image.tabletUrl} alt="" />
              </CompactImage>
            </TextAndImage>
            <Form>
              <div>
                <InputLabel
                  style={{
                    color: cssColour(
                      newsletter?.emailInputTextColor ??
                        defaultNewsletterBannerColours.emailInputTextColor,
                    ),
                  }}
                >
                  Enter your email
                </InputLabel>
                <Input
                  style={{
                    backgroundColor: cssColour(
                      newsletter?.emailInputBackgroundColor ??
                        defaultNewsletterBannerColours.emailInputBackgroundColor,
                    ),
                    borderColor: newsletter?.emailInputBorderColor
                      ? cssColour(newsletter.emailInputBorderColor)
                      : '#707070',
                  }}
                />
              </div>
              <Signup
                style={{
                  backgroundColor: cssColour(
                    newsletter?.signupButtonBackgroundColor ??
                      defaultNewsletterBannerColours.signupButtonBackgroundColor,
                  ),
                  color: cssColour(
                    newsletter?.signupButtonTextColor ??
                      defaultNewsletterBannerColours.signupButtonTextColor,
                  ),
                }}
              >
                Sign up
              </Signup>
            </Form>
          </Content>
          <DesktopImage>
            <img src={image.desktopUrl} alt="" />
          </DesktopImage>
          <Close
            style={{
              backgroundColor: cssColour(close.background),
              color: cssColour(close.text),
              borderColor: close.border ? cssColour(close.border) : '#DCDCDC',
            }}
          >
            <CloseIcon />
          </Close>
        </Layout>
      </Banner>
    </Frame>
  );
};

export default withPreviewStyles(NewsletterBannerPreview);
