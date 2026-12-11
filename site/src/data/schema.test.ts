import { describe, expect, it } from 'vitest';
import { validatePartners, validateSite, validateTeam } from './schema';

const always = () => true;
const never = () => false;

const goodSite = {
  siteUrl: 'https://example.com',
  repositoryUrl: 'https://example.com/repo',
  links: { meetup: 'https://m.example', eventbrite: 'https://e.example', linkedin: 'https://l.example' },
};
const goodMember = { name: 'Ada', linkedin: 'https://l.example/ada', photo: '/community/team/ada.webp' };
const goodPartner = {
  name: 'Acme',
  years: { '2026': 'major' },
  url: 'https://acme.example',
  logo: '/community/partners/acme.webp',
  width: 320,
  height: 100,
};

describe('validateSite', () => {
  it('accepts valid data', () => {
    expect(validateSite('site.json', goodSite).links.meetup).toBe('https://m.example');
  });

  it('names file and field on a missing field', () => {
    const { siteUrl: _omit, ...rest } = goodSite;
    expect(() => validateSite('site.json', rest)).toThrow(/site\.json.*missing field "siteUrl"/);
  });

  it('rejects http and empty URLs', () => {
    expect(() => validateSite('site.json', { ...goodSite, siteUrl: 'http://example.com' })).toThrow(
      /site\.json.*"siteUrl" must start with https:\/\//,
    );
    expect(() =>
      validateSite('site.json', { ...goodSite, links: { ...goodSite.links, meetup: '  ' } }),
    ).toThrow(/site\.json: links: field "meetup" must not be empty/);
  });

  it.each([
    'https://example.com/',
    'https://example.com/sub',
    'https://example.com/sub/',
    'https://example.com?x=1',
    'https://example.com#top',
    'https://example.com:8443/path',
  ])('rejects siteUrl %s: it must be an origin only', (siteUrl) => {
    expect(() => validateSite('site.json', { ...goodSite, siteUrl })).toThrow(
      /site\.json.*"siteUrl" must be an origin only/,
    );
  });

  it('accepts an origin with a port', () => {
    expect(validateSite('site.json', { ...goodSite, siteUrl: 'https://example.com:8443' }).siteUrl).toBe(
      'https://example.com:8443',
    );
  });

  it('rejects a non-object root and a missing links object', () => {
    expect(() => validateSite('site.json', null)).toThrow(/site\.json: root: expected an object/);
    expect(() => validateSite('site.json', { ...goodSite, links: undefined })).toThrow(/links/);
  });
});

describe('validateTeam', () => {
  it('accepts valid data', () => {
    expect(validateTeam('team.json', [goodMember], always)).toEqual([goodMember]);
  });

  it('accepts an empty list', () => {
    expect(validateTeam('team.json', [], always)).toEqual([]);
  });

  it('rejects a non-array root', () => {
    expect(() => validateTeam('team.json', {}, always)).toThrow(/team\.json: root: expected an array/);
  });

  it('names the entry on an empty name or missing field', () => {
    expect(() => validateTeam('team.json', [{ ...goodMember, name: '' }], always)).toThrow(
      /team\.json: entry 0: field "name" must not be empty/,
    );
    const { linkedin: _omit, ...rest } = goodMember;
    expect(() => validateTeam('team.json', [rest], always)).toThrow(
      /team\.json: entry 0 "Ada": missing field "linkedin"/,
    );
  });

  it('rejects an image outside /community/ and a missing image file', () => {
    expect(() => validateTeam('team.json', [{ ...goodMember, photo: '/other/a.webp' }], always)).toThrow(
      /team\.json.*"photo" must start with \/community\//,
    );
    expect(() => validateTeam('team.json', [goodMember], never)).toThrow(
      /team\.json.*"photo" points to a missing file/,
    );
  });

  it.each([
    '/community/../../package.json',
    '/community/team/../../x.webp',
    '/community/..',
    '/community/team/..',
    '/community\\team\\a.webp',
    '/community/team/a.webp\\..\\x',
    '/community//team/a.webp',
    '/community/./team/a.webp',
  ])('rejects the traversal or non-normalized path %j even when the file exists', (photo) => {
    expect(() => validateTeam('team.json', [{ ...goodMember, photo }], always)).toThrow(
      /team\.json.*"photo" must be a normalized path/,
    );
  });

  it('accepts a dotted file name that is not a parent segment', () => {
    const photo = '/community/team/a..b.webp';
    expect(validateTeam('team.json', [{ ...goodMember, photo }], always)[0]!.photo).toBe(photo);
  });

  it('rejects duplicate names', () => {
    expect(() => validateTeam('team.json', [goodMember, goodMember], always)).toThrow(
      /team\.json: entry 1 "Ada": duplicate name "Ada"/,
    );
  });
});

describe('validatePartners', () => {
  it('accepts valid data', () => {
    expect(validatePartners('partners.json', [goodPartner], always)).toEqual([goodPartner]);
  });

  it('rejects http URLs', () => {
    expect(() =>
      validatePartners('partners.json', [{ ...goodPartner, url: 'http://acme.example' }], always),
    ).toThrow(/partners\.json: entry 0 "Acme": field "url" must start with https:\/\//);
  });

  it('rejects duplicate partner names', () => {
    expect(() => validatePartners('partners.json', [goodPartner, goodPartner], always)).toThrow(
      /partners\.json.*duplicate name "Acme"/,
    );
  });

  it('rejects wrong types and non-positive sizes', () => {
    expect(() =>
      validatePartners('partners.json', [{ ...goodPartner, width: '320' }], always),
    ).toThrow(/partners\.json.*field "width" must be a positive integer/);
    for (const bad of [0, -1, 1.5, Number.NaN]) {
      expect(() => validatePartners('partners.json', [{ ...goodPartner, height: bad }], always)).toThrow(
        /field "height" must be a positive integer/,
      );
    }
  });

  it('rejects a missing size', () => {
    const { width: _omit, ...rest } = goodPartner;
    expect(() => validatePartners('partners.json', [rest], always)).toThrow(/missing field "width"/);
  });

  it('rejects logos outside /community/ or missing on disk', () => {
    expect(() =>
      validatePartners('partners.json', [{ ...goodPartner, logo: 'community/a.webp' }], always),
    ).toThrow(/field "logo" must start with \/community\//);
    expect(() => validatePartners('partners.json', [goodPartner], never)).toThrow(
      /partners\.json.*"logo" points to a missing file/,
    );
  });

  it('rejects a null entry', () => {
    expect(() => validatePartners('partners.json', [null], always)).toThrow(
      /partners\.json: entry 0: expected an object/,
    );
  });
});
