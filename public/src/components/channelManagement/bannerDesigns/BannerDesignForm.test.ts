import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BannerDesignVisual } from '../../../models/bannerDesign';
import { applyChoiceCardPalette } from './BannerDesignForm';
import NewsletterBannerPreview from './NewsletterBannerPreview';
import { colourThemes } from './utils/colourThemes';
import { applyNewsletterBannerTheme, createDefaultBannerDesign } from './utils/defaults';

const firstTheme = colourThemes.styles[0].themes[0];
if (firstTheme.kind !== 'ChoiceCards') {
  throw new Error('Expected the first theme to be a ChoiceCards theme');
}
const choiceCardColours = firstTheme.colours.choiceCards;

describe('applyChoiceCardPalette', () => {
  it('copies colour and opacity settings to ChoiceCards visuals', () => {
    const visual: BannerDesignVisual = { kind: 'ChoiceCards' };

    expect(applyChoiceCardPalette(visual, choiceCardColours)).toMatchObject({
      kind: 'ChoiceCards',
      buttonColour: { r: 'FF', g: 'FF', b: 'FF', kind: 'hex' },
      buttonOpacity: 0.8,
      buttonSelectColour: { r: 'FF', g: 'FF', b: 'FF', kind: 'hex' },
      buttonSelectOpacity: 0.95,
    });
  });

  it('leaves Image visuals unchanged', () => {
    const visual: BannerDesignVisual = {
      kind: 'Image',
      mobileUrl: 'mobile',
      tabletUrl: 'tablet',
      desktopUrl: 'desktop',
      altText: 'banner',
    };

    expect(applyChoiceCardPalette(visual, choiceCardColours)).toBe(visual);
  });

  describe('newsletter banner preview', () => {
    it('uses visual colours and falls back when they or the image are missing', () => {
      const design = applyNewsletterBannerTheme(createDefaultBannerDesign('newsletter'));
      const visual: BannerDesignVisual = {
        kind: 'Newsletter',
        actionColor: { r: '12', g: '34', b: '56', kind: 'hex' },
      };
      const markup = renderToStaticMarkup(
        React.createElement(NewsletterBannerPreview, {
          design: { ...design, visual, headerImage: undefined },
        }),
      );

      expect(markup).toContain('#123456');
      expect(markup).toContain('#DCDCDC');
      expect(markup).toContain('Newsletter title');
    });
  });
});
