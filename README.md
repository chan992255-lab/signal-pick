# 시그널픽 (SignalPick)

실시간 주가 차트와 최신 뉴스 흐름을 분석해 **상승 확률 · 하락 확률**을 보여주는 주가 예측 웹앱입니다.

## 기능

- 한국·미국 주식 실시간 시세와 인터랙티브 캔들/라인 차트 (이동평균 5·20·60일, 거래량, 툴팁)
- 종목명·티커 검색 (한글 별칭 지원)
- 최신 뉴스 수집과 호재·악재 키워드 감성 분석
- 기술적 지표(이동평균 배열, RSI, 모멘텀, 거래량, 변동성) + 뉴스 감성을 결합한 1주/1개월 상승·하락 확률과 근거 카드
- 내 예측 저장과 자동 채점(적중률) — `localStorage` (`signalpick:v1`)
- 모바일 우선 다크 UI (390×844) · 데스크톱 반응형

## 구성

- `src/` — React + TypeScript + Vite + Tailwind 프론트엔드
- `api/stock.js` — 시세·차트 데이터 (네이버 금융 공개 API → Yahoo Finance → 샘플 폴백)
- `api/news.js` — Google News RSS 수집·감성 분석
- `api/search.js` — 종목 검색 (내장 카탈로그 + Yahoo 검색)
- `scripts/serve.mjs` — 빌드 결과 + 서버리스 함수를 함께 띄우는 로컬 프리뷰

## 실행

```bash
npm install
npm run build
npm run preview   # http://localhost:4173
```

## 고지

본 분석은 과거 시세와 뉴스 데이터를 바탕으로 한 참고용 확률이며, 투자 판단의 책임은 본인에게 있습니다.
