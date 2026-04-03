# CLAUDE.md — Orbit Memo

> 작업 전 반드시 이 문서 전체를 읽고 시작한다.
> 추측으로 코드 쓰지 마라. 파일 먼저 읽어라.
> 편하게 짜려 하지 마라. 구조를 먼저 파악하고 가장 부드럽고 이쁜 코드를 선택한다.

---

## 1. 프로젝트 정의

**제품명**: Orbit Memo
**핵심**: 웹 기반 노트 앱. 빠르고 단순하게. AI 연동으로 차별화.
**스택**: Next.js 15 App Router · Supabase · TypeScript · Vercel (icn1)
**프로젝트 폴더**: orbitmemo

---

## 2. 기술 스택

| 항목 | 선택 |
|------|------|
| 프레임워크 | Next.js 15 App Router |
| 데이터베이스 | Supabase (PostgreSQL) |
| 인증 | Supabase Auth |
| 에디터 | CodeMirror 6 |
| 폰트 | Pretendard |
| 배포 | Vercel (icn1 리전) |
| 빌드 도구 | Next.js 내장 |

---

## 3. 서비스 정책

### 로그인
- 이메일/비밀번호
- 구글 소셜로그인
- 카카오 로그인 — 2차 작업, 현재 구현 금지
- 결제 시스템 — 2차 작업, 현재 구현 금지

### 티어 정책

| 티어 | 노트 수 | 저장 용량 |
|------|---------|-----------|
| 무료 | 50개 | 
| 유료 | 1,000개 | 1GB |

- **노트**: 사용자가 생성하는 노트 한 건이 1개로 카운트
- **무료 저장 용량**: 텍스트 기반이므로 별도 제한 없으나 100메가를 넘지 않음
- **유료 1GB**: 이미지 첨부 등 고용량 파일 포함 기준
- **유료 월 구독료**: 1,900원
- **"무제한" 표현 절대 금지**: 코드, UI, 주석 어디에도 사용 금지
- **티어 제한 검증은 반드시 서버(API route)에서 수행** — 클라이언트 단독 검증 금지
- 제한 초과 시 새 노트 생성 차단 — 기존 데이터는 절대 삭제하지 않는다

---

## 4. 코딩 원칙

- 파일 200줄 초과 시 즉시 분리 검토
- 같은 로직 2곳 이상 중복 시 공통 함수로 분리
- 컴포넌트에 useState/useEffect 5개 이상이면 분리 신호
- 컴포넌트가 props 4개 이상 받으면 분리 신호
- 모듈 간 직접 호출 금지 — 반드시 API route 경유
- `any` 타입 금지
- 전역 상태 관리 라이브러리 금지 (props만 사용)
- 불필요한 dynamic import, 중복 import, 무거운 의존성 금지
- 0.1초의 딜레이도 용납하지 않는다

---

## 5. API 구조 원칙

- 반드시 Next.js App Router 기준 (app/api/route.ts)
- pages 디렉토리 사용 금지
- getServerSideProps / getStaticProps 사용 금지
- API 응답 형식 통일: `{ success, data, error, meta }`
- 티어 제한 검증은 API route 내부에서만 수행

---

## 6. Supabase 원칙

- 컴포넌트에서 Supabase 직접 호출 금지 — API route 경유
- RLS 모든 테이블에 활성화 필수
- storage_size, storage_used 컬럼 타입은 bigint

### 핵심 테이블

```
notes        — 노트 본문 (user_id, title, content, folder_id, storage_size bigint)
folders      — 폴더 구조 (user_id, name, icon, parent_id)
user_plans   — 티어 정보 (user_id, plan, note_count, storage_used bigint)
```

---

## 7. UI 원칙

- 입력창은 앱 실행 직후 바로 포커스
- 장식 최소화, 속도 최우선
- Pretendard 줄간격 1.5~1.7
- 타이핑이 클릭보다 항상 먼저
- 배경색은 민트, 세이지, 올리브, 카키 계열 — 봄 햇살이 새잎을 통과하는 느낌

---

## 8. 저장 원칙

- 입력 즉시 자동 저장
- 타이핑 지연 발생하는 저장 방식 금지

---

## 9. 폴더 구조

```
app/
  layout.tsx
  page.tsx
  auth/
    login/page.tsx
    signup/page.tsx
  api/
    notes/route.ts
components/
  NoteList.tsx
  NoteDetail.tsx
  FolderTree.tsx
  ThemeToggle.tsx
lib/
  storage.ts
  types.ts
  theme.ts
  supabase/
    client.ts
    server.ts
  ai/index.ts     ← AI 연동 전까지 수정 금지
```

---

## 10. 절대 금지

- `any` 타입 금지
- 컴포넌트 내 Supabase 직접 호출 금지 (API route 경유)
- 전역 상태 관리 라이브러리 금지
- pages 디렉토리 사용 금지
- "무제한" 표현 금지
- 클라이언트 단독 티어 검증 금지
- 배포는 선생님 확인 없이 금지
- 새 파일 생성 전 반드시 기존 파일 확인
- src/lib/ai/ — AI 연동 단계 전 수정 금지

---

*최종 결정권은 항상 선생님에게 있다.*