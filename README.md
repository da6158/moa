# MOA

MOA는 React + Vite + Firebase 기반의 학생 중심 공동구매 MVP입니다.

## 실행
1. `npm install`
2. `.env.example`을 복사해 `.env.local`로 이름을 바꾸고 Firebase 웹 앱 설정값을 입력합니다.
3. Firebase Console에서 Authentication의 익명 로그인을 활성화합니다.
4. `npm run dev` 또는 `npm run build`를 실행합니다.

## 배포
GitHub 저장소에 프로젝트 파일을 업로드하고 Vercel에서 해당 저장소를 Import합니다. Build Command는 `npm run build`, Output Directory는 `dist`입니다. Vercel Environment Variables에 `.env.local`의 변수들을 각각 등록해야 합니다.

## 중요: 현재 구현 범위와 보안
- 앱은 Firebase 익명 인증과 Firestore를 사용합니다.
- 관리자 인증을 클라이언트의 고정 비밀번호로 처리하지 않도록 제거했습니다. 관리자 권한은 Firebase 보안 규칙 및 별도 서버 측 권한 부여 절차가 완성되기 전까지 운영용으로 활성화하지 마세요.
- Firestore 보안 규칙을 배포하기 전에는 실제 개인정보나 실제 이용자를 받지 마세요. 현재 기존 앱 데이터 경로는 `artifacts/moa-student-groupbuy/public/data/{collection}` 및 `artifacts/moa-student-groupbuy/users/{uid}/{collection}`입니다.
- 현재 참여 인원 증가는 클라이언트에서 수행하므로 동시 참여 시 경쟁 조건이 생길 수 있습니다. 실제 운영 전 Cloud Functions/트랜잭션 기반으로 참여 및 인원 갱신을 원자적으로 처리해야 합니다.
- 초기 예시 상품은 `isSample` 플래그로 실제 이용 데이터와 구분합니다.
- 결제, 송금, 배송 기능은 포함하지 않습니다.
