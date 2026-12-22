import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BannerStepMode, BannerTest, BannerVariant } from '../../../models/banner';
import { BannerDesign } from '../../../models/bannerDesign';
import {
  applyNewsletterBannerTheme,
  createDefaultBannerDesign,
} from '../bannerDesigns/utils/defaults';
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
      onVariantDelete: (name: string) => void;
      keepMountedAfterExpansion?: boolean;
      renderVariantEditor: (variant: BannerVariant) => React.ReactElement<{
        onVariantChange: (update: (current: BannerVariant) => BannerVariant) => void;
      }>;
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

  it('uses newsletter data presence to enable and disable newsletter mode', () => {
    const getUpdatedTest = renderEditor(makeBannerTest());
    const setNewsletterMode = (checked: boolean) =>
      mockNewsletterSwitchOnChange?.({
        target: { checked },
      } as React.ChangeEvent<HTMLInputElement>);

    setNewsletterMode(true);
    expect(getUpdatedTest().newsletterBannerData).toEqual({
      identityName: '',
      image: { desktop: '', mobile: '' },
      altText: '',
    });
    expect(getUpdatedTest()).not.toHaveProperty('isNewsletterBanner');

    setNewsletterMode(false);
    expect(getUpdatedTest().newsletterBannerData).toBeUndefined();
  });

  it('keeps opened variant editors mounted when collapsed', () => {
    renderEditor(makeBannerTest());

    expect(mockVariantsEditorProps?.keepMountedAfterExpansion).toBe(true);
  });

  it('restores each original step setting without discarding other variant edits', () => {
    const variants: BannerVariant[] = [
      {
        ...getDefaultVariant(),
        name: 'control',
        bannerStepMode: BannerStepMode.TwoStepIfAllowed,
        isCollapsible: true,
      },
      {
        ...getDefaultVariant(),
        name: 'legacy',
        bannerStepMode: undefined,
        isCollapsible: true,
      },
      {
        ...getDefaultVariant(),
        name: 'single',
        bannerStepMode: BannerStepMode.OneStep,
        isCollapsible: false,
      },
      {
        ...getDefaultVariant(),
        name: 'unset',
        bannerStepMode: undefined,
        isCollapsible: undefined,
      },
    ];
    const getUpdatedTest = renderEditor({ ...makeBannerTest(), variants });
    const setNewsletterMode = (checked: boolean) =>
      mockNewsletterSwitchOnChange?.({
        target: { checked },
      } as React.ChangeEvent<HTMLInputElement>);

    setNewsletterMode(true);
    setNewsletterMode(true);
    const editor = mockVariantsEditorProps?.renderVariantEditor(getUpdatedTest().variants[0]);
    expect(editor).toBeDefined();
    editor?.props.onVariantChange((variant) => ({
      ...variant,
      bannerContent: { ...variant.bannerContent, paragraphs: ['Updated copy'] },
    }));
    setNewsletterMode(false);

    expect(
      getUpdatedTest().variants.map(({ bannerStepMode, isCollapsible }) => ({
        bannerStepMode,
        isCollapsible,
      })),
    ).toEqual(
      variants.map(({ bannerStepMode, isCollapsible }) => ({ bannerStepMode, isCollapsible })),
    );
    expect(getUpdatedTest().variants[0].bannerContent.paragraphs).toEqual(['Updated copy']);

    editor?.props.onVariantChange((variant) => ({
      ...variant,
      bannerStepMode: BannerStepMode.TwoStep,
    }));
    setNewsletterMode(true);
    setNewsletterMode(false);
    expect(getUpdatedTest().variants[0].bannerStepMode).toBe(BannerStepMode.TwoStep);
  });

  it('does not restore deleted or newly created variants from the cache', () => {
    const variants = [
      { ...getDefaultVariant(), name: 'control' },
      { ...getDefaultVariant(), name: 'original' },
    ];
    const getUpdatedTest = renderEditor({ ...makeBannerTest(), variants });

    mockNewsletterSwitchOnChange?.({
      target: { checked: true },
    } as React.ChangeEvent<HTMLInputElement>);
    mockVariantsEditorProps?.onVariantDelete('control');
    mockVariantsEditorProps?.createVariant('control');
    mockVariantsEditorProps?.onVariantClone(getUpdatedTest().variants[0], 'clone');
    mockNewsletterSwitchOnChange?.({
      target: { checked: false },
    } as React.ChangeEvent<HTMLInputElement>);

    expect(
      getUpdatedTest().variants.map(({ name, bannerStepMode, isCollapsible }) => ({
        name,
        bannerStepMode,
        isCollapsible,
      })),
    ).toEqual([
      { name: 'original', bannerStepMode: BannerStepMode.TwoStepIfAllowed, isCollapsible: true },
      { name: 'control', bannerStepMode: BannerStepMode.OneStep, isCollapsible: false },
      { name: 'clone', bannerStepMode: BannerStepMode.OneStep, isCollapsible: false },
    ]);
  });

  it('sets new and cloned variants to one step only in newsletter mode', () => {
    const variant = getDefaultVariant();
    const getUpdatedTest = renderEditor({
      ...makeBannerTest(),
      newsletterBannerData: { identityName: '', image: { desktop: '', mobile: '' } },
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
      newsletterBannerData: { identityName: 'original', image: { desktop: '', mobile: '' } },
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

describe('banner variant design validation', () => {
  const standard = createDefaultBannerDesign('standard');
  const newsletter = applyNewsletterBannerTheme(createDefaultBannerDesign('newsletter'));
  const variant = (name: string, designName: string): BannerVariant => ({
    ...getDefaultVariant(),
    name,
    template: { designName },
  });

  const validateCollapsedVariants = (test: BannerTest, designs: BannerDesign[] | null) => {
    const setValidationStatusForField = jest.fn();
    const useState = jest.spyOn(React, 'useState').mockReturnValueOnce([designs, jest.fn()]);
    const useEffect = jest.spyOn(React, 'useEffect').mockImplementation((effect, deps) => {
      if (deps?.includes(setValidationStatusForField)) {
        effect();
      }
    });

    try {
      const markup = renderToStaticMarkup(
        React.createElement(BannerTestEditor, {
          test,
          userHasTestLocked: true,
          showMParticleMenu: false,
          onTestChange: () => undefined,
          setValidationStatusForField,
        }),
      );
      return { markup, setValidationStatusForField };
    } finally {
      useState.mockRestore();
      useEffect.mockRestore();
    }
  };

  it('rejects incompatible collapsed variants in either mode and identifies them', () => {
    const variants = [variant('control', 'standard'), variant('test', 'newsletter')];

    for (const [isNewsletterBanner, invalidName] of [
      [true, 'control'],
      [false, 'test'],
    ] as const) {
      const { markup, setValidationStatusForField } = validateCollapsedVariants(
        {
          ...makeBannerTest(),
          variants,
          newsletterBannerData: isNewsletterBanner
            ? { identityName: '', image: { desktop: '', mobile: '' } }
            : undefined,
        },
        [standard, newsletter],
      );
      expect(setValidationStatusForField).toHaveBeenCalledWith('variantDesigns', false);
      expect(markup).toContain(`Select a compatible banner design for: ${invalidName}`);
    }
  });

  it('accepts compatible variants and rejects missing designs or designs still loading', () => {
    const test = {
      ...makeBannerTest(),
      variants: [variant('control', 'newsletter')],
      newsletterBannerData: { identityName: '', image: { desktop: '', mobile: '' } },
    };

    expect(
      validateCollapsedVariants(test, [standard, newsletter]).setValidationStatusForField,
    ).toHaveBeenCalledWith('variantDesigns', true);
    expect(
      validateCollapsedVariants(test, [standard]).setValidationStatusForField,
    ).toHaveBeenCalledWith('variantDesigns', false);
    expect(validateCollapsedVariants(test, null).setValidationStatusForField).toHaveBeenCalledWith(
      'variantDesigns',
      false,
    );
  });

  it('clears validation status when a variant is deleted', () => {
    const setValidationStatusForField = jest.fn();
    renderToStaticMarkup(
      React.createElement(BannerTestEditor, {
        test: { ...makeBannerTest(), variants: [variant('control', 'standard')] },
        userHasTestLocked: true,
        showMParticleMenu: false,
        onTestChange: () => undefined,
        setValidationStatusForField,
      }),
    );

    mockVariantsEditorProps?.onVariantDelete('control');
    expect(setValidationStatusForField).toHaveBeenCalledWith('variant:control', true);
  });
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
