# 펄스 (Pulse)

주가·뉴스 기반 상승/하락 확률 분석 웹앱.

- 실시간 차트(캔들/라인), 뉴스 감성 분석, 확률 카드
- 코스피·코스닥 전 종목 검색, 매수·매도 타이밍과 예상 흐름, 오늘의 펀드매니저 추천
- 내 예측 저장과 자동 채점(적중률) — `localStorage` (`pulse:v1`, 기존 `signalpick:v1` 기록은 자동 이전)

```bash
npm install
npm run dev     # 로컬 개발
npm run build   # tsc --noEmit && vite build
```
