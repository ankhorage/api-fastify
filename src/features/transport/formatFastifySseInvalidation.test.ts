import { describe, expect, test } from 'bun:test';

import { formatFastifySseInvalidation } from './formatFastifySseInvalidation.js';

describe('formatFastifySseInvalidation', () => {
  test('frames only the canonical invalidation payload', () => {
    expect(formatFastifySseInvalidation({ capabilities: ['projects.read'] })).toBe(
      'event: invalidation\ndata: {"capabilities":["projects.read"]}\n\n',
    );
  });
});
