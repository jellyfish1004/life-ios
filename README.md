# LIFE — 삶 · iOS 앱 (Capacitor 9)

> 고대 그리스 신화 × 종이 콜라주 그림책 — **잠들기 전 5분, 마음을 건네는 인터랙티브 단편 그림책**
> `com.anna.life` · 버전 `1.0.0` · iPhone 전용 · 세로 · 밤하늘 남색 화면 고정

처음부터 **유료 앱(1회 결제 · 평생 소장)**입니다. 계정·로그인·결제(인앱결제)·서버·광고·분석도구가 **전부 없습니다**. 앱 안에서 인터넷 통신을 하지 않고, 모든 파일(그림 13장 + 음악 1곡)이 앱 번들 안에 들어 있습니다.

## 폴더 구조

```
life-ios/  (저장소 루트 = Capacitor 프로젝트)
├── package.json / package-lock.json   Capacitor 9.2.1 · Node 24+
├── capacitor.config.json              appId com.anna.life · webDir www · 배경 #0d151f
├── www/                               앱 안에 들어가는 실제 화면 (로컬 번들)
│   ├── index.html                     인터랙티브 단편 애니메이션 (13장면)
│   ├── cover.png · part1.png … dinner.png   종이 콜라주 그림 13장 (756×1344)
│   └── score.mp3                      배경 음악 1곡
├── scripts/
│   ├── patch-ios.mjs                  Info.plist · 아이콘 · 스플래시 · pbxproj 패치 (멱등)
│   └── make-assets.py                 아이콘(1024²)·스플래시(2732²) 생성 스크립트
├── assets/
│   ├── appicon-1024.png               App Store 아이콘 (1024×1024 RGB, 알파 없음)
│   └── splash-2732x2732.png           런치 스플래시
├── appstore/
│   ├── screenshots/                   App Store 6.7"/6.9" 스크린샷 5장 (1290×2796 RGB)
│   └── metadata-ko.md                 한국어 App Store 메타데이터 · 심사 메모
├── ios/App/                           Xcode 프로젝트 (Capacitor iOS 9.2.1 · SPM)
└── .github/workflows/ios-build.yml    macOS 러너에서 빌드 → App Store Connect 업로드 (수동 실행)
```

## 화면 (13장면)

| # | 장면 | 상호작용 |
|---|------|----------|
| 0 | 표지 — LIFE | `이야기 시작하기` |
| 1 | PART 1 · 문을 찾아 헤매는 사람 | 대리석 벽을 세 번 두드려 열쇠 구멍 찾기 (3/3) |
| 2 | PART 2 · 벽을 무너뜨리는 사람 | 벽을 네 번 두드려 금 가게 하기 (4/4) |
| 3 | PART 3 · 벽을 만드는 사람 | 벽돌 다섯 개(고통·경험·기술·노동·자산) 쌓기 (5/5) |
| 4 | 이아소 1 · 어린 이아소 | 수제화 가게로 들어가기 |
| 5 | 이아소 2 · 할머니의 신발 | 첫 신발 신겨 주기 |
| 6 | 이아소 3 · 기술을 물려받은 아이 | 어느 저녁, 가게 밖으로 |
| 7 | 만남 1 · 길가의 사람 | 가게로 데려가 신발 만들기 |
| 8 | 만남 2 · 받은 사랑을 다시 건네다 | 신발 건네받기 |
| 9 | 각자의 일 · 벽돌과 신발 | 하루를 마치고 만나기 |
| 10 | 소박한 저녁 | 함께 지은 집으로 가기 |
| 11 | PART 4 · 함께 들어가는 집 | 열쇠(🗝️)로 함께 문 열기 |
| 12 | 에필로그 · LIFE (삶) | 편지 쓰기 → `편지 카드 저장하기` (1080×1920 PNG) |

- 글자는 모두 화면 위 HTML 텍스트라 글자 깨짐 없이 선명합니다.
- `편지 카드 저장하기`: 앱에서 편지를 쓰면 1080×1920 편지 카드 PNG를 만들고, `사진앨범에 저장하기`(다운로드) 버튼과 “위 이미지를 꾹 눌러 사진앨범에 저장” 안내를 함께 보여 줍니다. 쓴 편지는 기기(`localStorage`)에 저장되어 다시 열어도 남아 있습니다.
- 오른쪽 위 `목차` 버튼으로 13장면 어디서든 바로 이동할 수 있고, `소리 켬/끔` 버튼으로 배경 음악(`score.mp3`)과 장면 효과음을 끌 수 있습니다.

## iOS 설정 (`scripts/patch-ios.mjs`)

- `Info.plist`: `CFBundleDisplayName = LIFE — 삶`, `CFBundleDevelopmentRegion = ko`, `CFBundleLocalizations = [ko]`, `UIUserInterfaceStyle = Dark`, `ITSAppUsesNonExemptEncryption = false`, 세로(Portrait) 전용. 사진·카메라 권한 문구는 앱이 해당 API를 쓰지 않으므로 없습니다.
- `project.pbxproj`: `PRODUCT_BUNDLE_IDENTIFIER = com.anna.life`, `MARKETING_VERSION = 1.0.0`, `TARGETED_DEVICE_FAMILY = 1` (iPhone 전용), Sign in with Apple 자격 증명 없음.
- 아이콘: `assets/appicon-1024.png` — `cover.png`의 밤하늘(달·별) 띠와 대리석 벽 아치(문)를 종이 콜라주처럼 겹친 1:1 아이콘 (글자 없음).
- 스플래시: `assets/splash-2732x2732.png` — 밤하늘 남색 + 가운데 둥근 아이콘.

## 빌드 · 업로드 (GitHub Actions)

`.github/workflows/ios-build.yml` — **Actions 탭에서 수동 실행(`workflow_dispatch`)만** 합니다. push로는 자동 실행되지 않습니다.

필요한 GitHub Secrets (Settings → Secrets and variables → Actions):

| 이름 | 값 |
|------|----|
| `ASC_KEY_ID` | App Store Connect API 키 Key ID (`9BXWSL8D4W`) |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_PRIVATE_KEY` | `AuthKey_9BXWSL8D4W.p8` PEM 원문 또는 base64 |
| `APPLE_TEAM_ID` | `D2969K3SPT` |

실행 순서: Node 24 설치 → `npm ci` → `node scripts/patch-ios.mjs` → `npx cap sync ios` → API 키 준비 → Archive (서명 없이) → `-exportArchive` 클라우드 자동 배포 서명 → App Store Connect 업로드.

빌드 번호는 비워 두면 GitHub 실행 번호를 씁니다(첫 실행 = 빌드 1).
