# Математическая постановка задачи оценки интеллектуального капитала вузов и корпоративных университетов

## 1. Исходные данные и обозначения

*Цель раздела:* описать классические вузы и корпоративные университеты в единой системе координат.

Оцениваемые организации делятся на отраслевые пулы $s \in S$:

$$
U(s) = U^{\text{acad}}(s) \sqcup U^{\text{corp}}(s),
$$

где $U^{\text{acad}}(s)$ — классические вузы, $U^{\text{corp}}(s)$ — корпоративные университеты и учебные центры.

Для каждой организации $u \in U(s)$ известны:
* **Учебные модули (курсы):** $C(u) = (c_1, \dots, c_N)$.
* **Технологические артефакты:** $D(u)$ — договоры НИОКР, репозитории кода, патенты, публикации, рабочие программы (РПД).
* **Контингент:** выборки студентов $G^{\text{stud}}(u)$, выпускников $G^{\text{grad}}(u)$ и преподавателей/практиков $G^{\text{fac}}(u)$ размерами $n^{\text{stud}}(u)$, $n^{\text{grad}}(u)$ и $n^{\text{fac}}(u)$.

**Базовые пространства:**
1. **Семантические векторы (эмбеддинги):** единичная сфера

$$
\mathbb{S}^{d-1} = \{\, v \in \mathbb{R}^d \colon \|v\|_2 = 1 \,\}.
$$

Отображение $e(x)$ переводит текст в вектор, а $V_{\text{target}} \in \mathbb{S}^{d-1}$ задаёт эталонный технологический профиль пула.
2. **Таксономия компетенций:** список $T = \{t_1, \dots, t_M\}$ с рыночными весами востребованности $\alpha(s) = (\alpha_1(s), \dots, \alpha_M(s))$, где $\alpha_m(s) \ge 0$ и $\sum_{m=1}^M \alpha_m(s) = 1$.

---

## 2. Базовые функции

*Цель раздела:* задать общие правила расчёта устаревания, приватности и масштаба.

1. **Учёт устаревания (временное дисконтирование).** Коэффициент свежести артефакта с годом обновления $y$ (при скорости устаревания $\lambda > 0$):
   $$\gamma(y) = \exp\bigl(-\lambda \max(0, y_{\text{curr}} - y)\bigr).$$

2. **Защита приватности ($K$-анонимность).** Скрытие метрики $x$, если выборка $n$ меньше порога $K = 10$:
   $$M_K(x, n) = \begin{cases} x, & n \ge K, \\ \varnothing, & n < K. \end{cases}$$

3. **Взвешенное среднее.** Для значений $\{z_i\}_{i \in I}$ и весов $\{w_i\}_{i \in I}$ ($\sum_{i \in I} w_i > 0$):
   $$\mathrm{Agg}(z, w; I) = \frac{\sum_{i \in I} w_i z_i}{\sum_{i \in I} w_i}.$$

4. **Переход от удельного качества к масштабу.** Перевод удельного показателя $R \ge 0$ в масштабный с учётом размера контингента $N \ge 0$:
   $$\Psi(R, N) = \ln(1 + N \cdot R).$$

---

## 3. Частные критерии оценки

*Цель раздела:* оценить качество, актуальность и согласованность интеллектуального капитала по шести критериям $J = \{\text{nov}, \text{qual}, \text{stud}, \text{grad}, \text{fac}, \text{coh}\}$.

### 3.1. Технологическая новизна и доказательность ($R_{\text{nov}}$)

Чтобы исключить накрутку дублирующимися курсами, каждому модулю $c_i \in C(u)$ присваивается коэффициент уникальности:

$$\nu(c_1) = 1, \qquad \nu(c_i) = 1 - \max_{1 \le k < i} \max\bigl(0, \langle e(c_i), e(c_k) \rangle\bigr), \quad i = 2, \dots, N.$$

Считаем соответствие курсов целевому профилю $S_{\text{sem}}(u)$ и силу доказательной базы $S_{\text{ev}}(u)$ (где $w_{\text{type}}(d) \in (0, 1]$ — вес типа источника, $\phi_{\text{ver}}(d) \in [\phi_0, 1]$ — коэффициент верификации, $E_0 > 0$ — норматив):

$$S_{\text{sem}}(u) = \frac{\sum_{c \in C(u)} \nu(c) \gamma(y_c) \max\bigl(0, \langle e(c), V_{\text{target}} \rangle\bigr)}{\sum_{c \in C(u)} \nu(c)}, \qquad S_{\text{ev}}(u) = \min\left(1, \frac{1}{E_0} \sum_{d \in D(u)} w_{\text{type}}(d)\,\phi_{\text{ver}}(d)\,\gamma(y_d)\right).$$

Итоговый критерий новизны с весом $\theta_{\text{sem}} \in (0, 1)$ и штрафом за устаревшие технологии $P_{\text{leg}}(u) \ge 0$:

$$R_{\text{nov}}(u) = \theta_{\text{sem}} S_{\text{sem}}(u) + (1 - \theta_{\text{sem}}) S_{\text{ev}}(u) - P_{\text{leg}}(u).$$

### 3.2. Качество учебных материалов ($R_{\text{qual}}$)

Оценивается по трём параметрам каждого курса $c$: структурной полноте $F_{\text{struct}}(c)$, доле практики $R_{\text{prac}}(c)$ и когнитивному уровню по Блуму $B_{\text{bloom}}(c)$ с весами $\eta_1 + \eta_2 + \eta_3 = 1$:

$$R_{\text{qual}}(u) = \frac{1}{|C(u)|} \sum_{c \in C(u)} \gamma(y_c) \Bigl(\eta_1 F_{\text{struct}}(c) + \eta_2 R_{\text{prac}}(c) + \eta_3 B_{\text{bloom}}(c)\Bigr).$$

### 3.3. Компетенции студентов ($R_{\text{stud}}$)

Учитывает итоговый уровень компетенций $\mu_{u,m}^{\text{out}}$, прирост относительно входа $\mu_{u,m}^{\text{in}}$ ($\delta_1 + \delta_2 = 1$) и долю проектных экзаменов $\rho_{\text{proj}}(u) \in [0, 1]$ с премией $\gamma_{\text{proj}} \in [0, 1]$:

$$R_{\text{stud}}(u) = M_K\left( \bigl(1 - \gamma_{\text{proj}} + \gamma_{\text{proj}}\rho_{\text{proj}}(u)\bigr) \sum_{m=1}^M \alpha_m(s) \Bigl[\delta_1 \mu_{u,m}^{\text{out}} + \delta_2 \max\bigl(0, \mu_{u,m}^{\text{out}} - \mu_{u,m}^{\text{in}}\bigr)\Bigr], \; n^{\text{stud}}(u) \right).$$

### 3.4. Компетенции выпускников ($R_{\text{grad}}$)

Удельный показатель (`per`) зависит от доли подтверждённых компетенций $g_{u,m} \in [0, 1]$ и оценки работодателей $\tau_{\text{ext}}(u) \in [\tau_0, 1]$. Масштабный показатель (`abs`) учитывает годовой выпуск $N_{\text{grad}}(u)$:

$$R_{\text{grad}}^{\text{per}}(u) = \tau_{\text{ext}}(u) \sum_{m=1}^M \alpha_m(s)\, g_{u,m}, \qquad R_{\text{grad}}^{\text{abs}}(u) = \Psi\bigl(R_{\text{grad}}^{\text{per}}(u),\, N_{\text{grad}}(u)\bigr),$$

$$R_{\text{grad}}(u) = M_K\bigl(R_{\text{grad}}^{\text{mode}}(u),\, n^{\text{grad}}(u)\bigr), \quad \text{mode} \in \{\text{per}, \text{abs}\}.$$

### 3.5. Потенциал преподавателей и практиков ($R_{\text{fac}}$)

Балансирует научную активность (доля профильных публикаций $\sigma_{\text{tech}}$, публикаций на человека $p_{\text{staff}}$) и долю практиков из индустрии $\sigma_{\text{ind}}$ при $\beta_1 + \beta_2 + \beta_3 = 1$:

$$R_{\text{fac}}^{\text{per}}(u) = \beta_1 \sigma_{\text{tech}}(u) + \beta_2 \frac{\Psi(1, p_{\text{staff}}(u))}{\Psi(1, P_{\text{max}})} + \beta_3 \sigma_{\text{ind}}(u),$$

$$R_{\text{fac}}^{\text{abs}}(u) = \Psi\bigl(\beta_1 \sigma_{\text{tech}}(u)\, p_{\text{staff}}(u) + \beta_3 \sigma_{\text{ind}}(u),\, n^{\text{fac}}(u)\bigr), \qquad R_{\text{fac}}(u) = M_K\bigl(R_{\text{fac}}^{\text{mode}}(u),\, n^{\text{fac}}(u)\bigr).$$

### 3.6. Внутренняя согласованность и сетевая интеграция ($R_{\text{coh}}$)

Пусть $K(u) \subseteq \{\text{LMS}, \text{Pub}, \text{Tech}\}$ — активные контуры знаний с центроидами $V_k(u) \in \mathbb{S}^{d-1}$. Если активных контуров не меньше двух ($|K(u)| \ge 2$), согласованность $C_{\text{align}}(u)$ равна среднему косинусному сходству между их парами (иначе $0$). С учётом доли сетевых программ $I_{\text{net}}(u) \in [0, 1]$ и веса $\kappa \in [0, 0.5]$:

$$C_{\text{align}}(u) = \frac{2}{|K(u)|(|K(u)| - 1)} \sum_{\{a,b\} \subset K(u)} \max\bigl(0, \langle V_a(u), V_b(u) \rangle\bigr), \qquad R_{\text{coh}}(u) = (1 - \kappa) C_{\text{align}}(u) + \kappa I_{\text{net}}(u).$$

---

## 4. Нормализация, итоговый индекс и устойчивость

*Цель раздела:* привести все критерии к шкале $[0, 100]$ без влияния выбросов и рассчитать рейтинг.

1. **Квантильное масштабирование.** Для каждого критерия $j \in J$ по всем доступным организациям пула $U_j(s) = \{u \in U(s) : R_j(u) \neq \varnothing\}$ рассчитывается балл (где $Q_{0.05}$ и $Q_{0.95}$ — 5-й и 95-й перцентили, $\varepsilon > 0$):

 ```math
\tilde{S}_j(u) = 100 \cdot \mathrm{clip}\left(
\frac{R_j(u) - Q_{0.05}(R_j)}{Q_{0.95}(R_j) - Q_{0.05}(R_j) + \varepsilon},\;
0,\; 1
\right).
```

3. **Интегральный индекс.** Если суммарный вес доступных критериев организации $J(u) = \{j \in J : R_j(u) \neq \varnothing\}$ достигает порога полноты ($\sum_{j \in J(u)} w_j \ge \tau_{\text{cov}}$), вычисляется итоговый индекс и ранг $r^{\text{mode}}(u; \mathbf{w})$:
   $$I^{\text{mode}}(u; \mathbf{w}) = \mathrm{Agg}\bigl(\tilde{S}(u), \mathbf{w};\, J(u)\bigr).$$

4. **Проверка устойчивости.** На $T = 400$ случайных наборах весов $\mathbf{w}^{(t)} \sim \mathrm{Dirichlet}(\mathbf{1})$ строится 90%-й доверительный интервал ранга:

```math
\mathrm{CI}_{90\%}(u) = \Bigl[\, Q_{0.05}\bigl(\{ r^{\text{mode}}(u;\mathbf{w}^{(t)}) \}_{t=1}^{T}\bigr),\;
Q_{0.95}\bigl(\{ r^{\text{mode}}(u;\mathbf{w}^{(t)}) \}_{t=1}^{T}\bigr) \,\Bigr].
```

---

## 5. Позиционирование в квадранте «Лидеры»

*Цель раздела:* определить координаты организации на карте рынка и выделить лидеров.

Координаты организации $u$ (ось $X$ — *Полнота видения*, ось $Y$ — *Способность исполнять*):

$$X(u; \mathbf{w}) = \mathrm{Agg}\bigl(\tilde{S}(u), \mathbf{w};\, \{\text{nov}, \text{qual}, \text{coh}\} \cap J(u)\bigr),$$

$$Y(u; \mathbf{w}) = \mathrm{Agg}\bigl(\tilde{S}(u), \mathbf{w};\, \{\text{stud}, \text{grad}, \text{fac}\} \cap J(u)\bigr).$$

Множество «Лидеры» $\mathcal{L}(s; \mathbf{w})$ при заданных порогах $X^{\ast}(s)$ и $Y^{\ast}(s)$:

```math
\mathcal{L}_s(\mathbf{w}) = \bigl\{ u \in U_s \mid X_u(\mathbf{w}) \ge X^{(s)} \wedge Y_u(\mathbf{w}) \ge Y^{(s)} \bigr\}
```

