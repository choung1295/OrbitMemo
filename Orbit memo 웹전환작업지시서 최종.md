# Orbit Memo — Tauri 제거 및 Next.js 웹 전환 작업지시서

이 작업은 ORBIT_MODULE_RULES.txt를 최우선 기준으로 따르며, CLAUDE.md 규칙을 반드시 준수하여 수행한다.
반드시 Next.js App Router 기준으로만 작업한다.
App Router 외 pages 디렉토리, getServerSideProps, getStaticProps 사용 금지.
API는 app/api/route.ts 기준으로만 구성한다.
불필요한 client fetch 남발 금지.
외부 접근은 가능한 한 기존 구조를 유지하고 최소 수정으로 처리한다.

---

## 1. 작업 전 필수 준수사항

1. 관련 파일 전부 먼저 읽고 현재 구조를 완전히 파악한 뒤 수정 시작
2. 추측으로 코드 작성 금지
3. 기존 구조를 최대한 유지하고 최소 수정만 수행
4. 아래에 명시된 경우를 제외하고 임의 확장 금지
5. 허용된 범위 외 새 기능 추가 금지
6. 작업 완료 후 변경 파일 목록, 삭제 파일 목록, 확인 결과를 정리하여 보고

---

## 2. 서비스 기본 정책 (코드에 반영할 것)

| 항목 | 내용 |
|------|------|
| 프로젝트 폴더 | orbitmemo |
| 로그인 방식 | 이메일/비밀번호, 구글 소셜로그인 |
| 카카오 로그인 | 2차 작업 — 이번 작업에서 구현 금지 |
| 결제 시스템 | 2차 작업 — 이번 작업에서 구현 금지 |

### 티어 정책

| 티어 | 노트 수 | 저장 용량 |
|------|---------|-----------|
| 무료 | 50개 | 제한 없음 |
| 유료 | 1,000개 | 1GB |

- 노트: 사용자가 생성하는 노트 한 건이 1개로 카운트
- 무료 저장 용량은 텍스트 기반이므로 별도 제한 없음
- 유료 1GB는 이미지 첨부 등 고용량 파일 포함 기준
- "무제한"이라는 표현은 코드, UI, 주석 어디에도 사용 금지
- 유료 월 구독료: 1,900원 (결제 시스템은 2차 작업)
- 티어 제한 초과 시 새 노트 생성 차단 — 기존 데이터는 유지

---

## 3. 이번 작업 목표

1. Tauri 의존성을 완전히 제거한다
2. 기존 UI 컴포넌트와 스타일 자산은 최대한 재사용한다
3. 데이터 저장소를 Tauri invoke 기반 로컬 파일 접근에서 Supabase 기반으로 교체한다
4. 로그인은 이메일/비밀번호 + 구글 소셜로그인으로 구성한다
5. 최종 실행 환경은 Next.js 15 App Router 기반 웹앱으로 정리한다

---

## 4. 허용 범위

**삭제 허용**
- src-tauri/ 전체 삭제
- Tauri 관련 설정 및 의존성 제거

**수정 허용**
- package.json
- storage.ts
- Tauri 관련 import 또는 invoke 호출이 남아있는 기존 파일
- App 진입 구조를 담당하는 기존 파일
- Next.js App Router 진입 파일
- Supabase 클라이언트 연결 파일

**신규 파일 생성 허용 범위**
아래 파일은 필요할 경우에만 생성 가능하다. 위 범위를 벗어나는 신규 파일은 만들지 마라.

- app/layout.tsx
- app/page.tsx
- app/auth/login/page.tsx
- app/auth/signup/page.tsx
- app/api/notes/route.ts
- Supabase 클라이언트 초기화 파일이 기존에 없을 경우 그 최소 파일만 생성

---

## 5. 1단계 — Tauri 제거

1. 아래 폴더를 삭제한다
   - src-tauri/

2. package.json에서 아래 의존성을 제거한다
   - @tauri-apps/api
   - @tauri-apps/cli

3. 프로젝트 전체 검색으로 아래 키워드가 남아있는지 확인 후 전부 제거 또는 대체한다
   - @tauri-apps
   - invoke(
   - -webkit-app-region: drag
   - -webkit-app-region: no-drag

---

## 6. 2단계 — CSS 정리

1. 웹 환경에서 불필요한 Tauri 전용 CSS 제거
   - -webkit-app-region: drag
   - -webkit-app-region: no-drag

2. 제거 후 레이아웃이 깨지는 부분이 없는지 확인
3. 상단바 또는 드래그 전용 UI가 있었다면 웹 기준으로 자연스럽게 유지되도록 최소 수정만 적용

---

## 7. 3단계 — storage.ts 전면 교체

1. 현재 storage.ts가 Tauri invoke 기반이면 Supabase 기반으로 교체한다
2. 기존 함수 시그니처(이름, 파라미터, 반환 구조)를 반드시 유지하여 컴포넌트 수정 범위를 최소화한다
3. storage.ts 외 다른 파일에 invoke 호출이 남아 있으면 동일하게 제거한다
4. 기존 Supabase 클라이언트가 있으면 새로 만들지 말고 그것을 재사용한다

**기존 제거 대상 예시**
```typescript
import { invoke } from '@tauri-apps/api/tauri';
await invoke('read_note', { id });
await invoke('save_note', { id, content });
```

**교체 기준 예시**
```typescript
import { supabase } from './supabase/client';

// 메모 읽기
const { data, error } = await supabase
  .from('notes')
  .select('*')
  .eq('id', id)
  .single();

// 메모 저장
const { error } = await supabase
  .from('notes')
  .upsert({
    id,
    content,
    updated_at: new Date().toISOString()
  });
```

**주의사항**
- 함수 시그니처 유지
- 기존 타입 재사용
- 컴포넌트 쪽 수정은 정말 필요한 범위만
- user_id가 필요한 구조면 현재 인증 상태 기준으로 누락 없이 반영
- 에러 처리와 null 처리 반드시 포함

---

## 8. 4단계 — Supabase 스키마 확인

1. 아래 SQL 기준으로 notes, folders 테이블 존재 여부를 확인한다
2. 테이블이 없으면 앱 코드로 우회 생성하지 말고 SQL 기준으로 생성한다
3. RLS 활성화 여부와 정책 존재 여부를 확인한다
4. 이 단계는 DB 구조 확인 단계이며 앱 코드 내부에 생성 로직을 넣지 마라

**기준 SQL**
```sql
create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text,
  content text,
  folder_id uuid,
  storage_size bigint default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text,
  icon text,
  parent_id uuid,
  created_at timestamptz default now()
);

-- 티어 정보 테이블
create table user_plans (
  user_id uuid primary key references auth.users not null,
  plan text default 'free',        -- 'free' | 'pro'
  note_count integer default 0,
  storage_used bigint default 0,
  updated_at timestamptz default now()
);

alter table notes enable row level security;
alter table folders enable row level security;
alter table user_plans enable row level security;

create policy "notes: own data" on notes
  using (auth.uid() = user_id);

create policy "folders: own data" on folders
  using (auth.uid() = user_id);

create policy "user_plans: own data" on user_plans
  using (auth.uid() = user_id);
```

---

## 9. 5단계 — 티어 제한 로직 구현

노트 생성 시 아래 기준으로 제한을 적용한다.

| 티어 | 노트 수 제한 | 저장 용량 제한 |
|------|-------------|---------------|
| free | 50개 | 없음 |
| pro  | 1,000개 | 1GB |

**검증 원칙**
- 티어 제한 검증은 반드시 서버(API route)에서 수행한다
- 클라이언트(브라우저) 단독 검증 금지 — 브라우저 코드는 사용자가 개발자 도구로 우회할 수 있으므로 서버 DB를 직접 확인하여 차단한다
- 제한 초과 시 새 노트 생성 요청을 서버에서 거절한다
- 기존 데이터는 절대 삭제하지 않는다 — 유료에서 무료로 다운그레이드해도 기존 노트는 유지하고 새 노트 추가만 차단한다

**기타**
- "무제한" 표현은 코드, UI, 주석 어디에도 사용 금지
- 제한 초과 안내 문구는 사용자에게 명확하게 표시할 것
- 결제 연동은 2차 작업이므로 이번엔 plan 컬럼만 준비해두고 실제 결제 로직은 구현하지 않는다

---

## 10. 6단계 — 로그인 구현

1. 이메일/비밀번호 로그인 — Supabase Auth 기본 기능 사용
2. 구글 소셜로그인 — Supabase OAuth 사용
3. 카카오 로그인 — 이번 작업에서 구현 금지, 추후 2차 작업으로 처리
4. 로그인/회원가입 페이지는 app/auth/login/page.tsx, app/auth/signup/page.tsx 기준

---

## 11. 7단계 — Next.js App Router 구조 정리

1. 프로젝트가 이미 Next.js면 App Router 기준으로 진입 구조만 정리한다
2. 프로젝트가 Vite 기반이었다면 기존 UI 구조를 최대한 유지하면서 Next.js App Router 구조로 옮긴다
3. App.tsx 중심 구조였다면 app/layout.tsx 및 app/page.tsx로 분리한다

**목표 구조**
```
app/
  layout.tsx
  page.tsx
  auth/
    login/page.tsx
    signup/page.tsx
  api/
    notes/route.ts
```

**주의**
- pages 디렉토리 사용 금지
- getServerSideProps / getStaticProps 사용 금지
- API는 app/api/route.ts 기준
- 불필요한 전역 리팩토링 금지

---

## 12. 8단계 — 환경변수 확인

1. .env.local에 아래 값이 있는지 확인
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY

2. 값이 없으면 누락 사실만 명확히 보고
3. 값을 코드에 하드코딩하지 마라

---

## 13. 9단계 — 실행 및 검증

1. npm run dev 실행
2. 아래 항목을 실제로 확인
   - 에디터 정상 로드
   - 이메일 로그인 동작
   - 구글 소셜로그인 동작
   - 메모 저장 동작
   - 메모 불러오기 동작
   - 폴더 구조 표시
   - 무료 티어 노트 50개 제한 동작
   - Tauri 관련 오류 미발생
   - 콘솔 에러 확인

---

## 14. 재사용 원칙

**최대한 유지할 자산**
- NoteList, NoteDetail, FolderTree 등 기존 컴포넌트 전체
- CodeMirror 에디터 설정
- theme.ts
- CSS / 스타일
- types.ts

**전면 정리 대상**
- storage.ts — Supabase로 전면 교체
- src-tauri/ — 전체 삭제

---

## 15. 최종 보고 형식

작업 완료 후 아래 형식으로 보고한다.

1. 읽은 주요 파일 목록
2. 실제 수정한 파일 목록
3. 삭제한 파일/폴더 목록
4. 남아 있던 Tauri 관련 코드 제거 내역
5. storage.ts 교체 결과 요약
6. Supabase 연동 확인 결과
7. 로그인 동작 확인 결과
8. 티어 제한 로직 적용 결과
9. npm run dev 실행 확인 결과
10. 아직 남아 있는 이슈가 있으면 정확히 명시