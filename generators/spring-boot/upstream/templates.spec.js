import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { OVERRIDDEN_TEMPLATES } from './templates.js';

const require = createRequire(import.meta.url);
const jhipsterPackageJson = require.resolve('generator-jhipster/package.json');
const { version: jhipsterVersion } = JSON.parse(readFileSync(jhipsterPackageJson, 'utf8'));
const upstreamGeneratorsDir = join(dirname(jhipsterPackageJson), 'dist/generators');
const blueprintTemplatesDir = fileURLToPath(new URL('../templates/', import.meta.url));
const baselineFile = fileURLToPath(new URL('./baseline.json', import.meta.url));

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');

const currentHashes = Object.fromEntries(
  Object.entries(OVERRIDDEN_TEMPLATES).map(([, upstream]) => {
    const file = join(upstreamGeneratorsDir, upstream);
    return [upstream, existsSync(file) ? sha256(file) : 'MISSING'];
  }),
);

/**
 * Detects changes in the upstream JHipster templates the blueprint templates are based on.
 *
 * When this test fails after a JHipster upgrade:
 * 1. diff the old upstream template (npm pack generator-jhipster@<baseline version>) against the new one;
 * 2. apply the upstream changes to the blueprint template, keeping the Lombok customizations;
 * 3. refresh the baseline running `npm run update-upstream-baseline`.
 */
describe('upstream templates overridden by the blueprint', () => {
  if (process.env.UPDATE_UPSTREAM_BASELINE) {
    writeFileSync(baselineFile, `${JSON.stringify({ jhipsterVersion, templates: currentHashes }, null, 2)}\n`);
  }
  const baseline = JSON.parse(readFileSync(baselineFile, 'utf8'));

  it('blueprint templates should exist', () => {
    for (const template of Object.keys(OVERRIDDEN_TEMPLATES)) {
      expect(existsSync(join(blueprintTemplatesDir, template)), template).toBe(true);
    }
  });

  for (const [upstream, hash] of Object.entries(currentHashes)) {
    it(`${upstream} should match the baseline from JHipster ${baseline.jhipsterVersion}`, () => {
      expect(
        hash,
        `Upstream template changed between JHipster ${baseline.jhipsterVersion} and ${jhipsterVersion}: merge the changes into the blueprint template, then run npm run update-upstream-baseline`,
      ).toBe(baseline.templates[upstream]);
    });
  }
});
