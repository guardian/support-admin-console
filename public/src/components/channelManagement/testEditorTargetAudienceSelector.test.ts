import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UserCohort } from './helpers/shared';
import TestEditorTargetAudienceSelector from './testEditorTargetAudienceSelector';

const renderSelector = (showExclusion: boolean): string =>
  renderToStaticMarkup(
    React.createElement(TestEditorTargetAudienceSelector, {
      onRegionTargetingUpdate: () => undefined,
      selectedCohort: UserCohort.Everyone,
      onCohortChange: () => undefined,
      selectedDeviceType: 'All',
      onDeviceTypeChange: () => undefined,
      isDisabled: false,
      showSupporterStatusSelector: false,
      showDeviceTypeSelector: false,
      showSignedInStatusSelector: false,
      onSignedInStatusChange: () => undefined,
      onConsentStatusChange: () => undefined,
      showConsentStatusSelector: false,
      mParticleAudienceEditor: {
        mParticleAudience: 123,
        onMParticleAudienceChange: () => undefined,
      },
      ...(showExclusion && {
        mParticleExcludeAudienceEditor: {
          mParticleExcludeAudience: 456,
          onMParticleExcludeAudienceChange: () => undefined,
        },
      }),
    }),
  );

describe('TestEditorTargetAudienceSelector mParticle audience fields', () => {
  it('renders the exclusion field after the inclusion field when supplied', () => {
    const markup = renderSelector(true);

    expect(markup).toContain('mParticle audience ID');
    expect(markup).toContain('mParticle exclusion audience ID');
    expect(markup.indexOf('mParticle audience ID')).toBeLessThan(
      markup.indexOf('mParticle exclusion audience ID'),
    );
    expect(markup.match(/placeholder="Enter audience ID"/g)).toHaveLength(2);
  });

  it('omits the exclusion field when it is not supplied', () => {
    const markup = renderSelector(false);

    expect(markup).toContain('mParticle audience ID');
    expect(markup).not.toContain('mParticle exclusion audience ID');
    expect(markup.match(/placeholder="Enter audience ID"/g)).toHaveLength(1);
  });
});
