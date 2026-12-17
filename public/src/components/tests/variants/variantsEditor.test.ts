import { AccordionSummary } from '@mui/material';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Variant } from '../../channelManagement/helpers/shared';
import VariantsEditor from './variantsEditor';

type AccordionProps = React.ComponentProps<typeof import('./variantEditorsAccordion').default>;
let mockAccordionProps: AccordionProps;

jest.mock('./variantEditorsAccordion', () => {
  const actual = jest.requireActual<typeof import('./variantEditorsAccordion')>(
    './variantEditorsAccordion',
  );
  return {
    __esModule: true,
    default: (props: AccordionProps) => {
      mockAccordionProps = props;
      return React.createElement(actual.default, props);
    },
  };
});

describe('variant editor mounting', () => {
  const variant: Variant = { name: 'control' };
  let selected: string | null;
  let mounted: Set<string>;

  const isSelectedUpdate = (value: unknown): value is React.SetStateAction<string | null> =>
    value === null || typeof value === 'string' || typeof value === 'function';
  const isMountedUpdate = (value: unknown): value is React.SetStateAction<Set<string>> =>
    value instanceof Set || typeof value === 'function';

  const render = (keepMountedAfterExpansion: boolean): string => {
    const useState = jest
      .spyOn(React, 'useState')
      .mockReturnValueOnce([
        selected,
        (update: unknown) => {
          if (!isSelectedUpdate(update)) {
            throw new Error('Invalid selected variant');
          }
          selected = typeof update === 'function' ? update(selected) : update;
        },
      ])
      .mockReturnValueOnce([
        mounted,
        (update: unknown) => {
          if (!isMountedUpdate(update)) {
            throw new Error('Invalid mounted variants');
          }
          mounted = typeof update === 'function' ? update(mounted) : update;
        },
      ]);

    try {
      return renderToStaticMarkup(
        React.createElement(VariantsEditor<Variant>, {
          variants: [variant],
          testName: 'test',
          editMode: true,
          createVariant: () => undefined,
          renderVariantEditor: () => React.createElement('div', null, 'Variant editor'),
          renderVariantSummary: () => React.createElement(AccordionSummary, null, 'Control'),
          onVariantDelete: () => undefined,
          onVariantClone: () => undefined,
          keepMountedAfterExpansion,
        }),
      );
    } finally {
      useState.mockRestore();
    }
  };

  beforeEach(() => {
    selected = null;
    mounted = new Set();
  });

  it('keeps an opened editor mounted when collapsed and removes it when deleted', () => {
    expect(render(true)).not.toContain('Variant editor');
    mockAccordionProps.onVariantSelected('test-control');
    expect(render(true)).toContain('Variant editor');
    mockAccordionProps.onVariantSelected('test-control');
    expect(render(true)).toContain('Variant editor');
    mockAccordionProps.onVariantDelete('control');
    expect(render(true)).not.toContain('Variant editor');
  });

  it('continues unmounting collapsed editors by default', () => {
    render(false);
    mockAccordionProps.onVariantSelected('test-control');
    expect(render(false)).toContain('Variant editor');
    mockAccordionProps.onVariantSelected('test-control');
    expect(render(false)).not.toContain('Variant editor');
  });
});
