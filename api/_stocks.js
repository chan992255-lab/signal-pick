import { KRX_LIST } from './_krx.js';

// 종목 카탈로그: 한글·영문 검색과 표시 이름에 사용한다.
export const STOCKS = [
  // ── 한국 ──
  { symbol: '005930.KS', name: '삼성전자', en: 'Samsung Electronics', market: 'KR', sector: '반도체' },
  { symbol: '000660.KS', name: 'SK하이닉스', en: 'SK Hynix', market: 'KR', sector: '반도체' },
  { symbol: '373220.KS', name: 'LG에너지솔루션', en: 'LG Energy Solution', market: 'KR', sector: '2차전지' },
  { symbol: '005380.KS', name: '현대차', en: 'Hyundai Motor', market: 'KR', sector: '자동차' },
  { symbol: '000270.KS', name: '기아', en: 'Kia', market: 'KR', sector: '자동차' },
  { symbol: '035420.KS', name: 'NAVER', en: 'Naver', market: 'KR', sector: '인터넷' },
  { symbol: '035720.KS', name: '카카오', en: 'Kakao', market: 'KR', sector: '인터넷' },
  { symbol: '068270.KS', name: '셀트리온', en: 'Celltrion', market: 'KR', sector: '바이오' },
  { symbol: '051910.KS', name: 'LG화학', en: 'LG Chem', market: 'KR', sector: '화학' },
  { symbol: '006400.KS', name: '삼성SDI', en: 'Samsung SDI', market: 'KR', sector: '2차전지' },
  { symbol: '207940.KS', name: '삼성바이오로직스', en: 'Samsung Biologics', market: 'KR', sector: '바이오' },
  { symbol: '012330.KS', name: '현대모비스', en: 'Hyundai Mobis', market: 'KR', sector: '자동차부품' },
  { symbol: '105560.KS', name: 'KB금융', en: 'KB Financial', market: 'KR', sector: '금융' },
  { symbol: '055550.KS', name: '신한지주', en: 'Shinhan Financial', market: 'KR', sector: '금융' },
  { symbol: '005490.KS', name: 'POSCO홀딩스', en: 'POSCO Holdings', market: 'KR', sector: '철강' },
  { symbol: '003670.KS', name: '포스코퓨처엠', en: 'POSCO Future M', market: 'KR', sector: '2차전지' },
  { symbol: '096770.KS', name: 'SK이노베이션', en: 'SK Innovation', market: 'KR', sector: '에너지' },
  { symbol: '015760.KS', name: '한국전력', en: 'KEPCO', market: 'KR', sector: '전력' },
  { symbol: '034730.KS', name: 'SK', en: 'SK Inc.', market: 'KR', sector: '지주' },
  { symbol: '018260.KS', name: '삼성에스디에스', en: 'Samsung SDS', market: 'KR', sector: 'IT서비스' },
  { symbol: '011200.KS', name: 'HMM', en: 'HMM', market: 'KR', sector: '해운' },
  { symbol: '259960.KS', name: '크래프톤', en: 'Krafton', market: 'KR', sector: '게임' },
  { symbol: '036570.KS', name: '엔씨소프트', en: 'NCSOFT', market: 'KR', sector: '게임' },
  { symbol: '352820.KS', name: '하이브', en: 'HYBE', market: 'KR', sector: '엔터' },
  { symbol: '041510.KQ', name: '에스엠', en: 'SM Entertainment', market: 'KR', sector: '엔터' },
  { symbol: '086520.KQ', name: '에코프로', en: 'EcoPro', market: 'KR', sector: '2차전지' },
  { symbol: '247540.KQ', name: '에코프로비엠', en: 'EcoPro BM', market: 'KR', sector: '2차전지' },
  { symbol: '196170.KQ', name: '알테오젠', en: 'Alteogen', market: 'KR', sector: '바이오' },
  { symbol: '145020.KQ', name: '휴젤', en: 'Hugel', market: 'KR', sector: '바이오' },
  { symbol: '028300.KQ', name: 'HLB', en: 'HLB', market: 'KR', sector: '바이오' },
  // ── 미국 ──
  { symbol: 'NVDA', name: '엔비디아', en: 'NVIDIA', market: 'US', sector: '반도체' },
  { symbol: 'AAPL', name: '애플', en: 'Apple', market: 'US', sector: '하드웨어' },
  { symbol: 'MSFT', name: '마이크로소프트', en: 'Microsoft', market: 'US', sector: '소프트웨어' },
  { symbol: 'GOOGL', name: '알파벳', en: 'Alphabet', market: 'US', sector: '인터넷' },
  { symbol: 'AMZN', name: '아마존', en: 'Amazon', market: 'US', sector: '커머스' },
  { symbol: 'META', name: '메타', en: 'Meta Platforms', market: 'US', sector: '인터넷' },
  { symbol: 'TSLA', name: '테슬라', en: 'Tesla', market: 'US', sector: '자동차' },
  { symbol: 'NKE', name: '나이키', en: 'Nike', market: 'US', sector: '소비재' },
  { symbol: 'AMD', name: 'AMD', en: 'Advanced Micro Devices', market: 'US', sector: '반도체' },
  { symbol: 'NFLX', name: '넷플릭스', en: 'Netflix', market: 'US', sector: '미디어' },
  { symbol: 'AVGO', name: '브로드컴', en: 'Broadcom', market: 'US', sector: '반도체' },
  { symbol: 'TSM', name: 'TSMC', en: 'Taiwan Semiconductor', market: 'US', sector: '반도체' },
  { symbol: 'PLTR', name: '팔란티어', en: 'Palantir', market: 'US', sector: '소프트웨어' },
  { symbol: 'COIN', name: '코인베이스', en: 'Coinbase', market: 'US', sector: '핀테크' },
  { symbol: 'MU', name: '마이크론', en: 'Micron Technology', market: 'US', sector: '반도체' },
  { symbol: 'INTC', name: '인텔', en: 'Intel', market: 'US', sector: '반도체' },
  { symbol: 'BABA', name: '알리바바', en: 'Alibaba', market: 'US', sector: '커머스' },
  { symbol: 'UBER', name: '우버', en: 'Uber', market: 'US', sector: '플랫폼' },
  { symbol: 'DIS', name: '디즈니', en: 'Walt Disney', market: 'US', sector: '미디어' },
];

export const POPULAR = [
  '005930.KS', '000660.KS', 'NVDA', 'TSLA', '005380.KS', '035420.KS',
  'AAPL', '373220.KS', '068270.KS', 'MSFT', 'META', '000270.KS',
  '015760.KS',
];

const ALIASES = {
  '005930.KS': ['삼성', '삼전', 'samsung'],
  '000660.KS': ['하이닉스', '하닉', 'hynix'],
  '373220.KS': ['엘지엔솔', 'lg엔솔', '엔솔'],
  '035420.KS': ['네이버', 'naver'],
  '035720.KS': ['카톡', 'kakao'],
  '005380.KS': ['현대자동차', 'hyundai'],
  '000270.KS': ['기아차', 'kia'],
  '068270.KS': ['셀트리온', 'celltrion'],
  '051910.KS': ['엘지화학', 'lg chem'],
  '006400.KS': ['삼성sdi', 'sdi'],
  '207940.KS': ['삼바', '바이오로직스'],
  '105560.KS': ['국민은행', 'kb'],
  '055550.KS': ['신한'],
  '005490.KS': ['포스코', 'posco'],
  '003670.KS': ['퓨처엠'],
  '096770.KS': ['sk이노'],
  '015760.KS': ['한전', 'kepco', 'korea electric'],
  '018260.KS': ['삼성sds', 'sds'],
  '259960.KS': ['배틀그라운드', 'krafton'],
  '036570.KS': ['엔씨', 'ncsoft'],
  '352820.KS': ['하이브', 'hybe', 'bts'],
  NVDA: ['엔비디아', 'nvidia', '엔비'],
  AAPL: ['애플', 'apple', '아이폰'],
  MSFT: ['마소', '마이크로소프트', 'microsoft'],
  GOOGL: ['구글', 'google', '알파벳'],
  AMZN: ['아마존', 'amazon'],
  META: ['메타', '페이스북', 'facebook', '인스타'],
  TSLA: ['테슬라', 'tesla', '머스크'],
  NKE: ['나이키', 'nike'],
  NFLX: ['넷플릭스', 'netflix'],
  TSM: ['tsmc', '대만반도체'],
  PLTR: ['팔란티어', 'palantir'],
  COIN: ['코인베이스', 'coinbase'],
  BABA: ['알리바바', 'alibaba'],
  DIS: ['디즈니', 'disney'],
};

// ── 코스피·코스닥 상장 종목 전체 (검색·표시 이름용) ──
let krxCache = null;

function krx() {
  if (krxCache) return krxCache;
  const bySymbol = new Map();
  const list = [];
  for (const line of KRX_LIST) {
    const [code, name, suffix, rank] = line.split(',');
    if (!code || !name) continue;
    const market = suffix === 'KQ' ? 'KQ' : 'KS';
    const entry = {
      symbol: `${code}.${market}`,
      name,
      en: '',
      market: 'KR',
      sector: '',
      exchange: market === 'KQ' ? 'KOSDAQ' : 'KOSPI',
      rank: Number(rank) || 9999,
    };
    bySymbol.set(entry.symbol, entry);
    list.push(entry);
  }
  krxCache = { bySymbol, list };
  return krxCache;
}

const CATALOG_SYMBOLS = new Set(STOCKS.map((s) => s.symbol.toUpperCase()));

export function findStock(symbol) {
  if (!symbol) return null;
  const s = String(symbol).toUpperCase();
  const hit = STOCKS.find((x) => x.symbol.toUpperCase() === s);
  if (hit) return hit;
  return krx().bySymbol.get(s) || null;
}

export function krxStats() {
  let kospi = 0;
  let kosdaq = 0;
  for (const e of krx().list) {
    if (e.exchange === 'KOSDAQ') kosdaq += 1;
    else kospi += 1;
  }
  return { kospi, kosdaq, total: kospi + kosdaq };
}

export function displayName(symbol) {
  const s = findStock(symbol);
  return s ? s.name : String(symbol || '').replace(/\.(KS|KQ)$/, '');
}

export function searchCurated(q) {
  const query = String(q || '').trim().toLowerCase();
  if (!query) return [];
  const scored = [];
  for (const s of STOCKS) {
    const hay = [s.symbol, s.name, s.en, ...(ALIASES[s.symbol] || [])]
      .join(' ')
      .toLowerCase();
    let score = 0;
    if (s.symbol.toLowerCase() === query) score = 100;
    else if (s.name.toLowerCase() === query || s.en.toLowerCase() === query) score = 95;
    else if (s.name.toLowerCase().startsWith(query) || s.en.toLowerCase().startsWith(query)) score = 80;
    else if ((ALIASES[s.symbol] || []).some((a) => a.startsWith(query))) score = 70;
    else if (hay.includes(query)) score = 40;
    if (score > 0) scored.push({ score, s });
  }

  // 코스피·코스닥 상장 종목 전체에서도 찾는다.
  const numeric = /^[0-9]{4,6}$/.test(query);
  for (const s of krx().list) {
    if (CATALOG_SYMBOLS.has(s.symbol)) continue;
    const name = s.name.toLowerCase();
    let score = 0;
    if (s.symbol.toLowerCase() === query) score = 100;
    else if (numeric && s.symbol.startsWith(query)) score = 88;
    else if (name === query) score = 94;
    else if (name.startsWith(query)) score = 78;
    else if (name.includes(query)) score = 38;
    if (score > 0) scored.push({ score, s });
  }

  const rankOf = (s) => {
    const i = POPULAR.indexOf(s.symbol);
    return i >= 0 ? i : 100 + (s.rank || 9999);
  };

  return scored
    .sort((a, b) => b.score - a.score || rankOf(a.s) - rankOf(b.s))
    .slice(0, 10)
    .map(({ s }) => ({
      symbol: s.symbol,
      name: s.name,
      en: s.en,
      market: s.market,
      sector: s.sector,
      exchange: s.exchange,
    }));
}
