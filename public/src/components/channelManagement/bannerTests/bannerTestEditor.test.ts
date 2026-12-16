import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BannerStepMode, BannerTest, BannerVariant } from '../../../models/banner';
import { UserCohort } from '../helpers/shared';
import BannerTestEditor from './bannerTestEditor';
import { NewsletterBannerDataEditor } from './newsletterBannerDataEditor';
import { NewsletterSelector } from './NewsletterSelector';
import { getDefaultVariant } from './utils/defaults';

interface MockTargetAudienceSelectorProps {
  mParticleExcludeAudienceEditor?: {
    mParticleExcludeAudience?: number;
    onMParticleExcludeAudienceChange: (audience?: number) => void;
  };
}

let mockTargetAudienceSelectorProps: MockTargetAudienceSelectorProps | undefined;
let mockAutocompleteOnClose: (() => void) | undefined;
let mockAutocompleteOnBlur: (() => void) | undefined;
let mockNewsletterSwitchOnChange:
  ((event: React.ChangeEvent<HTMLInputElement>) => void) | undefined;
let mockVariantsEditorProps:
  | {
      createVariant: (name: string) => void;
      onVariantClone: (variant: BannerVariant, name: string) => void;
    }
  | undefined;
let mockNewsletterDataChange:
  ((data: NonNullable<BannerTest['newsletterBannerData']>) => void) | undefined;

jest.mock('@mui/material', () => ({
  ...jest.requireActual<typeof import('@mui/material')>('@mui/material'),
  Autocomplete: (props: { onClose?: () => void; onBlur?: () => void }) => {
    mockAutocompleteOnClose = props.onClose;
    mockAutocompleteOnBlur = props.onBlur;
    return null;
  },
  Switch: (props: { onChange: (event: React.ChangeEvent<HTMLInputElement>) => void }) => {
    mockNewsletterSwitchOnChange = props.onChange;
    return null;
  },
}));
jest.mock('../../../utils/stage', () => ({ getStage: () => 'CODE' }));
jest.mock('../../tests/variants/testVariantsSplitEditor', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../../tests/variants/variantsEditor', () => ({
  __esModule: true,
  default: (props: typeof mockVariantsEditorProps) => {
    mockVariantsEditorProps = props;
    return null;
  },
}));
jest.mock('../../tests/variants/variantSummary', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../CampaignSelector', () => ({ __esModule: true, default: () => null }));
jest.mock('../scheduleEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('../testEditorArticleCountEditor', () => ({
  __esModule: true,
  default: () => null,
  DEFAULT_ARTICLES_VIEWED_SETTINGS: {
    minViews: 5,
    maxViews: null,
    periodInWeeks: 52,
    tagIds: null,
  },
}));
jest.mock('../testEditorContextTargeting', () => ({ __esModule: true, default: () => null }));
jest.mock('../testEditorTargetAudienceSelector', () => {
  return {
    __esModule: true,
    default: (props: MockTargetAudienceSelectorProps) => {
      mockTargetAudienceSelectorProps = props;
      return null;
    },
  };
});

describe('newsletter banner step mode', () => {
  const renderEditor = (test: BannerTest): (() => BannerTest) => {
    let updatedTest = test;
    renderToStaticMarkup(
      React.createElement(BannerTestEditor, {
        test,
        userHasTestLocked: true,
        showMParticleMenu: false,
        onTestChange: (update) => {
          updatedTest = update(updatedTest);
        },
        setValidationStatusForField: () => undefined,
      }),
    );
    return () => updatedTest;
  };

  it('sets all existing variants to one step when newsletter mode is enabled', () => {
    const variant = { ...getDefaultVariant(), name: 'control' };
    const getUpdatedTest = renderEditor({ ...makeBannerTest(), variants: [variant] });

    mockNewsletterSwitchOnChange?.({
      target: { checked: true },
    } as React.ChangeEvent<HTMLInputElement>);

    expect(getUpdatedTest().variants[0]).toMatchObject({
      name: 'control',
      bannerStepMode: BannerStepMode.OneStep,
      isCollapsible: false,
    });
  });

  it('sets new and cloned variants to one step only in newsletter mode', () => {
    const variant = getDefaultVariant();
    const getUpdatedTest = renderEditor({
      ...makeBannerTest(),
      isNewsletterBanner: true,
      variants: [variant],
    });

    mockVariantsEditorProps?.createVariant('new');
    mockVariantsEditorProps?.onVariantClone(variant, 'clone');
    expect(getUpdatedTest().variants).toHaveLength(3);
    expect(getUpdatedTest().variants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'new', bannerStepMode: BannerStepMode.OneStep }),
        expect.objectContaining({
          name: 'clone',
          bannerStepMode: BannerStepMode.OneStep,
          isCollapsible: false,
        }),
      ]),
    );

    const getStandardTest = renderEditor(makeBannerTest());
    mockVariantsEditorProps?.createVariant('standard');
    expect(getStandardTest().variants[0].bannerStepMode).toBe(BannerStepMode.TwoStepIfAllowed);
  });

  it('restores edited newsletter settings when the mode is turned off and on', () => {
    const getUpdatedTest = renderEditor({
      ...makeBannerTest(),
      isNewsletterBanner: true,
      newsletterBannerData: { identityName: 'original' },
    });
    const editedData = {
      identityName: 'daily',
      image: { desktop: 'https://example.com/desktop', mobile: 'https://example.com/mobile' },
      altText: 'Description',
    };
    expect(mockNewsletterDataChange).toBeDefined();
    mockNewsletterDataChange?.(editedData);
    mockNewsletterSwitchOnChange?.({
      target: { checked: false },
    } as React.ChangeEvent<HTMLInputElement>);
    expect(getUpdatedTest().newsletterBannerData).toBeUndefined();
    mockNewsletterSwitchOnChange?.({
      target: { checked: true },
    } as React.ChangeEvent<HTMLInputElement>);
    expect(getUpdatedTest().newsletterBannerData).toEqual(editedData);
  });
});
jest.mock('../TestMethodologyEditor', () => ({ TestMethodologyEditor: () => null }));
jest.mock('./deployScheduleEditor', () => ({ DeployScheduleEditor: () => null }));
jest.mock('./frontsOnlyEditor', () => ({ FrontsOnlyEditor: () => null }));
jest.mock('./variantEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('./newsletterBannerDataEditor', () => {
  const actual = jest.requireActual<typeof import('./newsletterBannerDataEditor')>(
    './newsletterBannerDataEditor',
  );
  return {
    NewsletterBannerDataEditor: (
      props: React.ComponentProps<typeof actual.NewsletterBannerDataEditor>,
    ) => {
      mockNewsletterDataChange = props.onNewsletterBannerDataChange;
      return React.createElement(actual.NewsletterBannerDataEditor, props);
    },
  };
});

const makeBannerTest = (): BannerTest => ({
  name: 'banner-test',
  status: 'Draft',
  userCohort: UserCohort.Everyone,
  locations: [],
  regionTargeting: {
    targetedCountryGroups: [],
    targetedCountryCodes: [],
    contributionsOnlyCountriesTargeting: 'Exclude',
  },
  variants: [],
  contextTargeting: { tagIds: [], sectionIds: [], excludedTagIds: [], excludedSectionIds: [] },
  methodologies: [{ name: 'ABTest' }],
  campaignName: 'Campaign A',
  mParticleAudience: 123,
  mParticleExcludeAudience: 789,
});

const captureExclusionChange = (test: BannerTest, audience?: number): BannerTest => {
  let updatedTest = test;

  renderToStaticMarkup(
    React.createElement(BannerTestEditor, {
      test,
      userHasTestLocked: true,
      showMParticleMenu: false,
      onTestChange: (update) => {
        updatedTest = update(test);
      },
      setValidationStatusForField: () => undefined,
    }),
  );

  mockTargetAudienceSelectorProps?.mParticleExcludeAudienceEditor?.onMParticleExcludeAudienceChange(
    audience,
  );

  return updatedTest;
};

describe('BannerTestEditor mParticle exclusion audience', () => {
  it('stores the exclusion audience ID while retaining the other Banner Test fields', () => {
    const updatedTest = captureExclusionChange(makeBannerTest(), 456);

    expect(updatedTest.mParticleExcludeAudience).toBe(456);
    expect(updatedTest.mParticleAudience).toBe(123);
    expect(updatedTest.campaignName).toBe('Campaign A');
  });

  describe('newsletter banner validation feedback', () => {
    it('does not show image errors before fields are touched', () => {
      const markup = renderToStaticMarkup(
        React.createElement(NewsletterBannerDataEditor, {
          newsletterBannerData: {
            identityName: '',
            image: { desktop: '', mobile: '', tablet: 'invalid' },
          },
          onNewsletterBannerDataChange: () => undefined,
          isDisabled: false,
        }),
      );

      expect(markup).not.toContain('Enter a valid HTTPS URL');
    });

    it('marks the newsletter field touched when the dropdown closes or loses focus', () => {
      const onTouched = jest.fn();
      renderToStaticMarkup(
        React.createElement(NewsletterSelector, {
          onChange: () => undefined,
          onTouched,
        }),
      );

      expect(mockAutocompleteOnClose).toBeDefined();
      expect(mockAutocompleteOnBlur).toBeDefined();
      mockAutocompleteOnClose?.();
      mockAutocompleteOnBlur?.();
      expect(onTouched).toHaveBeenCalledTimes(2);
    });
  });

  it('clears the exclusion audience ID while retaining the other Banner Test fields', () => {
    const updatedTest = captureExclusionChange(makeBannerTest(), undefined);

    expect(updatedTest.mParticleExcludeAudience).toBeUndefined();
    expect(updatedTest.mParticleAudience).toBe(123);
    expect(updatedTest.campaignName).toBe('Campaign A');
  });
});
