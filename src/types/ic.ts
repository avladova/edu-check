// Математическая модель воспроизводства и трансформации интеллектуального капитала (EduCapital)

export type ComponentKey = 'C' | 'T' | 'E' | 'P' | 'K';

export type ParticipantGroupKey =
  | 'students'
  | 'graduates'
  | 'faculty'
  | 'researchers'
  | 'leaders';

export type InteractionType =
  | 'конкурс'
  | 'грант'
  | 'контракт'
  | 'совместный проект'
  | 'внедрение'
  | 'публикация';

export type ExternalSector =
  | 'Промзаказчик'
  | 'Предприятие-партнёр'
  | 'Фонд / грантоператор'
  | 'НИИ / Вуз'
  | 'Орган власти';

export type UnitType = 'Лаборатория' | 'Кафедра / Институт' | 'Центр трансфера' | 'Учебный блок';

// (1) Вектор состояния интеллектуального капитала I_u(t) = [C_u(t), T_u(t), E_u(t), P_u(t), K_u(t)]^T
export type CapitalVector = Record<ComponentKey, number>;

// (2)-(3) Вектор компетенций участника c_{ig}(t) = (c_{ig1}(t), ..., c_{igp}(t)), i = 1, ..., n_g(t)
export interface ParticipantCompetency {
  id: string;
  label: string; // e.g., "Участник #1 (магистрант)"
  scores: number[]; // длина p, значения в [0, 1]
}

export interface CompetencyGroupData {
  key: ParticipantGroupKey;
  name: string;
  muWeight: number; // μ_g(t), не отождествляется с численностью n_g(t)
  participants: ParticipantCompetency[]; // множество {c_{ig}(t)}_{i=1}^{n_g(t)}
  reportedHeadcount: number; // фактическое n_g(t) или длина выборки
}

export interface PhiAggregationParams {
  wLevel: number;         // вес среднего уровня компетенций
  wCritical: number;      // вес покрытия критических компетенций
  wComplement: number;    // вес командной взаимодополняемости
  wDispersionPenalty: number; // штраф за неоднородность распределения
  wDeficitPenalty: number;    // штраф за дефициты ниже целевого порога
  criticalThreshold: number;  // порог критической компетенции in [0, 1]
  criticalIndices: number[];  // индексы критически важных компетенций
}

// (5)-(6) Динамика: матрица потоков трансформации M_flow (из столбца j в строку i)
// Обеспечивает отсутствие двойного счёта в A_u(t)
export type FlowMatrix = Record<ComponentKey, Record<ComponentKey, number>>;

// (7) Связь скрытого состояния и цифровых следов: Y_u(t) = H_u(t) I_u(t) + e_u(t)
export interface ObservationChannel {
  component: ComponentKey;
  indicatorName: string;
  hSensitivity: number;     // элемент оператора наблюдения H_u(t) в (0, 1.2]
  dataCompleteness: number; // полнота цифрового следа в [0, 1]
  measurementNoise: number; // ошибка/искажение e_u(t)
}

// (8)-(9) Граф внешних взаимодействий G_u(t) = (V_u(t), V_e(t), E_u(t), W_u(t), \tau_u(t))
// \tau_u(t) — метки (типы) рёбер, отделены от вектора утрат L_u(t)
export interface InternalVertex {
  id: string;
  name: string;
  unitType: UnitType;
}

export interface ExternalVertex {
  id: string;
  name: string;
  sector: ExternalSector;
}

export interface GraphEdge {
  id: string;
  sourceId: string; // из V_u(t)
  targetId: string; // из V_e(t)
  tauType: InteractionType; // \tau_u(t): тип взаимодействия
  weight: number;           // w in W_u(t), в [0, 1]
  fundingMlnRub: number;
  durationMonths: number;
  repeatCount: number;
  completed: boolean;
  confirmedImpact: boolean;
}

export interface CooperationOutcomeVector {
  attractedFundingMln: number;
  wonCompetitions: number;
  completedContracts: number;
  jointDeployments: number;
}

// (10) Синергетический эффект внешней кооперации: S_u(t) = Q_u^joint(t) - Q_u^ind(t)
export interface SynergyProjectCase {
  id: string;
  title: string;
  partnerName: string;
  interactionType: InteractionType;
  qJoint: number;         // фактический совместный результат (нормированный)
  qInd: number;           // контрфактическая оценка без партнёра
  counterfactualBasis: string;
  scaleFactor: number;    // для сопоставления проектов разного масштаба
}

// (11)-(14) Векторизация результатов, технологических инструментов и потенциал развития V_r
export interface ScientificResultItem {
  id: string;
  title: string;
  kind: 'публикация' | 'патент' | 'НИОКР' | 'прототип' | 'методика';
  description: string; // d_r
  year: number;
  // Признаки потенциала развития (14) V_r = \Theta(N_r, A_r, M_r, R_r, P_r)
  noveltyN: number;        // N_r: научная/технологическая новизна
  applicabilityM: number;  // M_r: потенциальная применимость и области использования
  resourcesR: number;      // R_r: наличие ресурсов, компетенций и партнёров
  practicalProofP: number; // P_r: подтверждённость (апробация, прототип, пилот, внедрение)
  factualOutputScore: number; // фактическая результативность (хранится отдельно от V_r!)
  transitionProb: number;     // вероятность перехода к внедрению (хранится отдельно!)
}

export interface TechToolItem {
  id: string;
  name: string;
  category: 'Платформа' | 'Оборудование' | 'Компетенция';
  description: string; // s_j
  readinessLevel: number;
}

export interface StrategicDirection {
  id: string;
  name: string;
  keywords: string; // описание направления k для p_k
}

// (15) Управленческие воздействия Z_u(t) и внешние/случайные факторы \xi_u(t)
export interface ManagementControls {
  competencyInvestment: number; // инвестиции в компетенции и кадры [0, 1]
  rndGrantsSupport: number;     // поддержка перспективных разработок и гранты [0, 1]
  eduModernization: number;     // обновление программ и цифровых ресурсов [0, 1]
  infraAndLabs: number;         // создание лабораторий и инфраструктуры [0, 1]
  partnershipBuilding: number;  // развитие внешних партнёрств [0, 1]
  budgetLimitMln: number;       // бюджетное ограничение
  obsolescenceShock: number;    // внешний фактор утраты/устаревания \xi_loss [0, 1]
  stochasticVolatility: number; // разброс случайного фактора \xi_u(t) [0, 0.2]
}

export interface EduOrgScenario {
  id: string;
  name: string;
  shortName: string;
  orgType: 'Исследовательский вуз' | 'Корпоративный университет' | 'Сетевой альянс';
  basePeriod: number; // t_0 (например, 2026)
  horizonPeriods: number; // горизонт T (например, 6 периодов)
  competencyNames: string[]; // p компетенций (k = 1..p)
  groups: CompetencyGroupData[];
  phiParams: PhiAggregationParams;
  initialOtherComponents: Omit<CapitalVector, 'C' | 'K'>; // T(0), E(0), P(0) (C и K вычисляются из моделей групп и графа)
  // Базовые годовые темпы создания G, воспроизводства R, утрат L и трансформации M_flow
  baseCreationRate: CapitalVector;
  baseReproductionRate: CapitalVector;
  baseLossRate: CapitalVector;
  transformationFlows: FlowMatrix; // переходы без двойного счёта -> чистый эффект A_u(t)
  observationChannels: ObservationChannel[];
  internalVertices: InternalVertex[];
  externalVertices: ExternalVertex[];
  graphEdges: GraphEdge[];
  cooperationOutcomes: CooperationOutcomeVector;
  synergyCases: SynergyProjectCase[];
  strategicDirections: StrategicDirection[];
  scientificResults: ScientificResultItem[];
  techPortfolio: TechToolItem[];
  management: ManagementControls;
}

// Результаты вычислений модели
export interface GroupAggregationResult {
  key: ParticipantGroupKey;
  name: string;
  muWeight: number;
  nParticipants: number;
  meanLevel: number;
  criticalCoverage: number;
  complementarity: number;
  heterogeneity: number;
  deficit: number;
  cugScore: number; // C_{ug}(t) = \Phi_g({c_{ig}(t)}_{i=1}^{n_g(t)})
  competencyMeans: number[];
}

export interface TrajectoryPoint {
  period: number; // t
  label: string;  // "t=0 (2026)"
  state: CapitalVector;   // I_u(t)
  delta: CapitalVector;   // \Delta I_u(t)
  G: CapitalVector;       // G_u(t)
  R: CapitalVector;       // R_u(t)
  A: CapitalVector;       // A_u(t) (чистый эффект матрицы потоков)
  L: CapitalVector;       // L_u(t) (вектор утрат!)
  observedY: CapitalVector; // Y_u(t) = H_u(t) I_u(t) + e_u(t)
  integralIndex: number;  // вспомогательный индекс (не подменяет вектор!)
  // Доверительный коридор при \xi_u(t)
  bandLow: number;
  bandHigh: number;
}

export interface GraphEvaluationResult {
  kCapital: number; // K_u(t) = \Psi(G_u(t), Q_u(t))
  structuralScore: number;
  outcomeScore: number;
  sectorDiversity: number; // нормированная энтропия/разнообразие по отраслям
  completionRate: number;  // доля связей с завершёнными проектами
  repeatabilityShare: number;
  avgEdgeWeight: number;
  typeBreakdown: Array<{
    tauType: InteractionType;
    count: number;
    avgWeight: number;
    totalFunding: number;
    completedCount: number;
  }>;
}

export interface VectorizedResultEvaluation {
  result: ScientificResultItem;
  directionAlignments: Array<{
    directionId: string;
    directionName: string;
    cosineSim: number; // a_{rk}
  }>;
  bestDirectionName: string;
  bestDirectionAlignment: number; // A_r
  topToolMatches: Array<{
    toolId: string;
    toolName: string;
    category: string;
    cosineSim: number; // cos(v_r, z_j)
  }>;
  maxToolReadinessSim: number;
  venturePotentialV: number; // V_r = \Theta(N_r, A_r, M_r, R_r, P_r)
}
