import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  EduOrgScenario,
  ScientificResultItem,
  VectorizedResultEvaluation,
} from '../types/ic';
import { MathFormula } from './MathFormula';

interface VectorizationViewProps {
  scenario: EduOrgScenario;
  evaluations: VectorizedResultEvaluation[];
  onUpdateResult: (next: ScientificResultItem) => void;
  onAddResult: (item: Omit<ScientificResultItem, 'id'>) => void;
}

export const VectorizationView: React.FC<VectorizationViewProps> = ({
  scenario,
  evaluations,
  onUpdateResult,
  onAddResult,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    evaluations[0]?.result.id ?? ''
  );
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newKind, setNewKind] = useState<ScientificResultItem['kind']>('НИОКР');

  const activeEval =
    evaluations.find((e) => e.result.id === selectedId) ?? evaluations[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;
    onAddResult({
      title: newTitle.trim(),
      kind: newKind,
      description: newDesc.trim(),
      year: scenario.basePeriod,
      noveltyN: 0.78,
      applicabilityM: 0.8,
      resourcesR: 0.65,
      practicalProofP: 0.55,
      factualOutputScore: 0.7,
      transitionProb: 0.6,
    });
    setNewTitle('');
    setNewDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Formal Spec Banner for Sections 7 & 8 */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="border-b border-slate-200 pb-3.5">
          <h2 className="text-base font-semibold text-slate-900">
            Векторизация результатов, технологический портфель и потенциал развития
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 max-w-4xl">
            Векторизация используется для извлечения содержательных характеристик цифровых следов, сопоставления с направлениями и ресурсами, а фактическая результативность, потенциал развития <MathFormula tex="V_r" /> и вероятность внедрения сохраняются раздельно.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-600 mb-1">Формулы (11)–(12) — близость направлению:</div>
            <MathFormula
              display
              tex="\mathbf{v}_r = \mathrm{Emb}(d_r), \quad a_{rk} = \frac{\mathbf{v}_r \cdot \mathbf{p}_k}{\|\mathbf{v}_r\|\,\|\mathbf{p}_k\|}"
            />
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-600 mb-1">Формула (13) — сопоставление с инструментами:</div>
            <MathFormula
              display
              tex="\mathbf{z}_j = \mathrm{Emb}(s_j), \quad \cos(\mathbf{v}_r, \mathbf{z}_j)"
            />
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-slate-600 mb-1">Формула (14) — венчурный потенциал развития:</div>
            <MathFormula
              display
              tex="V_r = \Theta(N_r, A_r, M_r, R_r, P_r)"
            />
          </div>
        </div>
      </div>

      {/* Results Table keeping Factual, Venture Potential V_r, and Transition Prob separate */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Портфель научных и технологических результатов (выберите строку для анализа)
          </h3>
          <span className="text-xs text-slate-500">
            Три раздельные метрики: Факт · Потенциал V_r · Вероятность внедрения
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pl-5 pr-3 font-medium">Результат r</th>
                <th className="py-2.5 px-3 font-medium">Ведущее направление k</th>
                <th className="py-2.5 px-3 text-right font-medium">Близость A_r</th>
                <th className="py-2.5 px-3 text-right font-medium">Обеспеченность z_j</th>
                <th className="py-2.5 px-3 text-right font-medium">Факт. результат</th>
                <th className="py-2.5 px-3 text-right font-medium">Потенциал V_r</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Вер-ть внедрения</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {evaluations.map((ev) => {
                const isSelected = activeEval?.result.id === ev.result.id;
                const gapAlert = ev.maxToolReadinessSim < 0.25 || ev.result.resourcesR < 0.5;
                return (
                  <tr
                    key={ev.result.id}
                    onClick={() => setSelectedId(ev.result.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-slate-900">{ev.result.title}</div>
                      <div className="text-slate-500 mt-0.5">
                        {ev.result.kind} · {ev.result.year}
                        {gapAlert && (
                          <span className="text-amber-700"> · требуются новые ресурсы</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{ev.bestDirectionName}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {ev.bestDirectionAlignment.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        ev.maxToolReadinessSim >= 0.35 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {ev.maxToolReadinessSim.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                      {ev.result.factualOutputScore.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-blue-800">
                      {ev.venturePotentialV.toFixed(2)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums text-slate-700">
                      {(ev.result.transitionProb * 100).toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Result Detail + Add Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {activeEval && (
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="border-b border-slate-200 pb-3.5">
              <div className="text-xs text-slate-500">
                {activeEval.result.kind} · {activeEval.result.year}
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                {activeEval.result.title}
              </h3>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="block font-medium text-slate-700">
                Текстовое описание <MathFormula tex="d_r" /> для пересчёта вектора{' '}
                <MathFormula tex="\mathbf{v}_r = \mathrm{Emb}(d_r)" />
              </label>
              <textarea
                rows={3}
                value={activeEval.result.description}
                onChange={(e) =>
                  onUpdateResult({ ...activeEval.result, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-semibold text-slate-800">
                  Косинусная близость <MathFormula tex="a_{rk}" /> к направлениям
                </div>
                {activeEval.directionAlignments.map((da) => (
                  <div key={da.directionId} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-700 truncate pr-2">{da.directionName}</span>
                      <span className="font-mono tabular-nums font-medium">
                        {da.cosineSim.toFixed(3)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full"
                        style={{ width: `${Math.min(100, da.cosineSim * 160)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-800">
                  Сопоставление с инструментами <MathFormula tex="\mathbf{z}_j = \mathrm{Emb}(s_j)" />
                </div>
                {activeEval.topToolMatches.map((tm) => (
                  <div key={tm.toolId} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-700 truncate pr-2">{tm.toolName}</span>
                      <span className="font-mono tabular-nums font-medium">
                        {tm.cosineSim.toFixed(3)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.min(100, tm.cosineSim * 160)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sliders for N_r, M_r, R_r, P_r */}
            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {[
                { key: 'noveltyN', label: 'Новизна N_r' },
                { key: 'applicabilityM', label: 'Применимость M_r' },
                { key: 'resourcesR', label: 'Ресурсы и партнёры R_r' },
                { key: 'practicalProofP', label: 'Подтверждённость P_r' },
              ].map((fld) => {
                const val = activeEval.result[fld.key as keyof ScientificResultItem] as number;
                return (
                  <div key={fld.key} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-700">{fld.label}</span>
                      <span className="font-mono tabular-nums">{val.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={val}
                      onChange={(e) =>
                        onUpdateResult({
                          ...activeEval.result,
                          [fld.key]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Right: Add new scientific result */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Добавить научный результат для векторизации
          </h3>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">Название результата</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Например: Прототип графовой модели уязвимостей"
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Тип артефакта</label>
              <select
                value={newKind}
                onChange={(e) =>
                  setNewKind(e.target.value as ScientificResultItem['kind'])
                }
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
              >
                <option value="НИОКР">НИОКР</option>
                <option value="публикация">публикация</option>
                <option value="патент">патент</option>
                <option value="прототип">прототип</option>
                <option value="методика">методика</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">
                Текстовое описание <MathFormula tex="d_r" /> (ключевые термины)
              </label>
              <textarea
                rows={4}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Например: кибербезопасность, аудит уязвимостей, LLM-агенты, защита данных, граф знаний"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Векторизовать и оценить потенциал
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
