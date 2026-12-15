import type { Inline1MessageType } from '../../../../models/inline1';
import type { Test } from '../../helpers/shared';

export type Inline1MessageTypeFilter = Inline1MessageType | 'ALL';

export const filterTestsByMessageType = <T extends Pick<Test, 'variants'>>(
  tests: T[],
  messageType: Inline1MessageTypeFilter,
): T[] => {
  if (messageType === 'ALL') {
    return tests;
  }

  return tests.filter((test) =>
    test.variants.some(
      (variant) =>
        'message' in variant &&
        typeof variant.message === 'object' &&
        variant.message !== null &&
        'type' in variant.message &&
        variant.message.type === messageType,
    ),
  );
};
