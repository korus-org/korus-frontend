# korus-frontend

KORUS RAG 웹 서비스의 프론트엔드 저장소입니다.

## 기술 스택

- **코어**: React 19 + Vite 8 + TypeScript 7 (Node 24 LTS)
- **스타일링**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **라우팅**: React Router v8
- **서버 상태 / API**: TanStack Query v5 + Axios (`src/lib/api.ts`)
- **품질 / 테스트**: `oxlint`, Prettier, Vitest + React Testing Library
- **배포**: Vercel (`vercel.json` SPA 리라이트 구성)

## 시작하기 (macOS 기준)

### 1. Node 24 활성화

`nvm`이 설치되어 있다면 저장소 루트의 `.nvmrc`를 사용해 Node 24를 맞추세요.

```bash
nvm install 24
nvm use
node -v # v24.x 확인
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 로컬 환경변수 설정

`.env.example`을 복사해 `.env.local`을 생성합니다. (`.env.local`은 Git에 커밋되지 않습니다.)

```bash
cp .env.example .env.local
```

> **주의**: `VITE_`로 시작하는 환경변수는 브라우저 빌드 번들에 그대로 포함되므로 API 시크릿 키나 비밀번호 같은 비밀값은 절대 넣지 마세요.

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173`으로 접속합니다.

## 백엔드 API 연동

[korus-backend](https://github.com/korus-org/korus-backend)의 API는 `src/lib/api.ts`의 `apiClient`로 호출합니다. 지금 부를 수 있는 API와 요청·응답 형식은 백엔드 서버를 켜고 <http://localhost:8000/docs>에서 확인하세요.

- **화면 주소**: 백엔드는 `http://localhost:5173`에서 연 화면만 허용합니다(CORS). `5174` 포트나 `127.0.0.1`로 열면 콘솔에 `blocked by CORS policy`가 나옵니다. 다른 주소가 필요하면 백엔드의 `CORS_ALLOW_ORIGINS`에 추가해야 합니다.
- **JSON 키**: 요청과 응답 모두 `snake_case`를 씁니다(예: `needs_confirmation`).
- **사진·파일 업로드**: `FormData`로 보내고 `Content-Type`은 직접 정하지 않습니다. axios가 데이터에 맞는 값을 넣습니다. `application/json`으로 정하면 파일이 전송되지 않아 422 오류가 납니다.
- **로그인**: 아직 만들지 않았습니다. 쿠키 방식으로 만들면 `axios.create`에 `withCredentials: true`를 넣어야 쿠키가 전송됩니다.
- **오류**: 오류 내용은 응답의 `detail`에 있습니다. 보통 문장이지만, 요청 형식이 틀린 422에서는 배열입니다. 응답 헤더 `X-Request-ID`의 값을 백엔드 담당자에게 알려 주면 서버 로그에서 바로 찾을 수 있습니다.

## 주요 스크립트

| 명령어                 | 설명                                            |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | 로컬 개발 서버 실행                             |
| `npm run build`        | TypeScript 타입 체크(`tsc -b`) 및 프로덕션 빌드 |
| `npm run preview`      | 프로덕션 빌드 결과물 로컬 미리보기              |
| `npm run lint`         | `oxlint` 정적 분석 실행                         |
| `npm run format`       | Prettier로 코드 포맷 자동 정리                  |
| `npm run format:check` | Prettier 코드 포맷 검사                         |
| `npm test`             | Vitest 단위/컴포넌트 테스트 1회 실행            |
| `npm run test:watch`   | Vitest 워치 모드 실행                           |

## 디렉터리 구조

```text
public/
└── fonts/             # Montserrat, Inter, Noto Sans KR 웹폰트
src/
├── assets/            # 배경 웨이브 이미지 (라이트/다크)
├── components/
│   ├── AppShell.tsx   # 공통 상단 헤더·좌측 고정 메뉴·하단 상태바
│   ├── Icons.tsx      # KORUS 로고 및 스트로크 아이콘
│   └── WaveCanvas.tsx # 로그인 화면 WebGL/Canvas 배경 모션
├── context/
│   ├── demoAppContext.ts  # 시연 앱 컨텍스트 및 훅
│   └── DemoAppProvider.tsx # 시연 상태(인증·테마·세션·대화·토스트) 관리
├── data/
│   ├── demoCalendar.ts    # 주기 업무 캘린더 예시 데이터
│   └── demoRegulations.ts # 규정 질의응답 예시 데이터 및 모의 응답 엔진
├── lib/
│   ├── api.ts         # Axios 인스턴스(VITE_API_BASE_URL) 및 QueryClient 설정
│   └── api.test.ts    # 요청 데이터 형식 테스트
├── pages/
│   ├── LoginPage.tsx  # 로그인 화면
│   ├── HomePage.tsx   # 주기 업무 캘린더 및 플로팅 규정 AI 챗봇
│   └── ChatPage.tsx   # 규정 질의응답 및 근거 원문 뷰어
├── styles/
│   └── korus.css      # 라이트/다크 테마 및 화면 전용 스타일
├── test/
│   └── setup.ts       # Vitest + jest-dom 테스트 초기화
├── App.tsx            # QueryClientProvider 및 라우터 엔트리
├── App.test.tsx       # 기본 렌더링 및 네비게이션 테스트
├── index.css          # Tailwind CSS 및 스타일 엔트리
├── main.tsx           # React DOM 마운트
└── vite-env.d.ts      # Vite 환경변수 타입 선언
```

경로 별칭 `@/`는 `src/` 디렉터리를 가리킵니다(예: `import { apiClient } from '@/lib/api'`).

## 시연 페이지

현재 화면은 React 컴포넌트로 구현된 시연 버전입니다. 백엔드를 호출하지 않으며 기관, 계정, 규정 문구와 날짜는 모두 예시입니다. `vercel.json`의 `X-Robots-Tag: noindex`로 검색 결과에 나오지 않게 합니다. 서비스를 공개할 때 `noindex` 설정을 지웁니다.

## 협업 규칙

이슈, 브랜치, 커밋, PR 컨벤션은 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고해 주세요.

## Vercel 배포 알림

Vercel GitHub 연동의 `repository_dispatch` 이벤트를 받아 `korus-frontend` 프로젝트의 `production` 환경, `main` 브랜치 배포만 Discord에 알립니다. 성공은 `vercel.deployment.success` 하나만 사용하고 실패는 `vercel.deployment.error`와 `vercel.deployment.failed`를 받습니다. 이 이벤트들은 서로 다른 상태이므로 같은 배포에 실패 알림이 둘 다 도착할 가능성은 있으며, 재전달이나 Actions 재실행도 중복을 일으킬 수 있습니다.

저장소의 Actions secret `DEPLOY_DISCORD_WEBHOOK_URL`에 Discord 웹훅을 등록해야 합니다. GitHub는 기본 브랜치의 워크플로만 `repository_dispatch`로 실행하므로 작업 PR을 `develop`에 반영한 후 릴리스 PR로 `main`에 반영해야 동작합니다. 릴리스 자체의 이벤트는 워크플로가 기본 브랜치에 반영되는 시점과 이벤트 발생 시점에 따라 수신되지 않을 수 있으며, 이전 이벤트는 소급하지 않습니다. 다음 실제 main 배포 후 Actions 실행과 Discord 수신을 확인하세요. Vercel Git 연동이 이벤트를 보내지 않거나 Git 정보가 없는 배포는 이 알림 대상이 아닙니다.

수동 promotion, 롤백, Git 브랜치 정보가 없는 배포는 알림이 보장되지 않습니다. GitHub Actions 실행 기록이 없으면 Vercel 연동의 dispatch 전달과 payload의 프로젝트·환경·브랜치를 확인하세요. 배포 상태와 Discord 수신은 서로 독립적이며 알림 실패는 Actions 실행에서 오류로 표시됩니다.
