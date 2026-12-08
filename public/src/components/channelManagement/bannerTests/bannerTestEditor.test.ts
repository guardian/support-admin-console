import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BannerTest } from '../../../models/banner';
import { UserCohort } from '../helpers/shared';
import BannerTestEditor from './bannerTestEditor';

interface MockTargetAudienceSelectorProps {
  mParticleExcludeAudienceEditor?: {
    mParticleExcludeAudience?: number;
    onMParticleExcludeAudienceChange: (audience?: number) => void;
  };
}

let mockTargetAudienceSelectorProps: MockTargetAudienceSelectorProps | undefined;

jest.mock('../../tests/variants/testVariantsSplitEditor', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../../tests/variants/variantsEditor', () => ({
  __esModule: true,
  default: () => null,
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
jest.mock('../TestMethodologyEditor', () => ({ TestMethodologyEditor: () => null }));
jest.mock('./deployScheduleEditor', () => ({ DeployScheduleEditor: () => null }));
jest.mock('./frontsOnlyEditor', () => ({ FrontsOnlyEditor: () => null }));
jest.mock('./variantEditor', () => ({ __esModule: true, default: () => null }));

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

  it('clears the exclusion audience ID while retaining the other Banner Test fields', () => {
    const updatedTest = captureExclusionChange(makeBannerTest(), undefined);

    expect(updatedTest.mParticleExcludeAudience).toBeUndefined();
    expect(updatedTest.mParticleAudience).toBe(123);
    expect(updatedTest.campaignName).toBe('Campaign A');
  });
});
