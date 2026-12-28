# APRISM Web

Figma 와이어프레임을 기준으로 작업한 APRISM 화면의 웹 퍼블리싱 결과물입니다.
GitHub Pages로 배포해 여러 사람이 브라우저에서 바로 확인할 수 있게 합니다.

## 제품 개요

- **APRISM** — 공장 내부 환경점검 로봇을 관제하는 Responsive Desktop Dashboard
- 기본 테마는 **Dark Mode**, Light Mode도 동일한 기능과 정보 위계로 제공
- 핵심 기능: 대화형 AI, 지도/로봇/감지 결과, 미션 및 way-point 관리

## 바로 가기

배포 주소: https://jeanayoum.github.io/aprism-web/ (화면 목록 인덱스, 여기서 시작)

지금 최신 한 벌(12/28)은 **관제 v8 + 안전진단 v6.2 + 보고서 v7 + 로그인 v2** 다. 판 번호는 화면마다 따로 쓴다.

| 화면 | 주소 |
|---|---|
| 로그인 | [login-v2](https://jeanayoum.github.io/aprism-web/screens/login-v2.html) |
| 관제(껍데기) | [control-v8](https://jeanayoum.github.io/aprism-web/screens/control-v8.html) |
| 통합 순회 현황 | [building-v8](https://jeanayoum.github.io/aprism-web/screens/building-v8.html) |
| 미션 설정 | [mission-setup-v8](https://jeanayoum.github.io/aprism-web/screens/mission-setup-v8.html) |
| 사전 점검 | [mission-precheck-v8](https://jeanayoum.github.io/aprism-web/screens/mission-precheck-v8.html) |
| 미션 관제 | [main-v8](https://jeanayoum.github.io/aprism-web/screens/main-v8.html) |
| 알림 센터 | [alert-center-v8](https://jeanayoum.github.io/aprism-web/screens/alert-center-v8.html) |
| 안전진단 | [safety-v6-2](https://jeanayoum.github.io/aprism-web/screens/safety-v6-2.html) |
| 보고서 | [report-v7](https://jeanayoum.github.io/aprism-web/screens/report-v7.html) |

개발 인계판(최신 한 벌만, 주석 뺌): https://jeanayoum.github.io/aprism-web/handoff/

## 폴더 구조

```text
aprism-web/
├── index.html            화면 목록 인덱스
├── policy.html           화면 정책
├── figma-sync.html       디자인 시스템 기록
├── advisory-*.html       자문 기록(파일 이름 = 날짜), sian1-to-v22.html 도 자문 기록(10/16)
├── kista-site.html       KISTA 발표용 작업현장 3D
├── spot-display.html     로봇(SPOT) 등 디스플레이 화면 A안
├── screens/              화면과 실험실 (아래 "screens 파일 이름")
├── assets/
│   ├── css/  js/         화면 스타일과 동작
│   ├── icons/  img/      아이콘, 그림. icons/display/ = 로봇 디스플레이 기호(spot-display.html 에서 꺼냄)
│   ├── model/  twin/  robot-dog/   3D 모델(지도, 디지털 트윈 설비, 로봇개)
│   ├── prism-orb/        Delta 오브
│   ├── audio/  display/  KISTA 영상용 음성, 디스플레이 프레임
│   └── source/           Figma 에서 내보낸 원본(아직 안 쓰는 파일)
├── tools/                빌드, 검사 스크립트 (아래 "자주 쓰는 도구")
├── handoff/              개발 인계판 (tools/build-handoff.mjs 로 생성)
├── archive/v1 ~ v5/      예전 판 보관
└── _backup/              예전 단일 파일 백업
```

## screens 파일 이름

이름은 `화면-판.html` 이다.

- `-v8`: 관제 최신판(여섯 장, 12/28~). 미션 관제 지도는 디지털 트윈
- `-v7`, `-v7-1`, `-v7-2`: 멈춘 판. 보고서만 `report-v7` 이 최신. `-v7-1` 은 조치 흐름 A/B 제안판(12/15)
- `safety-v6-2`: 안전진단 최신판(12/21). `safety-v6-1` 은 조치 흐름 A/B 제안판, `safety-v7` 과 `safety-v8-*`(`-a`, `-b`, 비교판 `-study`)는 12/08 rejected 시안
- `-v6`: 멈춘 판. `-v6-en` 은 영문판(v6 한글판에서 생성)
- 판 표시가 없거나 `-v2` ~ `-v5`, `sian-*`: 대부분 archive/ 로 넘겨 주는 이동 페이지(제목 "이동"). 로그인, 스플래시, 비밀번호 변경은 그대로 쓰는 화면
- `*-notes.html`: 퍼블리싱 노트
- `lab-*`, `deid-lab`: 실험실. 본판에 넣기 전에 시험하는 곳
  - 감지 표현: `lab-detect-graphs-v8`, `deid-lab`(비식별화)

**손으로 고치지 않는 파일**: 아래는 다른 파일에서 뽑아낸 결과물이다. 원본을 고친 뒤 스크립트를 다시 돌린다.

| 결과물 | 원본 | 스크립트 |
|---|---|---|
| `main-v8`, `assets/twin-v8/` | 저장소 밖 로컬 폴더 `prompt-test-twin` | 그 폴더의 `tools/publish.mjs` |
| `assets/js/safety-v8-study.js`(v8 GUI 스터디의 카드 그림) | `lab-detect-graphs-v8.html` | `tools/build-safety-v8-study.py` |
| `*-en` (영문판) | 한글판 `splash`, `login`, `*-v6` | `tools/build-en.mjs` |
| `handoff/` | 최신 한 벌(관제 v8, 안전진단 v6.2, 보고서 v7, 로그인 v2) | `tools/build-handoff.mjs` → `tools/export-handoff-data.mjs` |

## 자주 쓰는 도구

- `tools/stamp-assets.py`: CSS, JS 를 고친 뒤 커밋 전에 실행 (아래 "에셋 캐시")
- `tools/ds-check/`: 디자인 시스템 규칙(여백, 라운딩, 칩, 버튼) 검사
- `tools/export-display-icons.py`: spot-display.html 의 기호를 고친 뒤 assets/icons/display/ 다시 꺼내기
- `tools/capture-spot-display.mjs`: spot-display.html 을 고친 뒤 KISTA 디스플레이 프레임 다시 찍기
- `tools/export-mini-routes.mjs`: 관제 경로를 바꾼 뒤 미니맵 경로 다시 뽑기

## 로컬에서 확인하기

정적 파일이라 `index.html`을 브라우저로 열어도 되고, 로컬 서버를 띄워도 됩니다.

```bash
# Python 3
python -m http.server 8000
# http://localhost:8000 접속
```

## 배포

`main` 브랜치에 push하면 GitHub Pages에 반영됩니다.
배포 주소는 저장소 설정(Settings → Pages)에서 확인할 수 있습니다.

## 외부 자산과 라이선스

남의 것을 쓰는 곳과 그 조건은 [THIRD-PARTY.md](./THIRD-PARTY.md) 에 정리해 두었습니다.
**제품을 판매하기 전에 그 문서의 점검표를 확인하세요** — 확인이 필요한 항목이 둘 남아 있습니다.

## 레이아웃 그리드

**12컬럼 · 거터 16** 입니다. GNB 레일(76)과 Site Context Panel(240)은 그리드 밖 고정
크로뮴이고, 그 오른쪽 콘텐츠 영역에 깔립니다 — 1920 에서 폭 1600, 컬럼 118.67 입니다.
화면 분할은 **지도 9컬럼 + 미션 패널 3컬럼** 입니다.

컬럼 폭은 고정하지 않습니다. 거터만 고정하고 남는 폭을 12로 나눕니다.

```css
--grid-columns: 12;
--grid-gutter: 16px;   /* --space-16 */
--grid-baseline: 4px;  /* --space-4 */
```

### 1920 에서의 컬럼 치수

디자인할 때 참고용입니다. 콘텐츠 폭 1600 · 거터 16 · 컬럼 118.67 기준입니다.
`시작 x` 는 1920 프레임 왼쪽 끝에서 잰 값입니다(GNB 76 + Site 240 = 316 부터 그리드가 시작).

| 컬럼 수 | 가로 너비 | 콘텐츠 기준 시작 | 1920 프레임 x |
|---:|---:|---:|---:|
| 1 | 118.67 | 0.00 | 316.00 |
| 2 | 253.33 | 134.67 | 450.67 |
| 3 | 388.00 | 269.33 | 585.33 |
| 4 | 522.67 | 404.00 | 720.00 |
| 5 | 657.33 | 538.67 | 854.67 |
| 6 | 792.00 | 673.33 | 989.33 |
| 7 | 926.67 | 808.00 | 1124.00 |
| 8 | 1061.33 | 942.67 | 1258.67 |
| 9 | 1196.00 | 1077.33 | 1393.33 |
| 10 | 1330.67 | 1212.00 | 1528.00 |
| 11 | 1465.33 | 1346.67 | 1662.67 |
| 12 | 1600.00 | 1481.33 | 1797.33 |

지금 쓰는 값 — 지도 **9컬럼(1196)** · 미션 패널 **3컬럼(388)** · AI 패널 **5컬럼(657.33)**
(3번 컬럼에서 5칸 — 지도 9칸의 한가운데입니다).

컨테이너에 `.grid`, 자식에 `.col-1` ~ `.col-12` 를 씁니다.
**1600 아래에서는 그리드가 화면 분할을 정하지 않습니다** — 미션 패널이 308 에 서고
지도가 남는 폭을 갖습니다.

눈으로 보려면 주소에 `?grid=1` 을 붙이거나 화면에서 `g` 를 누릅니다.
Figma 쪽 같은 값은 `Grid / Content 12` · `Grid / Base 4` 스타일입니다.

## 작업 규칙

- 색상은 `assets/css/tokens.css`의 semantic 토큰을 사용하고 raw hex를 컴포넌트에 직접 넣지 않습니다.
- 화면을 나누는 폭은 그리드에서 가져옵니다 — `.col-*` 로 쓰고 px 를 직접 적지 않습니다.
- Figma 에서 내보낸 파일은 **`assets/source/` 에 그냥 둡니다.** 쓸 때 제자리로 옮깁니다
  (아이콘 → `assets/icons/`, 그림 → `assets/img/`, 자리표시자 → `assets/figma/`,
  Claude Design 핸드오프 번들 → `assets/<이름>/`).
  거기 남아 있는 파일은 아직 안 쓰는 파일입니다. 자세한 건 [assets/source/README.md](./assets/source/README.md).
- Dark/Light는 별도 페이지를 만들지 않고 `data-theme` 속성으로 전환합니다.
- 감지 판정은 정상, 주의, 위험 세 가지입니다. "안전"은 정상과 같은 뜻이며 판정 이름은 "정상"으로 씁니다.

## 에셋 캐시

CSS 나 JS 를 고친 뒤에는 커밋 전에 한 번 실행한다.

```
python tools/stamp-assets.py
```

HTML 의 `<link>` `<script>` 에 파일 내용 해시를 `?v=` 로 붙인다.
HTML 만 새로 배포되고 브라우저가 예전 CSS 를 쓰면 레이아웃이 무너지는데, 그걸 막는다.
해시는 내용에서 나오므로 파일을 안 고치면 캐시가 그대로 유지된다.
