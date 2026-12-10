import React, { useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import {
  ComponentKey,
  EduOrgScenario,
  ManagementControls,
  ObservationChannel,
  TrajectoryPoint,
} from '../types/ic';
import { ALL_COMPONENTS, COMPONENT_META } from '../lib/icModel';
import { MathFormula } from './MathFormula';

interface DynamicsViewProps {
  scenario: EduOrgScenario;
  trajectory: TrajectoryPoint[];
  budgetUtilizationRatio: number;
  requestedEffortMln: number;
  onUpdateManagement: (next: ManagementControls) => void;
  onUpdateFlow: (target: ComponentKey, source: ComponentKey, value: number) => void;
  onUpdateObservation: (comp: ComponentKey, next: ObservationChannel) => void;
  onResetScenario: () => void;
}

export const DynamicsView: React.FC<DynamicsViewProps> = ({
  scenario,
  trajectory,
  budgetUtilizationRatio,
  requestedEffortMln,
  onUpdateManagement,
  onUpdateFlow,
  onUpdateObservation,
  onResetScenario,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<number>(0);
  const [visibleComp, setVisibleComp] = useState<Record<ComponentKey, boolean>>({
    C: true,
    T: true,
    E: true,
    P: true,
    K: true,
  });
  const [showObservedOverlay, setShowObservedOverlay] = useState<boolean>(false);

  const t0 = trajectory[0];
  const tEnd = trajectory[trajectory.length - 1];
  const activePoint =
    trajectory.find((p) => p.period === selectedPeriod) ?? tEnd ?? t0;

  // SVG Chart dimensions
  const W = 720;
  const H = 340;
  const PAD_L = 48;
  const PAD_R = 24;
  const PAD_T = 24;
  const PAD_B = 40;

  const toX = (periodIdx: number) => {
    const maxP = Math.max(1, trajectory.length - 1);
    return PAD_L + (periodIdx / maxP) * (W - PAD_L - PAD_R);
  };
  const toY = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    return H - PAD_B - clamped * (H - PAD_T - PAD_B);
  };

  const bandPolygonPoints = useMemo(() => {
    if (trajectory.length < 2) return '';
    const upper = trajectory.map((pt, i) => `${toX(i)},${toY(pt.bandHigh)}`).join(' ');
    const lower = [...trajectory]
      .reverse()
      .map((pt, revIdx) => {
        const i = trajectory.length - 1 - revIdx;
        return `${toX(i)},${toY(pt.bandLow)}`;
      })
      .join(' ');
    return `${upper} ${lower}`;
  }, [trajectory]);

  const integralPath = useMemo(() => {
    return trajectory
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.integralIndex).toFixed(1)}`)
      .join(' ');
  }, [trajectory]);

  const mgmt = scenario.management;

  const toggleComp = (k: ComponentKey) => {
    setVisibleComp((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  return (
    <div className="space-y-6">
      {/* Top 5-Component Vector Strip */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Состояние интеллектуального капитала{' '}
              <MathFormula tex="\mathbf{I}_u(t) = [C_u(t), T_u(t), E_u(t), P_u(t), K_u(t)]^\mathsf{T}" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Компоненты нормированы к интервалу [0; 1] · Векторная структура сохраняется на всём горизонте моделирования
            </p>
          </div>
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            Горизонт: t = 0…{scenario.horizonPeriods} · Вспомог. индекс:{' '}
            <span className="font-semibold text-slate-900">
              {t0?.integralIndex.toFixed(3)} → {tEnd?.integralIndex.toFixed(3)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {ALL_COMPONENTS.map((comp) => {
            const meta = COMPONENT_META.find((m) => m.key === comp)!;
            const v0 = t0?.state[comp] ?? 0;
            const vEnd = tEnd?.state[comp] ?? 0;
            const diff = vEnd - v0;
            return (
              <div key={comp} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{meta.shortLabel}</span>
                  <span className="font-mono text-slate-700">
                    <MathFormula tex={meta.symbol} />
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
                    {v0.toFixed(2)}
                    <span className="text-slate-400 font-normal mx-1">→</span>
                    {vEnd.toFixed(2)}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-medium ${
                      diff > 0.005
                        ? 'text-emerald-700'
                        : diff < -0.005
                        ? 'text-red-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {diff >= 0 ? `▲ +${diff.toFixed(2)}` : `▼ ${diff.toFixed(2)}`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${vEnd * 100}%`, backgroundColor: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Two-Zone Workspace: Left Trajectory + Flow Decomposition, Right Controlled Development */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Trajectory SVG & Stock-Flow Table */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Траектория компонент и коридор случайных факторов <MathFormula tex="\xi_u(t)" />
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Нажмите на период на графике, чтобы разобрать баланс потоков и наблюдаемые следы
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowObservedOverlay((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showObservedOverlay
                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {showObservedOverlay ? 'Скрыть Y_u(t) следов' : 'Показать Y_u(t) следов'}
              </button>
            </div>

            {/* Component toggle controls */}
            <div className="flex flex-wrap items-center gap-2">
              {COMPONENT_META.map((m) => {
                const active = visibleComp[m.key];
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleComp(m.key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white border-slate-300 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-0.5 inline-block"
                      style={{ backgroundColor: active ? m.color : '#cbd5e1' }}
                    />
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* SVG Chart */}
            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-auto select-none"
                role="img"
                aria-label="График динамики компонент интеллектуального капитала"
              >
                {/* Horizontal grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                  const y = toY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={PAD_L}
                        y1={y}
                        x2={W - PAD_R}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                      />
                      <text
                        x={PAD_L - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="text-[10px] font-mono fill-slate-400"
                      >
                        {tick.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {/* Monte Carlo uncertainty band for integral index */}
                {bandPolygonPoints && (
                  <polygon
                    points={bandPolygonPoints}
                    fill="#1d4ed8"
                    fillOpacity="0.07"
                  />
                )}

                {/* Supplementary integral index dashed curve */}
                <path
                  d={integralPath}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Component lines */}
                {COMPONENT_META.map((m) => {
                  if (!visibleComp[m.key]) return null;
                  const pathD = trajectory
                    .map(
                      (pt, i) =>
                        `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.state[m.key]).toFixed(1)}`
                    )
                    .join(' ');
                  const obsPathD = trajectory
                    .map(
                      (pt, i) =>
                        `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.observedY[m.key]).toFixed(1)}`
                    )
                    .join(' ');

                  return (
                    <g key={m.key}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={m.color}
                        strokeWidth="2.2"
                      />
                      {showObservedOverlay && (
                        <path
                          d={obsPathD}
                          fill="none"
                          stroke={m.color}
                          strokeWidth="1.3"
                          strokeDasharray="2 3"
                          strokeOpacity="0.65"
                        />
                      )}
                      {trajectory.map((pt, i) => (
                        <circle
                          key={`${m.key}-${i}`}
                          cx={toX(i)}
                          cy={toY(pt.state[m.key])}
                          r={selectedPeriod === pt.period ? 4.5 : 3}
                          fill={m.color}
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Selected period vertical cursor & clickable columns */}
                {trajectory.map((pt, i) => {
                  const cx = toX(i);
                  const isSelected = selectedPeriod === pt.period;
                  return (
                    <g
                      key={pt.period}
                      className="cursor-pointer"
                      onClick={() => setSelectedPeriod(pt.period)}
                    >
                      <rect
                        x={cx - 22}
                        y={PAD_T}
                        width={44}
                        height={H - PAD_T - PAD_B}
                        fill="transparent"
                      />
                      {isSelected && (
                        <line
                          x1={cx}
                          y1={PAD_T}
                          x2={cx}
                          y2={H - PAD_B}
                          stroke="#0f172a"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                      )}
                      <text
                        x={cx}
                        y={H - 16}
                        textAnchor="middle"
                        className={`text-[10px] font-mono ${
                          isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                        }`}
                      >
                        t={pt.period}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-200 pt-3">
              <span>Пунктир — вспомогательный интегральный индекс с коридором 10–90%</span>
              <span className="font-mono tabular-nums">
                Выбран период: {activePoint?.label}
              </span>
            </div>
          </div>

          {/* Stock-Flow Balance (5)-(6) */}
          {activePoint && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Баланс приращений за период {activePoint.label}
                </h3>
                <div className="text-xs text-slate-600">
                  <MathFormula tex="\Delta \mathbf{I}_u(t) = \mathbf{G}_u(t) + \mathbf{R}_u(t) + \mathbf{A}_u(t) - \mathbf{L}_u(t)" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pl-5 pr-3 font-medium">Компонента</th>
                      <th className="py-2.5 px-3 text-right font-medium">Запас I(t)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Прирост G(t)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Воспр. R(t)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Трансф. A(t)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Утраты L(t)</th>
                      <th className="py-2.5 pl-3 pr-5 text-right font-medium">Итог ΔI(t)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                    {COMPONENT_META.map((m) => {
                      const k = m.key;
                      const d = activePoint.delta[k];
                      const a = activePoint.A[k];
                      return (
                        <tr key={k} className="hover:bg-slate-50">
                          <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-slate-900">
                            {m.shortLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-900 font-semibold">
                            {activePoint.state[k].toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-emerald-700">
                            +{activePoint.G[k].toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-blue-700">
                            +{activePoint.R[k].toFixed(3)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right ${
                              a >= 0 ? 'text-slate-700' : 'text-amber-700'
                            }`}
                          >
                            {a >= 0 ? `+${a.toFixed(3)}` : a.toFixed(3)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-red-700">
                            −{activePoint.L[k].toFixed(3)}
                          </td>
                          <td
                            className={`py-2.5 pl-3 pr-5 text-right font-semibold ${
                              d >= 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {d >= 0 ? `+${d.toFixed(3)}` : d.toFixed(3)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right: Controlled Development Z_u(t) & Anti-Double-Counting Flow Matrix */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-700" />
                  Управляемое развитие <MathFormula tex="\mathbf{Z}_u(t), \xi_u(t)" />
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  <MathFormula tex="\mathbf{I}_u(t+1) = F(\mathbf{I}_u(t), \mathbf{Z}_u(t), \mathcal{G}_u(t), \xi_u(t))" />
                </p>
              </div>
              <button
                type="button"
                onClick={onResetScenario}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Сброс
              </button>
            </div>

            {/* Budget bar */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Запрос портфеля воздействий vs бюджет</span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    budgetUtilizationRatio < 1 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {requestedEffortMln.toFixed(0)} / {mgmt.budgetLimitMln} млн ₽
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    budgetUtilizationRatio < 1 ? 'bg-amber-600' : 'bg-blue-700'
                  }`}
                  style={{
                    width: `${Math.min(100, (requestedEffortMln / Math.max(1, mgmt.budgetLimitMln)) * 100)}%`,
                  }}
                />
              </div>
              {budgetUtilizationRatio < 1 && (
                <div className="text-amber-700">
                  ▲ Ограничение бюджета: воздействия масштабированы на {(budgetUtilizationRatio * 100).toFixed(0)}%
                </div>
              )}
            </div>

            <div className="space-y-3">
              {[
                { key: 'competencyInvestment', label: 'Инвестиции в компетенции и кадры' },
                { key: 'rndGrantsSupport', label: 'Гранты и поддержка перспективных НИОКР' },
                { key: 'eduModernization', label: 'Обновление программ и ЦОР' },
                { key: 'infraAndLabs', label: 'Создание лабораторий и инфраструктуры' },
                { key: 'partnershipBuilding', label: 'Формирование внешних партнёрств' },
              ].map((ctrl) => {
                const val = mgmt[ctrl.key as keyof ManagementControls] as number;
                return (
                  <div key={ctrl.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor={`mgmt-${ctrl.key}`} className="text-slate-700 font-medium">
                        {ctrl.label}
                      </label>
                      <span className="font-mono tabular-nums text-slate-900">
                        {(val * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      id={`mgmt-${ctrl.key}`}
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={val}
                      onChange={(e) =>
                        onUpdateManagement({
                          ...mgmt,
                          [ctrl.key]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                );
              })}

              <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="mgmt-budget" className="text-slate-600">
                      Бюджет (млн)
                    </label>
                    <span className="font-mono tabular-nums">{mgmt.budgetLimitMln}</span>
                  </div>
                  <input
                    id="mgmt-budget"
                    type="range"
                    min={40}
                    max={220}
                    step={5}
                    value={mgmt.budgetLimitMln}
                    onChange={(e) =>
                      onUpdateManagement({
                        ...mgmt,
                        budgetLimitMln: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="mgmt-obs" className="text-slate-600">
                      Шок утраты <MathFormula tex="\mathbf{L}_u" />
                    </label>
                    <span className="font-mono tabular-nums">
                      {(mgmt.obsolescenceShock * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    id="mgmt-obs"
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={mgmt.obsolescenceShock}
                    onChange={(e) =>
                      onUpdateManagement({
                        ...mgmt,
                        obsolescenceShock: Number(e.target.value),
                      })
                    }
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="mgmt-vol" className="text-slate-600">
                      Риск <MathFormula tex="\xi_u(t)" />
                    </label>
                    <span className="font-mono tabular-nums">
                      ±{(mgmt.stochasticVolatility * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    id="mgmt-vol"
                    type="range"
                    min={0}
                    max={0.18}
                    step={0.01}
                    value={mgmt.stochasticVolatility}
                    onChange={(e) =>
                      onUpdateManagement({
                        ...mgmt,
                        stochasticVolatility: Number(e.target.value),
                      })
                    }
                    className="w-full accent-slate-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Flow Matrix (No Double Counting) */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Матрица трансформационных потоков (без двойного счёта)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Доля годового перехода из столбца (источник) в строку (приёмник) для расчёта чистого эффекта <MathFormula tex="\mathbf{A}_u(t)" />
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 text-left font-sans font-medium">В \ Из</th>
                    {ALL_COMPONENTS.map((s) => (
                      <th key={s} className="py-1.5 px-1.5 font-medium">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ALL_COMPONENTS.map((target) => (
                    <tr key={target}>
                      <td className="py-1.5 text-left font-semibold text-slate-800">{target}</td>
                      {ALL_COMPONENTS.map((source) => {
                        if (target === source) {
                          return (
                            <td key={source} className="py-1.5 px-1.5 text-slate-300">
                              —
                            </td>
                          );
                        }
                        const val = scenario.transformationFlows[target]?.[source] ?? 0;
                        return (
                          <td key={source} className="py-1 px-1">
                            <input
                              type="number"
                              min={0}
                              max={0.25}
                              step={0.01}
                              value={val}
                              aria-label={`Поток из ${source} в ${target}`}
                              onChange={(e) =>
                                onUpdateFlow(
                                  target,
                                  source,
                                  Math.max(0, Math.min(0.25, Number(e.target.value) || 0))
                                )
                              }
                              className="w-14 text-center py-1 px-1 border border-slate-200 rounded bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-700"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Observation Model Y_u(t) = H_u(t) I_u(t) + e_u(t) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Скрытое состояние и цифровые следы:{' '}
              <MathFormula tex="\mathbf{Y}_u(t) = \mathbf{H}_u(t)\mathbf{I}_u(t) + \mathbf{e}_u(t)" />
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Отсутствие цифрового свидетельства не означает отсутствие капитала: полнота данных оценивается отдельно
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pl-5 pr-3 font-medium">Компонента</th>
                <th className="py-2.5 px-3 font-medium">Источник цифровых следов</th>
                <th className="py-2.5 px-3 text-right font-medium">Скрытое I_u(t)</th>
                <th className="py-2.5 px-3 text-right font-medium">Полнота следа</th>
                <th className="py-2.5 px-3 text-right font-medium">Наблюдаемое Y_u(t)</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Разрыв наблюдения</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {scenario.observationChannels.map((ch) => {
                const meta = COMPONENT_META.find((m) => m.key === ch.component)!;
                const latent = activePoint?.state[ch.component] ?? 0;
                const observed = activePoint?.observedY[ch.component] ?? 0;
                const gap = observed - latent;
                return (
                  <tr key={ch.component} className="hover:bg-slate-50">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-900">
                      {meta.shortLabel}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{ch.indicatorName}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {latent.toFixed(3)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="range"
                          min={0.2}
                          max={1}
                          step={0.05}
                          value={ch.dataCompleteness}
                          aria-label={`Полнота данных для ${meta.label}`}
                          onChange={(e) =>
                            onUpdateObservation(ch.component, {
                              ...ch,
                              dataCompleteness: Number(e.target.value),
                            })
                          }
                          className="w-20 accent-blue-700 cursor-pointer"
                        />
                        <span className="font-mono tabular-nums w-9 text-right text-slate-700">
                          {(ch.dataCompleteness * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700 font-semibold">
                      {observed.toFixed(3)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 pr-5 text-right font-mono tabular-nums ${
                        Math.abs(gap) > 0.15 ? 'text-amber-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      {gap >= 0 ? `+${gap.toFixed(3)}` : gap.toFixed(3)}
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
