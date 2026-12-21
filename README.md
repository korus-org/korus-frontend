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
src/
├── lib/
│   └── api.ts         # Axios 인스턴스(VITE_API_BASE_URL) 및 QueryClient 설정
├── pages/
│   └── HomePage.tsx   # 기본 홈 라우트 컴포넌트
├── test/
│   └── setup.ts       # Vitest + jest-dom 테스트 초기화
├── App.tsx            # QueryClientProvider 및 라우터 엔트리
├── App.test.tsx       # 기본 렌더링 테스트
├── index.css          # Tailwind CSS 엔트리
├── main.tsx           # React DOM 마운트
└── vite-env.d.ts      # Vite 환경변수 타입 선언
```

경로 별칭 `@/`는 `src/` 디렉터리를 가리킵니다(예: `import { apiClient } from '@/lib/api'`).

## 협업 규칙

이슈, 브랜치, 커밋, PR 컨벤션은 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고해 주세요.
