import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CompetencyGroupData,
  EduOrgScenario,
  GroupAggregationResult,
  ParticipantGroupKey,
  PhiAggregationParams,
} from '../types/ic';
import { MathFormula } from './MathFormula';

interface CompetencyViewProps {
  scenario: EduOrgScenario;
  cTotal: number;
  groupsResult: GroupAggregationResult[];
  normalizedMu: number[];
  onUpdateGroupWeight: (key: ParticipantGroupKey, muWeight: number) => void;
  onUpdatePhiParams: (next: PhiAggregationParams) => void;
  onUpdateParticipantScore: (
    groupKey: ParticipantGroupKey,
    participantId: string,
    compIndex: number,
    value: number
  ) => void;
  onAddParticipant: (groupKey: ParticipantGroupKey) => void;
  onRemoveParticipant: (groupKey: ParticipantGroupKey, participantId: string) => void;
}

export const CompetencyView: React.FC<CompetencyViewProps> = ({
  scenario,
  cTotal,
  groupsResult,
  normalizedMu,
  onUpdateGroupWeight,
  onUpdatePhiParams,
  onUpdateParticipantScore,
  onAddParticipant,
  onRemoveParticipant,
}) => {
  const [activeGroupKey, setActiveGroupKey] = useState<ParticipantGroupKey>('students');

  const activeGroupData: CompetencyGroupData | undefined = useMemo(
    () => scenario.groups.find((g) => g.key === activeGroupKey) ?? scenario.groups[0],
    [scenario.groups, activeGroupKey]
  );

  const activeGroupRes = useMemo(
    () => groupsResult.find((g) => g.key === activeGroupKey) ?? groupsResult[0],
    [groupsResult, activeGroupKey]
  );

  const phi = scenario.phiParams;

  const toggleCriticalIndex = (idx: number) => {
    const exists = phi.criticalIndices.includes(idx);
    const next = exists
      ? phi.criticalIndices.filter((i) => i !== idx)
      : [...phi.criticalIndices, idx].sort((a, b) => a - b);
    onUpdatePhiParams({ ...phi, criticalIndices: next });
  };

  return (
    <div className="space-y-6">
      {/* Clarified Formal Mathematical Specification Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Формирование компетентностного капитала по группам участников
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Уточнённая запись (3) явно задаёт множество векторов участников группы с границами индекса{' '}
              <MathFormula tex="i = 1, \ldots, n_g(t)" />, исключая неоднозначность интерпретации{' '}
              <MathFormula tex="n_g(t)" /> как показателя степени.
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Компетентностный капитал <MathFormula tex="C_u(t)" /></div>
            <div className="text-2xl font-semibold text-blue-700 font-mono tabular-nums mt-0.5">
              {cTotal.toFixed(3)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
            <div className="font-medium text-slate-800">
              Формула (3) — уточнённое агрегирование по множеству участников:
            </div>
            <MathFormula
              display
              tex="C_{ug}(t) = \Phi_g\Big(\big\{\mathbf{c}_{ig}(t)\big\}_{i=1}^{n_g(t)}\Big), \qquad \mathbf{c}_{ig}(t) = \big(c_{ig1}(t), \ldots, c_{igp}(t)\big)"
            />
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
            <div className="font-medium text-slate-800">
              Формула (4) — взвешивание по роли группы (независимо от <MathFormula tex="n_g(t)" />):
            </div>
            <MathFormula
              display
              tex="C_u(t) = \sum_{g \in G} \mu_g(t)\, C_{ug}(t), \qquad \sum_{g \in G} \mu_g(t) = 1"
            />
          </div>
        </div>
      </div>

      {/* Group Summary Cards + Weights mu_g(t) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Группы внутренних участников <MathFormula tex="g \in G" /> и ролевые веса <MathFormula tex="\mu_g(t)" />
          </h3>
          <span className="text-xs text-slate-500">
            Выберите группу для редактирования индивидуальных векторов <MathFormula tex="\mathbf{c}_{ig}(t)" />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pl-5 pr-3 font-medium">Группа g</th>
                <th className="py-2.5 px-3 text-right font-medium">Выборка / Штат</th>
                <th className="py-2.5 px-3 font-medium">Ролевой вес μ_g(t)</th>
                <th className="py-2.5 px-3 text-right font-medium">Средн. уровень</th>
                <th className="py-2.5 px-3 text-right font-medium">Покрытие крит.</th>
                <th className="py-2.5 px-3 text-right font-medium">Дополняемость</th>
                <th className="py-2.5 px-3 text-right font-medium">Неоднородн.</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Оценка C_ug(t)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {groupsResult.map((gr, idx) => {
                const rawGroup = scenario.groups[idx];
                const isSelected = gr.key === activeGroupKey;
                return (
                  <tr
                    key={gr.key}
                    onClick={() => setActiveGroupKey(gr.key)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-slate-900">{gr.name}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      n={gr.nParticipants} ({rawGroup.reportedHeadcount})
                    </td>
                    <td
                      className="py-3 px-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0.05}
                          max={0.6}
                          step={0.01}
                          value={rawGroup.muWeight}
                          aria-label={`Вес группы ${gr.name}`}
                          onChange={(e) =>
                            onUpdateGroupWeight(gr.key, Number(e.target.value))
                          }
                          className="w-24 accent-blue-700 cursor-pointer"
                        />
                        <span className="font-mono tabular-nums text-slate-900 w-10">
                          {(normalizedMu[idx] * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {gr.meanLevel.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {(gr.criticalCoverage * 100).toFixed(0)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                      {gr.complementarity.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700">
                      {gr.heterogeneity.toFixed(2)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums font-semibold text-blue-800">
                      {gr.cugScore.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Operator Phi_g Parameters + Active Group Participant Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Phi_g Operator Tuning */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Параметры функции агрегирования <MathFormula tex="\Phi_g" />
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Учёт среднего уровня, критических компетенций, взаимодополняемости, дефицитов и разброса
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { key: 'wLevel', label: 'Вес среднего уровня' },
              { key: 'wCritical', label: 'Вес критических компетенций' },
              { key: 'wComplement', label: 'Вес взаимодополняемости команды' },
              { key: 'wDispersionPenalty', label: 'Штраф за неоднородность (СКО)' },
              { key: 'wDeficitPenalty', label: 'Штраф за дефициты' },
              { key: 'criticalThreshold', label: 'Критический порог компетенции' },
            ].map((item) => {
              const val = phi[item.key as keyof PhiAggregationParams] as number;
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between">
                    <label htmlFor={`phi-${item.key}`} className="text-slate-700 font-medium">
                      {item.label}
                    </label>
                    <span className="font-mono tabular-nums text-slate-900">
                      {val.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id={`phi-${item.key}`}
                    type="range"
                    min={0}
                    max={item.key === 'criticalThreshold' ? 0.9 : 0.8}
                    step={0.02}
                    value={val}
                    onChange={(e) =>
                      onUpdatePhiParams({
                        ...phi,
                        [item.key]: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-700">
              Критически важные компетенции (нажмите для выбора):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenario.competencyNames.map((name, idx) => {
                const isCrit = phi.criticalIndices.includes(idx);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleCriticalIndex(idx)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer text-left ${
                      isCrit
                        ? 'bg-blue-50 border-blue-200 text-blue-800 font-medium'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    k={idx + 1}: {name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Participant Matrix {c_{ig}(t)}_{i=1}^{n_g(t)} */}
        {activeGroupData && activeGroupRes && (
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Множество векторов группы «{activeGroupData.name}»:{' '}
                  <MathFormula tex={`\\{\\mathbf{c}_{ig}(t)\\}_{i=1}^{${activeGroupData.participants.length}}`} />
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Верхняя граница индексации <MathFormula tex={`n_g(t) = ${activeGroupData.participants.length}`} /> · Измените оценки <MathFormula tex="c_{igk}(t) \in [0; 1]" />
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddParticipant(activeGroupData.key)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Добавить участника (n+1)
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pl-5 pr-3 font-medium min-w-[180px]">
                      Участник i=1…{activeGroupData.participants.length}
                    </th>
                    {scenario.competencyNames.map((cname, kIdx) => (
                      <th key={cname} className="py-2.5 px-2 text-center font-medium min-w-[92px]">
                        <div className="truncate max-w-[100px] mx-auto" title={cname}>
                          {cname}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          k={kIdx + 1}
                          {phi.criticalIndices.includes(kIdx) ? ' *' : ''}
                        </div>
                      </th>
                    ))}
                    <th className="py-2.5 pr-4 pl-2 text-right font-medium w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activeGroupData.participants.map((part, iIdx) => (
                    <tr key={part.id} className="hover:bg-slate-50">
                      <td className="py-2 pl-5 pr-3">
                        <div className="font-medium text-slate-900">{part.label}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          i = {iIdx + 1}
                        </div>
                      </td>
                      {scenario.competencyNames.map((_, kIdx) => {
                        const val = part.scores[kIdx] ?? 0;
                        return (
                          <td key={kIdx} className="py-2 px-2 text-center">
                            <input
                              type="number"
                              min={0}
                              max={1}
                              step={0.02}
                              value={val.toFixed(2)}
                              aria-label={`${part.label}, компетенция ${kIdx + 1}`}
                              onChange={(e) =>
                                onUpdateParticipantScore(
                                  activeGroupData.key,
                                  part.id,
                                  kIdx,
                                  Math.max(0, Math.min(1, Number(e.target.value) || 0))
                                )
                              }
                              className={`w-16 text-center py-1 px-1 font-mono tabular-nums border rounded focus:outline-none focus:ring-1 focus:ring-blue-700 ${
                                val >= phi.criticalThreshold
                                  ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                                  : val < 0.45
                                  ? 'border-amber-200 bg-amber-50/40 text-amber-900'
                                  : 'border-slate-200 bg-white text-slate-900'
                              }`}
                            />
                          </td>
                        );
                      })}
                      <td className="py-2 pr-4 pl-2 text-right">
                        <button
                          type="button"
                          disabled={activeGroupData.participants.length <= 1}
                          onClick={() => onRemoveParticipant(activeGroupData.key, part.id)}
                          title="Удалить участника"
                          className="p-1 text-slate-400 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200 font-mono tabular-nums text-xs">
                    <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-slate-700">
                      Среднее по компетенции <MathFormula tex="\bar{c}_{gk}" />
                    </td>
                    {activeGroupRes.competencyMeans.map((m, idx) => (
                      <td key={idx} className="py-2.5 px-2 text-center font-semibold text-slate-900">
                        {m.toFixed(2)}
                      </td>
                    ))}
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
