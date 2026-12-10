import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpenCheck,
  Compass,
  Download,
  Network,
  Users,
} from 'lucide-react';
import { EDU_SCENARIOS } from './data/demoPool';
import {
  ALL_INTERACTION_TYPES,
  evaluateCompetencyCapital,
  evaluateCooperationGraph,
  evaluateVectorizationAndPotential,
  simulateCapitalDynamics,
} from './lib/icModel';
import {
  ComponentKey,
  CooperationOutcomeVector,
  EduOrgScenario,
  GraphEdge,
  InteractionType,
  ManagementControls,
  ObservationChannel,
  ParticipantGroupKey,
  PhiAggregationParams,
  ScientificResultItem,
  SynergyProjectCase,
} from './types/ic';
import { DynamicsView } from './components/DynamicsView';
import { CompetencyView } from './components/CompetencyView';
import { CooperationGraphView } from './components/CooperationGraphView';
import { VectorizationView } from './components/VectorizationView';
import { MathSpecDataView } from './components/MathSpecDataView';

type TabKey = 'dynamics' | 'competency' | 'graph' | 'vector' | 'spec';

const STORAGE_KEY = 'educapital_scenarios_v1';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof Activity }> = [
  { key: 'dynamics', label: 'Динамика ИК', icon: Activity },
  { key: 'competency', label: 'Компетенции', icon: Users },
  { key: 'graph', label: 'Граф кооперации', icon: Network },
  { key: 'vector', label: 'Векторизация', icon: Compass },
  { key: 'spec', label: 'Формулы и данные', icon: BookOpenCheck },
];

const TAB_TITLES: Record<TabKey, string> = {
  dynamics: 'Динамика, трансформация и наблюдение',
  competency: 'Компетентностный капитал групп',
  graph: 'Граф внешних взаимодействий и синергия',
  vector: 'Векторизация и потенциал развития',
  spec: 'Математическая постановка и данные',
};

function cloneDefaults(): EduOrgScenario[] {
  return JSON.parse(JSON.stringify(EDU_SCENARIOS));
}

export default function App() {
  const [scenarios, setScenarios] = useState<EduOrgScenario[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as EduOrgScenario[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to defaults if storage unavailable
    }
    return cloneDefaults();
  });

  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    () => scenarios[0]?.id || EDU_SCENARIOS[0].id
  );
  const [activeTab, setActiveTab] = useState<TabKey>('dynamics');
  const [activeEdgeTypes, setActiveEdgeTypes] = useState<Set<InteractionType>>(
    () => new Set(ALL_INTERACTION_TYPES)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore quota errors
    }
  }, [scenarios]);

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0],
    [scenarios, activeScenarioId]
  );

  const updateActiveScenario = (updater: (cur: EduOrgScenario) => EduOrgScenario) => {
    setScenarios((prev) =>
      prev.map((s) => (s.id === activeScenario.id ? updater(s) : s))
    );
  };

  // Live Mathematical Computations
  const competencyEval = useMemo(
    () => evaluateCompetencyCapital(activeScenario),
    [activeScenario]
  );

  const graphEval = useMemo(
    () => evaluateCooperationGraph(activeScenario, activeEdgeTypes),
    [activeScenario, activeEdgeTypes]
  );

  const vectorEvals = useMemo(
    () => evaluateVectorizationAndPotential(activeScenario),
    [activeScenario]
  );

  const dynamicsResult = useMemo(
    () => simulateCapitalDynamics(activeScenario),
    [activeScenario]
  );

  // Handlers
  const handleUpdateManagement = (next: ManagementControls) => {
    updateActiveScenario((cur) => ({ ...cur, management: next }));
  };

  const handleUpdateFlow = (
    target: ComponentKey,
    source: ComponentKey,
    value: number
  ) => {
    updateActiveScenario((cur) => ({
      ...cur,
      transformationFlows: {
        ...cur.transformationFlows,
        [target]: {
          ...cur.transformationFlows[target],
          [source]: value,
        },
      },
    }));
  };

  const handleUpdateObservation = (
    comp: ComponentKey,
    next: ObservationChannel
  ) => {
    updateActiveScenario((cur) => ({
      ...cur,
      observationChannels: cur.observationChannels.map((ch) =>
        ch.component === comp ? next : ch
      ),
    }));
  };

  const handleResetActiveScenario = () => {
    const fresh = EDU_SCENARIOS.find((s) => s.id === activeScenario.id) ?? EDU_SCENARIOS[0];
    const cloned = JSON.parse(JSON.stringify(fresh)) as EduOrgScenario;
    updateActiveScenario(() => cloned);
  };

  const handleResetAll = () => {
    const fresh = cloneDefaults();
    setScenarios(fresh);
    setActiveScenarioId(fresh[0].id);
    setActiveEdgeTypes(new Set(ALL_INTERACTION_TYPES));
  };

  const handleUpdateGroupWeight = (key: ParticipantGroupKey, muWeight: number) => {
    updateActiveScenario((cur) => ({
      ...cur,
      groups: cur.groups.map((g) => (g.key === key ? { ...g, muWeight } : g)),
    }));
  };

  const handleUpdatePhiParams = (next: PhiAggregationParams) => {
    updateActiveScenario((cur) => ({ ...cur, phiParams: next }));
  };

  const handleUpdateParticipantScore = (
    groupKey: ParticipantGroupKey,
    participantId: string,
    compIndex: number,
    value: number
  ) => {
    updateActiveScenario((cur) => ({
      ...cur,
      groups: cur.groups.map((g) =>
        g.key === groupKey
          ? {
              ...g,
              participants: g.participants.map((p) =>
                p.id === participantId
                  ? {
                      ...p,
                      scores: p.scores.map((s, idx) =>
                        idx === compIndex ? value : s
                      ),
                    }
                  : p
              ),
            }
          : g
      ),
    }));
  };

  const handleAddParticipant = (groupKey: ParticipantGroupKey) => {
    updateActiveScenario((cur) => ({
      ...cur,
      groups: cur.groups.map((g) => {
        if (g.key !== groupKey) return g;
        const nextIdx = g.participants.length + 1;
        const baseScores = cur.competencyNames.map((_, idx) =>
          Number((0.6 + ((nextIdx + idx) % 3) * 0.08).toFixed(2))
        );
        return {
          ...g,
          participants: [
            ...g.participants,
            {
              id: `${groupKey}-${Date.now()}`,
              label: `Участник i=${nextIdx} (добавлен)`,
              scores: baseScores,
            },
          ],
        };
      }),
    }));
  };

  const handleRemoveParticipant = (
    groupKey: ParticipantGroupKey,
    participantId: string
  ) => {
    updateActiveScenario((cur) => ({
      ...cur,
      groups: cur.groups.map((g) =>
        g.key === groupKey && g.participants.length > 1
          ? {
              ...g,
              participants: g.participants.filter((p) => p.id !== participantId),
            }
          : g
      ),
    }));
  };

  const handleToggleEdgeType = (t: InteractionType) => {
    setActiveEdgeTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  const handleUpdateEdge = (edge: GraphEdge) => {
    updateActiveScenario((cur) => ({
      ...cur,
      graphEdges: cur.graphEdges.map((e) => (e.id === edge.id ? edge : e)),
    }));
  };

  const handleAddEdge = (edge: Omit<GraphEdge, 'id'>) => {
    const newEdge: GraphEdge = { ...edge, id: `edge-${Date.now()}` };
    updateActiveScenario((cur) => ({
      ...cur,
      graphEdges: [...cur.graphEdges, newEdge],
    }));
  };

  const handleRemoveEdge = (edgeId: string) => {
    updateActiveScenario((cur) => ({
      ...cur,
      graphEdges: cur.graphEdges.filter((e) => e.id !== edgeId),
    }));
  };

  const handleUpdateOutcomes = (next: CooperationOutcomeVector) => {
    updateActiveScenario((cur) => ({ ...cur, cooperationOutcomes: next }));
  };

  const handleUpdateSynergyCase = (next: SynergyProjectCase) => {
    updateActiveScenario((cur) => ({
      ...cur,
      synergyCases: cur.synergyCases.map((s) => (s.id === next.id ? next : s)),
    }));
  };

  const handleUpdateResult = (next: ScientificResultItem) => {
    updateActiveScenario((cur) => ({
      ...cur,
      scientificResults: cur.scientificResults.map((r) =>
        r.id === next.id ? next : r
      ),
    }));
  };

  const handleAddResult = (item: Omit<ScientificResultItem, 'id'>) => {
    const added: ScientificResultItem = { ...item, id: `res-${Date.now()}` };
    updateActiveScenario((cur) => ({
      ...cur,
      scientificResults: [...cur.scientificResults, added],
    }));
  };

  const handleImportScenario = (next: EduOrgScenario) => {
    setScenarios((prev) => {
      const exists = prev.some((s) => s.id === next.id);
      return exists
        ? prev.map((s) => (s.id === next.id ? next : s))
        : [...prev, next];
    });
    setActiveScenarioId(next.id);
  };

  const handleExportTrajectoryCsv = () => {
    const header = [
      'Период',
      'C_u(t)',
      'T_u(t)',
      'E_u(t)',
      'P_u(t)',
      'K_u(t)',
      'Вспомог_индекс',
      'Y_C(t)',
      'Y_T(t)',
      'Y_E(t)',
      'Y_P(t)',
      'Y_K(t)',
    ].join(';');

    const rows = dynamicsResult.trajectory.map((pt) =>
      [
        pt.label,
        pt.state.C.toFixed(4),
        pt.state.T.toFixed(4),
        pt.state.E.toFixed(4),
        pt.state.P.toFixed(4),
        pt.state.K.toFixed(4),
        pt.integralIndex.toFixed(4),
        pt.observedY.C.toFixed(4),
        pt.observedY.T.toFixed(4),
        pt.observedY.E.toFixed(4),
        pt.observedY.P.toFixed(4),
        pt.observedY.K.toFixed(4),
      ].join(';')
    );

    const csv = '\ufeff' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `educapital_trajectory_${activeScenario.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Left Navigation Sidebar */}
      <aside className="lg:w-[256px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
            EduCapital · Матмодель
          </div>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            Динамика и трансформация ИК
          </div>
        </div>

        <nav
          className="p-3 flex lg:flex-col gap-1 overflow-x-auto"
          aria-label="Разделы модели"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? 'text-blue-700' : 'text-slate-400'}`}
                />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Organization Scenario Selector in Sidebar */}
        <div className="hidden lg:block mt-auto p-4 border-t border-slate-200 space-y-2.5">
          <label
            htmlFor="scenario-select-side"
            className="block text-xs font-medium text-slate-700"
          >
            Образовательная организация
          </label>
          <select
            id="scenario-select-side"
            value={activeScenario.id}
            onChange={(e) => setActiveScenarioId(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500 space-y-0.5">
            <div>{activeScenario.orgType}</div>
            <div className="font-mono tabular-nums">
              I_u(0) = [{dynamicsResult.initialVector.C.toFixed(2)},{' '}
              {dynamicsResult.initialVector.T.toFixed(2)},{' '}
              {dynamicsResult.initialVector.E.toFixed(2)},{' '}
              {dynamicsResult.initialVector.P.toFixed(2)},{' '}
              {dynamicsResult.initialVector.K.toFixed(2)}]
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-6">
          <div className="text-xs text-slate-500 truncate">
            <span>EduCapital</span>
            <span className="mx-2 text-slate-300">/</span>
            <span>{activeScenario.shortName}</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="font-medium text-slate-900">
              {TAB_TITLES[activeTab]}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Выбор организации"
              value={activeScenario.id}
              onChange={(e) => setActiveScenarioId(e.target.value)}
              className="lg:hidden px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportTrajectoryCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Экспорт траектории CSV
            </button>
          </div>
        </header>

        <main className="p-6 max-w-[1200px] w-full mx-auto flex-1">
          {activeTab === 'dynamics' && (
            <DynamicsView
              scenario={activeScenario}
              trajectory={dynamicsResult.trajectory}
              budgetUtilizationRatio={dynamicsResult.budgetUtilizationRatio}
              requestedEffortMln={dynamicsResult.requestedEffortMln}
              onUpdateManagement={handleUpdateManagement}
              onUpdateFlow={handleUpdateFlow}
              onUpdateObservation={handleUpdateObservation}
              onResetScenario={handleResetActiveScenario}
            />
          )}

          {activeTab === 'competency' && (
            <CompetencyView
              scenario={activeScenario}
              cTotal={competencyEval.cTotal}
              groupsResult={competencyEval.groups}
              normalizedMu={competencyEval.normalizedMu}
              onUpdateGroupWeight={handleUpdateGroupWeight}
              onUpdatePhiParams={handleUpdatePhiParams}
              onUpdateParticipantScore={handleUpdateParticipantScore}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
            />
          )}

          {activeTab === 'graph' && (
            <CooperationGraphView
              scenario={activeScenario}
              graphResult={graphEval}
              activeTypes={activeEdgeTypes}
              onToggleType={handleToggleEdgeType}
              onUpdateEdge={handleUpdateEdge}
              onAddEdge={handleAddEdge}
              onRemoveEdge={handleRemoveEdge}
              onUpdateOutcomes={handleUpdateOutcomes}
              onUpdateSynergyCase={handleUpdateSynergyCase}
            />
          )}

          {activeTab === 'vector' && (
            <VectorizationView
              scenario={activeScenario}
              evaluations={vectorEvals}
              onUpdateResult={handleUpdateResult}
              onAddResult={handleAddResult}
            />
          )}

          {activeTab === 'spec' && (
            <MathSpecDataView
              scenario={activeScenario}
              onImportScenario={handleImportScenario}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}
