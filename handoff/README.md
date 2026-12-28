# APRISM 개발 인계판

**2026-12-28 기준 사본.** 로봇 관제 플랫폼 APRISM의 화면 시안(HTML, CSS, JS) 가운데 최신 한 벌과, 그 화면이 실제로 쓰는 파일만 담았다.

- 최신 한 벌: **관제 v8 + 안전진단 v6.2 + 보고서 v7 + 로그인 v2**. 12/18 클라이언트 회신(조치 흐름 A: 관제사가 직접 연락하고 결과와 완료까지 확인, 폐쇄망) 반영본
- **화면 규칙, 동작, 데이터의 기준은 Figma 화면 정의서**(UI_99 파일 `00.룰` 페이지): <https://www.figma.com/design/E9YJZXGR2mf9nzcXL7PMRe/UI_99?node-id=2422-3668>
  - 먼저 볼 장: 공통-02 상태 정의, 공통-03 데이터와 갱신, 공통-04 권한과 기록, 공통-05 오류와 로딩, 공통-06 동시성과 보존, 공통-07 표기와 화면 크기와 키보드, 공통-08 확인 필요 모음
  - 아직 정하지 않은 것은 정의서에 `(TBD)`, 공통-08에 한 표로 모여 있음
  - 정의서보다 이 사본이 새로운 곳: 조치 흐름(아래 "조치 흐름"), 관제 v8 디지털 트윈 지도
- 이 폴더는 시안. 그대로 제품 코드로 쓰지 않고 **모습과 동작을 확인하는 기준**으로 씀
- 디자인은 계속 바뀜. 최신판은 저장소 `screens/`에 있고, 이 폴더는 다시 뽑을 때만 바뀜(아래 "다시 뽑기")

## 여는 법

- 웹: <https://jeanayoum.github.io/aprism-web/handoff/>
- 로컬: 이 폴더에서 `python -m http.server 8000` → <http://localhost:8000/>
- 화면 크기 기준 1920 × 1080(공통-07)
- 인터넷 연결 필요. 글꼴(SUIT)과 3D 지도의 three.js를 CDN에서 받음

## 화면과 정의서 장

| 화면 | 정의서 장 |
|---|---|
| `screens/splash-v2.html` | CM-01 스플래시 |
| `screens/login-v2.html` | CM-02 로그인, CM-03 인증 실패, CM-07 첫 화면, CM-13 교대 |
| `screens/password-expired-v2.html` | CM-05 비밀번호 변경 강제 |
| `screens/control-v8.html` | 관제 껍데기(GNB 관제). 안에서 전체 미션과 미션 화면을 바꿔 보여 줌 |
| `screens/building-v8.html` | 공통-01 전체 미션, 관제화면-03 통합 순회 현황 |
| `screens/mission-setup-v8.html` | 관제화면-01 미션 설정, CM-06 자동 로그아웃 |
| `screens/mission-precheck-v8.html` | 관제화면-02 사전 점검 |
| `screens/main-v8.html` | 관제화면-04 미션 관제(디지털 트윈 지도), 지도-01, 로봇현황-01, 로봇현황-02, Delta-01 |
| `screens/alert-center-v8.html` | 알림센터-01 (탭 셋: 조치 필요 알림, 진행 중, 조치 완료된 알림) |
| `screens/safety-v6-2.html` | 안전진단. 감지 상세에서 조치 요청, 연락, 조치 완료 확인까지 |
| `screens/report-v7.html` | 보고서-01 (관제의 보고서 모달도 이 화면을 `?embed=modal`로 엶) |

- 지난 사본(11/24)의 Delta 챗봇형(`main-v7-chat`)은 최신 한 벌에 없어 뺌. Delta는 위젯형 하나

## 시연

- 화면 아래 시뮬레이션 판으로 로봇 상태(이동 중, 지점 측정 중, 위험 감지, 일시정지, 긴급정지, 자동복귀, 통신 끊김, 미션 완료), 알림, 통신, 로봇 질문, 가벼운 모드를 바꿔 볼 수 있음. [요청 기록 지우기]는 조치 요청 기록을 처음 상태로 돌림. 시연용이라 개발에는 필요 없음
- `main-v8.html?mission=정기 순회 점검&floor=B4` 처럼 미션과 층을 골라 관제 화면을 엶
- 조치 요청 기록은 처음 열 때 시안 요청 두 건(현장 조치 중 1건, 조치 완료 1건)으로 시작

## 조치 흐름 (12/18 클라이언트 회신으로 확정)

관제사가 요청하고, 현장에 직접 연락하고, 결과와 완료까지 확인함. 폐쇄망이라 문자 등 외부 연동 없음. 현장이 APRISM으로 직접 회신하는 방법 없음.

1. **조치 요청**: 관제사가 DELTA 제안 조치를 고르고 [조치 요청]. 고른 조치가 연락 목록이 됨(받는 곳과 수단은 조치 제안 표: 무전, 내선, 업무 메신저)
2. **연락 중**: 관제사가 직접 연락하고 줄마다 [전달함] 또는 [못 함]. 못 함 뒤 이유 칩(고르지 않아도 됨). 내선은 화면이 걸지 않으므로 번호를 크게 보이고, 전달함 뒤 받은 사람을 고름. 연락할 줄이 다 끝나고 전달함이 하나 이상이면 저절로 다음 단계
3. **현장 조치 중**: 현장이 조치 뒤 관제사에게 전화 등으로 결과를 알려 줌(관제사가 먼저 물을 수도 있음)
4. **조치 완료**: 관제사가 결과 칩(수리함, 부품 교체함, 이상 없음 중 하나, 필수) + 결과 메모(선택) + [조치 완료 확인]. 재측정으로 저절로 닫히지 않음. 닫은 뒤 다음 재측정에서 다시 기준을 넘으면 알림이 다시 뜸

- 이 흐름은 관제 알림 팝오버, 지도 지점 팝오버, 알림 센터 진행 중 탭, 안전진단 감지 상세가 같은 부품(`assets/js/req-contact-v7.js`)으로 씀
- 알림 목록은 안 끝난 것 / 끝난 것으로 나눔: 조치 필요 알림 → "진행 중" 줄(연락 중, 현장 조치 중, 회색) → "조치 완료된 알림"(접힘). 건수, 필터, Delta, 화면 테두리 빛은 처리 안 된 알림만 셈
- 단계 표시: 연락 중 = 1/3 찬 원, 현장 조치 중 = 2/3 찬 원, 조치 완료 = 체크(모두 회색). 지도 번호 원은 테두리로 같은 단계를 보임

## 코드 읽는 법

- **파일 이름에 v3, v5, v6이 붙어 있어도 최신 화면이 쓰는 파일.** 예: `map-v6.js`, `mission-tabs-v6.js`, `control-shell-v6.js`, `v3.css` ~ `v7.css`. 판마다 고치며 쌓아 온 시안이라 공용 JS, CSS 안에 지난 판 갈래가 남아 있음
- **보면 되는 갈래**: 관제 v8 화면의 `body`에는 `ver-7 ver-7-1 ver-7-2 ver-8`이 함께 붙어 있음. 공통 규칙은 `body.ver-7`, 최신 조치 흐름과 목록 규칙은 `body.ver-7-2`(JS 표식 `V72*`, `FIN72` 등), v8에서만 바뀐 규칙은 `body.ver-8`. 안전진단은 `ver-6-1 ver-6-2`
- 화면 사이 주소는 공용 JS가 예전 이름으로 만들고 `v7.js`(관제), `v6-1.js`(안전진단)가 최신 한 벌 이름으로 바꿈. 보고서와 안전진단에서 관제로 돌아가는 주소는 마지막에 본 묶음을 따르고, 기억이 없으면 v8
- **주석은 뺐음.** 원래 파일의 주석은 작업 기록이라 저장소 `screens/`, `assets/`에 그대로 있음. JS는 terser로 주석만 빼고 줄을 다시 맞춤(압축, 이름 바꾸기 없음)

### 가져다 쓸 것

- `assets/css/tokens.css`: 색, 글자, 간격 토큰. Figma 변수와 같은 값
- `assets/css/components-v7.css`: 버튼, 칩, 탭, 배지, 목록 줄, 모달 같은 공통 부품 규격. 맨 위 "디자인 값"(`--ds-*`) 블록이 값의 한 곳. Figma 디자인 시스템 파일(UI_00_Design System) `02.1 v7 Components & Patterns` 페이지와 같은 이름
- `assets/css/icons-outline.css`, `assets/img/`: 아이콘과 그림
- 문구: 화면의 글은 정의서와 맞춘 최종 문구(명사형, DELTA 조치 제안만 해요체, 공통-07)

### 참고만 할 것

- **시연 데이터**: `assets/js/demo-base-v7.js`(사람, 로봇, 미션, 설비 이름), `assets/js/alert-data-v7.js`(알림 12건, 조치 제안 표, 조치 요청 기록), `building.js`, `monitor.js` 안의 로봇과 미션 값. 같은 값을 정의서 꼴로 꺼낸 것이 아래 `data/`. 실제 값은 서버에서 받음
- **시뮬레이션**: `route-sim.js`(로봇이 경로를 도는 흉내), 시뮬레이션 판(`sian.js` 등)
- **저장**: 조치 요청 기록, 로그인, 화면 설정은 브라우저 저장소(localStorage, sessionStorage)에 흉내만 냄. 실제 저장, 동시성, 보존 규칙은 공통-03, 공통-06이 기준
- **로그인**: `auth.js`는 시연용. 계정 확인, 잠금, 만료는 서버 몫(CM-02, CM-03, CM-05)
- **3D 지도**
  - 관제 v8 미션 관제(`main-v8.html`): 디지털 트윈 지도 `assets/twin-v8/`(지도 모델 `room/room-map.glb`, 바닥 그림 `room/map-*.webp`, 조명 `room/room-env.hdr`, 로봇 3D `robot/robot-opus-hi.glb`, 느린 PC용 `robot-opus-lod0.glb`, 로봇 몸 화면 움직임 `robot/display/`) + `map-v6-twin.js`, `map-fx-twin.js`, `robot-opus-map.js` + three.js(CDN). 원본은 디자인 쪽 별도 작업 폴더에서 뽑은 결과물
  - 그 밖의 관제 화면(미션 설정, 사전 점검): `map-v6.js` + `map-model.js`(지도 모델 glb를 base64로 담음)
  - 모델과 렌더링 방식은 개발 환경에 맞게 다시 정함. 지도 규칙은 지도-01, 로봇현황-02가 기준
- **가벼운 모드**: 느린 PC에서 저절로 켜짐(`ds-v7.js`). `?lite=1` / `?lite=0`으로 강제

## 견본 데이터 (`data/`)

화면을 채운 시연 값을 **정의서 공통-03(데이터와 갱신)의 필드 꼴**로 꺼낸 JSON. "서버는 이런 꼴로 보냄"을 보여 주는 견본이고, 화면은 이 파일을 읽지 않음(화면은 JS 안의 같은 값을 씀).

| 파일 | 내용 | 정의서 |
|---|---|---|
| `data/alerts.json` | 알림 12건 | 공통-03 알림, 공통-02 알림 단계 |
| `data/suggestions.json` | 조치 제안. 감지 종류별 기본(`missionId: "*"`) + 미션이 따로 정한 것 | 공통-03 조치 제안 |
| `data/action-requests.json` | 조치 요청 2건(현장 조치 중 1건, 조치 완료 1건). 연락 줄, 단계 이력, 결과, 기록 포함 | 공통-03 조치 요청, 공통-02 알림 처리 상태 |
| `data/robots.json` | 로봇 12대 | 공통-03 로봇, 공통-02 로봇 가용 상태 |
| `data/missions.json` | 미션 8개, `정기 순회 점검`에는 지점 20개 | 공통-03 미션 |

**정의서 낱말 ↔ JSON 이름**

| 정의서 | JSON |
|---|---|
| 단계 (위험, 주의) | `level`: `critical`, `warning` |
| 처리 상태 (조치 필요) | `status`: `action_needed` |
| 진행 단계 (연락 중, 현장 조치 중, 조치 완료) | `stage`: `contact`, `work`, `done` |
| 연락 줄 (조치, 받는 곳, 수단, 결과, 받은 사람, 못 한 이유) | `contacts[]`: `action`, `recipient`, `channel`(`radio`, `extension`, `messenger`), `status`(`todo`, `delivered`, `failed`), `receivedBy`, `failReason` |
| 조치 결과 (수리함, 부품 교체함, 이상 없음) + 결과 메모 | `result.type`: `repaired`, `replaced`, `no_issue`, `result.label`, `result.note`, `result.confirmedAt` |
| 조치 기록 | `history[]`: `at`, `text` |
| 로봇 가용 상태 (수행 중, 대기, 충전 중, 완료, 끊김) | `availability`: `running`, `idle`, `charging`, `done`, `lost` |
| 미션 상태 (수행 중, 대기, 완료) | `status`: `running`, `waiting`, `done` |
| 층, 지점 | `floor`, `waypoint.id`, `waypoint.no` |
| 설비, 감지 종류 | `equipment`, `detectType` |
| 측정 (항목, 값, 단위, 기준) | `measure.item`, `value`, `unit`, `limit` |
| 시각 | `occurredAt`, `requestedAt` 등 ISO 8601 (저장은 UTC, 화면은 현지 시각) |
| AI 추천, 받는 곳 | `aiRecommended`, `recipient.team`, `recipient.contact` |
| 머무는 시간 | `dwellSec` (초) |

- 영문 이름과 코드 값은 시안이 정한 임시 이름. 서버, 로봇 쪽 이름에 맞춰 바꿔도 됨(정의서 공통-02)
- 로봇 위치 좌표, 로봇 동작 상태(이동, 측정, 위험 감지 등), 신호 세기 기준처럼 시안에 실제 값이 없는 것은 넣지 않음. 공통-02, 공통-03, 공통-08 참고

## 다시 뽑기 (디자인 쪽)

저장소 맨 위에서:

```
npm i --no-save --no-package-lock terser   # 처음 한 번
node tools/build-handoff.mjs               # handoff/ 를 지우고 다시 만듦(README 는 남김)
node tools/export-handoff-data.mjs         # data/*.json 견본 다시 뽑기 (Chrome 필요)
python tools/stamp-assets.py               # ?v= 캐시 꼬리표 맞추기
```

- 인계할 화면 목록은 `tools/build-handoff.mjs`의 `SCREENS`. 판이 바뀌면 여기를 고침
- 화면이 글자를 이어 붙여 부르는 파일은 자동으로 못 찾음. 만든 뒤 화면을 열어 빠진 파일이 없는지 확인하고, 있으면 `tools/build-handoff.mjs`의 `EXTRA_RAW`에 넣음
- 다시 뽑으면 이 README의 기준 날짜와 최신 한 벌도 고침
