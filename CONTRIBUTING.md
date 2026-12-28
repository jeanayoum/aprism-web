# 함께 작업하는 방법

두 사람이 `main` 에 바로 올린다(12/01 확인). 크게 손대거나 검토를 받고 싶은 일은 `edit/할일` 브랜치와 PR(Pull Request)로 나눠도 된다.

## 작업 순서

### 1. 시작 전에 최신으로 받기

```
git pull --rebase
```

### 2. 수정하고 커밋하기

CSS, JS 를 고쳤다면 **커밋 전에 꼭** 아래를 실행한다.

```
python tools/stamp-assets.py
```

HTML 이 불러오는 CSS, JS 주소 뒤의 `?v=` 값을 새로 매기는 스크립트다.
빠뜨리면 다른 사람 브라우저에는 캐시된 예전 CSS, JS 가 그대로 남아 화면이 어긋나 보인다.

```
git add -u
git commit -m "무엇을 왜 바꿨는지 한 줄"
```

### 3. 올리기 전에 겹침 확인

```
git fetch --all --prune
git pull --rebase
```

- 마지막으로 받은 뒤 들어온 상대 커밋이 내가 고친 파일과 겹치는지 본다(`git log --since=...`)
- `main` 에 아직 안 들어간 `edit/*` 브랜치(`git log origin/main..origin/edit/...`)와 열린 PR 이 같은 파일을 건드리는지 본다
- 겹치면 올리지 말고 상대에게 먼저 알린다. `?v=` 값만 겹치면 받은 뒤 `tools/stamp-assets.py` 를 다시 돌린다

### 4. 올리고 배포 확인

```
git push
```

**덮어쓰기(`git push --force`)는 하지 않는다.** 올린 뒤 GitHub Pages 배포(Actions)가 끝나 화면에 반영됐는지 확인한다.

## 지켜 주세요

- 최신판만 고친다. 예전 판(멈춘 판)과 `archive/` 폴더(얼린 예전 버전)는 고치지 않는다
- 판 번호: 클라이언트가 새로 보는 전달 건은 앞 숫자(v7 → v8), 클라이언트 피드백 적용은 소수점 숫자(v7.2 → v7.3), 팀 안의 작은 수정은 지금 판 안에서 고친다(12/28)
- 뽑아낸 결과물(`main-v8`, `assets/twin-v8/`, `*-en`, `handoff/` 등)은 손으로 고치지 않는다(README "손으로 고치지 않는 파일")
- 화면 규칙은 `CLAUDE.md`, 지키는지는 `tools/ds-check/` 로 검사한다

## 예전 버전 보관 (archive)

목록(index)의 v1~v5 화면은 `archive/<버전>/` 에 그때 모습 그대로 얼려 두었습니다(2026-11-24). 공용 JS, CSS 를 고쳐도 예전 버전 화면은 바뀌지 않습니다.

- 구조: `archive/v5/screens/main-v5.html` + 그 화면이 쓰는 파일만 `archive/v5/assets/...` (지금 `screens/`, `assets/` 와 같은 모양)
- 옛 주소(`screens/main-v5.html`)는 안내 파일이 `archive/` 로 넘겨 줍니다(주소 뒤 `?`, `#` 그대로). 예전에 공유한 링크도 계속 열립니다
- 목록 모양은 그대로이고, 예전 버전 링크만 `archive/` 주소를 가리킵니다
- 그대로 둔 것: 스플래시, 로그인, 비밀번호 변경 강제(v1, v2 모두), 모든 화면의 v6, v7

새 버전이 나와 한 버전을 얼릴 때:

1. `node tools/archive-version.mjs v6 main-v6 safety-v6 report-v6 ...` (그 버전 화면 이름을 모두 적음)
2. index.html 의 그 버전 링크를 `./archive/v6/screens/...` 로 바꿈
3. 얼린 화면을 열어 빠진 파일(404)이 없는지 확인. 코드가 이름을 이어 붙여 만드는 파일은 도구가 놓칠 수 있음
4. 커밋하고 `git tag v6` 으로 그 시점에 이름표를 붙임
