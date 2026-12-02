import fs from 'node:fs';
import path from 'node:path';

import postcss, { type Declaration } from 'postcss';
import { describe, expect, it } from 'vitest';

const readStylesheet = () => fs.readFileSync(path.join(process.cwd(), 'app', 'globals.css'), 'utf8');

const getDeclarations = (selector: string) => {
  const root = postcss.parse(readStylesheet());
  const declarations: Declaration[] = [];

  root.walkAtRules('media', (media) => {
    if (!media.params.includes('min-width: 1280px')) return;

    media.walkRules((rule) => {
      if (rule.selector.includes(selector)) {
        rule.walkDecls((declaration) => { declarations.push(declaration); });
      }
    });
  });

  return declarations;
};

const getSelectorDeclarations = (selector: string) => {
  const root = postcss.parse(readStylesheet());
  const declarations: Declaration[] = [];

  root.walkRules((rule) => {
    if (rule.selector === selector) {
      rule.walkDecls((declaration) => { declarations.push(declaration); });
    }
  });

  return declarations;
};

describe('deal workout layout', () => {
  it('lets the desktop outcome row grow when workout recommendations need more room', () => {
    const declarations = getDeclarations('.desktop-outcome-actions > *');
    const properties = declarations.map(({ prop, value }) => `${prop}:${value}`);

    expect(properties).toContain('min-height:100%');
    expect(properties).toContain('height:auto');
    expect(properties).toContain('max-height:none');
    expect(properties).not.toContain('height:var(--desktop-outcome-height)');
    expect(properties).not.toContain('max-height:var(--desktop-outcome-height)');
  });

  it('preserves the workout minimum at every breakpoint; only the Build forecast without a workout card may be shorter', () => {
    const root = postcss.parse(readStylesheet());
    const rules: Array<[string, string]> = [];

    root.walkDecls('--desktop-outcome-height', (declaration) => {
      const owner = declaration.parent;
      if (owner?.type !== 'rule') throw new Error('Expected a scoped rule for outcome height');
      rules.push([owner.selector, declaration.value]);
    });

    expect(rules).toEqual([
      ['.desktop-outcome-ribbon', '13.5rem'],
      [".desktop-outcome-ribbon[data-workspace='build']:has(.turnaround-peek)", '10.5rem']
    ]);
  });

  it('keeps the embedded Quick Scan in its normal layout', () => {
    const declarations = getSelectorDeclarations('.quick-scan-inline');
    const transforms = declarations.filter(({ prop }) => prop === 'transform').map(({ value }) => value);
    const directionalMargins = declarations
      .filter(({ prop }) => ['margin-top', 'margin-bottom', 'margin-left'].includes(prop))
      .map(({ value }) => value);

    expect(transforms).toEqual(['none', 'none']);
    expect(directionalMargins.some((value) => value.startsWith('-'))).toBe(false);
  });
});
