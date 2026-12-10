import {
  CapitalVector,
  CompetencyGroupData,
  ComponentKey,
  EduOrgScenario,
  FlowMatrix,
  GraphEdge,
  GraphEvaluationResult,
  GroupAggregationResult,
  InteractionType,
  PhiAggregationParams,
  TrajectoryPoint,
  VectorizedResultEvaluation,
} from '../types/ic';

export const COMPONENT_META: Array<{
  key: ComponentKey;
  symbol: string;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}> = [
  {
    key: 'C',
    symbol: 'C_u(t)',
    label: 'Компетентностный капитал',
    shortLabel: 'Компетенции C',
    color: '#1d4ed8',
    description: 'Совокупность компетенций внутренних групп участников',
  },
  {
    key: 'T',
    symbol: 'T_u(t)',
    label: 'Научно-технологический капитал',
    shortLabel: 'Наука и техн. T',
    color: '#0284c7',
    description: 'Научные результаты, публикации, патенты, разработки и технологические решения',
  },
  {
    key: 'E',
    symbol: 'E_u(t)',
    label: 'Образовательный капитал',
    shortLabel: 'Образование E',
    color: '#059669',
    description: 'Образовательные программы, методики, цифровые ресурсы и технологии обучения',
  },
  {
    key: 'P',
    symbol: 'P_u(t)',
    label: 'Практический капитал',
    shortLabel: 'Практика P',
    color: '#d97706',
    description: 'Результаты апробации, внедрения, технологического трансфера и использования',
  },
  {
    key: 'K',
    symbol: 'K_u(t)',
    label: 'Кооперационный капитал',
    shortLabel: 'Кооперация K',
    color: '#7c3aed',
    description: 'Потенциал и результативность взаимодействия с внешними организациями',
  },
];

export const ALL_COMPONENTS: ComponentKey[] = ['C', 'T', 'E', 'P', 'K'];

export const ALL_INTERACTION_TYPES: InteractionType[] = [
  'конкурс',
  'грант',
  'контракт',
  'совместный проект',
  'внедрение',
  'публикация',
];

export const INTERACTION_COLOR: Record<InteractionType, string> = {
  конкурс: '#0284c7',
  грант: '#7c3aed',
  контракт: '#1d4ed8',
  'совместный проект': '#059669',
  внедрение: '#d97706',
  публикация: '#475569',
};

function clip01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

// ============================================================================
// 1. Векторизация текстов (формулы 11–13)
// ============================================================================
type SparseVec = Map<string, number>;

function tokenizeForEmbedding(text: string): string[] {
  const words = (text.toLowerCase().match(/[a-zа-яё0-9]+/g) || []).filter((w) => w.length >= 2);
  const features: string[] = [];
  for (const w of words) {
    features.push(`w:${w.slice(0, 6)}`);
    if (w.length >= 4) {
      for (let i = 0; i <= w.length - 3; i++) {
        features.push(`g:${w.slice(i, i + 3)}`);
      }
    }
  }
  return features;
}

export function buildCorpusIdf(texts: string[]): Map<string, number> {
  const df = new Map<string, number>();
  const n = Math.max(texts.length, 1);
  for (const text of texts) {
    const uniq = new Set(tokenizeForEmbedding(text));
    for (const term of uniq) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((n + 1) / (count + 1)) + 1);
  }
  return idf;
}

export function buildEmbedding(text: string, idf?: Map<string, number>): SparseVec {
  const tokens = tokenizeForEmbedding(text);
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  const vec: SparseVec = new Map();
  let normSq = 0;
  for (const [term, count] of tf.entries()) {
    const w = (1 + Math.log(count)) * (idf ? idf.get(term) ?? 1 : 1);
    vec.set(term, w);
    normSq += w * w;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const [term, val] of vec.entries()) {
      vec.set(term, val / norm);
    }
  }
  return vec;
}

export function cosineSim(a: SparseVec, b: SparseVec): number {
  if (a.size === 0 || b.size === 0) return 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [k, v] of small.entries()) {
    const bv = large.get(k);
    if (bv !== undefined) dot += v * bv;
  }
  return clip01(dot);
}

// ============================================================================
// 2. Агрегирование компетентностного капитала (формулы 2–4)
//    C_{ug}(t) = \Phi_g(\{c_{ig}(t)\}_{i=1}^{n_g(t)})
// ============================================================================
export function aggregateGroupCompetencies(
  group: CompetencyGroupData,
  pCount: number,
  phi: PhiAggregationParams
): GroupAggregationResult {
  const n = group.participants.length;
  if (n === 0 || pCount === 0) {
    return {
      key: group.key,
      name: group.name,
      muWeight: group.muWeight,
      nParticipants: 0,
      meanLevel: 0,
      criticalCoverage: 0,
      complementarity: 0,
      heterogeneity: 0,
      deficit: 1,
      cugScore: 0,
      competencyMeans: Array(pCount).fill(0),
    };
  }

  const competencyMeans: number[] = [];
  const competencyMaxes: number[] = [];
  const competencyStds: number[] = [];

  for (let k = 0; k < pCount; k++) {
    const vals = group.participants.map((part) => clip01(part.scores[k] ?? 0));
    const mean = vals.reduce((acc, v) => acc + v, 0) / n;
    const maxVal = Math.max(...vals);
    const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
    competencyMeans.push(mean);
    competencyMaxes.push(maxVal);
    competencyStds.push(Math.sqrt(variance));
  }

  const meanLevel = competencyMeans.reduce((a, b) => a + b, 0) / pCount;
  const complementarity = competencyMaxes.reduce((a, b) => a + b, 0) / pCount;
  const heterogeneity = competencyStds.reduce((a, b) => a + b, 0) / pCount;

  const critIdx = phi.criticalIndices.length > 0
    ? phi.criticalIndices.filter((idx) => idx >= 0 && idx < pCount)
    : Array.from({ length: pCount }, (_, i) => i);

  const coveredCrit = critIdx.filter(
    (k) => competencyMaxes[k] >= phi.criticalThreshold && competencyMeans[k] >= phi.criticalThreshold * 0.65
  ).length;
  const criticalCoverage = critIdx.length > 0 ? coveredCrit / critIdx.length : 1;

  const deficit =
    competencyMeans.reduce((acc, m) => acc + Math.max(0, phi.criticalThreshold - m), 0) / pCount;

  const rawPhi =
    phi.wLevel * meanLevel +
    phi.wCritical * criticalCoverage +
    phi.wComplement * complementarity -
    phi.wDispersionPenalty * heterogeneity -
    phi.wDeficitPenalty * deficit;

  const totalPositive = Math.max(1e-6, phi.wLevel + phi.wCritical + phi.wComplement);
  const cugScore = clip01(rawPhi / totalPositive);

  return {
    key: group.key,
    name: group.name,
    muWeight: group.muWeight,
    nParticipants: n,
    meanLevel,
    criticalCoverage,
    complementarity,
    heterogeneity,
    deficit,
    cugScore,
    competencyMeans,
  };
}

export function evaluateCompetencyCapital(scenario: EduOrgScenario): {
  cTotal: number;
  groups: GroupAggregationResult[];
  normalizedMu: number[];
} {
  const pCount = scenario.competencyNames.length;
  const groups = scenario.groups.map((g) =>
    aggregateGroupCompetencies(g, pCount, scenario.phiParams)
  );
  const muSum = groups.reduce((acc, g) => acc + Math.max(0, g.muWeight), 0) || 1;
  const normalizedMu = groups.map((g) => Math.max(0, g.muWeight) / muSum);

  const cTotal = groups.reduce((acc, g, idx) => acc + normalizedMu[idx] * g.cugScore, 0);
  return {
    cTotal: clip01(cTotal),
    groups,
    normalizedMu,
  };
}

// ============================================================================
// 3. Граф внешних взаимодействий (формулы 8–9)
//    G_u(t) = (V_u(t), V_e(t), E_u(t), W_u(t), \tau_u(t))
// ============================================================================
export function evaluateCooperationGraph(
  scenario: EduOrgScenario,
  activeEdgeTypes?: Set<InteractionType>
): GraphEvaluationResult {
  const filteredEdges: GraphEdge[] = activeEdgeTypes
    ? scenario.graphEdges.filter((e) => activeEdgeTypes.has(e.tauType))
    : scenario.graphEdges;

  const edgeCount = filteredEdges.length;
  const externalMap = new Map(scenario.externalVertices.map((v) => [v.id, v]));

  const typeBreakdown = ALL_INTERACTION_TYPES.map((tauType) => {
    const subset = filteredEdges.filter((e) => e.tauType === tauType);
    const count = subset.length;
    const avgWeight = count > 0 ? subset.reduce((a, e) => a + e.weight, 0) / count : 0;
    const totalFunding = subset.reduce((a, e) => a + e.fundingMlnRub, 0);
    const completedCount = subset.filter((e) => e.completed).length;
    return { tauType, count, avgWeight, totalFunding, completedCount };
  });

  if (edgeCount === 0) {
    return {
      kCapital: 0,
      structuralScore: 0,
      outcomeScore: 0,
      sectorDiversity: 0,
      completionRate: 0,
      repeatabilityShare: 0,
      avgEdgeWeight: 0,
      typeBreakdown,
    };
  }

  // Разнообразие отраслей (нормированная энтропия по внешним секторам)
  const sectorCounts = new Map<string, number>();
  for (const e of filteredEdges) {
    const ext = externalMap.get(e.targetId);
    const sec = ext ? ext.sector : 'Прочее';
    sectorCounts.set(sec, (sectorCounts.get(sec) || 0) + 1);
  }
  const uniqueSectors = sectorCounts.size;
  let entropy = 0;
  for (const cnt of sectorCounts.values()) {
    const p = cnt / edgeCount;
    entropy -= p * Math.log(p);
  }
  const maxEntropy = Math.log(5); // 5 целевых категорий внешних субъектов
  const sectorDiversity = uniqueSectors > 1 ? clip01(entropy / maxEntropy) : 0.15;

  const completionRate = filteredEdges.filter((e) => e.completed).length / edgeCount;
  const repeatabilityShare = filteredEdges.filter((e) => e.repeatCount >= 2).length / edgeCount;
  const avgEdgeWeight = filteredEdges.reduce((a, e) => a + e.weight, 0) / edgeCount;

  const activeTypesCount = typeBreakdown.filter((t) => t.count > 0).length;
  const typeDiversity = activeTypesCount / ALL_INTERACTION_TYPES.length;

  // Связность внутренних вершин
  const connectedInternal = new Set(filteredEdges.map((e) => e.sourceId)).size;
  const internalCoverage =
    scenario.internalVertices.length > 0
      ? connectedInternal / scenario.internalVertices.length
      : 0;

  const structuralScore = clip01(
    0.26 * avgEdgeWeight +
      0.22 * completionRate +
      0.18 * sectorDiversity +
      0.14 * repeatabilityShare +
      0.1 * typeDiversity +
      0.1 * internalCoverage
  );

  // Вектор результатов Q_u(t)
  const q = scenario.cooperationOutcomes;
  const fNorm = 1 - Math.exp(-q.attractedFundingMln / 45);
  const compNorm = 1 - Math.exp(-q.wonCompetitions / 6);
  const contNorm = 1 - Math.exp(-q.completedContracts / 8);
  const depNorm = 1 - Math.exp(-q.jointDeployments / 5);

  const outcomeScore = clip01(0.32 * fNorm + 0.2 * compNorm + 0.24 * contNorm + 0.24 * depNorm);

  // K_u(t) = \Psi(G_u(t), Q_u(t))
  const kCapital = clip01(0.55 * structuralScore + 0.45 * outcomeScore);

  return {
    kCapital,
    structuralScore,
    outcomeScore,
    sectorDiversity,
    completionRate,
    repeatabilityShare,
    avgEdgeWeight,
    typeBreakdown,
  };
}

// ============================================================================
// 4. Векторизация результатов и потенциал развития (формулы 11–14)
// ============================================================================
export function evaluateVectorizationAndPotential(
  scenario: EduOrgScenario
): VectorizedResultEvaluation[] {
  const texts: string[] = [
    ...scenario.strategicDirections.map((d) => `${d.name} ${d.keywords}`),
    ...scenario.scientificResults.map((r) => `${r.title} ${r.description}`),
    ...scenario.techPortfolio.map((t) => `${t.name} ${t.description}`),
  ];
  const idf = buildCorpusIdf(texts);

  const dirVecs = scenario.strategicDirections.map((d) => ({
    dir: d,
    vec: buildEmbedding(`${d.name} ${d.keywords}`, idf),
  }));

  const toolVecs = scenario.techPortfolio.map((t) => ({
    tool: t,
    vec: buildEmbedding(`${t.name} ${t.description}`, idf),
  }));

  return scenario.scientificResults.map((res) => {
    const vR = buildEmbedding(`${res.title} ${res.description}`, idf);

    const directionAlignments = dirVecs.map(({ dir, vec }) => ({
      directionId: dir.id,
      directionName: dir.name,
      cosineSim: cosineSim(vR, vec),
    }));

    const bestDir = directionAlignments.reduce(
      (best, cur) => (cur.cosineSim > best.cosineSim ? cur : best),
      directionAlignments[0] || { directionName: '—', cosineSim: 0 }
    );

    const topToolMatches = toolVecs
      .map(({ tool, vec }) => ({
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        cosineSim: cosineSim(vR, vec),
      }))
      .sort((a, b) => b.cosineSim - a.cosineSim);

    const maxToolReadinessSim = topToolMatches[0]?.cosineSim ?? 0;

    // (14) V_r = \Theta(N_r, A_r, M_r, R_r, P_r)
    const A_r = bestDir.cosineSim;
    const additive =
      0.24 * res.noveltyN +
      0.18 * A_r +
      0.22 * res.applicabilityM +
      0.18 * res.resourcesR +
      0.18 * res.practicalProofP;
    // Множитель готовности среды (R_r и A_r) отражает венчурную логику развития
    const multiplier = 0.72 + 0.28 * Math.sqrt(Math.max(0, res.resourcesR * res.applicabilityM));
    const venturePotentialV = clip01(additive * multiplier);

    return {
      result: res,
      directionAlignments,
      bestDirectionName: bestDir.directionName,
      bestDirectionAlignment: A_r,
      topToolMatches,
      maxToolReadinessSim,
      venturePotentialV,
    };
  });
}

// ============================================================================
// 5. Динамика запасов и потоков, трансформация без двойного счёта, наблюдение
//    (формулы 1, 5, 6, 7, 15)
// ============================================================================
export function computeNetTransformationVector(
  state: CapitalVector,
  flows: FlowMatrix,
  conversionEfficiency = 0.88
): CapitalVector {
  const net: CapitalVector = { C: 0, T: 0, E: 0, P: 0, K: 0 };
  for (const target of ALL_COMPONENTS) {
    let inflow = 0;
    let outflow = 0;
    for (const source of ALL_COMPONENTS) {
      if (source === target) continue;
      const mIn = Math.max(0, flows[target]?.[source] ?? 0);
      const mOut = Math.max(0, flows[source]?.[target] ?? 0);
      inflow += mIn * state[source] * conversionEfficiency;
      outflow += mOut * state[target];
    }
    net[target] = inflow - outflow;
  }
  return net;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulateCapitalDynamics(scenario: EduOrgScenario): {
  initialVector: CapitalVector;
  trajectory: TrajectoryPoint[];
  budgetUtilizationRatio: number;
  requestedEffortMln: number;
} {
  const { cTotal } = evaluateCompetencyCapital(scenario);
  const { kCapital } = evaluateCooperationGraph(scenario);

  const initialVector: CapitalVector = {
    C: cTotal,
    T: clip01(scenario.initialOtherComponents.T),
    E: clip01(scenario.initialOtherComponents.E),
    P: clip01(scenario.initialOtherComponents.P),
    K: kCapital,
  };

  const mgmt = scenario.management;
  // Оцениваем требуемый бюджет под управленческие воздействия Z_u(t)
  const requestedEffortMln =
    mgmt.competencyInvestment * 32 +
    mgmt.rndGrantsSupport * 40 +
    mgmt.eduModernization * 24 +
    mgmt.infraAndLabs * 45 +
    mgmt.partnershipBuilding * 22;

  const budgetScale =
    requestedEffortMln > 0 ? Math.min(1, mgmt.budgetLimitMln / requestedEffortMln) : 1;

  const effComp = mgmt.competencyInvestment * budgetScale;
  const effRnd = mgmt.rndGrantsSupport * budgetScale;
  const effEdu = mgmt.eduModernization * budgetScale;
  const effInfra = mgmt.infraAndLabs * budgetScale;
  const effPart = mgmt.partnershipBuilding * budgetScale;

  const obsMap = new Map(scenario.observationChannels.map((ch) => [ch.component, ch]));

  const computeObserved = (state: CapitalVector): CapitalVector => {
    const y = {} as CapitalVector;
    for (const comp of ALL_COMPONENTS) {
      const ch = obsMap.get(comp);
      if (!ch) {
        y[comp] = state[comp];
      } else {
        y[comp] = clip01(
          ch.hSensitivity * ch.dataCompleteness * state[comp] + ch.measurementNoise
        );
      }
    }
    return y;
  };

  const calcIntegral = (s: CapitalVector) =>
    (s.C + s.T + s.E + s.P + s.K) / 5;

  const stepState = (
    cur: CapitalVector,
    shockVec?: CapitalVector
  ): {
    next: CapitalVector;
    delta: CapitalVector;
    G: CapitalVector;
    R: CapitalVector;
    A: CapitalVector;
    L: CapitalVector;
  } => {
    // Насыщение роста по логике ограниченности ресурсов (1 - cur[k])
    const G: CapitalVector = {
      C: scenario.baseCreationRate.C * (1 + 0.85 * effComp) * (1 - 0.55 * cur.C),
      T: scenario.baseCreationRate.T * (1 + 0.95 * effRnd + 0.35 * effInfra) * (1 - 0.55 * cur.T),
      E: scenario.baseCreationRate.E * (1 + 0.85 * effEdu) * (1 - 0.55 * cur.E),
      P: scenario.baseCreationRate.P * (1 + 0.55 * effInfra + 0.45 * effPart) * (1 - 0.55 * cur.P),
      K: scenario.baseCreationRate.K * (1 + 0.95 * effPart) * (1 - 0.55 * cur.K),
    };

    const R: CapitalVector = {
      C: scenario.baseReproductionRate.C * (0.7 + 0.7 * effComp) * (0.4 + 0.6 * cur.E),
      T: scenario.baseReproductionRate.T * (0.7 + 0.6 * effRnd) * (0.4 + 0.6 * cur.C),
      E: scenario.baseReproductionRate.E * (0.7 + 0.6 * effEdu) * (0.4 + 0.6 * cur.T),
      P: scenario.baseReproductionRate.P * (0.7 + 0.5 * effPart) * (0.4 + 0.6 * cur.T),
      K: scenario.baseReproductionRate.K * (0.7 + 0.7 * effPart) * (0.4 + 0.6 * cur.P),
    };

    // Чистый эффект трансформации A_u(t) из матрицы потоков без двойного счёта
    const A = computeNetTransformationVector(cur, scenario.transformationFlows, 0.88);

    const shockMult = 1 + 0.75 * mgmt.obsolescenceShock;
    const L: CapitalVector = {
      C: scenario.baseLossRate.C * shockMult * (1 - 0.25 * effComp) * cur.C,
      T: scenario.baseLossRate.T * shockMult * (1 - 0.2 * effInfra) * cur.T,
      E: scenario.baseLossRate.E * shockMult * (1 - 0.3 * effEdu) * cur.E,
      P: scenario.baseLossRate.P * shockMult * (1 - 0.2 * effPart) * cur.P,
      K: scenario.baseLossRate.K * shockMult * (1 - 0.3 * effPart) * cur.K,
    };

    const delta: CapitalVector = {
      C: G.C + R.C + A.C - L.C + (shockVec?.C ?? 0),
      T: G.T + R.T + A.T - L.T + (shockVec?.T ?? 0),
      E: G.E + R.E + A.E - L.E + (shockVec?.E ?? 0),
      P: G.P + R.P + A.P - L.P + (shockVec?.P ?? 0),
      K: G.K + R.K + A.K - L.K + (shockVec?.K ?? 0),
    };

    const next: CapitalVector = {
      C: clip01(cur.C + delta.C),
      T: clip01(cur.T + delta.T),
      E: clip01(cur.E + delta.E),
      P: clip01(cur.P + delta.P),
      K: clip01(cur.K + delta.K),
    };

    return { next, delta, G, R, A, L };
  };

  // Монте-Карло траектории для оценки влияния случайного фактора \xi_u(t)
  const mcCount = 80;
  const rand = mulberry32(20261209);
  const mcIntegrals: number[][] = Array.from(
    { length: scenario.horizonPeriods + 1 },
    () => []
  );

  for (let m = 0; m < mcCount; m++) {
    let cur = { ...initialVector };
    mcIntegrals[0].push(calcIntegral(cur));
    for (let t = 1; t <= scenario.horizonPeriods; t++) {
      const vol = mgmt.stochasticVolatility;
      const shock: CapitalVector = {
        C: (rand() * 2 - 1) * vol * 0.4,
        T: (rand() * 2 - 1) * vol * 0.4,
        E: (rand() * 2 - 1) * vol * 0.4,
        P: (rand() * 2 - 1) * vol * 0.4,
        K: (rand() * 2 - 1) * vol * 0.4,
      };
      cur = stepState(cur, shock).next;
      mcIntegrals[t].push(calcIntegral(cur));
    }
  }

  const getBand = (arr: number[]): [number, number] => {
    const s = [...arr].sort((a, b) => a - b);
    const lo = s[Math.floor(s.length * 0.1)] ?? s[0] ?? 0;
    const hi = s[Math.floor(s.length * 0.9)] ?? s[s.length - 1] ?? 0;
    return [lo, hi];
  };

  // Основная детерминированная траектория
  const trajectory: TrajectoryPoint[] = [];
  let curState = { ...initialVector };
  const firstStep = stepState(curState);
  const [b0Lo, b0Hi] = getBand(mcIntegrals[0]);

  trajectory.push({
    period: 0,
    label: `t=0 (${scenario.basePeriod})`,
    state: curState,
    delta: firstStep.delta,
    G: firstStep.G,
    R: firstStep.R,
    A: firstStep.A,
    L: firstStep.L,
    observedY: computeObserved(curState),
    integralIndex: calcIntegral(curState),
    bandLow: b0Lo,
    bandHigh: b0Hi,
  });

  for (let t = 1; t <= scenario.horizonPeriods; t++) {
    const step = stepState(curState);
    curState = step.next;
    const nextFlows = stepState(curState);
    const [bLo, bHi] = getBand(mcIntegrals[t]);

    trajectory.push({
      period: t,
      label: `t=${t} (${scenario.basePeriod + t})`,
      state: curState,
      delta: nextFlows.delta,
      G: nextFlows.G,
      R: nextFlows.R,
      A: nextFlows.A,
      L: nextFlows.L,
      observedY: computeObserved(curState),
      integralIndex: calcIntegral(curState),
      bandLow: bLo,
      bandHigh: bHi,
    });
  }

  return {
    initialVector,
    trajectory,
    budgetUtilizationRatio: requestedEffortMln > 0 ? Math.min(1, mgmt.budgetLimitMln / requestedEffortMln) : 1,
    requestedEffortMln,
  };
}
