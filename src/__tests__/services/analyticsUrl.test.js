import { hasSecretInUrl, safeUrl } from '../../services/analyticsUrl';

const site = 'https://www.solidevbooks.com';

describe('analyticsUrl', () => {
  it.each([
    ['/reset-password/abc123', true],
    ['/portal/invoice/abc123', true],
    ['/accept-invite?token=abc123', true],
    ['/forgot-password', false],
    ['/invoices/42', false],
    ['/', false],
  ])('%s has a secret: %s', (address, expected) => {
    expect(hasSecretInUrl(new URL(address, site))).toBe(expected);
  });

  it('replaces the secret part of a link', () => {
    expect(safeUrl(`${site}/reset-password/abc123?x=1`)).toBe(`${site}/reset-password/:token`);
    expect(safeUrl(`${site}/portal/invoice/abc123/`)).toBe(`${site}/portal/invoice/:token/`);
    expect(safeUrl(`${site}/accept-invite?token=abc123`)).toBe(`${site}/accept-invite`);
  });

  it('gives an empty address when there is none', () => {
    expect(safeUrl('')).toBe('');
  });
});
