import test from 'node:test';
import assert from 'node:assert/strict';
import { getResponsiveImageProps, toOptimizedImageUrl } from './responsiveImages';

test('getResponsiveImageProps upgrades legacy massive UC PNGs to compact 200w/400w WebP with srcset and dimensions', () => {
  const props = getResponsiveImageProps('/assets/aistudio/1800uc_15b14bc0.png', '196px');
  assert.equal(props.src, '/assets/opt/1800uc-200w.webp');
  assert.equal(
    props.srcSet,
    '/assets/opt/1800uc-200w.webp 200w, /assets/opt/1800uc-400w.webp 400w',
  );
  assert.equal(props.sizes, '196px');
  assert.equal(props.width, 200);
  assert.equal(props.height, 170);
});

test('getResponsiveImageProps returns explicit dimensions and 2x srcset for Hero LCP cutout and Red Power logo', () => {
  const hero = getResponsiveImageProps(
    '/src/assets/images/pubg_global_lvl3_cutout.png',
    '(max-width: 640px) 230px, 330px',
  );
  assert.equal(hero.src, '/assets/opt/pubg_global_lvl3_cutout-340w.webp');
  assert.match(hero.srcSet ?? '', /340w.*680w/);
  assert.equal(hero.width, 340);
  assert.equal(hero.height, 331);

  const logo = getResponsiveImageProps('/assets/aistudio/Red_0b174b5f.png', '280px');
  assert.equal(logo.src, '/assets/opt/red-logo-280w.webp');
  assert.match(logo.srcSet ?? '', /280w.*560w/);
  assert.equal(logo.width, 280);
  assert.equal(logo.height, 70);

  const appIcon = getResponsiveImageProps('/src/assets/images/pubg_mobile_app_icon.png', '70px');
  assert.equal(appIcon.src, '/assets/opt/pubg_mobile_app_icon-70w.webp');
  assert.match(appIcon.srcSet ?? '', /70w.*140w/);
  assert.equal(appIcon.width, 70);
  assert.equal(appIcon.height, 70);
});

test('getResponsiveImageProps handles already-optimized WebP URLs and preserves external/data URLs safely', () => {
  const alreadyOpt = getResponsiveImageProps('/assets/opt/600uc-200w.webp', '120px');
  assert.equal(alreadyOpt.src, '/assets/opt/600uc-200w.webp');
  assert.match(alreadyOpt.srcSet ?? '', /400w/);

  const external = 'https://example.com/custom.webp';
  assert.equal(toOptimizedImageUrl(external), external);

  const dataUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQ';
  assert.equal(toOptimizedImageUrl(dataUrl), dataUrl);
});
