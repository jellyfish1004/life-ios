#!/usr/bin/env node
/**
 * scripts/patch-ios.mjs — `cap add ios` 가 만든 기본 Xcode 프로젝트에 「LIFE — 삶」 설정을 입힌다.
 * (여러 번 실행해도 안전 · idempotent)
 *
 *   1) Info.plist
 *      - CFBundleDevelopmentRegion = ko · CFBundleLocalizations = [ko]
 *      - CFBundleDisplayName = LIFE — 삶
 *      - ITSAppUsesNonExemptEncryption = false (앱은 외부 네트워크 통신 없음 · 표준 HTTPS 암호화만 사용)
 *      - UIUserInterfaceStyle = Dark (밤하늘 남색 화면 고정 → 상태 표시줄 밝은 글자)
 *      - UISupportedInterfaceOrientations = 세로(Portrait)만
 *      - NSPhotoLibraryAddUsageDescription = 편지 카드를 사진 앨범에 저장할 때 사용합니다.
 *        (iOS 공유 시트의 '이미지 저장' · 이미지를 꾹 눌러 저장할 때 필요)
 *      - 사진 읽기(NSPhotoLibraryUsageDescription)·카메라(NSCameraUsageDescription) 권한 문구는 쓰지 않으므로 제거
 *   2) AppIcon.appiconset/AppIcon-512@2x.png ← assets/appicon-1024.png (1024×1024, 알파 없음)
 *   3) Splash.imageset/splash-2732x2732*.png ← assets/splash-2732x2732.png
 *   4) App.xcodeproj/project.pbxproj
 *      - PRODUCT_BUNDLE_IDENTIFIER = com.anna.life
 *      - TARGETED_DEVICE_FAMILY = 1 (iPhone 전용)
 *      - MARKETING_VERSION = 1.0.0
 *      - Sign in with Apple 자격 증명(entitlements) 흔적 제거 — 쓰지 않음
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WRAPPER = path.resolve(__dirname, '..');
const APP = path.join(WRAPPER, 'ios', 'App');
const INFO = path.join(APP, 'App', 'Info.plist');
const PBX = path.join(APP, 'App.xcodeproj', 'project.pbxproj');
const ASSETS = path.join(APP, 'App', 'Assets.xcassets');
const ICON_DST = path.join(ASSETS, 'AppIcon.appiconset', 'AppIcon-512@2x.png');
const SPLASH_DIR = path.join(ASSETS, 'Splash.imageset');
const ICON_SRC = path.join(WRAPPER, 'assets', 'appicon-1024.png');
const SPLASH_SRC = path.join(WRAPPER, 'assets', 'splash-2732x2732.png');
const ENTITLEMENTS = path.join(APP, 'App', 'App.entitlements');

const BUNDLE_ID = 'com.anna.life';
const DISPLAY_NAME = 'LIFE — 삶';

function fail(msg) { console.error('[patch-ios] ' + msg); process.exit(1); }
function pngSize(file) {
  const b = fs.readFileSync(file);
  const sig = b.subarray(0, 8).toString('hex');
  if (sig !== '89504e470d0a1a0a') return null;
  const colorType = b[25]; // 2 = RGB (알파 없음), 6 = RGBA
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType };
}

if (!fs.existsSync(INFO)) fail(`Xcode 프로젝트가 없습니다 (${APP}). 먼저 'npx cap add ios' 를 실행하세요.`);
if (!fs.existsSync(ICON_SRC)) fail(`아이콘 원본이 없습니다: ${ICON_SRC}`);
if (!fs.existsSync(SPLASH_SRC)) fail(`스플래시 원본이 없습니다: ${SPLASH_SRC}`);

const icon = pngSize(ICON_SRC);
if (!icon || icon.w !== 1024 || icon.h !== 1024) fail(`아이콘은 1024×1024 PNG 여야 합니다: ${JSON.stringify(icon)}`);
if (icon.colorType !== 2) fail(`아이콘에 알파 채널이 있습니다(colorType=${icon.colorType}). RGB(알파 없음)로 저장하세요.`);

let changed = [];

/* ---------- 1) Info.plist ---------- */
let xml = fs.readFileSync(INFO, 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ins = (x, block) => { const i = x.lastIndexOf('</dict>'); return x.slice(0, i) + block + x.slice(i); };

function setString(x, key, val) {
  const tag = `<key>${key}</key>`;
  if (!x.includes(tag)) return ins(x, `\t${tag}\n\t<string>${esc(val)}</string>\n`);
  const re = new RegExp(`(${tag}\\s*)<string>[\\s\\S]*?</string>`);
  if (!re.test(x)) return x;
  return x.replace(re, `$1<string>${esc(val)}</string>`);
}
function setBool(x, key, val) {
  const tag = `<key>${key}</key>`;
  const b = val ? '<true/>' : '<false/>';
  if (!x.includes(tag)) return ins(x, `\t${tag}\n\t${b}\n`);
  const re = new RegExp(`(${tag}\\s*)(<true/>|<false/>)`);
  return x.replace(re, `$1${b}`);
}
function removeKey(x, key) {
  const re = new RegExp(`\\s*<key>${key}</key>\\s*(<string>[\\s\\S]*?</string>|<array>[\\s\\S]*?</array>|<true/>|<false/>)`);
  return x.replace(re, '');
}

let next = xml;
next = setString(next, 'CFBundleDevelopmentRegion', 'ko');
next = setString(next, 'CFBundleDisplayName', DISPLAY_NAME);
if (!next.includes('<key>CFBundleLocalizations</key>')) {
  const re = /(<key>CFBundleDevelopmentRegion<\/key>\s*<string>[^<]*<\/string>\n)/;
  const block = '\t<key>CFBundleLocalizations</key>\n\t<array>\n\t\t<string>ko</string>\n\t</array>\n';
  if (re.test(next)) next = next.replace(re, `$1${block}`);
  else next = ins(next, block);
}
next = removeKey(next, 'NSPhotoLibraryUsageDescription');
next = removeKey(next, 'NSCameraUsageDescription');
next = setString(next, 'NSPhotoLibraryAddUsageDescription', '편지 카드를 사진 앨범에 저장할 때 사용합니다.');
next = setBool(next, 'ITSAppUsesNonExemptEncryption', false);
next = setString(next, 'UIUserInterfaceStyle', 'Dark');
const ORNT = /(<key>UISupportedInterfaceOrientations<\/key>\s*<array>)([\s\S]*?)(<\/array>)/;
if (ORNT.test(next)) {
  next = next.replace(ORNT, '$1\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t$3');
}
next = removeKey(next, 'UISupportedInterfaceOrientations~ipad');
if (next !== xml) { fs.writeFileSync(INFO, next, 'utf8'); changed.push('Info.plist'); }

/* ---------- 2) App icon ---------- */
if (!fs.existsSync(path.dirname(ICON_DST))) fail(`AppIcon.appiconset 이 없습니다: ${path.dirname(ICON_DST)}`);
const prevIcon = fs.existsSync(ICON_DST) ? fs.readFileSync(ICON_DST) : null;
const newIcon = fs.readFileSync(ICON_SRC);
if (!prevIcon || !prevIcon.equals(newIcon)) { fs.writeFileSync(ICON_DST, newIcon); changed.push('AppIcon (1024)'); }

/* ---------- 3) Splash ---------- */
if (fs.existsSync(SPLASH_DIR)) {
  const splash = fs.readFileSync(SPLASH_SRC);
  for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    const dst = path.join(SPLASH_DIR, name);
    const prev = fs.existsSync(dst) ? fs.readFileSync(dst) : null;
    if (!prev || !prev.equals(splash)) { fs.writeFileSync(dst, splash); changed.push(name); }
  }
} else {
  console.warn('[patch-ios] Splash.imageset 이 없어 스플래시는 건너뜁니다(프로젝트 구조 확인 필요).');
}

/* ---------- 4) entitlements 흔적 제거 ---------- */
if (fs.existsSync(ENTITLEMENTS)) { fs.rmSync(ENTITLEMENTS); changed.push('App.entitlements 제거'); }

/* ---------- 5) project.pbxproj ---------- */
let pbx = fs.readFileSync(PBX, 'utf8');
let nextPbx = pbx
  .replace(/TARGETED_DEVICE_FAMILY = "?1,2"?;/g, 'TARGETED_DEVICE_FAMILY = 1;')
  .replace(/MARKETING_VERSION = [^;]+;/g, 'MARKETING_VERSION = 1.0.0;')
  .replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${BUNDLE_ID};`)
  .replace(/\t\t\t\tCODE_SIGN_ENTITLEMENTS = [^;]+;\n/g, '')
  .replace(/\t*SystemCapabilities = \{\s*com\.apple\.SignInWithApple = \{ enabled = 1; \};\s*\};\n/g, '')
  .replace(/developmentRegion = [^;]+;/, 'developmentRegion = ko;');
if (nextPbx !== pbx) { fs.writeFileSync(PBX, nextPbx, 'utf8'); changed.push('project.pbxproj'); }

console.log(changed.length ? `[patch-ios] 적용: ${changed.join(', ')}` : '[patch-ios] 이미 모두 적용되어 있습니다');
