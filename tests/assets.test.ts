import {expect, test} from 'vitest';
import {assetUrl} from '../src/lib/assets';
test('public images use deployment base', () => {
  expect(assetUrl('/images/sea.jpg')).toBe(import.meta.env.BASE_URL + 'images/sea.jpg');
});
test.each(['data:image/jpeg;base64,dGVzdA==','https://example.com/photo.jpg'])('preserves uploaded or external photo %s', path => {
  expect(assetUrl(path)).toBe(path);
});
