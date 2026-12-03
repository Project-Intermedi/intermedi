<div align="center">

<img src="docs/images/cover.png" alt="인터메디 표지" width="100%">

# 인터메디 (InterMedi)

**AI 기반 병원 진료 처방전 해석기**

처방전 한 장에 담긴 정보를 환자의 언어로 해석하고,
여러 병원의 처방을 한 곳에 모아 위험한 조합을 알리고 부작용을 예방하는 서비스

`프로젝트종합설계 II` · `서울여자대학교 소프트웨어융합학과` · `2026`

</div>

<br>

## 📌 배경

여러 병원에서 받은 약을 함께 먹으면, 병원마다 자기가 처방한 약만 확인하기 때문에 **처방과 처방 사이의 위험**을 아무도 보지 못합니다.
인터메디는 처방전이나 약봉투를 촬영해 약을 등록하고, 지금 먹고 있는 약 전체를 공개 의약품 데이터와 교차 대조해 위험한 조합을 알려줍니다.

> 판단이 필요한 단계는 모두 식약처·심평원 공개 데이터를 **대조**합니다. 추론으로 만든 답이 아니어서 같은 입력에는 항상 같은 결과가 나옵니다.

<br>

## ✨ 주요 기능

| 기능 | 설명 |
|---|---|
| **사진으로 처방 등록** | 처방전은 인쇄된 제품코드로 조회하고, 약봉투는 약품명 유사도로 찾습니다. OCR이 글자를 잘못 읽어도 2글자 차이까지 후보로 보고 용량으로 한 번 더 확인합니다. 사용자가 확인·수정한 뒤 등록합니다. |
| **병원별 통합 관리** | 병원·처방일 기준으로 묶고, 처방일과 투약일수로 복용 중·복용 완료를 자동으로 나눕니다. |
| **안전성 검사 (DUR 7종)** | 복용 중인 약 전체를 교차 대조해 병용금기, 효능군중복, 임부금기, 특정연령대금기, 고령자주의, 용량주의, 분할주의를 검출합니다. |
| **쉬운 말 설명** | 허가사항 원문을 `약효 분류 + 사용 질환` 형식의 환자용 문장으로 새로 만듭니다. 주의사항은 환자가 읽을 6종만 골라 보여줍니다. |
| **낱알 검색** | 약 이름을 모를 때 모양·색·각인으로 식약처 낱알식별 데이터 25,502건과 대조합니다. |

<img src="docs/images/feature-register.png" alt="사진으로 처방 등록" width="100%">

<img src="docs/images/feature-safety.png" alt="합쳐야 보이는 위험 검출" width="100%">

<br>

## 📊 검증 결과

| 항목 | 결과 | 비고 |
|---|---|---|
| 약품명 정답 도달률 | **99.1%** | 약봉투 30장 기준, 자동 확정 81.9% |
| 처방전 제품코드 조회 | **10 / 10** | 3단 복원 전략 |
| 오검출 | **0건** | 위험 없는 조합에서 경고 없음 |
| 세 병원 시나리오 검출 | **6종** | 처방을 따로 보면 0건 |
| 쉬운 말 생성률 | **97.4%** | 41,584 / 42,714건, 200건 직접 검수 |
| DUR 중복 구조 압축 | **2,286배** | 790,684건 → 성분 쌍 346개 |

<img src="docs/images/result.png" alt="검증 결과" width="100%">

<br>

## 🏗 시스템 구조

앱은 보여주기만 하고, 판정은 서버가 하고, 데이터는 서버 안에 둡니다.
외부 API를 매번 호출하지 않고 사전 수집한 공개 데이터를 서버에 둬서, 네트워크 상태와 관계없이 같은 결과를 냅니다.

<img src="docs/images/architecture.png" alt="시스템 구조" width="100%">

### 기술 스택

| 영역 | 기술 |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 (웹앱) |
| Backend | Python, FastAPI, SQLite |
| OCR · 식별 | PaddleOCR, OpenCV, rapidfuzz, pandas |
| 데이터 | 심평원 약가마스터, 식약처 의약품 허가정보 · 낱알식별 · DUR 품목정보 |

### API

| Method | Endpoint | 설명 |
|---|---|---|
| `POST` | `/analyze` | 사진 → 약품명 + 제품코드 (`multipart/form-data`: `file`, `source`) |
| `POST` | `/records` | 처방 등록 |
| `GET` | `/records` | 처방 목록 (`status`로 복용 중·완료 구분) |
| `GET` | `/records/{id}` | 처방 상세 |
| `DELETE` | `/records/{id}` | 처방 삭제 |
| `GET` | `/safety` | 복용 중인 약 전체 안전성 검사 결과 |
| `GET` | `/medicines` · `/medicines/{code}` | 약품명·제품코드로 약 정보 조회 |
| `GET` | `/pills/search` · `/pills/count` · `/pills/options` | 낱알 검색 |

<br>

## 👥 팀 — 식후 30분

| 이름 | 역할 |
|---|---|
| 김소연 | 프론트엔드 · AI |
| 배서연 | 백엔드 · AI |

<br>

## 🚀 실행 방법

### 1. 데이터 준비

공공데이터 CSV는 용량이 커서 저장소에 없습니다. 팀 드라이브에서 받아 `server/data/`에 넣습니다.

### 2. 서버

```bash
cd server
python -m venv .venv
source .venv/Scripts/activate      # Windows Git Bash (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt    # PaddleOCR 설치에 10~20분 소요
uvicorn app.main:app --port 8000
```

### 3. 프론트엔드

Node.js 22, pnpm 10을 사용합니다 (`app/.mise.toml`).

```bash
cd app
pnpm install --frozen-lockfile
pnpm dev                           # http://127.0.0.1:8444
```

`pnpm build`로 만든 `app/dist`가 있으면 FastAPI 서버가 같은 주소에서 프론트엔드도 함께 제공합니다.

<br>

<details>
<summary><b>협업 규칙 (브랜치 · 커밋 컨벤션)</b></summary>

### 브랜치

- `main` — 항상 동작하는 상태
- `feature/#이슈번호-작업명` — 기능 개발용, 머지 후 삭제

### 커밋 컨벤션

| 타입 | 설명 |
|---|---|
| `feat` | 새 기능 |
| `fix` | 버그 수정 |
| `docs` | 문서 |
| `style` | 코드 포맷 |
| `refactor` | 리팩토링 |
| `test` | 테스트 |
| `chore` | 설정, 의존성 |

예시: `feat: 처방전 OCR 파싱 로직 추가`

### 주의사항

- `.env` 파일과 API 키는 커밋하지 않습니다.
- 실제 처방전 이미지는 저장소에 올리지 않습니다.

</details>
