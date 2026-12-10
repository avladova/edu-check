import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CooperationOutcomeVector,
  EduOrgScenario,
  GraphEdge,
  GraphEvaluationResult,
  InteractionType,
  SynergyProjectCase,
} from '../types/ic';
import {
  ALL_INTERACTION_TYPES,
  INTERACTION_COLOR,
} from '../lib/icModel';
import { MathFormula } from './MathFormula';

interface CooperationGraphViewProps {
  scenario: EduOrgScenario;
  graphResult: GraphEvaluationResult;
  activeTypes: Set<InteractionType>;
  onToggleType: (t: InteractionType) => void;
  onUpdateEdge: (edge: GraphEdge) => void;
  onAddEdge: (edge: Omit<GraphEdge, 'id'>) => void;
  onRemoveEdge: (edgeId: string) => void;
  onUpdateOutcomes: (next: CooperationOutcomeVector) => void;
  onUpdateSynergyCase: (next: SynergyProjectCase) => void;
}

export const CooperationGraphView: React.FC<CooperationGraphViewProps> = ({
  scenario,
  graphResult,
  activeTypes,
  onToggleType,
  onUpdateEdge,
  onAddEdge,
  onRemoveEdge,
  onUpdateOutcomes,
  onUpdateSynergyCase,
}) => {
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(
    scenario.graphEdges[0]?.id ?? null
  );
  const [newSourceId, setNewSourceId] = useState<string>(
    scenario.internalVertices[0]?.id ?? ''
  );
  const [newTargetId, setNewTargetId] = useState<string>(
    scenario.externalVertices[0]?.id ?? ''
  );
  const [newTauType, setNewTauType] = useState<InteractionType>('совместный проект');
  const [newWeight, setNewWeight] = useState<number>(0.75);
  const [newFunding, setNewFunding] = useState<number>(8.0);

  const visibleEdges = useMemo(
    () => scenario.graphEdges.filter((e) => activeTypes.has(e.tauType)),
    [scenario.graphEdges, activeTypes]
  );

  const selectedEdge =
    visibleEdges.find((e) => e.id === selectedEdgeId) ?? visibleEdges[0] ?? null;

  // Bipartite Graph SVG layout
  const W = 700;
  const H = Math.max(
    320,
    Math.max(scenario.internalVertices.length, scenario.externalVertices.length) * 68 + 60
  );
  const LEFT_X = 185;
  const RIGHT_X = 515;

  const internalPos = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const n = scenario.internalVertices.length;
    scenario.internalVertices.forEach((v, idx) => {
      const y = ((idx + 1) / (n + 1)) * (H - 40) + 20;
      map.set(v.id, { x: LEFT_X, y });
    });
    return map;
  }, [scenario.internalVertices, H]);

  const externalPos = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const n = scenario.externalVertices.length;
    scenario.externalVertices.forEach((v, idx) => {
      const y = ((idx + 1) / (n + 1)) * (H - 40) + 20;
      map.set(v.id, { x: RIGHT_X, y });
    });
    return map;
  }, [scenario.externalVertices, H]);

  const internalMap = useMemo(
    () => new Map(scenario.internalVertices.map((v) => [v.id, v])),
    [scenario.internalVertices]
  );
  const externalMap = useMemo(
    () => new Map(scenario.externalVertices.map((v) => [v.id, v])),
    [scenario.externalVertices]
  );

  const handleCreateEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceId || !newTargetId) return;
    onAddEdge({
      sourceId: newSourceId,
      targetId: newTargetId,
      tauType: newTauType,
      weight: newWeight,
      fundingMlnRub: newFunding,
      durationMonths: 12,
      repeatCount: 1,
      completed: false,
      confirmedImpact: false,
    });
  };

  const avgSynergy =
    scenario.synergyCases.length > 0
      ? scenario.synergyCases.reduce(
          (acc, c) => acc + (c.qJoint - c.qInd) * c.scaleFactor,
          0
        ) / scenario.synergyCases.length
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Clarified Formula (8) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Кооперационный капитал: двудольный граф внешних взаимодействий
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Обозначение меток типов взаимодействий заменено с{' '}
              <MathFormula tex="L_u(t)" /> на <MathFormula tex="\tau_u(t)" />, чтобы исключить
              смешение с вектором потерь интеллектуального капитала{' '}
              <MathFormula tex="\mathbf{L}_u(t)" /> в уравнении динамики (5).
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">
              Оценка <MathFormula tex="K_u(t) = \Psi(\mathcal{G}_u(t), \mathbf{Q}_u(t))" />
            </div>
            <div className="text-2xl font-semibold text-violet-700 font-mono tabular-nums mt-0.5">
              {graphResult.kCapital.toFixed(3)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-medium text-slate-800">
              Формула (8) — уточнённый граф внешних связей:
            </div>
            <MathFormula
              display
              tex="\mathcal{G}_u(t) = \big(V_u(t),\; V_e(t),\; E_u(t),\; W_u(t),\; \tau_u(t)\big)"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Структура Ψ_struct</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {graphResult.structuralScore.toFixed(2)}
              </div>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Результаты Q_u(t)</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {graphResult.outcomeScore.toFixed(2)}
              </div>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Завершённость</div>
              <div className="mt-1 font-mono text-base font-semibold text-emerald-700 tabular-nums">
                {(graphResult.completionRate * 100).toFixed(0)}%
              </div>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Отрасл. разнообр.</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {(graphResult.sectorDiversity * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Graph Canvas + Edge Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Двудольный граф <MathFormula tex="V_u(t) \leftrightarrow V_e(t)" /> по типам <MathFormula tex="\tau_u(t)" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Кликните по ребру для редактирования веса и статуса · Фильтруйте слои по типу <MathFormula tex="\tau_u(t)" />
              </p>
            </div>
          </div>

          {/* Interactive Filter by \tau_u(t) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_INTERACTION_TYPES.map((t) => {
              const active = activeTypes.has(t);
              const color = INTERACTION_COLOR[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onToggleType(t)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border-slate-300 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs inline-block"
                    style={{ backgroundColor: active ? color : '#cbd5e1' }}
                  />
                  {t}
                </button>
              );
            })}
          </div>

          <div className="w-full overflow-hidden border border-slate-200 rounded-lg bg-slate-50/40">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Двудольный граф внешних взаимодействий организации"
            >
              {/* Column Headers */}
              <text x={LEFT_X} y={16} textAnchor="end" className="text-[11px] font-semibold fill-slate-700">
                Внутренние единицы V_u(t)
              </text>
              <text x={RIGHT_X} y={16} textAnchor="start" className="text-[11px] font-semibold fill-slate-700">
                Внешние партнёры V_e(t)
              </text>

              {/* Edges */}
              {visibleEdges.map((edge, idx) => {
                const p1 = internalPos.get(edge.sourceId);
                const p2 = externalPos.get(edge.targetId);
                if (!p1 || !p2) return null;
                const isSelected = selectedEdge?.id === edge.id;
                const color = INTERACTION_COLOR[edge.tauType];
                const strokeW = 1.5 + edge.weight * 4;
                // Slight curve offset so parallel edges stay distinguishable
                const midX = (p1.x + p2.x) / 2;
                const offset = ((idx % 3) - 1) * 18;
                const midY = (p1.y + p2.y) / 2 + offset;

                return (
                  <g
                    key={edge.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedEdgeId(edge.id)}
                  >
                    <path
                      d={`M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? strokeW + 2 : strokeW}
                      strokeOpacity={isSelected ? 0.95 : 0.55}
                      strokeDasharray={edge.completed ? undefined : '5 3'}
                    />
                    <text
                      x={midX}
                      y={midY - 5}
                      textAnchor="middle"
                      className={`text-[9px] font-mono ${
                        isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-600'
                      }`}
                    >
                      {edge.tauType} ({edge.weight.toFixed(2)})
                    </text>
                  </g>
                );
              })}

              {/* Internal Vertices V_u(t) */}
              {scenario.internalVertices.map((v) => {
                const pos = internalPos.get(v.id);
                if (!pos) return null;
                return (
                  <g key={v.id}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={7}
                      fill="#1d4ed8"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pos.x - 14}
                      y={pos.y - 1}
                      textAnchor="end"
                      className="text-[11px] font-medium fill-slate-900"
                    >
                      {v.name.length > 26 ? `${v.name.slice(0, 25)}…` : v.name}
                    </text>
                    <text
                      x={pos.x - 14}
                      y={pos.y + 12}
                      textAnchor="end"
                      className="text-[9px] fill-slate-500"
                    >
                      {v.unitType}
                    </text>
                  </g>
                );
              })}

              {/* External Vertices V_e(t) */}
              {scenario.externalVertices.map((v) => {
                const pos = externalPos.get(v.id);
                if (!pos) return null;
                return (
                  <g key={v.id}>
                    <rect
                      x={pos.x - 6}
                      y={pos.y - 6}
                      width={12}
                      height={12}
                      rx={2}
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pos.x + 14}
                      y={pos.y - 1}
                      textAnchor="start"
                      className="text-[11px] font-medium fill-slate-900"
                    >
                      {v.name.length > 26 ? `${v.name.slice(0, 25)}…` : v.name}
                    </text>
                    <text
                      x={pos.x + 14}
                      y={pos.y + 12}
                      textAnchor="start"
                      className="text-[9px] fill-slate-500"
                    >
                      {v.sector}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Edge Inspector + Q_u(t) + Add Edge */}
        <div className="xl:col-span-4 space-y-5">
          {selectedEdge ? (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs text-slate-500">
                    Ребро <MathFormula tex="e \in E_u(t)" /> · метка <MathFormula tex="\tau_u(t)" />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {internalMap.get(selectedEdge.sourceId)?.name} ↔{' '}
                    {externalMap.get(selectedEdge.targetId)?.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveEdge(selectedEdge.id)}
                  title="Удалить связь"
                  className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">
                    Тип взаимодействия <MathFormula tex="\tau_u(t)" />
                  </label>
                  <select
                    value={selectedEdge.tauType}
                    onChange={(e) =>
                      onUpdateEdge({
                        ...selectedEdge,
                        tauType: e.target.value as InteractionType,
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white"
                  >
                    {ALL_INTERACTION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-slate-600">Вес ребра <MathFormula tex="W_u(t)" /></label>
                    <span className="font-mono tabular-nums font-semibold">
                      {selectedEdge.weight.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={selectedEdge.weight}
                    onChange={(e) =>
                      onUpdateEdge({ ...selectedEdge, weight: Number(e.target.value) })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 mb-1">Финансирование (млн ₽)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={selectedEdge.fundingMlnRub}
                      onChange={(e) =>
                        onUpdateEdge({
                          ...selectedEdge,
                          fundingMlnRub: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Повторов связей</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={selectedEdge.repeatCount}
                      onChange={(e) =>
                        onUpdateEdge({
                          ...selectedEdge,
                          repeatCount: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEdge.completed}
                      onChange={(e) =>
                        onUpdateEdge({ ...selectedEdge, completed: e.target.checked })
                      }
                      className="accent-blue-700"
                    />
                    <span>Проект завершён</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEdge.confirmedImpact}
                      onChange={(e) =>
                        onUpdateEdge({
                          ...selectedEdge,
                          confirmedImpact: e.target.checked,
                        })
                      }
                      className="accent-blue-700"
                    />
                    <span>Эффект внедрения</span>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-5 text-xs text-slate-500">
              Нет активных рёбер по выбранным фильтрам <MathFormula tex="\tau_u(t)" />.
            </div>
          )}

          {/* Vector Q_u(t) + Add Edge Form */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h4 className="text-xs font-semibold text-slate-900">
              Вектор результатов кооперации <MathFormula tex="\mathbf{Q}_u(t)" />
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Привлеч. финанс. (млн)</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={scenario.cooperationOutcomes.attractedFundingMln}
                  onChange={(e) =>
                    onUpdateOutcomes({
                      ...scenario.cooperationOutcomes,
                      attractedFundingMln: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Выиграно конкурсов</label>
                <input
                  type="number"
                  min={0}
                  value={scenario.cooperationOutcomes.wonCompetitions}
                  onChange={(e) =>
                    onUpdateOutcomes({
                      ...scenario.cooperationOutcomes,
                      wonCompetitions: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Выполнено контрактов</label>
                <input
                  type="number"
                  min={0}
                  value={scenario.cooperationOutcomes.completedContracts}
                  onChange={(e) =>
                    onUpdateOutcomes({
                      ...scenario.cooperationOutcomes,
                      completedContracts: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Совм. внедрений</label>
                <input
                  type="number"
                  min={0}
                  value={scenario.cooperationOutcomes.jointDeployments}
                  onChange={(e) =>
                    onUpdateOutcomes({
                      ...scenario.cooperationOutcomes,
                      jointDeployments: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono tabular-nums"
                />
              </div>
            </div>

            <form
              onSubmit={handleCreateEdge}
              className="pt-3 border-t border-slate-200 space-y-2.5 text-xs"
            >
              <div className="font-semibold text-slate-800">Добавить связь в граф</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newSourceId}
                  onChange={(e) => setNewSourceId(e.target.value)}
                  className="px-2 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                >
                  {scenario.internalVertices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newTargetId}
                  onChange={(e) => setNewTargetId(e.target.value)}
                  className="px-2 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                >
                  {scenario.externalVertices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newTauType}
                  onChange={(e) => setNewTauType(e.target.value as InteractionType)}
                  className="px-2 py-1.5 border border-slate-200 rounded-md bg-slate-50"
                >
                  {ALL_INTERACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={newWeight}
                  onChange={(e) => setNewWeight(Number(e.target.value) || 0.5)}
                  title="Вес ребра"
                  className="px-2 py-1.5 border border-slate-200 rounded-md font-mono tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={newFunding}
                  onChange={(e) => setNewFunding(Number(e.target.value) || 0)}
                  title="Млн ₽"
                  className="px-2 py-1.5 border border-slate-200 rounded-md font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Добавить ребро с меткой τ_u(t)
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Section 6: Synergistic Effect S_u(t) = Q_u^{joint}(t) - Q_u^{ind}(t) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Синергетический эффект внешней кооперации:{' '}
              <MathFormula tex="S_u(t) = Q_u^{\text{joint}}(t) - Q_u^{\text{ind}}(t)" />
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Сопоставление фактического совместного результата с контрфактической базой (нормировано по масштабу)
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums">
            Средняя синергия:{' '}
            <span
              className={`font-semibold ${
                avgSynergy >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {avgSynergy >= 0 ? `▲ +${avgSynergy.toFixed(3)}` : `▼ ${avgSynergy.toFixed(3)}`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pl-5 pr-3 font-medium">Проект и партнёр</th>
                <th className="py-2.5 px-3 font-medium">Контрфактическая база</th>
                <th className="py-2.5 px-3 text-right font-medium">Совместно Q^joint</th>
                <th className="py-2.5 px-3 text-right font-medium">Без партнёра Q^ind</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Эффект S_u(t)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {scenario.synergyCases.map((sc) => {
                const sVal = (sc.qJoint - sc.qInd) * sc.scaleFactor;
                return (
                  <tr key={sc.id} className="hover:bg-slate-50">
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-slate-900">{sc.title}</div>
                      <div className="text-slate-500 mt-0.5">
                        {sc.partnerName} · {sc.interactionType} · масштаб {sc.scaleFactor.toFixed(2)}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">
                      {sc.counterfactualBasis}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.02}
                        value={sc.qJoint.toFixed(2)}
                        aria-label={`Q joint для ${sc.title}`}
                        onChange={(e) =>
                          onUpdateSynergyCase({
                            ...sc,
                            qJoint: Math.max(0, Math.min(1, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-16 text-right px-1.5 py-1 border border-slate-200 rounded font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.02}
                        value={sc.qInd.toFixed(2)}
                        aria-label={`Q ind для ${sc.title}`}
                        onChange={(e) =>
                          onUpdateSynergyCase({
                            ...sc,
                            qInd: Math.max(0, Math.min(1, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-16 text-right px-1.5 py-1 border border-slate-200 rounded font-mono tabular-nums"
                      />
                    </td>
                    <td
                      className={`py-3 pl-3 pr-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        sVal >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {sVal >= 0
                        ? `▲ +${sVal.toFixed(3)} (синергия)`
                        : `▼ ${sVal.toFixed(3)} (издержки)`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
