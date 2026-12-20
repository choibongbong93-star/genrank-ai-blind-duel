# AI 6인의 선택 — 블라인드 1위 월드컵 & AI 편향 레이더

> **GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작**
> 같은 질문을 AI 6곳에 물었을 때, 1위는 누가 뽑았을까? — 40초면 끝나는 퀴즈이자, 6개 AI의 취향이 갈리는 지점을 한눈에 보여주는 **AI 편향 레이더**.

- 🟢 **배포 주소 (GitHub Pages)**: <https://choibongbong93-star.github.io/genrank-ai-blind-duel/>
- 📦 **저장소**: <https://github.com/choibongbong93-star/genrank-ai-blind-duel>
- 📊 **데이터 출처**: GenRank.com API v2 (한국어 지수, 2026-52주 · 2026-12-20 에디션 · 방법론 v7.2) — 화면 곳곳에 `출처: GenRank.com` 표기

---

## 이 앱은 누가, 언제, 왜 여나

**점심 메뉴를 고민하는 2030 직장인·대학생이 ChatGPT나 네이버 AI에게 "외식 프랜차이즈 어디가 좋아?"를 물어본 직후, "AI가 고른 1위가 정말 내가 아는 그 브랜드일까? AI마다 답이 다르지 않을까?" 궁금해질 때 스마트폰으로 바로 여는 40초짜리 게임**이에요. 지금은 같은 질문을 ChatGPT·네이버 AI·Claude·Gemini에 하나씩 직접 물어보고 답을 눈으로 비교해야 하는데, 이 앱은 GenRank.com이 6개 AI 서비스에 똑같은 질문을 던져 집계한 주간 순위를 **블라인드 1위 퀴즈**(4개 중 AI 6곳의 1위 맞히기, 5라운드·연속 정답·결과 카드 공유)로 바꿔, 누구나 설명 없이 40초 만에 "내 직관 vs AI 6곳의 선택"을 겨룰 수 있게 해요. 같은 데이터를 브랜드 마케터와 크리에이터는 **AI 서비스 비교**(히트맵·레이더·순위 추이)와 **AI 편향 리포트**(합의도·표심·이견·출처 쏠림)에서 "우리 브랜드가 어떤 AI에서 유독 자주/드물게 언급되는지, 어느 AI가 다른 브랜드를 1위로 미는지"를 확인하고 다시 찾아오게 됩니다.

### 첫 화면만 봐도 알 수 있게
| 데스크톱 홈 | 모바일 퀴즈 (정답 공개) | AI 서비스 비교 (히트맵 + 레이더) |
| --- | --- | --- |
| ![desktop home](screenshots/desktop_home.png) | ![mobile quiz](screenshots/mobile_quiz.png) | ![compare view](screenshots/compare_view.png) |
| 궁금증을 자극하는 한 문장 + 카테고리 카드 | 4지선다 → 즉시 정답·6곳 표심·미니 순위 공개 | 서비스별 언급 히트맵(왼쪽) + 브랜드 편향 레이더(오른쪽) |

추가 QC 스크린샷: `screenshots/report_full.png` (편향 리포트 전체), `screenshots/mobile_home.png`, `screenshots/mobile_result.png` (결과 카드), `screenshots/compare_full.png`.

---

## 세 가지 핵심 흐름

### 1) ⚡ 블라인드 1위 월드컵 (퀴즈)
- 홈에서 카테고리 카드를 고르거나 **5라운드 챌린지 시작**을 누르면 4개 선택지 중 **AI 6곳이 가장 많이 언급한 1위**를 고르는 라운드가 이어져요.
- 정답을 누르는 순간: 정답/오답 표시 → **6개 AI의 표심**(누가 같은 1위를 불렀고 누가 다른 브랜드를 밀었는지) → 상위 4개 브랜드의 점수·전주 대비 변동·합의도 → `출처: GenRank.com` + 측정 주가 바로 공개돼요.
- 5라운드가 끝나면 점수·연속 정답과 함께 **1080×1350 결과 카드 이미지**(캔버스로 로컬 생성)를 저장하거나 Web Share/클립보드로 공유할 수 있어요. 기록은 브라우저 `localStorage`에만 남아요(로그인·설치 없음).
- 카테고리 카드에는 1위 브랜드가 미리 보이지 않아 퀴즈가 스포일되지 않아요.

### 2) 📊 AI 서비스 비교
- **AI 서비스별 언급 히트맵** — 상위 8개 브랜드 × 6개 AI 서비스(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭). 칸의 숫자는 "그 AI의 답변 N개 중 브랜드를 언급한 답변 수".
- **브랜드 편향 레이더** — 브랜드를 누르면 6개 서비스의 언급률(%)을 육각 레이더로 보여주고, 점선(상위 5개 평균)과 비교해 "이 브랜드가 유독 어떤 AI에서 강한지" 한눈에 보여줘요.
- **최근 8주 순위 추이**(범프 차트, `/history`), **이번 주 순위 & 변동**(`previous_rank`), **AI가 인용한 출처**(출처 유형 도넛 + 자주 인용된 사이트, `/citations`).

### 3) 🎯 AI 편향 리포트
- **AI 합의도 0~100 게이지**와 등급(한마음 🤝 / 살짝 갈림 🤔 / 크게 갈림 ⚡), **AI 편향도 = 100 − 합의도**.
- 데이터에서 자동으로 계산한 **이번 주 핵심 요약**(표심 일치 수, 가장 갈린/고른 브랜드, 주간 상승·하락, 출처 쏠림, 이견을 낸 AI).
- **6개 AI의 1위 표심** 카드(일치/이견), **가장 갈린·가장 고른 브랜드**(서비스별 언급률 바), **서비스별 성향**(넓게/고르게/아껴 언급), **6×6 취향 궁합**(스피어만 상관), **이번 주 무브**(상승·하락·신규), **출처 쏠림**(도넛 + 상위 사이트), **읽는 법 & 한계**.

---

## GenRank.com 데이터를 어떻게 엮었나 (2개 이상의 차원)

| 차원 | 쓰는 API / 필드 | 화면에서 하는 일 |
| --- | --- | --- |
| **AI 서비스별 차이** | `GET /categories/{key}/matrix` → `surfaces[]`(model_id, weight) · `rows[].cells[]`(trials, mentions) | 히트맵, 브랜드 레이더, 합의도/편향도, 1위 표심, 서비스 성향, 취향 궁합 |
| **순위 변화** | `GET /categories/{key}/rankings` → `previous_rank`·`score` / `GET /categories/{key}/history` → `weeks[]`·`entities[].points[]` | 이번 주 순위 & ▲▼ 변동, 8주 범프 차트, 이번 주 무브 |
| **출처** | `GET /categories/{key}/citations` → `domains[]`·`types[]` | 출처 유형 도넛, 자주 인용된 사이트, 출처 쏠림 요약 |
| **측정 주·방법론·패널** | `GET /runs`·`GET /models` / 모든 응답의 `meta.week_start`·`methodology_version` | 헤더·카드·푸터의 `2026-52주 · 2026-12-20 에디션 · 방법론 v7.2`, `출처: GenRank.com` |
| (카테고리 탐색) | `GET /categories` · `GET /categories/{key}` | 카테고리 카드/칩, 질문·브랜드 수 |

### 계산식 (리포트 "읽는 법"에 동일하게 표기)
- **언급률** = `mentions ÷ trials` (그 AI 서비스의 답변 중 브랜드를 언급한 비율)
- **브랜드 합의도** = `1 − 변동계수(σ/μ)` (6개 서비스 언급률의 표준편차 ÷ 평균을 1에서 뺀 뒤 0~1로 자름) × 100
- **AI 합의도 지수** = 현재 상위 5개 브랜드 합의도의 평균 × 100 · **AI 편향도** = 100 − 합의도 지수
- **1위 표심 일치** = 상위 8개 브랜드 중 각 서비스가 가장 많이 언급한 브랜드가 전체 1위와 같은 서비스 수 `/ 6`
- **서비스 간 취향 궁합** = 상위 8개 브랜드의 언급 수 순위에 대한 두 서비스 간 스피어만 상관계수
- ⚠️ GenRank.com 점수는 **AI가 답변에서 브랜드를 얼마나 자주·앞에서 언급했는지**를 가중 합산한 값이며 품질·매출·인지도 순위가 아니에요. 같은 카테고리·같은 주 안에서만 비교할 수 있어요.

---

## 아키텍처 — API 키는 서버에만

```
┌──────────────────────────── 브라우저 (React + Vite, 정적 번들) ─────────────────────────────┐
│  퀴즈 · AI 서비스 비교 · 편향 리포트          차트는 전부 직접 만든 SVG (차트 라이브러리 없음) │
└───────────────┬──────────────────────────────────────────────────────┬───────────────────────┘
                │ GET /api/meta · /api/categories · /api/category/:key │ (서버가 없을 때만)
                ▼                                                      ▼
┌──────────────────────────── 서버 (Vercel Serverless / 로컬 Node) ───────────┐   ┌───────────────────────────┐
│  api/index.js → api/_lib/handler.js                                          │   │ public/data/fallback/*.json │
│   · service.js  라이브 우선 → 오류/키 없음이면 스냅샷 폴백 + 안내 문구         │◀──│ 주간 자동 갱신 스냅샷        │
│   · cache.js    TTL 메모리 캐시 + in-flight 중복 제거 + stale-on-error        │   │ (GitHub Pages에서 직접 서빙) │
│   · genrank.js  Authorization: Bearer $GENRANK_API_KEY (환경변수 전용)         │   └──────────────▲────────────┘
│   · normalize.js·analysis.js  API 응답 정규화 + 합의도/편향 계산               │                  │
└───────────────────────────────┬──────────────────────────────────────────────┘                  │
                                │ HTTPS (서버 → 서버, 키는 브라우저로 절대 나가지 않음)             │
                                ▼                                                                 │
                   ┌─────────────────────────────┐        ┌─────────────────────────────────────┐  │
                   │  GenRank.com API v2         │        │ GitHub Actions (매주 월 09:15 KST)   │  │
                   │  /categories /rankings      │        │ scripts/refresh-snapshot.mjs         │  │
                   │  /matrix /history           │        │  GENRANK_API_KEY(secret)로 API 호출   │──┘
                   │  /citations /models /runs   │        │  → data/fallback 커밋 → Pages 재배포  │
                   └─────────────────────────────┘        └─────────────────────────────────────┘
```

- **키 노출 0** — `GENRANK_API_KEY`는 서버 환경변수에서만 읽어요(`api/_lib/genrank.js`). 브라우저 번들·저장소 어디에도 키가 없고, `.env`는 `.gitignore` 대상이며 `.env.example`은 빈 값만 담고 있어요. 클라이언트는 GenRank.com을 직접 부르지 않아요(GenRank API는 CORS 헤더가 없어서 서버 프록시가 필수).
- **두 가지 배포 모두 동작**
  - **GitHub Pages(현재 공개 주소)**: `gh-pages` 브랜치에 빌드된 정적 사이트(`dist/`)를 서빙하며, 서버가 없으므로 주간 스냅샷(`public/data/fallback/`)을 사용해요. `meta.mode = "snapshot"`과 함께 화면 하단에 데이터 안내가 투명하게 표시돼요. 같은 형식의 스냅샷을 GitHub Actions로 **GenRank.com API v2에서 매주 자동 갱신**하려면 `docs/workflows/weekly-snapshot.yml` 템플릿을 `.github/workflows/`에 복사해 사용하세요.
  - **Vercel(서버리스)**: `vercel.json` + `api/index.js`로 `/api/*` 프록시가 켜져 실시간 API 응답(캐시 경유)을 그대로 보여줘요. `GENRANK_API_KEY`를 환경변수에 넣고 배포하면 끝.
- **로컬 실행**은 `server.mjs`가 같은 `api/_lib/handler.js`를 그대로 사용해요.
- 응답이 없거나 느리거나 429가 와도 화면이 깨지지 않아요: 빈 상태 문구, 로딩 스피너, 오류 배너 + "다시 시도", 오류 시 직전 캐시 → 없으면 스냅샷으로 폴백하고 안내 문구를 함께 표시.

### API 호출 & 캐싱 (한도 보호)
- 공모전 개발 트랙 키 한도: **분당 30건 · 하루 1,000건 · 한 달 10,000건** (기본 키는 분당 10건·하루 100건·한 달 1,000건).
- 한 카테고리 화면에 필요한 호출은 정확히 5개(`detail`, `rankings?limit=10`, `matrix?limit=10`, `history?weeks=8&top=5`, `citations?limit=10&urls=0`). 메타데이터는 `/runs?weeks=2`·`/models` 2개(30분·24시간 캐시).
- **3중 캐시**: ① `api/_lib/cache.js` TTL 메모리 캐시(기본 6시간, `GENRANK_CACHE_TTL_SECONDS`로 조절, `If-None-Match`/304 재검증, 실패 시 stale 폴백) ② 응답 헤더 `Cache-Control: public, s-maxage=…, stale-while-revalidate=86400`(Vercel CDN 캐시) ③ 주간 스냅샷(사이트가 주 1회만 바뀌므로 정적 호스팅에서 호출 자체가 0).
- 주간 갱신 비용: 11개 카테고리 × 5콜 + 메타 ≈ **주 57콜 / 월 약 228콜** → 한도의 2.3%.
- 라이브 API는 **매주 일요일 갱신**되므로 TTL 6시간 캐시로도 충분하고, `X-RateLimit-*`/`X-Quota-*` 헤더는 `GET /api/health`에서 확인만 하고 키·토큰은 절대 내보내지 않아요.

---

## 시작하기 (로컬)

```bash
git clone https://github.com/choibongbong93-star/genrank-ai-blind-duel.git
cd genrank-ai-blind-duel
npm install
npm run build      # tsc --noEmit && vite build
npm start          # http://localhost:8787  (dist + /api 프록시 + 스냅샷)
```

- API 키 없이도 바로 동작해요 → `public/data/fallback/`의 **2026-52주 실측 스냅샷(11개 카테고리)**을 서빙하고 상단에 "주간 스냅샷" 배지와 안내를 표시합니다.
- 실시간 API로 보고 싶으면:

```bash
cp .env.example .env
# .env 에 GENRANK_API_KEY=grk_… 입력 (https://www.genrank.com/api-key 에서 무료 발급)
GENRANK_API_KEY=grk_… npm start
```

- 개발 모드(핫 리로드): 터미널 1에서 `npm start`(8787, API), 터미널 2에서 `npm run dev`(5173 → `/api` 프록시).
- 스냅샷을 지금 API로 새로 받으려면: `GENRANK_API_KEY=grk_… npm run refresh:snapshot` (서버 측에서만 실행; 결과는 `public/data/fallback/`에 커밋).
- 스크린샷 QC(선택): `npm i -D playwright && npx playwright install chromium` 후 `npm run screenshots`.
- 배포(Vercel): Import Project → Environment Variables에 `GENRANK_API_KEY` 추가 → Deploy. `vercel.json`이 `/api/*` → `api/index.js`, 나머지는 `dist`로 라우팅합니다.

### 환경변수
| 이름 | 필요 | 설명 |
| --- | --- | --- |
| `GENRANK_API_KEY` | Vercel·스냅샷 갱신 시 | GenRank.com API v2 키(`grk_…`). **서버 전용**, 절대 커밋 금지 |
| `GENRANK_CACHE_TTL_SECONDS` | 선택 | 업스트림 응답 메모리 캐시 TTL(초), 기본 `21600`(6시간) |
| `PORT` | 선택 | 로컬 서버 포트, 기본 `8787` |

---

## 디렉터리 구조

```
api/
  index.js                 Vercel Serverless Function 진입점 (GET /api/*)
  _lib/
    handler.js             프레임워크 없는 라우터 (/api/health·meta·categories·category/:key)
    service.js             라이브/스냅샷 선택, 캐시 TTL, 폴백 안내
    genrank.js             GenRank.com API v2 클라이언트 (Bearer 키·ETag·429/503 처리)
    cache.js               TTL 캐시 + in-flight 중복 제거 + stale-on-error
    normalize.js           API 응답 → BlindBundle 정규화
    analysis.js            합의도·편향도·표심·취향 궁합·이동 브랜드·출처 쏠림·헤드라인 (순수 함수)
    constants.js           패널 6곳(가중치·색)·출처 유형·카테고리 카탈로그
    weeks.js               일요일 시작 주차 ↔ week_start(YYYY-MM-DD) 변환
    fallback.js            public/data/fallback 로더
server.mjs                 로컬 프로덕션 서버 (dist + 같은 /api 핸들러)
scripts/
  refresh-snapshot.mjs     주간 API 리프레시 (GitHub Actions에서 실행)
  screenshots.mjs          선택적 화면 QC 스크립트
public/data/fallback/      주간 스냅샷 (meta.json · categories.json · categories/*.json)
src/
  App.tsx                  탭 상태 · URL ?tab=&c= 공유 링크
  lib/                     api 클라이언트(라이브→스냅샷 폴백) · 타입 · 포맷 · 저장 · 결과 카드 캔버스
  components/              Header · QuizView · CompareView · ReportView · RadarChart · Heatmap ·
                           BumpChart · DonutChart · AgreementMatrix · Gauge · …
  styles.css               다크 테마 · Pretendard 가변 굵기(서브셋 woff2) · 반응형
docs/workflows/            GitHub Actions 워크플로 템플릿 (.github/workflows/로 복사해 사용)
  deploy-pages.yml         main 푸시 → 빌드 → GitHub Pages 배포
  weekly-snapshot.yml      매주 월 09:15 KST → API v2로 스냅샷 갱신 커밋 → 재배포
screenshots/               QC 스크린샷 (desktop_home · mobile_quiz · compare_view 등)
vercel.json                Vercel 라우팅 + functions includeFiles
```

## API v2 엔드포인트 (실제 호출)
| 용도 | 엔드포인트 (모두 `language=ko`) |
| --- | --- |
| 카테고리 목록 | `GET /api/v2/categories?limit=1000` |
| 카테고리 상세 | `GET /api/v2/categories/{key}` |
| 순위(+전주 대비) | `GET /api/v2/categories/{key}/rankings?limit=10` |
| AI 서비스별 언급 | `GET /api/v2/categories/{key}/matrix?limit=10` |
| 8주 순위 추이 | `GET /api/v2/categories/{key}/history?weeks=8&top=5` |
| 인용 출처 | `GET /api/v2/categories/{key}/citations?limit=10&urls=0` |
| 패널·가중치 | `GET /api/v2/models?scope=national` |
| 완료된 최신 호 | `GET /api/v2/runs?weeks=2` |

문서: <https://www.genrank.com/api/v2/docs.md>

## 스냅샷 폴백 데이터에 대해 (투명성)
- 공개 GitHub Pages 주소는 서버가 없어 API 키를 안전하게 둘 수 없어요. 그래서 **2026-52주(2026-12-20 에디션, v7.2)** 시점에 GenRank.com 공개 카테고리 페이지에서 확인한 **11개 대표 카테고리**(외식 프랜차이즈, 한국 영화, 트로트, 라이브 스트리밍 플랫폼, 관광 명소, 산 및 등산로, 스터디카페 및 독서실, 이커머스 플랫폼, 브랜드, 기업 및 회사, 발라드 & R&B)의 요약을 `public/data/fallback/`에 담았어요.
- 각 스냅샷은 라이브 프록시와 **완전히 같은 BlindBundle 형식**이며 `meta.mode: "snapshot"`·측정 주·방법론·`출처: GenRank.com`과 안내 문구를 함께 담고 있어요. 화면은 "주간 스냅샷" 배지와 하단 "데이터 안내"로 이 사실을 항상 표시합니다.
- 스냅샷은 인덱스 전체의 재배포가 아니라 소수 카테고리의 인용·요약이며, `GENRANK_API_KEY`를 설정하면 API 키가 전체 카테고리를 실시간으로 조회합니다. 주간 갱신은 `scripts/refresh-snapshot.mjs`가 공식 API로 수행합니다.

## AI 코딩 도구 사용 범위 (공모전 규정에 따른 공개)
- **코드 작성**: Anthropic의 **Claude**(AI 어시스턴트)의 도움을 받아 작성·수정했습니다. 아이디어·기획, 데이터 확인, 화면 검수, 제출 결정은 참가자(최봉준)가 진행했습니다.
- **코드 생성 방식**: AI가 초안을 작성하고 사람이 요구사항·데이터 정확성·접근성·빌드 결과를 검증하는 방식. 외부 코드/템플릿을 복사하지 않았고, 차트(레이더·히트맵·범프·도넛·게이지·상관행렬)는 모두 이 저장소에서 직접 작성한 SVG입니다.
- **오픈소스/라이브러리**: React(MIT), Vite·TypeScript(MIT, 개발 도구), Pretendard 폰트(SIL OFL 1.1, 서브셋 woff2로 내장). 차트·UI 라이브러리 없음.
- **데이터**: GenRank.com API v2 및 공개 페이지(2026-52주). 이미지·음악 등 별도 저작물 없음.
- **검증**: `npm run build` 통과(타입체크 0 오류), 로컬 헤드리스 Chromium으로 데스크톱 1440×900·모바일 390×844 화면 QC, 저장소 내 API 키/비밀값 없음 확인.

## 데이터 이용 조건 & 면책
- GenRank.com 데이터는 공모전 및 개인 제품·리포트 이용 조건에 따라 **`출처: GenRank.com`**을 표기하고 원본 수치를 변형·재가중하지 않고 그대로 사용합니다. (GenRank.com 약관 제3조 <https://www.genrank.com/terms#data-license>)
- 순위와 점수는 AI 서비스 6곳의 답변 언급 기반 추천 신호이며, 특정 브랜드의 품질·판매량·우수성을 의미하지 않습니다. 본 서비스는 GenRank.com의 공식 제휴·보증과 무관합니다.
- 질문 단위 수치는 방향성 참고용이며 카테고리 집계가 판단 기준이라는 GenRank.com 방법론 안내를 따릅니다.

## 공모전
- **GenRank.com 개발·영상 공모전 2027 — 개발 트랙**: API로 앱·서비스·게임 만들기
- 접수: 2026-12-21 00:00 ~ 2027-01-11 23:59 / 결과 발표: 2027-01-19
- 요강: <https://www.genrank.com/ko-kr/contest>

## 라이선스
코드: [MIT](LICENSE) · 데이터 및 폰트 고지는 [LICENSE](LICENSE) 하단 참고.
