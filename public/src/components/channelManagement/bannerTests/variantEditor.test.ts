import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BannerStepMode, BannerVariant } from '../../../models/banner';
import { getBannerStepMode } from './utils/bannerStepMode';
import VariantEditor from './variantEditor';

let mockStepSettings: { bannerStepMode?: BannerStepMode; isCollapsible?: boolean } | undefined;

const getStepSettings = (): typeof mockStepSettings => mockStepSettings;

jest.mock('./isCollapsibleEditor', () => ({
  __esModule: true,
  default: (props: typeof mockStepSettings) => {
    mockStepSettings = props;
    return null;
  },
}));
jest.mock('./bannerDesignSelector', () => ({ __esModule: true, default: () => null }));
jest.mock('./variantCtasEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('../tickerEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('../../shared/PromoCodesEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('../../tests/variants/variantSeparateArticleCountEditor', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../richTextEditor/richTextEditor', () => ({
  getRteCopyLength: () => 0,
  RichTextEditor: () => null,
  RichTextEditorSingleLine: () => null,
}));

const renderVariant = (variant: BannerVariant, isNewsletterBanner = false): BannerStepMode => {
  mockStepSettings = undefined;
  renderToStaticMarkup(
    React.createElement(VariantEditor, {
      variant,
      showMParticleMenu: false,
      onVariantChange: () => undefined,
      onDelete: () => undefined,
      editMode: true,
      designs: [],
      onValidationChange: () => undefined,
      isNewsletterBanner,
    }),
  );
  const settings = getStepSettings();
  expect(settings).toBeDefined();
  return getBannerStepMode(settings?.bannerStepMode, settings?.isCollapsible);
};

describe('legacy banner step mode', () => {
  const legacyVariant: BannerVariant = {
    name: 'control',
    template: { designName: 'design' },
    bannerContent: { paragraphs: [] },
    isCollapsible: true,
  };

  it('displays two-step for legacy collapsible banners', () => {
    expect(renderVariant(legacyVariant)).toBe(BannerStepMode.TwoStep);
    expect(renderVariant({ ...legacyVariant, isCollapsible: false })).toBe(BannerStepMode.OneStep);
  });

  it('keeps newsletter banners in one-step mode', () => {
    expect(renderVariant(legacyVariant, true)).toBe(BannerStepMode.OneStep);
  });
});
