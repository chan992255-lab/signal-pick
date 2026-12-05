// 한국어·영어 뉴스 제목의 호재/악재 어휘 사전과 감성 점수 계산.
const POSITIVE = [
  ['사상 최대', 3], ['최대 실적', 3], ['어닝 서프라이즈', 3], ['목표가 상향', 3], ['목표주가 상향', 3],
  ['수주', 2.2], ['대규모 계약', 2.5], ['공급 계약', 2.2], ['독점', 1.6], ['특허', 1.2],
  ['급등', 2.4], ['상한가', 3], ['강세', 1.8], ['반등', 1.5], ['신고가', 2.6], ['최고치', 2.2],
  ['흑자', 2], ['영업이익 증가', 2.6], ['실적 개선', 2.4], ['호실적', 2.6], ['깜짝 실적', 2.8],
  ['매수', 1.4], ['상향', 1.8], ['호재', 2.2], ['기대', 1.1], ['수혜', 1.8], ['돌파', 1.6],
  ['신제품', 1.2], ['출시', 0.8], ['협력', 1.1], ['투자 확대', 1.8], ['증설', 1.6], ['승인', 1.3],
  ['성장', 1.2], ['개선', 1.2], ['상승', 1.3], ['배당 확대', 1.8], ['자사주', 1.4],
  ['surge', 2.4], ['soar', 2.4], ['record high', 2.6], ['beat', 2], ['upgrade', 2.2],
  ['buy rating', 2], ['strong', 1.3], ['growth', 1.2], ['rally', 2], ['outperform', 2.2],
  ['wins', 1.5], ['contract', 1.3], ['approval', 1.4], ['raise', 1.3], ['profit', 1.2],
];

const NEGATIVE = [
  ['폭락', 3], ['급락', 2.6], ['하한가', 3], ['약세', 1.8], ['조정', 0.9], ['우려', 1.6],
  ['악재', 2.2], ['리콜', 2.4], ['소송', 1.8], ['피소', 2], ['제재', 2.2], ['과징금', 2.2],
  ['벌금', 2], ['적자', 2.4], ['영업이익 감소', 2.6], ['실적 부진', 2.6], ['부진', 1.8],
  ['목표가 하향', 3], ['목표주가 하향', 3], ['투자 의견 하향', 2.8], ['매도', 1.6], ['하향', 1.8],
  ['감원', 1.8], ['구조조정', 1.6], ['파업', 1.8], ['공급 차질', 2], ['생산 중단', 2.2],
  ['화재', 1.8], ['사고', 1.6], ['불확실', 1.2], ['경고', 1.4], ['하락', 1.3], ['약화', 1.4],
  ['리포트', 0.3], ['cut', 2], ['miss', 2.2], ['downgrade', 2.4], ['sell rating', 2.2],
  ['lawsuit', 1.8], ['probe', 1.6], ['recall', 2.2], ['slump', 2.2], ['plunge', 2.6],
  ['layoff', 1.8], ['weak', 1.4], ['warning', 1.4], ['fine', 1.6], ['delay', 1.2],
];

const norm = (s) => String(s || '').toLowerCase();

export function scoreText(text) {
  const t = norm(text);
  let score = 0;
  const hits = [];
  for (const [word, weight] of POSITIVE) {
    if (t.includes(norm(word))) {
      score += weight;
      hits.push({ word, weight, tone: 'positive' });
    }
  }
  for (const [word, weight] of NEGATIVE) {
    if (t.includes(norm(word))) {
      score -= weight;
      hits.push({ word, weight: -weight, tone: 'negative' });
    }
  }
  return { score, hits };
}

export function toneOf(score) {
  if (score >= 1.2) return 'positive';
  if (score <= -1.2) return 'negative';
  return 'neutral';
}

// 뉴스 배열 → 종합 감성 점수(-1~1)와 키워드 요약
export function aggregate(items) {
  const now = Date.now();
  let weighted = 0;
  let totalWeight = 0;
  let positive = 0;
  let negative = 0;
  let neutral = 0;
  const keywordCount = new Map();

  for (const it of items) {
    const ageHours = Math.max(0, (now - new Date(it.publishedAt).getTime()) / 36e5) || 0;
    const recency = Math.exp(-ageHours / 48); // 48시간 반감
    const w = 0.35 + 0.65 * recency;
    const s = Math.max(-5, Math.min(5, it.rawScore || 0));
    weighted += (s / 5) * w;
    totalWeight += w;
    if (it.sentiment === 'positive') positive++;
    else if (it.sentiment === 'negative') negative++;
    else neutral++;
    for (const h of it.hits || []) {
      if (Math.abs(h.weight) >= 1.5) {
        const cur = keywordCount.get(h.word) || { word: h.word, tone: h.tone, n: 0 };
        cur.n++;
        keywordCount.set(h.word, cur);
      }
    }
  }

  const score = totalWeight > 0 ? Math.max(-1, Math.min(1, weighted / totalWeight)) : 0;
  const keywords = [...keywordCount.values()].sort((a, b) => b.n - a.n).slice(0, 4);
  return { score: Number(score.toFixed(3)), positive, negative, neutral, total: items.length, keywords };
}

export function summarize(items, agg, name) {
  const lines = [];
  if (!items.length) {
    return [`${name} 관련 최신 뉴스를 찾지 못했어요.`];
  }
  if (agg.positive > agg.negative) {
    lines.push(`${name} 관련 뉴스 ${agg.total}건 중 긍정 신호가 ${agg.positive}건으로 더 많아요.`);
  } else if (agg.negative > agg.positive) {
    lines.push(`${name} 관련 뉴스 ${agg.total}건 중 부정 신호가 ${agg.negative}건으로 더 많아요.`);
  } else {
    lines.push(`${name} 관련 뉴스 ${agg.total}건이 긍정·부정 거의 반반으로 중립적이에요.`);
  }
  const kws = agg.keywords.filter((k) => k.n >= 1).slice(0, 3);
  if (kws.length) {
    lines.push(`주요 키워드는 ${kws.map((k) => `'${k.word}'`).join(', ')}예요.`);
  }
  const top = items.find((i) => i.sentiment === 'positive') || items.find((i) => i.sentiment === 'negative');
  if (top) {
    lines.push(`가장 눈에 띄는 소식은 "${top.title}"(${top.source})예요.`);
  }
  return lines;
}
