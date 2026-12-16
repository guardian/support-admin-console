import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BannerStepMode, BannerVariant } from '../../../models/banner';
import { getBannerStepMode } from './utils/bannerStepMode';
import VariantEditor from './variantEditor';

let mockStepSettings: { bannerStepMode?: BannerStepMode; isCollapsible?: boolean } | undefined;
let mockCtaValidationChange: ((isValid: boolean) => void) | undefined;
let mockTickerValidationChange: ((isValid: boolean) => void) | undefined;
const mockValidationChanges: Array<{ field: string; isValid: boolean }> = [];

const getStepSettings = (): typeof mockStepSettings => mockStepSettings;
const resetValidationCallbacks = (): void => {
  mockCtaValidationChange = undefined;
  mockTickerValidationChange = undefined;
};

jest.mock('./isCollapsibleEditor', () => ({
  __esModule: true,
  default: (props: typeof mockStepSettings) => {
    mockStepSettings = props;
    return null;
  },
}));
jest.mock('./bannerDesignSelector', () => ({ __esModule: true, default: () => null }));
jest.mock('./variantCtasEditor', () => ({
  __esModule: true,
  default: (props: { onValidationChange: (isValid: boolean) => void }) => {
    mockCtaValidationChange = props.onValidationChange;
    return null;
  },
}));
jest.mock('../tickerEditor', () => ({
  __esModule: true,
  default: (props: { onValidationChange: (isValid: boolean) => void }) => {
    mockTickerValidationChange = props.onValidationChange;
    return null;
  },
}));
jest.mock('../hooks/useValidation', () => ({
  __esModule: true,
  default: () => (field: string, isValid: boolean) => {
    mockValidationChanges.push({ field, isValid });
  },
}));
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

  describe('newsletter banner validation', () => {
    const variant: BannerVariant = {
      name: 'control',
      template: { designName: 'design' },
      bannerContent: { paragraphs: [] },
    };

    it('ignores CTA and ticker errors only in newsletter mode', () => {
      mockValidationChanges.length = 0;
      renderVariant(variant);
      mockCtaValidationChange?.(false);
      mockTickerValidationChange?.(false);
      expect(mockValidationChanges).toEqual([
        { field: 'cta', isValid: false },
        { field: 'ticker', isValid: false },
      ]);

      mockValidationChanges.length = 0;
      resetValidationCallbacks();
      renderVariant(variant, true);
      expect(mockCtaValidationChange).toBeDefined();
      expect(mockTickerValidationChange).toBeDefined();
      mockCtaValidationChange?.(false);
      mockTickerValidationChange?.(false);
      expect(mockValidationChanges).toEqual([
        { field: 'cta', isValid: true },
        { field: 'ticker', isValid: true },
      ]);
    });
  });

  it('keeps newsletter banners in one-step mode', () => {
    expect(renderVariant(legacyVariant, true)).toBe(BannerStepMode.OneStep);
  });
});
