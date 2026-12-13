import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CAREERS_BREADCRUMB,
  resolveCareersBreadcrumbLabel,
} from '../lib/careers-breadcrumb';

test('missing or blank Careers ACF breadcrumb uses the established default', () => {
  for (const value of [undefined, null, '', '   ']) {
    assert.equal(resolveCareersBreadcrumbLabel(value), DEFAULT_CAREERS_BREADCRUMB);
  }
});

test('valid Careers ACF breadcrumb is preserved exactly', () => {
  assert.equal(resolveCareersBreadcrumbLabel('Careers '), 'Careers ');
  assert.equal(resolveCareersBreadcrumbLabel('Join Our Team'), 'Join Our Team');
});
