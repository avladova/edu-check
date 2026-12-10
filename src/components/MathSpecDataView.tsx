import React, { useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { EduOrgScenario } from '../types/ic';
import { MathFormula } from './MathFormula';

interface MathSpecDataViewProps {
  scenario: EduOrgScenario;
  onImportScenario: (next: EduOrgScenario) => void;
  onResetAll: () => void;
}

const EQUATION_GROUPS: Array<{
  section: string;
  items: Array<{
    num: string;
    title: string;
    tex: string;
    note?: string;
    updated?: boolean;
  }>;
}> = [
  {
    section: '1. Состояние интеллектуального капитала',
    items: [
      {
        num: '(1)',
        title: 'Пятикомпонентный вектор состояния организации u в период t',
        tex: '\\mathbf{I}_u(t) = \\big[C_u(t),\\; T_u(t),\\; E_u(t),\\; P_u(t),\\; K_u(t)\\big]^\\mathsf{T} \\in [0, 1]^5',
        note: 'Векторная структура сохраняется в ходе анализа; интегральная оценка рассчитывается дополнительно, но не подменяет отдельные компоненты.',
      },
    ],
  },
  {
    section: '2. Формирование компетентностного капитала по группам участников',
    items: [
      {
        num: '(2)',
        title: 'Индивидуальный вектор компетенций участника',
        tex: '\\mathbf{c}_{ig}(t) = \\big(c_{ig1}(t),\\; c_{ig2}(t),\\; \\ldots,\\; c_{igp}(t)\\big), \\qquad i = 1, \\ldots, n_g(t), \\; k = 1, \\ldots, p',
      },
      {
        num: '(3)',
        title: 'Уточнённая формула агрегирования компетенций по множеству участников группы',
        tex: 'C_{ug}(t) = \\Phi_g\\Big(\\big\\{\\mathbf{c}_{ig}(t)\\big\\}_{i=1}^{n_g(t)}\\Big), \\qquad i = 1, \\ldots, n_g(t)',
        note: 'Уточнение: явно задано множество векторов участников и границы индекса i = 1, …, n_g(t); n_g(t) является верхней границей индексации, а не показателем степени.',
        updated: true,
      },
      {
        num: '(4)',
        title: 'Компетентностный капитал организации',
        tex: 'C_u(t) = \\sum_{g \\in G} \\mu_g(t)\\, C_{ug}(t), \\qquad \\sum_{g \\in G} \\mu_g(t) = 1',
        note: 'Ролевые веса μ_g(t) не отождествляются автоматически с численностью группы n_g(t).',
      },
    ],
  },
  {
    section: '3. Динамика: накопление, воспроизводство, трансформация и утрата',
    items: [
      {
        num: '(5)',
        title: 'Вектор приращений за период t',
        tex: '\\Delta \\mathbf{I}_u(t) = \\mathbf{G}_u(t) + \\mathbf{R}_u(t) + \\mathbf{A}_u(t) - \\mathbf{L}_u(t)',
        note: 'Чистый эффект трансформации A_u(t) формируется через матрицу потоков без двойного счёта; L_u(t) — вектор утрат капитала.',
      },
      {
        num: '(6)',
        title: 'Переход к следующему периоду',
        tex: '\\mathbf{I}_u(t+1) = \\mathbf{I}_u(t) + \\Delta \\mathbf{I}_u(t)',
      },
    ],
  },
  {
    section: '4. Связь скрытого состояния с цифровыми следами',
    items: [
      {
        num: '(7)',
        title: 'Оператор наблюдения и неполнота данных',
        tex: '\\mathbf{Y}_u(t) = \\mathbf{H}_u(t)\\,\\mathbf{I}_u(t) + \\mathbf{e}_u(t)',
        note: 'Отсутствие цифрового следа не означает отсутствие капитала; полнота данных оценивается отдельно.',
      },
    ],
  },
  {
    section: '5. Кооперационный капитал: граф внешних взаимодействий',
    items: [
      {
        num: '(8)',
        title: 'Уточнённый граф внешних взаимодействий с метками типов τ_u(t)',
        tex: '\\mathcal{G}_u(t) = \\big(V_u(t),\\; V_e(t),\\; E_u(t),\\; W_u(t),\\; \\tau_u(t)\\big)',
        note: 'Уточнение: обозначение L_u(t) заменено на τ_u(t) (типы взаимодействий: конкурс, грант, контракт, совместный проект, внедрение, публикация), чтобы не смешивать с вектором утрат L_u(t) из (5).',
        updated: true,
      },
      {
        num: '(9)',
        title: 'Оценка кооперационного капитала',
        tex: 'K_u(t) = \\Psi\\big(\\mathcal{G}_u(t),\\; \\mathbf{Q}_u(t)\\big)',
      },
    ],
  },
  {
    section: '6–9. Синергия, векторизация, потенциал развития и управление',
    items: [
      {
        num: '(10)',
        title: 'Синергетический эффект внешней кооперации',
        tex: 'S_u(t) = Q_u^{\\text{joint}}(t) - Q_u^{\\text{ind}}(t)',
      },
      {
        num: '(11)–(13)',
        title: 'Векторизация результатов, технологических инструментов и косинусная близость',
        tex: '\\mathbf{v}_r = \\mathrm{Emb}(d_r), \\quad a_{rk} = \\frac{\\mathbf{v}_r \\cdot \\mathbf{p}_k}{\\|\\mathbf{v}_r\\|\\,\\|\\mathbf{p}_k\\|}, \\quad \\mathbf{z}_j = \\mathrm{Emb}(s_j)',
      },
      {
        num: '(14)',
        title: 'Венчурный потенциал развития результата',
        tex: 'V_r = \\Theta(N_r, A_r, M_r, R_r, P_r)',
        note: 'Фактическая результативность, потенциал развития V_r и вероятность перехода к внедрению сохраняются как раздельные характеристики.',
      },
      {
        num: '(15)',
        title: 'Управляемое развитие при ограничениях и случайных факторах',
        tex: '\\mathbf{I}_u(t+1) = F\\big(\\mathbf{I}_u(t),\\; \\mathbf{Z}_u(t),\\; \\mathcal{G}_u(t),\\; \\xi_u(t)\\big)',
      },
    ],
  },
];

export const MathSpecDataView: React.FC<MathSpecDataViewProps> = ({
  scenario,
  onImportScenario,
  onResetAll,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(scenario, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `educapital_${scenario.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt) as EduOrgScenario;
      if (
        !parsed ||
        !Array.isArray(parsed.groups) ||
        !Array.isArray(parsed.graphEdges) ||
        !parsed.management
      ) {
        throw new Error('Ожидается JSON-файл структуры EduOrgScenario.');
      }
      onImportScenario(parsed);
      setStatusMessage(`Сценарий «${parsed.name}» успешно загружен.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Некорректный JSON.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Formal Mathematical Specification */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="border-b border-slate-200 pb-3.5">
          <h2 className="text-base font-semibold text-slate-900">
            Полная математическая постановка модели (формулы 1–15 с внесёнными уточнениями)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Воспроизводство, трансформация, кооперационный граф и векторный анализ интеллектуального капитала
          </p>
        </div>

        <div className="space-y-6">
          {EQUATION_GROUPS.map((grp) => (
            <div key={grp.section} className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">{grp.section}</h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {grp.items.map((eq) => (
                  <div
                    key={eq.num}
                    className={`p-4 space-y-1.5 ${
                      eq.updated ? 'bg-blue-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-900">
                        {eq.num} {eq.title}
                      </span>
                      {eq.updated && (
                        <span className="text-blue-800 font-medium">
                          Уточнённая нотация
                        </span>
                      )}
                    </div>
                    <MathFormula display tex={eq.tex} />
                    {eq.note && (
                      <p className="text-xs text-slate-600">{eq.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Methodological Caveats & Data Import/Export */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Методологические оговорки эмпирической реализации
          </h3>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
            <li>Единица анализа задана явно: участник, результат, проект, подразделение, организация.</li>
            <li>Правила нормирования учитывают различия в полноте цифровых следов <MathFormula tex="\mathbf{H}_u(t)" />.</li>
            <li>Фактическая результативность, потенциал развития <MathFormula tex="V_r" /> и вероятность внедрения разделены.</li>
            <li>Двойной счёт при переходе результатов между компонентами исключён матрицей потоков.</li>
            <li>В графе <MathFormula tex="\mathcal{G}_u(t)" /> типы связей <MathFormula tex="\tau_u(t)" /> и веса <MathFormula tex="W_u(t)" /> отделены от вектора утрат <MathFormula tex="\mathbf{L}_u(t)" />.</li>
            <li>Сценарные траектории на горизонте $t=0 \dots T$ представляются как модельные гипотезы при заданных управляющих воздействиях.</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Экспорт и импорт данных сценария (JSON)
            </h3>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Сбросить сценарии
            </button>
          </div>
          <p className="text-xs text-slate-600">
            Все вычисления выполняются локально в браузере. Изменения сценария автоматически сохраняются в локальном хранилище; вы можете выгрузить конфигурацию в JSON и загрузить обратно.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать сценарий (JSON)
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Загрузить JSON
              <input
                type="file"
                accept=".json"
                onChange={handleUploadJson}
                className="hidden"
              />
            </label>
          </div>
          {statusMessage && (
            <div className="text-xs text-emerald-700 font-medium">{statusMessage}</div>
          )}
          {errorMessage && (
            <div className="text-xs text-red-700 font-medium">{errorMessage}</div>
          )}
        </div>
      </div>
    </div>
  );
};
