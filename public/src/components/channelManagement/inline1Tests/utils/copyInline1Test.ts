import { v4 as uuidv4 } from 'uuid';
import { Inline1Test } from '../../../../models/inline1';

export const copyInline1Test = (test: Inline1Test): Inline1Test => ({
  ...test,
  variants: test.variants.map((variant) => ({
    ...variant,
    uuid: uuidv4(),
  })),
});
