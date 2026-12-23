import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'opt');

/**
 * Image optimization manifest for Red Power.
 * Each entry defines source path, output basename, target 1x/2x widths, and WebP quality.
 * Images are never upscaled (`withoutEnlargement: true`), and alpha transparency is preserved.
 */
const IMAGE_SPECS = [
  // UC Pack PNGs (originally 3264x2781, 2.3-3.7MB each -> max 400px WebP ~15-28KB)
  { src: 'public/assets/aistudio/60uc_f96e0858.png', name: '60uc', widths: [200, 400], quality: 82 },
  { src: 'public/assets/aistudio/300uc_c1f9d601.png', name: '300uc', widths: [200, 400], quality: 82 },
  { src: 'public/assets/aistudio/600uc_4c22f4a2.png', name: '600uc', widths: [200, 400], quality: 82 },
  { src: 'public/assets/aistudio/1800uc_15b14bc0.png', name: '1800uc', widths: [200, 400], quality: 82 },
  { src: 'public/assets/aistudio/3850uc_061f664b.png', name: '3850uc', widths: [200, 400], quality: 82 },
  { src: 'public/assets/aistudio/8100uc_5e1ed74d.png', name: '8100uc', widths: [176], quality: 85 },

  // Brand & PUBG Logos
  { src: 'public/assets/aistudio/Red_0b174b5f.png', name: 'red-logo', widths: [280, 560], quality: 88 },
  { src: 'public/assets/aistudio/Red_light_header.png', name: 'red-logo-light', widths: [280, 560], quality: 88 },
  { src: 'public/assets/aistudio/PUBG_175bf2ea.png', name: 'pubg-logo-white', widths: [120, 200], quality: 86 },
  { src: 'public/assets/aistudio/PUBG1_36addb71.png', name: 'pubg-logo-dark', widths: [160, 320], quality: 86 },

  // PUBG App Icon (256x256 -> displayed up to 70px, 1x=70w, 2x=140w)
  { src: 'src/assets/images/pubg_mobile_app_icon.png', name: 'pubg_mobile_app_icon', widths: [70, 140], quality: 85 },

  // Hero & Character Cutouts (with 1x + 2x retina sizes)
  { src: 'src/assets/images/pubg_global_lvl3_cutout.png', name: 'pubg_global_lvl3_cutout', widths: [340, 680], quality: 82 },
  { src: 'src/assets/images/pubg_global_classic_cutout.png', name: 'pubg_global_classic_cutout', widths: [300, 600], quality: 82 },
  { src: 'src/assets/images/pubg_kr_mythic_cutout.png', name: 'pubg_kr_mythic_cutout', widths: [300, 555], quality: 82 },
  { src: 'src/assets/images/pubg_id_badge_cutout.png', name: 'pubg_id_badge_cutout', widths: [180, 360], quality: 82 },
  { src: 'src/assets/images/pubg_c130_plane_cutout.png', name: 'pubg_c130_plane_cutout', widths: [120, 240], quality: 82 },

  // KR Offer Cutouts
  { src: 'src/assets/images/kr_royale_pass_cutout.png', name: 'kr_royale_pass_cutout', widths: [220, 401], quality: 82 },
  { src: 'src/assets/images/kr_donkatsu_bundle_cutout.png', name: 'kr_donkatsu_bundle_cutout', widths: [220, 440], quality: 82 },
  { src: 'src/assets/images/kr_uc_crate_cutout.png', name: 'kr_uc_crate_cutout', widths: [220, 440], quality: 82 },
  { src: 'src/assets/images/kr_mythic_chest_cutout.png', name: 'kr_mythic_chest_cutout', widths: [220, 440], quality: 82 },

  // Large Keyart & Official PUBG Backdrops / Collage Cards
  { src: 'src/assets/images/pubg_frost_mode_keyart_1797650972192.jpg', name: 'pubg_frost_mode_keyart', widths: [640, 1200], quality: 74 },
  { src: 'src/assets/images/pubg_hero_erangel_keyart_1797646536851.jpg', name: 'pubg_hero_erangel_keyart', widths: [480, 960], quality: 76 },
  { src: 'src/assets/images/pubg_official_battlegrounds.jpg', name: 'pubg_official_battlegrounds', widths: [320, 640], quality: 78 },
  { src: 'src/assets/images/pubg_official_erangel_subzero.jpg', name: 'pubg_official_erangel_subzero', widths: [480, 739], quality: 74 },
  { src: 'src/assets/images/pubg_official_squad_battle.jpg', name: 'pubg_official_squad_battle', widths: [240, 480], quality: 76 },
  { src: 'src/assets/images/pubg_official_pharaoh_xsuit.jpg', name: 'pubg_official_pharaoh_xsuit', widths: [220, 415], quality: 76 },
  { src: 'src/assets/images/pubg_official_ice_jump.jpg', name: 'pubg_official_ice_jump', widths: [220, 440], quality: 76 },
  { src: 'src/assets/images/pubg_official_akm_charge.jpg', name: 'pubg_official_akm_charge', widths: [220, 386], quality: 76 },
  { src: 'src/assets/images/pubg_official_plane_squad.jpg', name: 'pubg_official_plane_squad', widths: [220, 288], quality: 76 },
  { src: 'src/assets/images/pubg_official_xsuit_void.jpg', name: 'pubg_official_xsuit_void', widths: [220, 415], quality: 76 },
];

// Payment logo bundled directly by Vite (`src/assets/logos/instapay.png` 324x204 -> 89x56 1x, 178x112 2x)
const BUNDLED_LOGO_SPECS = [
  {
    src: 'src/assets/logos/instapay.png',
    out: 'src/assets/logos/instapay-1x.webp',
    width: 89,
    height: 56,
    quality: 86,
  },
  {
    src: 'src/assets/logos/instapay.png',
    out: 'src/assets/logos/instapay-2x.webp',
    width: 178,
    height: 112,
    quality: 86,
  },
];

function isOutputFresh(srcPath, outPath) {
  if (!fs.existsSync(outPath)) return false;
  return fs.statSync(outPath).mtimeMs >= fs.statSync(srcPath).mtimeMs;
}

async function optimizeAll() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let originalBytes = 0;
  let optimizedBytes = 0;
  let generatedCount = 0;

  for (const spec of IMAGE_SPECS) {
    const srcPath = path.join(ROOT, spec.src);
    if (!fs.existsSync(srcPath)) continue;
    originalBytes += fs.statSync(srcPath).size;

    for (const width of spec.widths) {
      const outPath = path.join(OUT_DIR, `${spec.name}-${width}w.webp`);
      if (!isOutputFresh(srcPath, outPath)) {
        await sharp(srcPath)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: spec.quality, effort: 5, alphaQuality: 90 })
          .toFile(outPath);
        generatedCount += 1;
      }
      optimizedBytes += fs.statSync(outPath).size;
    }
  }

  for (const logo of BUNDLED_LOGO_SPECS) {
    const srcPath = path.join(ROOT, logo.src);
    const outPath = path.join(ROOT, logo.out);
    if (!fs.existsSync(srcPath)) continue;
    if (!isOutputFresh(srcPath, outPath)) {
      await sharp(srcPath)
        .resize({ width: logo.width, height: logo.height, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: logo.quality, effort: 5, alphaQuality: 95 })
        .toFile(outPath);
      generatedCount += 1;
    }
  }

  const origMb = (originalBytes / (1024 * 1024)).toFixed(2);
  const optMb = (optimizedBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `[optimize-images] ${generatedCount} generated | sources: ${origMb} MB -> all WebP variants: ${optMb} MB`,
  );
}

optimizeAll().catch((err) => {
  console.error('[optimize-images] failed:', err);
  process.exitCode = 1;
});
