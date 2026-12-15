# Harness v3.0 Architectural Specification: Financial Academic Research & Financial Econometrics

> **Track R2 Deliverable** · Target Runtime: Zero external npm dependencies, pure vanilla JS (ES2022), Browser + Node ≥ 20 + standalone offline `Findex.html`.  
> **Target Modules**: `studio/dist/analytics.js`, `empirical-methods.js`, `desk-tools.js`, `desk-files.js`, `desk-skills.js` *(new)*, `desk-harness.js`, `desk-agent.js`.  
> **Primary Sources Synthesized**: Local AERS library (`50-brycewang-aer-skills`, `67-econfin-workflow-toolkit/China-CF-study`, `69-Paper-WorkFlow/RIGOR.md`, `00-Full-empirical-analysis-skill_StatsPAI`, `40-py-econometrics-pyfixest`, `62-PHY041-claude-skill-citation-checker`, `eval-harness/lib/checks.py`) + frontier econometric literature & OSS (`pyfixest`, `did`/`csdid`, `diff-diff`, `linearmodels`, `statsmodels`, `arch`).

---

## 1. Current Capability Audit & Exact Gap Matrix

| Domain | Current Findex Implementation | Exact Gaps Blocking Top-Journal / Research-Grade Rigor |
|---|---|---|
| **Core Regression Engine** (`analytics.js:1153-1442`) | `fitLinearCore` supports HDFE alternating projections (`demeanVector`), Gram-Schmidt collinearity drop, 1-way `cluster` (CRV1), `hc1`, `hac` (Newey-West Bartlett), `classical`, BP test. | No **Petersen (2009) / CGM (2011) two-way clustering**; no **WLS weights** (`aweights`) in `demeanVector`/`fitLinearCore`; no **singleton FE pruning** (`fixef_rm="singleton"`); no **exact F-distribution tail** (uses Wilson-Hilferty $\chi^2$ approx for F-tests). |
| **Staggered DID & Causal Panel** (`analytics.js:2459-2662`) | `eventStudy` estimates TWFE relative-time dummies + joint pre-trend Wald test + prints a text warning (`staggeredCaveat`) when cohorts > 1. | No **Callaway-Sant'Anna (2021) `csdid`** (DR/OR/IPW + multiplier bootstrap); no **Sun-Abraham (2021) IW `sunab`**; no **Goodman-Bacon (2021)** forbidden-weight diagnostic. |
| **Endogeneity, Matching & Bounds** (`analytics.js:1796-1986`) | `regressIV` supports multi-IV 2SLS, OLS comparison, reduced form, DWH control function, Sargan J, Stock-Yogo 16.38. | No **Olea-Pflueger (2013) Effective F**; no **Anderson-Rubin (1949) weak-IV confidence set**; no **Oster (2019)** $\delta / \beta^*$ bounds or **Cinelli-Hazlett (2020) $RV$**; no **PSM** (Logit IRLS + caliper matching) or **Hainmueller (2012) Entropy Balancing**. |
| **Empirical Asset Pricing** (`analytics.js:1988-2196`) | `timeSeriesAnalysis` runs single-portfolio time-series factor OLS/HC1/HAC, DW, Ljung-Box Q, ARCH-LM, basic `'c'` ADF, Granger F, annualized alpha & IR. | No **Fama-MacBeth (1973)** cross-sectional regression + **Shanken (1992)** EIV correction; no **Portfolio Sorting (1D/2D VW/EW + HML)**; no **GRS (1989) exact multivariate F-test**; no **Market-Model Event Study (CAR / BHAR / Patell / BMP / Corrado)**; no **GARCH(1,1) QML**; no **Engle-Granger cointegration (MacKinnon 2010) + ECM**. |
| **Tables & Publication Deliverables** (`desk-files.js:199-231`) | `buildDocxTable` renders green-tinted zebra tables with `insideH` borders. `generateResearchCode` emits basic Stata `.do`. | No deterministic **esttab/etable-grade table builder** (Markdown + LaTeX `booktabs` body-only + Word **Three-Line Table 三线表**); `desk-files.js` lacks `tableStyle: "academic"` border contract. |
| **Skills, FactLedger & Auditor** (`desk-harness.js`, `desk-tools.js`) | `methods` is a flat 11-entry text blob; `FactLedger` records ONLY `quote`/`financials`/`market_intel`/`macro`/`finance`/`excerpt`; `auditDocument` has 8 finance/wealth checks. | **Zero econometric/empirical tool outputs recorded in `FactLedger`**; **zero econometric programmatic audit invariants** (stars vs p-values, N/R²/coef anchoring, TWFE trap, pre-trend causal discipline, weak-IV, log-point conversion, three-line table hygiene, DOI/citation verification); no **Academic Referee #2 Critic Persona**. |

---

## 2. Shared Pure-JS Mathematical Primitives (`analytics.js`)

Add four compact, zero-dependency primitives to `analytics.js` (reusing existing `logGamma`, `betaFraction`, `studentTail`, `invert`):

### 2.1 Exact F-Distribution Upper-Tail (`fTail(f, df1, df2)`)
$$P(F_{d_1,d_2} \ge f) = I_x\!\left(\frac{d_2}{2}, \frac{d_1}{2}\right), \quad x = \frac{d_2}{d_2 + d_1 f}$$
- Reuse existing regularized incomplete beta (`logGamma` + `betaFraction` symmetry branch at $x < (a+1)/(a+b+2)$).
- Edge cases: `f <= 0` → `1`; `!Number.isFinite(f)` → `0`; `df1 < 1 || df2 < 1` → `NaN`.
- Replaces `chiSquareTail(f * q, q)` in `eventStudy` (use $F(q, G-1)$ when clustered), `granger`, `grsTest`, and joint Wald tests.

### 2.2 Jacobi Symmetric Eigendecomposition (`jacobiEigenSymmetric(A, tol = 1e-12, maxIter = 100)`)
- For symmetric $k \times k$ matrix $A$ ($k \le 60$): iteratively zero largest off-diagonal $|a_{pq}|$ via Givens rotation angle $\theta = \frac{1}{2}\text{atan2}(2 a_{pq}, a_{qq} - a_{pp})$, accumulating eigenvectors $V$.
- Returns `{ values: Float64Array(k), vectors: number[k][k] }`.
- Used to enforce positive semidefiniteness (PSD) in Cameron-Gelbach-Miller (2011) two-way clustering: $\hat{V}^+ = V \,\text{diag}(\max(\lambda_j, 0))\, V'$.

### 2.3 Weighted HDFE & Singleton Pruning in `demeanVector` / `fitLinearCore`
1. **Singleton Pruning (`dropSingletons = true` when FE active)**: Iteratively drop observations belonging to any FE group of size 1 (matching `reghdfe` / `pyfixest(fixef_rm="singleton")`) until fixed point; return `singletonsDropped` in output and adjust `n` and `absorbedDF` accordingly.
2. **Observation Weights (`weights = null`)**: For positive analytic weights $w_i > 0$ (normalized to $\sum w_i = n$):
   - Weighted alternating projections in `demeanVector(values, groupsList, weights)`: group mean $\bar{v}_g = \frac{\sum_{i \in g} w_i v_i}{\sum_{i \in g} w_i}$.
   - Weighted Gram matrix $G = \sum_i w_i z_i z_i'$, RHS $r = \sum_i w_i z_i y_i$, residual $e_i = y_i - z_i' \hat{\beta}$, score $u_i = w_i z_i e_i$ in HC1/Cluster/HAC/Two-way meat matrices.
   - Edge cases: reject any $w_i < 0$ or `!Number.isFinite(w_i)`; drop rows with $w_i === 0$ prior to demeaning and report `zeroWeightDropped`.

### 2.4 Petersen (2009) / Cameron-Gelbach-Miller (2011) Two-Way Clustering (`seType: "twoway"`)
- **API addition**: `estimate` / `compare` / `eventStudy` / `regressIV` accept `cluster: "firm_id"` (1-way) OR `cluster: ["firm_id", "year"]` (auto-sets `seType: "twoway"` unless overridden).
- **Exact Formula**: Let $G_1, G_2, G_{12}$ be cluster counts along dim 1, dim 2, and intersection `(c1 \x1f c2)`. Compute sandwich covariance matrices:
  $$\hat{V}_d = c_d \cdot (X'X)^{-1} \left(\sum_{g=1}^{G_d} S_{d,g} S_{d,g}'\right) (X'X)^{-1}, \quad S_{d,g} = \sum_{i \in g} w_i x_i e_i$$
  with Stata/reghdfe/pyfixest small-sample adjustment $c_d = \frac{G_d}{G_d - 1} \frac{n - 1}{\text{df}_{\text{eff}}}$ (for $G_{12} = n$, $c_{12} = \frac{n}{n-1}\frac{n-1}{\text{df}_{\text{eff}}} = \frac{n}{\text{df}_{\text{eff}}}$, i.e., HC1).
  $$\hat{V}_{\text{twoway}} = \hat{V}_{1} + \hat{V}_{2} - \hat{V}_{12}$$
- **CGM Eigen-Clipping**: If any diagonal entry $\le 0$ or $\min \lambda(\hat{V}_{\text{twoway}}) < 0$, apply `jacobiEigenSymmetric` → clip $\lambda_j \leftarrow \max(\lambda_j, 0)$ → reconstruct $\hat{V}_{\text{twoway}}^+$, set flag `psdAdjusted: true`.
- **Degrees of freedom**: `effDf = Math.min(G1, G2) - 1`.
- **Edge cases**: If `G1 < 2` or `G2 < 2`, fall back to the valid 1-way cluster (or `hc1`) with explicit warning string `seFallbackWarning`.

---

## 3. Zero-Dependency Pure-JS Econometric & Academic-Finance Engines

All engines live in `studio/dist/analytics.js`, exposed through `empirical-methods.js` (`robustness`, `timeseries`, `assetPricing`, `formatRegTable`) and registered in `desk-tools.js`.

### 3.1 Staggered DID Suite: Callaway-Sant'Anna (2021), Sun-Abraham (2021) & Goodman-Bacon Diagnostic
**Entry**: `FinAnalytics.staggeredDid(dataset, cfg)` → exposed via `robustness({ kind: "csdid" | "sunab" | "bacon", ... })`.

#### A. Callaway & Sant'Anna (2021) (`kind: "csdid"`)
- **Input Schema**: `{ y, idCol, timeCol, eventTimeCol?, treatmentCol?, controls?: [], controlGroup?: "nevertreated"|"notyettreated", method?: "dr"|"reg"|"ipw", basePeriod?: "varying"|"universal", bootReps?: 500, pre?: 5, post?: 5, seed?: 202604 }`.
- **Math**:
  1. Identify each unit's first treatment period $G_i \in \{g_1, \dots, g_M, \infty\}$ ($\infty$ = never-treated). Validate no treatment reversal (if reversals detected, return explicit error/flag rather than silent bias).
  2. For each treated cohort $g$ and calendar period $t$:
     - Reference period $t_{\text{ref}}$: for $t \ge g$, $t_{\text{ref}} = g - 1$; for $t < g$, `basePeriod === "universal"` uses $g - 1$, `"varying"` uses $t - 1$.
     - Clean comparison set $C_{g,t}$: `nevertreated` $\Rightarrow G_i = \infty$; `notyettreated` $\Rightarrow G_i = \infty \text{ or } G_i > \max(t, g)$.
     - Restrict to balanced 2-period pair $(t_{\text{ref}}, t)$ with units $i \in \{G_i = g\} \cup C_{g,t}$; define $\Delta Y_i = Y_{i,t} - Y_{i,t_{\text{ref}}}$ and indicator $D_i = \mathbf{1}\{G_i = g\}$.
     - **No controls** (unconditional DiD): $\widehat{\text{ATT}}(g,t) = \bar{\Delta Y}_{D=1} - \bar{\Delta Y}_{D=0}$, with unit-level influence function:
       $$\psi_{i,g,t} = \frac{D_i}{\hat{p}_g}(\Delta Y_i - \bar{\Delta Y}_1) - \frac{1-D_i}{1-\hat{p}_g}(\Delta Y_i - \bar{\Delta Y}_0)$$
     - **With pre-treatment covariates $X_i$ (evaluated at $t_{\text{ref}}$) — Sant'Anna & Zhao (2020) Doubly Robust (`method: "dr"`)**:
       - Fit outcome regression on $C_{g,t}$: $\hat{m}_{0,g,t}(X_i) = X_i' \hat{\beta}_{0}$ via OLS of $\Delta Y_i$ on $[1, X_i]$ among $D_i=0$.
       - Fit propensity score $\hat{p}_{g,t}(X_i) = \Lambda(X_i' \hat{\gamma})$ via IRLS Logistic Regression (clipped to $[0.01, 0.99]$ for overlap safety); define control weight $w_{0,i} = \frac{\hat{p}_{g,t}(X_i)(1 - D_i)}{1 - \hat{p}_{g,t}(X_i)}$ normalized to $\sum w_{0,i} = 1$, and treated weight $w_{1,i} = D_i / \sum D_j$.
       - Estimator & Asymptotic Influence Function (including $\hat{\beta}_0, \hat{\gamma}$ estimation terms):
         $$\widehat{\text{ATT}}_{\text{DR}}(g,t) = \sum_i (w_{1,i} - w_{0,i})\big(\Delta Y_i - \hat{m}_{0,g,t}(X_i)\big)$$
         $$\psi_{i,g,t}^{\text{DR}} = N \Big[ w_{1,i}(\Delta Y_i - \hat{m}_0 - \widehat{\text{ATT}}) - w_{0,i}(\Delta Y_i - \hat{m}_0 - \bar{e}_0) - \hat{M}_0' \eta_{\beta,i} + \hat{M}_p' \eta_{\gamma,i} \Big]$$
         where $\eta_{\beta,i} = (X_0'X_0)^{-1} (1-D_i) X_i (\Delta Y_i - \hat{m}_0)$ and $\eta_{\gamma,i} = H_\gamma^{-1} X_i (D_i - \hat{p}_i)$.
  3. **Aggregations** (convex non-negative weights summing to 1):
     - **Dynamic Event Study $\theta_{\text{es}}(e)$** ($e = t - g \in [-\text{pre}, \text{post}]$): weighted by $w_{g,e} = \frac{N_g}{\sum_{g': (g', g'+e)\text{ valid}} N_{g'}}$.
     - **Overall Simple ATT**: $\theta_{\text{overall}} = \sum_{g, t \ge g} w_{g,t}^{\text{post}} \widehat{\text{ATT}}(g,t)$ with $w_{g,t}^{\text{post}} \propto N_g$.
     - **Cohort ATT $\theta_{\text{sel}}(g)$** and **Calendar ATT $\theta_{\text{cal}}(t)$**.
  4. **Inference**: Pointwise SE = $\sqrt{\frac{1}{N^2}\sum_{i=1}^N \psi_i^2}$ (clustered at unit $i$ automatically because $\psi_i$ is unit-level; if higher-level `clusterCol` given, sum $\psi_i$ within cluster first!). Simultaneous 95% uniform confidence band via **Mammen / Rademacher Multiplier Bootstrap** (`bootReps = 500`, deterministic PRNG `randomSource`): draw $\xi_i^{(b)} \in \{-1, +1\}$, compute $t_{\max}^{(b)} = \max_e \frac{|\frac{1}{N}\sum_i \xi_i^{(b)} \psi_{i,e}|}{\text{SE}_e}$, take 95th percentile $c_{0.95}^{\text{unif}}$.
- **Output Schema**: `{ estimator: "csdid", method, controlGroup, n, units, treatedUnits, controlUnits, cohorts, overallAtt: { coef, se, t, p, stars, ci95 }, dynamic: [{ relTime, coef, se, t, p, stars, ci95, uniformCi95, cohortsUsed }], groupTime: [{ g, t, relTime, att, se, p, nTreated, nControl }], byCohort: [...], preTrendJoint: { wald, f, df, p, passAt5Pct } }`.
- **Edge Cases**: Unbalanced panels handled per $(g,t)$ pair by requiring unit $i$ observed at BOTH $t_{\text{ref}}$ and $t$; warn if $<5$ treated or $<5$ control units in any $(g,t)$ cell; if no never-treated units exist, auto-switch `controlGroup` to `"notyettreated"` with warning and omit periods $\ge \max(g)$.

#### B. Sun & Abraham (2021) Interaction-Weighted Estimator (`kind: "sunab"`)
- **Math**:
  1. Control cohort $C$: never-treated units ($G_i = \infty$); if none exist, automatically use last-treated cohort ($G_i = g_{\max}$) and restrict sample to $t < g_{\max}$ (matching `fixest::sunab()`).
  2. Build saturated interaction dummies $D_{i,t}^{g,\ell} = \mathbf{1}\{G_i = g\} \cdot \mathbf{1}\{t - g = \ell\}$ for every treated cohort $g \notin C$ and relative time $\ell \in [-\text{pre}, \text{post}] \setminus \{\text{ref}\}$ (endpoints optionally binned).
  3. Estimate ONE HDFE regression via `fitLinearCore` with Unit FE + Time FE (+ optional `extraFE` & `controls`), `returnVcov: true`, clustered at `clusterCol || idCol` (supports two-way clustering!).
  4. For each horizon $\ell$, compute exact cohort sample-share weights among units observed at horizon $\ell$:
     $$w_{g,\ell} = \frac{N_{g,\ell}}{\sum_{g'} N_{g',\ell}}, \qquad \widehat{\text{ATT}}_{\text{IW}}(\ell) = \sum_g w_{g,\ell} \hat{\delta}_{g,\ell}$$
  5. **Exact Analytical Variance**: $\widehat{\text{Var}}(\widehat{\text{ATT}}_{\text{IW}}(\ell)) = w_\ell' \hat{V}_{\delta,\ell} w_\ell$ (extracted directly from `core.vcov`!). Joint pre-trend Wald/F test over $\ell < 0, \ell \neq \text{ref}$ using full transformed covariance $W_{\text{pre}} \hat{V}_\delta W_{\text{pre}}'$.
  6. **Overall Post-ATT**: weighted average of $\widehat{\text{ATT}}_{\text{IW}}(\ell)$ for $\ell \ge 0$ by treated-post cell counts $N_\ell$.
- **Output Schema**: `{ estimator: "sunab", controlCohort, n, entities, cohorts, overallAtt, periods: [{ relTime, coef, se, t, p, stars, ci95, cohortBreakdown: [{ g, weight, catt, se }] }], preTrendSummary: { prePeriodsChecked, significantAt5Pct, jointWald, jointF, jointP, jointPassAt5Pct } }`.

#### C. Goodman-Bacon (2021) 2×2 Weight Decomposition (`kind: "bacon"`)
- For balanced panel with staggered cohorts $g_1 < g_2 < \dots < g_K$ (and optional never-treated $U$), compute every canonical 2×2 DiD estimate $\hat{\beta}_{ab}^{2\times 2}$ and exact variance weight $s_{ab}$ (Goodman-Bacon 2021 Theorem 1):
  - **Treated vs Never-Treated** ($s_{kU} = n_k n_U \bar{D}_k(1-\bar{D}_k) / \widehat{V}^D$)
  - **Earlier vs Later Control (Clean)** ($s_{kl}^k = n_k n_l (\bar{D}_k - \bar{D}_l)(1 - \bar{D}_k) / \widehat{V}^D$)
  - **Later vs Earlier Treated (FORBIDDEN!)** ($s_{kl}^l = n_k n_l (\bar{D}_k - \bar{D}_l) \bar{D}_l / \widehat{V}^D$)
- Returns `{ twfeBeta, weightedSumCheck, categories: { treatedVsNever: { weight, avgBeta }, earlierVsLater: { weight, avgBeta }, laterVsEarlierForbidden: { weight, avgBeta } }, pairs: [...], forbiddenWeightPct, warning }`.
- **Edge case**: If panel is unbalanced, automatically restrict to balanced core subsample and report `balancedSubsetN` & `droppedForBalance`.

---

### 3.2 Weak-IV Robust Inference Upgrade (`regressIV` in `analytics.js`)
Extend existing `regressIV` (`analytics.js:1796-1986`) with two mandatory AER-grade diagnostics:

1. **Olea & Pflueger (2013) Effective F-Statistic (`effectiveF`)** (for 1 endogenous regressor, $K \ge 1$ instruments, heteroskedastic/clustered):
   - After partialling out FE and controls (via FWL), let $\tilde{Z}$ ($n \times K$) be orthogonalized instruments ($\tilde{Z}'\tilde{Z} = I_K$ via Gram-Schmidt/Cholesky), $\hat{\pi} = \tilde{Z}' \tilde{X}$, and $\hat{W}_2$ ($K \times K$) be the robust/clustered asymptotic variance of $\sqrt{n}\hat{\pi}$ (from `stage1.vcov`).
   - Exact formula:
     $$F_{\text{eff}} = \frac{\hat{\pi}' \hat{\pi}}{\text{tr}(\hat{W}_2 / n)} = \frac{\|\hat{\pi}\|^2}{\sum_{j=1}^K \text{SE}_{\text{rob}}(\hat{\pi}_j)^2}$$
     (reduces identically to cluster-robust $t^2$ when $K=1$; strictly differs from Cragg-Donald F when $K>1$ under heteroskedasticity/clustering!).
   - Compare against Olea-Pflueger 10% worst-case Nagar-bias critical value ($23.11$ for $K=1$, conservative upper bound $37.42$ at $\tau=5\%$).

2. **Anderson-Rubin (1949) Exact Weak-IV-Robust Test & 95% Confidence Set (`andersonRubin`)** (single endogenous $X$, $K \ge 1$ instruments):
   - Null $H_0: \beta = \beta_0$: form $U(\beta_0) = \tilde{Y} - \beta_0 \tilde{X}$ and test $\gamma = 0$ in $U(\beta_0) = \tilde{Z}\gamma + \eta$ using robust/clustered Wald stat $W_{\text{AR}}(\beta_0) = \hat{\gamma}(\beta_0)' \hat{V}_{\gamma}(\beta_0)^{-1} \hat{\gamma}(\beta_0) / K$.
   - **Analytical Exact Inversion for $K = 1$** (zero grid error!): Let $z_i = \tilde{Z}_i$, $a_i = z_i \tilde{Y}_i$, $b_i = z_i \tilde{X}_i$. Under cluster grouping $g=1\dots G$, define cluster sums $A_g = \sum_{i\in g} a_i, B_g = \sum_{i\in g} b_i$, $A = \sum A_g, B = \sum B_g$, $S_{AA} = \sum A_g^2, S_{AB} = \sum A_g B_g, S_{BB} = \sum B_g^2$, scaling factor $c = \frac{G}{G-1}\frac{n-1}{\text{df}}$ (or HC1 $n/\text{df}$), critical threshold $q = t_{\text{df}, 0.975}^2$.
   - The AR acceptance set $\frac{(A - \beta B)^2}{c(S_{AA} - 2\beta S_{AB} + \beta^2 S_{BB})} \le q$ is the **exact quadratic inequality**:
     $$\underbrace{(B^2 - q c S_{BB})}_{\alpha_2} \beta^2 - 2\underbrace{(AB - q c S_{AB})}_{\alpha_1} \beta + \underbrace{(A^2 - q c S_{AA})}_{\alpha_0} \le 0$$
     - If $\alpha_2 > 0$ and $\Delta = \alpha_1^2 - \alpha_2 \alpha_0 \ge 0$: **bounded interval** $[r_1, r_2]$!
     - If $\alpha_2 < 0$ and $\Delta > 0$: **disjoint union of two rays** $(-\infty, r_1] \cup [r_2, +\infty)$ (unbounded — classic weak-IV signature!).
     - If $\alpha_2 \le 0$ and $\Delta \le 0$: **entire real line** $(-\infty, +\infty)$ (completely uninformative instrument!).
   - For $K > 1$: report AR F-stat at $\beta_0 = 0$ (`arAtZero: { fStat, p }`) + 200-point grid inversion centered on $\hat{\beta}_{\text{2SLS}} \pm 8\,\text{SE}$.
- **Output additions to `regressIV`**: `{ effectiveF, oleaPflueger10Pct: 23.11, passesOleaPflueger10, andersonRubin: { fAtZero, pAtZero, ci95Type: "bounded"|"disjoint_unbounded"|"real_line"|"empty", ci95: [[lo, hi], ...] } }`.

---

### 3.3 Oster (2019) OVB Bounds & Cinelli-Hazlett (2020) Robustness Value
**Entry**: `FinAnalytics.osterBounds(dataset, cfg)` → exposed via `robustness({ kind: "oster", y, x, controls, entity?, time?, extraFE?, rMax?, rMaxMultiplier?: 1.3, delta?: 1.0, betaNull?: 0 })`.

- **Math (Oster 2019, JBES)**:
  1. Fit **short (uncontrolled)** regression on the exact complete sample (including FE if FE are treated as unrelated baseline controls `feInBaseline: true`, or pure `Y ~ X` when `feInBaseline: false`): obtain $\dot{\beta}, \dot{R}^2$.
  2. Fit **controlled** regression (`Y ~ X + controls (+ FE)`): obtain $\tilde{\beta}, \tilde{R}^2, \text{SE}(\tilde{\beta}), t_{\tilde{\beta}}, \text{df}$.
  3. Set $R_{\max} = \text{rMax} ?? \min(1, 1.3 \cdot \tilde{R}^2)$ (Oster 2019 recommended rule; also evaluate sensitivity grid `[min(1, 1.3*R_tilde), min(1, 1.5*R_tilde), 1.0]`).
  4. **Proportional-Selection Approximation (Oster Eq. 6)**:
     $$\beta^*_{\text{approx}}(\delta, R_{\max}) = \tilde{\beta} - \delta (\dot{\beta} - \tilde{\beta}) \frac{R_{\max} - \tilde{R}^2}{\tilde{R}^2 - \dot{R}^2}, \qquad \delta_{\text{approx}}(\beta_0) = \frac{(\tilde{\beta} - \beta_0)(\tilde{R}^2 - \dot{R}^2)}{(\dot{\beta} - \tilde{\beta})(R_{\max} - \tilde{R}^2)}$$
  5. **Exact Oster (2019) Proposition 1 Formula (matching Stata `psacalc`)**:
     Let $\sigma_y^2 = \text{Var}(Y)$, $\sigma_x^2 = \text{Var}(X)$ (after baseline FE demeaning), $\tau_x = \text{Var}(\tilde{X})$ (residual variance of $X$ after projecting out controls $W$), $\nu = \tilde{\beta} - \beta_0$:
     $$\delta_{\text{exact}}(\beta_0) = \frac{\nu (\tilde{R}^2 - \dot{R}^2)\sigma_y^2 \tau_x + \nu \sigma_x^2 \tau_x (\dot{\beta} - \tilde{\beta})^2 + 2 \nu^2 (\tau_x (\dot{\beta}-\tilde{\beta}) \sigma_x^2) + \nu^3 (\tau_x \sigma_x^2 - \tau_x^2)}{(R_{\max} - \tilde{R}^2)\sigma_y^2 (\dot{\beta}-\tilde{\beta})\sigma_x^2 + \nu (R_{\max}-\tilde{R}^2)\sigma_y^2 (\sigma_x^2 - \tau_x) + \nu^2 (\tau_x (\dot{\beta}-\tilde{\beta})\sigma_x^2) + \nu^3(\tau_x \sigma_x^2 - \tau_x^2)}$$
     *(Note: at $\beta_0 = 0$, both $\delta_{\text{exact}}$ and $\delta_{\text{approx}}$ are returned; exact $\beta^*(\delta=1, R_{\max})$ solved as the real root of the cubic closest to $\tilde{\beta}$ via damped Newton-Raphson / Cardano!)*
  6. **Cinelli & Hazlett (2020) Partial-$R^2$ & Robustness Value** (works even when $\tilde{R}^2 \approx \dot{R}^2$ where Oster blows up!):
     $$R^2_{Y \sim D \mid X} = \frac{t^2}{t^2 + \text{df}}, \quad f_D = \sqrt{\frac{R^2_{Y \sim D \mid X}}{1 - R^2_{Y \sim D \mid X}}}, \quad RV_{q=1} = \frac{1}{2}\left(\sqrt{f_D^4 + 4 f_D^2} - f_D^2\right)$$
     and significance threshold $f_{D,\alpha} = \max(0, f_D - t_{\text{crit}}/\sqrt{\text{df}})$, $RV_{q=1,\alpha=0.05} = \frac{1}{2}(\sqrt{f_{D,\alpha}^4 + 4 f_{D,\alpha}^2} - f_{D,\alpha}^2)$.
- **Output Schema**: `{ n, short: { beta, r2 }, controlled: { beta, se, t, p, r2 }, rMax, delta: { exact, approx, passesThreshold1: Math.abs(exact) >= 1 || exact < 0 }, betaStar: { exact, approx, identifiedSet: [lo, hi], excludesZero }, sensitivityGrid: [{ rMax, deltaExact, betaStarExact, excludesZero }], cinelliHazlett: { partialR2, rvQ1, rvQ1Alpha05 } }`.
- **Edge Cases**: If $\tilde{R}^2 \le \dot{R}^2 + 10^{-8}$ (controls add zero explanatory power), return `osterUndefinedReason: "controls_no_r2_gain"` and highlight `cinelliHazlett` instead of dividing by zero; if $\delta < 0$ (controls push $\tilde{\beta}$ *away* from 0), explicitly interpret as "adding controls strengthens the estimate; selection on unobservables would have to operate in the opposite direction to eliminate the effect".

---

### 3.4 Propensity Score Matching (PSM) & Hainmueller (2012) Entropy Balancing
**Entry**: `FinAnalytics.psmMatch(dataset, cfg)` & `FinAnalytics.entropyBalance(dataset, cfg)` → exposed via `robustness({ kind: "psm" | "ebalance", ... })`.

#### A. Pure-JS Logistic Regression (IRLS) + PSM (`kind: "psm"`)
- **Input Schema**: `{ y, treatment, covariates: [], controls?: [], entity?, time?, cluster?, seType?, k?: 1, caliper?: null, withReplacement?: true, commonSupport?: true, exactBy?: "" }`.
- **Math**:
  1. Standardize covariates $\tilde{X}_{ij} = (X_{ij} - \bar{X}_j) / s_j$ (keep intercept). Solve MLE $\max_\gamma \sum_i [D_i \ln p_i + (1-D_i)\ln(1-p_i)] - \frac{\lambda}{2}\|\gamma_{-0}\|^2$ ($\lambda = 10^{-6}$ ridge guard against quasi-complete separation) via Newton-Raphson IRLS:
     $$W = \text{diag}(p_i(1-p_i)), \quad \gamma^{(m+1)} = \gamma^{(m)} + (X'WX + \lambda I)^{-1} X'(D - p)$$
     (converges to $\|\Delta \gamma\|_\infty < 10^{-9}$ in <15 steps).
  2. Propensity score $\hat{e}_i = \Lambda(X_i' \hat{\gamma})$, logit propensity $\ell_i = \ln(\hat{e}_i / (1-\hat{e}_i))$.
  3. Default caliper = $0.2 \cdot \text{SD}(\ell)$ (Austin 2011 optimal caliper) unless user supplies numeric `caliper` on probability scale. Optional `commonSupport`: drop treated units outside $[\min_{C} \hat{e}_i, \max_{C} \hat{e}_i]$. Optional `exactBy` (e.g. `year` or `industry#year` for panel PSM-DID!).
  4. 1:$k$ nearest-neighbor matching (with replacement by default, assigning weight $1/m_i$ to each of $m_i \le k$ matched controls; aggregate control weight $w_j = \sum_{i \in T: j \in M(i)} 1/m_i$).
  5. **Balance Diagnostics** (Pre vs Post): for each covariate $c$,
     $$\text{SMD}_c = \frac{\bar{X}_{T,c} - \bar{X}_{C,c}}{\sqrt{(s_{T,c}^2 + s_{C,c}^2)/2}} \times 100\%, \qquad \text{VR}_c = \frac{s_{T,c}^2}{s_{C,c}^2}$$
     plus **Rubin's B** (standardized difference of linear propensity score means, target `< 25%`) and **Rubin's R** (ratio of linear PS variances, target `[0.5, 2.0]`).
  6. **Post-Match Outcome Estimation**: Weighted regression (`fitLinearCore` with `weights`) of $Y$ on $D$ (+ optional `controls` & FE for PSM-DID!) on matched sample.
- **Output Schema**: `{ nTotal, nTreated, nMatchedTreated, nMatchedControl, unmatchedTreated, logitPseudoR2, caliperUsed, balance: [{ field, preSmdPct, postSmdPct, biasReductionPct, preVr, postVr, balanced10Pct }], rubinB, rubinR, att: { coef, se, t, p, stars, ci95, n }, matchRatePct }`.

#### B. Hainmueller (2012) Entropy Balancing (`kind: "ebalance"`)
- **Input Schema**: `{ y, treatment, covariates: [], moments?: 1|2, controls?: [], entity?, time?, cluster?, seType?, tol?: 1e-7, maxIter?: 200 }`.
- **Math (Dual Convex Problem — Hainmueller 2012, Political Analysis)**:
  1. Construct standardized moment matrix $C$ ($N_0 \times M$) for control units ($D_i = 0$): for `moments=1`, $c_{ij} = \tilde{X}_{ij}$; for `moments=2`, append centered squares $(\tilde{X}_{ij} - \mu_{T,j})^2$ (omitting binary variables from 2nd moment). Target treated moment vector $m_T \in \mathbb{R}^M$.
  2. Base weights $q_i = 1 / N_0$. Entropy-minimizing control weights $w_i(Z) = \frac{q_i \exp(-Z' c_i)}{\sum_{k \in C} q_k \exp(-Z' c_k)}$ solve the strictly convex unconstrained dual:
     $$\min_{Z \in \mathbb{R}^M} L(Z) = \ln\!\left(\sum_{i \in C} q_i \exp(-Z' c_i)\right) + Z' m_T$$
  3. Exact gradient & Hessian (log-sum-exp stabilized against overflow!):
     $$g(Z) = m_T - \sum_{i \in C} w_i(Z) c_i, \qquad H(Z) = \sum_{i \in C} w_i(Z) (c_i - \bar{c}_w)(c_i - \bar{c}_w)'$$
  4. Damped Newton-Raphson step $\Delta Z = -(H + 10^{-8} I)^{-1} g$ with backtracking Armijo line search ($s \in \{1, 0.5, 0.25, \dots\}$ until $L(Z + s\Delta Z) < L(Z) + 10^{-4} s g'\Delta Z$). Stop when $\|g\|_\infty < \text{tol}$.
  5. Scale control weights so $\sum_{i \in C} w_i = N_1$ (treated weights $= 1$), compute Effective Sample Size $N_{\text{eff},0} = (\sum_{i\in C} w_i)^2 / \sum_{i\in C} w_i^2$, max weight share, and run weighted outcome regression (`fitLinearCore(..., { weights })`).
- **Output Schema**: `{ converged, iterations, maxMomentError, moments, nTreated, nControl, controlEffN, maxControlWeightRatio, balance: [{ field, moment, treatedTarget, controlPre, controlPost, smdPrePct, smdPostPct }], weightedEstimate: { coef, se, t, p, stars, ci95, n, r2 } }`.
- **Edge Cases**: If treated mean lies outside convex hull of control covariates (no exact solution exists), Newton step stalls → return `converged: false` with diagnostic identifying the non-overlapping covariate rather than infinite weights!

---

### 3.5 Fama-MacBeth (1973) Cross-Sectional Regression + Shanken (1992) Correction
**Entry**: `FinAnalytics.famaMacBeth(dataset, cfg)` → exposed via `assetPricing({ kind: "famaMacBeth", ... })`.

- **Input Schema**: `{ y, idCol, timeCol, x: [], mode?: "characteristics"|"twoPass", hacLags?: null, shanken?: true, minObsPerPeriod?: 10, minPeriodsPerAsset?: 24, winsorPct?: 0 }`.
- **Math**:
  1. **Mode 1 (`"characteristics"` — Fama-MacBeth with firm characteristics $X_{i,t}$)**:
     - For each period $t = 1 \dots T$ with $N_t \ge \text{minObsPerPeriod}$, run cross-sectional OLS $Y_{i,t} = \gamma_{0,t} + \sum_{k=1}^K \gamma_{k,t} X_{i,k,t} + \varepsilon_{i,t}$ → record vector $\hat{\gamma}_t \in \mathbb{R}^{K+1}$ and $R_t^2$.
  2. **Mode 2 (`"twoPass"` — Factor Risk Premia with Shanken 1992 EIV)**:
     - **Pass 1** (Time-series per asset $i$ with $T_i \ge \text{minPeriodsPerAsset}$): regress $R_{i,t}^e = \alpha_i + \beta_i' F_t + e_{i,t}$ to obtain $N \times K$ loading matrix $\hat{B}$ and factor covariance $\hat{\Sigma}_F = \frac{1}{T-1}\sum_t (F_t - \bar{F})(F_t - \bar{F})'$.
     - **Pass 2** (Cross-sectional per period $t=1\dots T$): regress $R_{i,t}^e = \lambda_{0,t} + \lambda_t' \hat{\beta}_i + \eta_{i,t}$ → record $\hat{\lambda}_t \in \mathbb{R}^{K+1}$.
  3. **Time-Series Aggregation & 3 Standard Error Variants**:
     - Point estimate: $\bar{\lambda} = \frac{1}{T}\sum_{t=1}^T \hat{\lambda}_t$.
     - **FM Standard Error**: $\widehat{V}_{\text{FM}} = \frac{1}{T(T-1)} \sum_{t=1}^T (\hat{\lambda}_t - \bar{\lambda})(\hat{\lambda}_t - \bar{\lambda})'$.
     - **Newey-West HAC FM Standard Error** (Bartlett kernel, default $L = \lfloor 4(T/100)^{2/9} \rfloor$ on the series $u_t = \hat{\lambda}_t - \bar{\lambda}$):
       $$\widehat{V}_{\text{FM-NW}} = \frac{1}{T^2} \left[\sum_{t=1}^T u_t u_t' + \sum_{j=1}^L \left(1 - \frac{j}{L+1}\right) \sum_{t=j+1}^T (u_t u_{t-j}' + u_{t-j} u_t')\right] \frac{T}{T-1}$$
     - **Shanken (1992) EIV-Corrected Variance (`mode === "twoPass"`)**:
       Let $\hat{c}_{\text{Shanken}} = \bar{\lambda}_F' \hat{\Sigma}_F^{-1} \bar{\lambda}_F$ (squared Sharpe ratio of estimated factor premia, where $\bar{\lambda}_F$ excludes the intercept $\bar{\lambda}_0$):
       $$\widehat{V}_{\text{Shanken}} = (1 + \hat{c}_{\text{Shanken}}) \left(\widehat{V}_{\text{FM}} - \frac{1}{T}\tilde{\Sigma}_F\right) + \frac{1}{T}\tilde{\Sigma}_F$$
       where $\tilde{\Sigma}_F = \begin{pmatrix} 0 & 0 \\ 0 & \hat{\Sigma}_F \end{pmatrix}$ (using Shanken 1992 Theorem 1 exact decomposition; equivalently on residual variance $\hat{\Sigma}_e$ when balanced: $\frac{1}{T}[(1+\hat{c})(B'B)^{-1}B'\hat{\Sigma}_e B(B'B)^{-1} + \tilde{\Sigma}_F]$ — compute exact matrix form from Pass 1 residuals when panel is balanced and fall back to FM-difference floor $\max(\widehat{V}_{\text{FM}}, \widehat{V}_{\text{Shanken}})$ when unbalanced!).
- **Output Schema**: `{ mode, periodsUsed, avgObsPerPeriod, avgR2, avgAdjR2, hacLags, shankenFactor: 1+c, terms: [{ name, coef, seFM, tFM, pFM, seNW, tNW, pNW, starsNW, ...(twoPass ? { seShanken, tShanken, pShanken, starsShanken } : {}), ci95NW }] }`.

---

### 3.6 Portfolio Sorting (1D / 2D) & Gibbons-Ross-Shanken (1989) GRS Test
**Entry**: `FinAnalytics.portfolioSort(dataset, cfg)` & `FinAnalytics.grsTest(dataset, cfg)` → exposed via `assetPricing({ kind: "sort" | "grs", ... })`.

#### A. Univariate & Bivariate Portfolio Sorting (`kind: "sort"`)
- **Input Schema**: `{ retCol, timeCol, sortCol, sortCol2?: "", weightCol?: "", nGroups?: 5, nGroups2?: 3, sortType?: "dependent"|"independent", factors?: [], rfCol?: "", periodsPerYear?: 12, hacLags?: null }`.
- **Math**:
  1. Within each period $t$:
     - **1D Sort**: Partition cross-section into $Q$ groups ($Q \in [2, 10]$, default 5 or 10) using empirical quantiles $q/Q$.
     - **2D Sort**: `"independent"` computes breakpoints of `sortCol` ($Q_1$) and `sortCol2` ($Q_2$) independently; `"dependent"` sorts into $Q_1$ groups on `sortCol` first, then sorts into $Q_2$ subgroups within each $Q_1$ bucket.
  2. Within each portfolio $p$ at period $t$, compute Equal-Weighted ($R_{p,t}^{\text{EW}} = \frac{1}{n_{p,t}}\sum R_{i,t}$) and (if `weightCol` given) Value-Weighted ($R_{p,t}^{\text{VW}} = \frac{\sum w_{i,t} R_{i,t}}{\sum w_{i,t}}$, strictly using positive weights $w_{i,t}>0$).
  3. Build time series for each portfolio $p=1\dots Q$ plus **Long-Short Spread (`HML = Q - 1`)** (for 2D sort: average across control buckets $\bar{R}_{g_2} = \frac{1}{Q_1}\sum_{g_1} R_{g_1, g_2}$, spread `High - Low`).
  4. For every portfolio & spread: mean return (per-period & annualized), Newey-West HAC $t$-stat & $p$-value, Sharpe ratio; if `factors` provided (e.g. `["mkt_rf","smb","hml"]`), run time-series factor regression with Newey-West HAC to report **Factor Alpha**, HAC $t(\alpha)$, factor loadings, AND automatically run **GRS F-test** across the $Q$ portfolios!
  5. **Monotonicity Diagnostic**: Spearman rank correlation $\rho_s(\text{rank}, \bar{R}_p)$ and strict step-monotonicity count.
- **Output Schema**: `{ nGroups, weighting: "ew"|"vw"|"both", periods, portfolios: [{ group, avgN, meanRet, annRetPct, tNW, pNW, stars, alpha?, alphaTNW?, alphaP?, betas? }], longShort: { label: "High - Low", meanRet, annRetPct, seNW, tNW, pNW, stars, alpha?, alphaTNW?, alphaP? }, monotonicity: { spearmanRho, strictlyMonotonic }, ...(grs ? { grs } : {}) }`.

#### B. Gibbons-Ross-Shanken (1989) Multivariate Alpha Test (`kind: "grs"`)
- **Input Schema**: `{ portfolios: [col1, ..., colN], factors: [f1, ..., fK], timeCol?: "", rfCol?: "" }` (or long panel `{ retCol, portfolioCol, timeCol, factors }`).
- **Exact Math**:
  1. Complete aligned matrix of $T$ periods, $N$ test-portfolio excess returns $R$ ($T \times N$), and $K$ benchmark factors $F$ ($T \times K$). Require $T - N - K \ge 2$.
  2. Regress each $R_i$ on $[1, F]$ via OLS: extract $\hat{\alpha} \in \mathbb{R}^N$ and residual matrix $E$ ($T \times N$).
  3. Unbiased residual covariance $\hat{\Sigma} = \frac{1}{T - K - 1} E' E$ ($N \times N$); factor mean $\bar{f} = \frac{1}{T}\sum F_t$ and sample covariance $\hat{\Omega} = \frac{1}{T - 1} (F - \mathbf{1}\bar{f}')'(F - \mathbf{1}\bar{f}')$ ($K \times K$).
  4. Compute exact finite-sample GRS F-statistic:
     $$\hat{\theta}_A^2 = \hat{\alpha}' \hat{\Sigma}^{-1} \hat{\alpha}, \quad \hat{\theta}_F^2 = \bar{f}' \hat{\Omega}^{-1} \bar{f}, \quad \text{GRS} = \frac{T - N - K}{N} \cdot \frac{\hat{\theta}_A^2}{1 + \hat{\theta}_F^2} \sim F(N, T - N - K)$$
  5. Exact $p$-value via `fTail(GRS, N, T - N - K)`.
- **Output Schema**: `{ T, N, K, grsF, df1: N, df2: T - N - K, p, rejectAt5Pct, meanAbsAlpha, avgR2, maxFactorSharpeSq: thetaF2, alphaSharpeImprovement: Math.sqrt(thetaA2), portfolioAlphas: [{ name, alpha, se, t, p, stars, r2 }] }`.
- **Edge Cases**: Check `T > N + K + 1`; if $\hat{\Sigma}$ is near-singular (e.g., $N$ portfolios linearly dependent), throw clear message recommending fewer portfolios or removing redundant linear-combination portfolio (e.g., do not include `HML` alongside `P1..P5`).

---

### 3.7 Market-Model Financial Event Study — CAR / BHAR / Patell / BMP / Corrado
**Entry**: `FinAnalytics.marketEventStudy(dataset, cfg)` → exposed via `assetPricing({ kind: "marketEventStudy", ... })`.

- **Input Schema**: `{ idCol, dateCol, retCol, marketRetCol, eventDateCol?, relDayCol?, factors?: [], model?: "market"|"marketAdjusted"|"ff3", estWindow?: [-250, -30], eventWindow?: [-5, 5], minEstObs?: 30, kolariPynnonen?: true }`.
- **Math (MacKinlay 1997; Boehmer-Musumeci-Poulsen 1991; Corrado 1989)**:
  1. For each firm-event $i = 1 \dots N$:
     - Align trading-day index $\tau = \text{tradingDayIndex}(t) - \text{tradingDayIndex}(t_{0,i})$ (use `relDayCol` if precomputed, else map calendar dates within each entity's sorted trading calendar so weekends/holidays never distort windows!).
     - **Estimation Window** $\tau \in [-L_1, -L_2]$ ($M_i \ge \text{minEstObs}$): fit OLS $R_{i,\tau} = \hat{\alpha}_i + \hat{\beta}_i R_{m,\tau} + \varepsilon_{i,\tau}$ (or multi-factor `ff3`; for `marketAdjusted`, $\hat{\alpha}_i = 0, \hat{\beta}_i = 1$). Compute estimation residual variance $s_i^2 = \frac{1}{M_i - k} \sum_{\tau \in \text{est}} \hat{\varepsilon}_{i,\tau}^2$.
     - **Event Window** $\tau \in [t_1, t_2]$ (length $L_2 = t_2 - t_1 + 1$):
       - Daily Abnormal Return: $AR_{i,\tau} = R_{i,\tau} - \hat{R}_{i,\tau}$.
       - Cumulative Abnormal Return: $\text{CAR}_i(t_1, t_2) = \sum_{\tau = t_1}^{t_2} AR_{i,\tau}$.
       - Buy-and-Hold Abnormal Return: $\text{BHAR}_i(t_1, t_2) = \prod_{\tau=t_1}^{t_2}(1 + R_{i,\tau}) - \prod_{\tau=t_1}^{t_2}(1 + \hat{R}_{i,\tau})$.
     - **Out-of-Sample Forecast Variance Correction (Patell 1976 / BMP 1991)**:
       - Single day: $C_{i,\tau} = 1 + \frac{1}{M_i} + \frac{(R_{m,\tau} - \bar{R}_{m,i})^2}{\sum_{u \in \text{est}}(R_{m,u} - \bar{R}_{m,i})^2}$ (generalized for $K$ factors: $C_{i,\tau} = 1 + x_\tau' (X_{\text{est}}' X_{\text{est}})^{-1} x_\tau$).
       - Multi-day window $[t_1, t_2]$: $V(\text{CAR}_i) = s_i^2 \left[ L_2 + \frac{L_2^2}{M_i} + \frac{\left(\sum_{\tau=t_1}^{t_2}(R_{m,\tau} - \bar{R}_{m,i})\right)^2}{\sum_{u \in \text{est}}(R_{m,u} - \bar{R}_{m,i})^2} \right]$.
       - Standardized CAR: $\text{SCAR}_i = \frac{\text{CAR}_i}{\sqrt{V(\text{CAR}_i)}}$.
  2. **Four Cross-Sectional Test Statistics on $\text{CAAR} = \frac{1}{N}\sum_{i=1}^N \text{CAR}_i$**:
     - **(1) Cross-Sectional $t$-stat**: $t_{\text{CS}} = \frac{\text{CAAR}}{s_{\text{CAR}} / \sqrt{N}}$ ($df = N - 1$).
     - **(2) Patell (1976) Standardized $Z$**: $Z_{\text{Patell}} = \frac{\sum_{i=1}^N \text{SCAR}_i}{\sqrt{\sum_{i=1}^N \frac{M_i - k}{M_i - k - 2}}} \sim N(0,1)$.
     - **(3) BMP (1991) Standardized Cross-Sectional $t$ (Robust to Event-Induced Variance!)**:
       $$t_{\text{BMP}} = \frac{\overline{\text{SCAR}}}{s_{\text{SCAR}} / \sqrt{N}}, \qquad s_{\text{SCAR}}^2 = \frac{1}{N-1}\sum_{i=1}^N (\text{SCAR}_i - \overline{\text{SCAR}})^2$$
       Optional **Kolari-Pynnonen (2010) Adj-BMP** when event dates cluster in calendar time: compute mean pairwise estimation-window residual correlation $\bar{r}$ across overlapping events, scale $t_{\text{KP-BMP}} = t_{\text{BMP}} \sqrt{\frac{1 - \bar{r}}{1 + (N-1)\bar{r}}}$.
     - **(4) Corrado (1989) Non-Parametric Rank Test** (on daily $\tau$ and window mean rank): rank $AR_{i,t}$ across combined estimation+event series ($U_{i,t} = \frac{\text{rank}(AR_{i,t})}{M_i + L_2 + 1} - 0.5$), compute $Z_{\text{Corrado}}(\tau) = \frac{\frac{1}{N}\sum U_{i,\tau}}{s_U}$.
- **Output Schema**: `{ model, nEvents, droppedShortEst, estWindow, eventWindow, caar: { mean, median, pctPositive, seCS, tCS, pCS, zPatell, pPatell, tBMP, pBMP, ...(kp ? { avgResidualCorr, tKpBmp, pKpBmp } : {}), zCorrado, pCorrado }, bhar: { mean, median, pctPositive, tCS, pCS }, dailyPath: [{ relDay, n, aar, caar, tBMP, pBMP, zCorrado, pCorrado }], subWindows: { "[-1,1]": {...}, "[0,1]": {...}, "[-2,2]": {...} } }`.

---

### 3.8 GARCH(1,1) QML Volatility Model
**Entry**: `FinAnalytics.garch11(dataset, cfg)` → exposed via `timeseries({ ..., includeGarch: true })` or `robustness({ kind: "garch", y, timeCol?, meanModel?: "constant"|"ar1", periodsPerYear?: 252, forecastHorizon?: 5 })`.

- **Math (Bollerslev 1986; Bollerslev-Wooldridge 1992 QML)**:
  1. Mean residuals: $r_t$ ($t=1\dots T$, require $T \ge 40$). For `"constant"`, $\varepsilon_t = r_t - \bar{r}$; for `"ar1"`, fit $r_t = \mu + \phi r_{t-1} + \varepsilon_t$. Rescale $\tilde{\varepsilon}_t = \varepsilon_t / s_\varepsilon$ (unit variance scaling guarantees numerical conditioning across daily returns $10^{-2}$ and percentage returns $10^0$!), then rescale $\hat{\omega} = \tilde{\omega} s_\varepsilon^2$ at the end.
  2. Variance recursion: initialize $h_0 = \frac{1}{T}\sum \tilde{\varepsilon}_t^2 = 1.0$; for $t = 1 \dots T-1$, $h_t = \omega + \alpha \tilde{\varepsilon}_{t-1}^2 + \beta h_{t-1}$.
  3. Gaussian Quasi-Log-Likelihood (minimize negative QLL):
     $$-\ell(\theta) = \frac{1}{2}\sum_{t=0}^{T-1}\left[\ln(2\pi) + \ln(h_t) + \frac{\tilde{\varepsilon}_t^2}{h_t}\right]$$
  4. **Unconstrained Reparameterization** (zero constraint violations during optimization!):
     - $\omega = \exp(\eta_1) \in (10^{-8}, \infty)$
     - Persistence $p = \alpha + \beta = 0.9995 \cdot \text{sigmoid}(\eta_2) \in (0, 0.9995)$
     - Share $\alpha / (\alpha + \beta) = \text{sigmoid}(\eta_3) \Rightarrow \alpha = p \cdot \text{sigmoid}(\eta_3),\; \beta = p(1 - \text{sigmoid}(\eta_3))$.
  5. **Deterministic Optimizer**: Evaluate 6-point starting grid over $(\alpha, \beta) \in \{(0.05,0.90), (0.10,0.85), (0.15,0.80), (0.05,0.70), (0.20,0.70), (0.02,0.95)\}$, pick best start, run **Nelder-Mead Simplex** (max 600 iterations, tol `1e-10`) + 1 restart from best vertex.
  6. **Bollerslev-Wooldridge (1992) Robust Sandwich SEs** in original $(\omega, \alpha, \beta)$ space: compute $3 \times 3$ numerical Hessian $A = -\frac{1}{T}\frac{\partial^2 \ell}{\partial \theta \partial \theta'}$ (central differences step $h_j = 10^{-5}\max(1, |\theta_j|)$) and outer product of per-period scores $B = \frac{1}{T}\sum_t g_t g_t'$ ($g_{t,j} = \frac{\partial \ell_t}{\partial \theta_j}$); $\widehat{V}_{\text{QML}} = \frac{1}{T} A^{-1} B A^{-1}$.
  7. **Post-Estimation Diagnostics & Forecasts**:
     - Standardized residuals $z_t = \varepsilon_t / \sqrt{\hat{h}_t}$: run Ljung-Box $Q(6)$ on $z_t^2$ and ARCH-LM(4) on $z_t$ to verify volatility clustering is removed!
     - Unconditional variance $\bar{\sigma}^2 = \frac{\hat{\omega}}{1 - \hat{\alpha} - \hat{\beta}}$, annualized unconditional vol $\sqrt{\bar{\sigma}^2 \cdot \text{ppy}}$, half-life $HL = \frac{\ln 0.5}{\ln(\hat{\alpha}+\hat{\beta})}$.
     - $h$-step-ahead variance forecast: $\hat{h}_{T+k} = \bar{\sigma}^2 + (\hat{\alpha}+\hat{\beta})^{k-1}(\hat{h}_{T+1} - \bar{\sigma}^2)$; 1-day Normal VaR 95%/99% using $\sqrt{\hat{h}_{T+1}}$.
- **Output Schema**: `{ n, converged, meanModel, params: { mu, omega, alpha, beta, se: { omega, alpha, beta }, t: {...}, p: {...} }, persistence, halfLifePeriods, unconditionalVolAnnPct, latestCondVolAnnPct, logLik, aic, bic, stdResidDiagnostics: { ljungBoxSq, archLm, clusteringAbsorbed }, forecastVolAnnPct: [...], var1d95Pct, var1d99Pct }`.

---

### 3.9 Engle-Granger (1987) Cointegration & Error Correction Model (ECM)
**Entry**: `FinAnalytics.cointegration(dataset, cfg)` → exposed via `timeseries({ ..., cointegrate: true })` or `robustness({ kind: "cointegration", y, x: [...], timeCol?, trend?: "c"|"ct", maxLag?: null, ecmLags?: 2 })`.

- **Math**:
  1. **Unit-Root Pre-Check**: Run ADF (AIC lag selection) on $Y_t$, each $X_{j,t}$, and their first differences $\Delta Y_t, \Delta X_{j,t}$ to verify $I(1)$ integration order (`allI1Verified`).
  2. **Step 1 — Long-Run Cointegrating Regression**: OLS of $Y_t$ on $[1, (t\text{ if ct}), X_{1,t}, \dots, X_{m,t}]$ ($N = m + 1 \in [2, 6]$ total variables). Store cointegrating vector $\hat{\beta}$ and equilibrium residual $\hat{u}_t$.
  3. **Step 2 — Residual ADF Test (NO intercept, since $\bar{\hat{u}} = 0$)**:
     $$\Delta \hat{u}_t = \gamma \hat{u}_{t-1} + \sum_{j=1}^{p} \phi_j \Delta \hat{u}_{t-j} + \nu_t$$
     Select lag $p \in [0, \min(8, \lfloor 12(T/100)^{1/4} \rfloor)]$ by AIC (or user `maxLag`). Compute $\tau_{\text{EG}} = \hat{\gamma} / \text{SE}(\hat{\gamma})$.
  4. **Exact MacKinnon (2010) Response-Surface Critical Values** (`CV(T) = b0 + b1/T + b2/T² + b3/T³`, verified directly against `statsmodels.tsa.adfvalues.tau_c_2010` / `tau_ct_2010`):
     - **With Constant (`trend: "c"`)**:
       - `N=1 (ADF)`: 1% `[-3.43035, -6.5393, -16.786, -79.433]`, 5% `[-2.86154, -2.8903, -4.234, -40.04]`, 10% `[-2.56677, -1.5384, -2.809, 0]`
       - `N=2`: 1% `[-3.89644, -10.9519, -33.527, 0]`, 5% `[-3.33613, -6.1101, -6.823, 0]`, 10% `[-3.04445, -4.2412, -2.720, 0]`
       - `N=3`: 1% `[-4.29374, -14.4354, -33.195, 47.433]`, 5% `[-3.74066, -8.5632, -10.852, 27.982]`, 10% `[-3.45218, -6.2143, -3.718, 0]`
       - `N=4`: 1% `[-4.64332, -18.1031, -37.972, 0]`, 5% `[-4.09600, -11.2349, -11.175, 0]`, 10% `[-3.81020, -8.3931, -4.137, 0]`
       - `N=5`: 1% `[-4.95756, -21.8883, -45.142, 0]`, 5% `[-4.41519, -14.0405, -12.575, 0]`, 10% `[-4.13157, -10.7417, -3.784, 0]`
       - `N=6`: 1% `[-5.24568, -25.6688, -57.737, 88.639]`, 5% `[-4.70693, -16.9178, -17.492, 60.007]`, 10% `[-4.42501, -13.1875, -5.104, 27.877]`
     - **With Constant + Trend (`trend: "ct"`)**:
       - `N=1`: 1% `[-3.95877, -9.0531, -28.428, -134.155]`, 5% `[-3.41049, -4.3904, -9.036, -45.374]`, 10% `[-3.12705, -2.5856, -3.925, -22.380]`
       - `N=2`: 1% `[-4.32762, -15.4387, -35.679, 0]`, 5% `[-3.78057, -9.5106, -12.074, 0]`, 10% `[-3.49631, -7.0815, -7.538, 21.892]`
       - `N=3`: 1% `[-4.66305, -18.7688, -49.793, 104.244]`, 5% `[-4.11890, -11.8922, -19.031, 77.332]`, 10% `[-3.83511, -9.0723, -8.504, 35.403]`
       - `N=4`: 1% `[-4.96940, -22.4694, -52.599, 51.314]`, 5% `[-4.42871, -14.5876, -18.228, 39.647]`, 10% `[-4.14633, -11.2500, -9.873, 54.109]`
       - `N=5`: 1% `[-5.25276, -26.2183, -59.631, 50.646]`, 5% `[-4.71537, -17.3569, -22.660, 91.359]`, 10% `[-4.43422, -13.6078, -10.238, 76.781]`
       - `N=6`: 1% `[-5.51727, -29.9760, -75.222, 202.253]`, 5% `[-4.98228, -20.3050, -25.224, 132.030]`, 10% `[-4.70233, -16.1253, -9.836, 94.272]`
  5. **Step 3 — Error Correction Model (ECM)** (when cointegrated or requested):
     $$\Delta Y_t = c + \alpha_{\text{EC}} \hat{u}_{t-1} + \sum_{j=1}^{q} \theta_j \Delta Y_{t-j} + \sum_{j=0}^{q} \psi_j' \Delta X_{t-j} + \epsilon_t$$
     Report $\hat{\alpha}_{\text{EC}}$, HAC SE/$t$/$p$, error-correction stability check (`-1 < alphaEC < 0`), and equilibrium half-life $HL = \frac{\ln 0.5}{\ln(1 + \hat{\alpha}_{\text{EC}})}$.
- **Output Schema**: `{ n, nVariables: N, trend, unitRootPreCheck: [...], cointegratingReg: { terms, r2 }, egTest: { lags, nEff, tauStat, crit1Pct, crit5Pct, crit10Pct, cointegratedAt1Pct, cointegratedAt5Pct, cointegratedAt10Pct }, ecm: { ectTerm, halfLifePeriods, r2, terms } }`.

---

### 3.10 Journal Three-Line Table Builder (`formatRegTable` + `desk-files.js` Academic Mode)
- **In `empirical-methods.js`**: Add deterministic `formatRegTable(models, opts)` accepting outputs from `compare`/`estimate`/`regressIV`/`famaMacBeth`:
  - `opts`: `{ style?: "aer"|"jfe"|"erj_cn", seFormat?: "se"|"t", digits?: 3, starCutoffs?: [0.10, 0.05, 0.01], showControls?: true, feRows?: [...], extraStats?: ["N","R2","AdjR2","WithinR2","Clusters","FirstStageF"], title, notes, output?: "markdown"|"latex" }`.
  - **Markdown output**: Strictly aligned columns `(1)`…`(K)`, coefficient with stars on row 1, `(se)` or `(t)` on row 2, FE `Yes`/`No` indicators, `Observations` (comma-formatted integer), `R²` / `Adj. R²`, and mandatory standardized footnote stating SE/t convention, clustering level, winsorization, and star legend (`*** p<0.01, ** p<0.05, * p<0.1`).
  - **LaTeX output**: Body-only `\begin{table}[htbp]...\end{table}` fragment (no `\documentclass` wrapper), `\toprule / \midrule / \bottomrule` (`booktabs`), zero vertical bars `|`, `\sym{}` macro, `\begin{tablenotes}` block.
- **In `desk-files.js`**: Extend `buildDocxTable(lines, { academic = false })`:
  - Auto-detect academic regression/summary tables (or trigger via `write_file({ format: "docx", tableStyle: "academic" })`) when table headers contain `(1)` & `(2)` or footnote matches `p<0.01` / `三线表`:
  - Emit genuine **Journal Three-Line Table (三线表)** OpenXML: `<w:top w:val="single" w:sz="12" w:color="000000"/>` (1.5pt), `<w:bottom w:val="single" w:sz="12" w:color="000000"/>` (1.5pt), `<w:insideH w:val="none"/>`, `<w:insideV w:val="none"/>`, header row bottom border `<w:bottom w:val="single" w:sz="6" w:color="000000"/>` (0.75pt), `<w:tblHeader/>`, white cell fills (`FFFFFF`), Times New Roman / 宋体 typography!

---

## 4. Progressive-Disclosure Skill Playbooks (`studio/dist/desk-skills.js`)

Replace flat `methods` injection with a **3-tier Progressive-Disclosure Skill Architecture** (`FinDeskSkills`) modeled on AERS (`SKILL.md` router + `50-brycewang-aer-skills` + `China-CF-study` + `StatsPAI`):

- **Tier 0 (Always-On Catalog, ~25 tokens/skill)**: Compact `{ id, domain, triggers, summary }` manifest exposed to router (`desk-agent.js`) without bloating the system prompt.
- **Tier 1 (Auto-Loaded Procedural Playbook, ~250–400 tokens/skill)**: Loaded ONLY when regex/tool-state matches (or explicitly requested via `method`), enforcing ordered tool workflows, exact thresholds, and exit gates.
- **Tier 2 (On-Demand Reference Cards)**: Specific journal checklists (AER/JFE/《经济研究》/《金融研究》), formula sheets, or Plan-B recovery trees fetched only when a diagnostic fails or manuscript writing is invoked.

### Exact Skill Definitions for Financial Academic Research & Financial Econometrics

| Skill ID | Domain & Auto-Trigger Patterns | Mandatory Tool Sequence & Procedural Playbook (Tier 1) | Exit / Method Gate |
|---|---|---|---|
| `econ-causal-did` | `DID\|双重差分\|交错\|平行趋势\|事件研究\|CS-DID\|Sun-Abraham\|Goodman-Bacon\|安慰剂` | 1. `panel(id, time, treatment)` → detect duplicates, reversals, always-treated, and **cohort count**.<br>2. Freeze estimating equation & identifying assumption BEFORE main estimation.<br>3. `compare` (Pooled → +Controls → TWFE; check two-way clustering `cluster:[id,time]`).<br>4. If `cohorts > 1` (**Staggered DID**): **MANDATORY** run `robustness(kind:"bacon")` + `robustness(kind:"csdid")` OR `robustness(kind:"sunab")` — NEVER present TWFE alone as causal!<br>5. Parallel trends: `robustness(kind:"eventStudy")` / `csdid` dynamic → report **both** individual leads AND **joint pre-trend F/p**.<br>6. `robustness(kind:"placebo")` + heterogeneity + Oster bounds. | No unresolved reversals; if staggered, modern estimator + joint pre-trend F reported; clustering matches treatment assignment level. |
| `econ-iv-endogeneity` | `工具变量\|2SLS\|\bIV\b\|内生性\|弱工具\|Anderson-Rubin\|Oster\|PSM\|倾向得分\|熵平衡\|entropy` | 1. State exclusion restriction in **one clear sentence** + institutional defense.<br>2. `robustness(kind:"iv", iv:...)` → report **OLS vs 2SLS** on identical sample, First-Stage coef & **Olea-Pflueger Effective F** (not just naive $F>10$), Reduced-Form Wald ratio check, DWH endogeneity F/p, Sargan J (if over-ID).<br>3. If $F_{\text{eff}} < 50$ (especially $< 23.11$): report **Anderson-Rubin 95% CI** as primary inference!<br>4. Selection on observables/unobservables: run `robustness(kind:"psm")` / `robustness(kind:"ebalance")` (report pre/post SMD `<10%` & Rubin B/R) + `robustness(kind:"oster")` ($\delta$, $\beta^*(1, 1.3\tilde{R})$, Cinelli-Hazlett $RV$). | Exclusion restriction stated; Effective F & AR CI reported; SMD balance verified before matched ATT. |
| `econ-asset-pricing` | `资产定价\|Fama-MacBeth\|FM回归\|Shanken\|投资组合排序\|十分位\|五分位\|GRS\|事件研究\|CAR\|BHAR\|BMP\|Patell\|GARCH\|协整\|Engle-Granger\|ECM\|三因子\|五因子` | 1. **Cross-Sectional Pricing**: `assetPricing(kind:"sort")` (EW & VW deciles/quintiles, HML spread, factor alpha, monotonicity) + `assetPricing(kind:"grs")` (exact $F(N, T-N-K)$) + `assetPricing(kind:"famaMacBeth")` (report FM, Newey-West HAC, AND Shanken EIV $t$-stats).<br>2. **Corporate Event Studies**: `assetPricing(kind:"marketEventStudy")` → separate estimation window (e.g. `[-250,-30]`) and event window (`[-1,1]`, `[-5,5]`), report CAAR, BHAR, Patell Z, **BMP $t$** (event-induced variance), Kolari-Pynnonen Adj-BMP (date clustering), & Corrado Rank Z.<br>3. **Time Series / Vol / Long-Run**: `timeseries` (OLS/HC1/NW-HAC, DW, LB-Q, ARCH-LM, ADF, Granger) → if ARCH-LM $p<0.05$, run `robustness(kind:"garch")` (verify $\alpha+\beta < 1$ & residual ARCH absorbed); for non-stationary $I(1)$ levels, run `robustness(kind:"cointegration")` (MacKinnon 2010 CV + ECM $\alpha_{\text{EC}} < 0$). | HAC lags reported; Shanken EIV shown in 2-pass FM; BMP/Corrado shown alongside CS-t; GRS $T>N+K+1$. |
| `econ-china-cf` | `A股\|CSMAR\|国泰安\|上市公司\|公司金融\|企业面板\|经济研究\|金融研究\|管理世界\|JFE\|JCF\|ST股\|金融行业\|缩尾` | 1. **A-Share Cleaning Funnel** (`transform` with attrition ledger): drop Finance (`CSRC=J`), drop `ST/*ST/PT`, drop IPO year / insolvent (`Lev > 1` if applicable), drop missing key vars, **1%/99% winsorize continuous vars ONLY** (`skipBinary: true`).<br>2. **Table 1 & Variable Definitions**: `describe(completeOnly:true, correlations:true, vif:true)` + Panel A/B sample attrition table.<br>3. **Baseline Progression**: (1) Pooled → (2) +Controls → (3) Firm+Year FE → (4) Firm + `Industry#Year` (+ `Province#Year`) HDFE; cluster at treatment level or Petersen two-way `["firm_id","year"]`.<br>4. **Mechanism & Heterogeneity**: avoid naive Baron-Kenny alone if mediator is endogenous; prefer Jiang Ting (江艇 2022) two-step channel (`X → M` + theoretical/literature link `M → Y`) + subgroup interaction / Fisher permutation `bdiff` test.<br>5. **Chinese/English Journal House Style**:《经济研究》《金融研究》use `(t-value)` in parentheses + `*** p<0.01`; AER/JFE/RFS use `(SE)` in parentheses (explicitly state in note, never mix!). | Attrition funnel sums exactly; binary vars unwinsorized; FE & clustering match policy variation level. |
| `econ-manuscript-tables` | `三线表\|回归表\|实证论文\|论文写作\|摘要\|引言\|实证结果\|booktabs\|esttab\|LaTeX表\|复现包` | 1. **Three-Line Tables**: Use `formatRegTable` / `write_file(format:"docx", tableStyle:"academic")` — heavy top (1.5pt), thin header rule (0.75pt), heavy bottom (1.5pt), zero vertical lines; include `Observations`, `R²`/`Adj. R²`, `FE` rows, and full table note.<br>2. **Headline-Number Register**: Every number in Abstract / Intro / Results / Conclusion must match Table / FactLedger **to the printed digit**.<br>3. **Economic Magnitude & Unit Discipline**: For $\ln(Y)$ with $|\beta| > 0.10$, convert via $100(e^\beta - 1)\%$, NEVER $100\beta\%$; strictly separate **percent (`%`)** vs **percentage points (`个百分点`)**; report standardized economic effect ($\beta \times \text{SD}(X) / \text{Mean}(Y)$).<br>4. **Null-Result Discipline**: Never write "no effect" without reporting 95% CI / MDE ruling out economically meaningful magnitudes.<br>5. **Replication Stamp**: Reference generated `Findex-study.json` + `.do` script; never claim "replicated" without independent recomputation. | Zero numeric drift; exact exp conversion when $|\beta|>0.10$; every table note complete. |
| `econ-referee-citation` | `审稿\|审稿意见\|审稿人\|referee\|R&R\|回复信\|rebuttal\|参考文献\|引用核查\|DOI\|文献综述` | 1. **Citation Integrity Protocol** (`papers` + `web_search`): Verify EVERY cited paper's DOI/title/authors/year via `papers` (Crossref) & `web_search` (OpenAlex/Semantic Scholar). Detect **chimeric citations** (real title + wrong authors/year). Unverified references MUST be marked `[待核实]` or dropped — **ZERO fabricated DOIs or invented citations**.<br>2. **Simulated Referee Review (3-Persona / R2)**: Anchor every major comment to exact section/table/quote + specify concrete resolution path.<br>3. **R&R Rebuttal Triage**: Atomize comments (`E1`, `R1.1`, `R2.1`) → classify (`misunderstanding` / `clarity_problem` / `evidence_gap` / `scope_mismatch` / `incorrect_premise` / `high_risk`) × severity (`minor` / `major` / `blocking`) → end EVERY comment in exactly one of 4 actions (`Clarified` / `Revised in MS` / `Revised in Both` / `Respectfully Declined`), leading each response with the concrete action + exact revised location + Action Ledger. | 0 unverified DOIs; every referee comment atomized with explicit action & location. |

---

## 5. FactLedger Expansion & Deterministic Programmatic Audit Invariants (`desk-harness.js`)

### 5.1 Extending `FinHarness.createFactLedger()` for Empirical & Academic Tools
Currently `createFactLedger().record()` ignores all econometric tools! Add structured recording for:
- `panel`: `{ table, entities, periods, balanced, duplicateKeys, reversingEntities, cohortCount: Object.keys(val.observedOnsets||{}).length, observedOnsets }` → `ledger.panels`.
- `describe`: `{ table, usedRows, completeOnly, winsorPct, vars: stats.map(s=>({field,n,mean,sd,median})) }` → `ledger.descriptives`.
- `estimate` / `compare`: `{ id, table, y, x, models: val.models.map(m => ({ label, n, coef: m.coefficient, se: m.se, t: m.t, p: m.p, stars: m.stars, r2: m.r2, adjR2: m.adjustedR2, withinR2: m.withinR2, seType: m.seType, clusters: m.clusters, entityFE: m.settings?.entityFE, timeFE: m.settings?.timeFE, extraFE: m.settings?.extraFE, terms: m.terms })) }` → `ledger.empiricalModels`.
- `timeseries`: `{ table, y, n, r2, adjR2, hacLags, alpha: val.alpha, terms: val.terms, dw: val.durbinWatson, lbP: val.ljungBox?.p, archP: val.archLm?.p, adf: val.adf, granger: val.granger }` → `ledger.empiricalModels`.
- `robustness`: record `kind` + key stats (`eventStudy`: `preTrendSummary`, `cohorts`, `periods`; `csdid`/`sunab`: `overallAtt`, `preTrendJoint`, `cohorts`; `bacon`: `forbiddenWeightPct`; `iv`: `olsTerm`, `stage2Term`, `firstStageF`, `effectiveF`, `andersonRubin`, `dwhTest`; `oster`: `delta`, `betaStar`, `rMax`; `psm`/`ebalance`: `balance`, `att`/`weightedEstimate`; `garch`: `params`, `persistence`; `cointegration`: `egTest`, `ecm`) → `ledger.empiricalModels`.
- `assetPricing`: record `famaMacBeth` (`terms`, `shankenFactor`), `sort` (`portfolios`, `longShort`), `grs` (`grsF`, `df1`, `df2`, `p`), `marketEventStudy` (`caar`, `bhar`, `nEvents`) → `ledger.empiricalModels`.
- `papers`: record every returned `{ doi: p.doi.toLowerCase(), title, authors, year, journal }` → `ledger.verifiedPapers` (plus DOIs extracted from `web_search` / `excerpt` attachments → `ledger.knownDois`).

Expose helper `hasEmpiricalData: () => empiricalModels.length > 0 || panels.length > 0 || verifiedPapers.length > 0` and serialize compact `verifiedEmpiricalModels` into `toPromptContext()` so both Author and Critic share the exact single source of truth!

---

### 5.2 Eight Deterministic Programmatic Econometrics & Research Audit Invariants (<10ms, Pure JS)

Plug these 8 deterministic checks into `FinHarness.auditDocument(markdown, opts)` (auto-activated when `ledger?.hasEmpiricalData()` OR academic/econometric cues appear in `userQuestion` / tables):

| # | Rule ID | Severity | Deterministic Verification Algorithm (Zero-Dep Pure JS) | Exact Failure Trigger & Suggested Fix |
|---|---|---|---|---|
| **E1** | `econ_star_pvalue_consistency` | `error` | Scan every Markdown table that resembles a regression table (columns `(1)`/`(2)` or rows containing `coef***` + parenthetical `(num)`). Detect whether parentheses hold `SE` or `t`-stat from table note/header (`标准误\|SE\|std\. err` vs `t值\|t-stat\|t statistics`). Extract star convention (`*** p<0.01, ** p<0.05, * p<0.1`, thresholds `z = 2.576 / 1.960 / 1.645`, with finite-sample buffer `±0.12` for small df). Compute implied `|t| = isT ? |paren| : |coef / paren|`. Verify stars match `|t|`! | E.g. table prints `0.125***` with `(0.098)` SE → `|t| = 1.28` (`p > 0.10`), impossible to have `***`! Or prints `0.042` (no stars) with `(t = 3.84)`. Fix: reconcile printed stars/SE/t directly from `estimate`/`compare` output. |
| **E2** | `econ_factledger_anchor` | `error` | Adapted from AERS `check_manuscript_numbers.py`: build a precision-aware numeric index from `ledger.empiricalModels` (`coef`, `se`, `t`, `p`, `n`, `r2`, `adjR2`, `firstStageF`, `effectiveF`, `grsF`, `caar`, `alpha`, `delta`, `betaStar`, plus `100*coef` & `100*(exp(coef)-1)` percentage equivalents). For every regression table's core `X` coefficient, `(SE/t)`, `N`, and `R²`/`Adj R²` (and headline `β = ...`, `N = ...`, `F = ...` in prose): check if `|printed - ledgerVal| <= 0.5 * 10^(-decimals) + 1e-6`. | Printed regression `N`, `R²`, `β`, `SE`, or `F` exists in NO `FactLedger` econometric run (hallucinated, stale draft, or digit transcription error!). Fix: patch printed value to exact tool output digit-for-digit. |
| **E3** | `econ_staggered_did_twfe_guard` | `error` (or `warn` if explicitly non-causal) | Check `ledger.panels` / `ledger.empiricalModels` for `cohortCount > 1` (multiple adoption cohorts = Staggered DID). Check if `ledger` contains a `csdid`, `sunab`, or `bacon` run OR if the document explicitly discusses TWFE heterogeneous-weight bias (`负权重\|异质性处理效应\|Callaway\|Sun-Abraham\|Goodman-Bacon`). | Staggered adoption detected (`cohorts ≥ 2`), yet manuscript runs ONLY TWFE and presents it as unbiased causal ATT without running `csdid`/`sunab`/`bacon` or stating the TWFE caveat. Fix: call `robustness(kind:"csdid"|"sunab")` and add comparison/caveat. |
| **E4** | `econ_pretrend_causal_discipline` | `error` | (a) If `ledger` has `eventStudy` / `csdid` / `sunab` with `preTrendSummary.significantAt5Pct > 0` OR `jointP < 0.05`: scan prose for claims of `通过平行趋势检验\|满足平行趋势\|平行趋势成立\|parallel trends hold` without negation/caveat (`未通过\|违背\|存在事前差异\|部分显著`).<br>(b) If `ledger` has ONLY pooled OLS / FE (no DID, IV, RDD, PSM, or experimental design): scan prose for unqualified causal claims (`证明了.*因果效应\|确证因果关系\|proves causal\|establishes causality`) without hedging (`相关\|稳健关联\|在.*假设下`). | Contradicts failed pre-trend joint test OR makes unqualified causal claim from pure observational OLS/FE. Fix: report exact failed pre-trend leads & joint $p$, downgrade causal language to conditional association or apply Plan-B identification. |
| **E5** | `econ_weak_iv_guard` | `error` | Inspect `ledger` IV runs (`kind === "iv"`): if `firstStageF < 10` OR (`effectiveF != null && effectiveF < 16.38`): (a) reject prose claiming `强工具变量\|不存在弱工具变量\|通过弱工具变量检验\|strong instrument`; (b) verify Anderson-Rubin (`Anderson-Rubin\|AR 置信区间`) is reported when $F_{\text{eff}} < 23.11$. | Weak IV (`F < 10` or `F_eff < 16.38`) misrepresented as strong, or missing AR weak-IV-robust CI. Fix: report exact Effective F & Anderson-Rubin 95% CI, soften 2SLS point-estimate certainty. |
| **E6** | `econ_unit_logpoint_check` | `warning` (escalates to `error` if gap > 3pp) | Scan prose for log-specification interpretations: pattern `对数\|ln\([^)]+\)\|log\([^)]+\)` near `系数.*?([+-]?0?\.\d+).*?(?:提高\|增加\|下降\|降低\|变动).*?(\d+(?:\.\d+)?)%`. When `|β| >= 0.15` (where linear approximation error exceeds 1.2pp), compare stated percentage $P_{\text{stated}}$ against linear $100|\beta|$ vs exact $100|e^\beta - 1|$! Also flag `比率\|比例\|利率\|率` outcomes interpreted as `%` vs `个百分点` inconsistently within the same paragraph. | E.g. $\ln(Y)$ coefficient $\beta = 0.35$ interpreted as "raises Y by 35%" instead of exact $e^{0.35}-1 = 41.91\%$ (error = 6.91pp!). Fix: report exact $100(e^\beta - 1)\%$ or state "35 log points (41.9%)". |
| **E7** | `econ_three_line_table_hygiene` | `warning` (errors on missing legend / mixed SE-t) | For every detected regression table: (1) must include `Observations` / `N` / `观测值` row; (2) must include `R²` / `Adj. R²` / `Within R²` / `Pseudo R²` row; (3) if `*`/`**`/`***` appear in cells, table note within 8 lines below MUST define star thresholds AND specify whether parentheses contain SE or $t$-stat AND state clustering/HAC/robust SE type; (4) if LaTeX `\begin{tabular}` appears in code/doc, forbid vertical bars `\|` in column spec and forbid raw `\hline` instead of `\toprule/\midrule/\bottomrule`. | Missing star legend, unstated SE-vs-t parenthetical convention, missing N/R² bottom rows, or non-booktabs LaTeX table. Fix: add standardized table note & bottom metadata rows or regenerate via `formatRegTable`. |
| **E8** | `econ_citation_hygiene` | `error` | Extract all DOIs (`10\.\d{4,9}\/[^\s),;\]"<>]+`) and `(Author, YYYY)` citations in academic literature/manuscript sections. (1) Validate DOI syntax & reject future years (`year > currentYear + 1`); (2) Cross-check EVERY printed DOI against `ledger.verifiedPapers` + `ledger.knownDois` (from `papers` / `web_search` / user attachments); flag any DOI printed in prose that was NEVER retrieved from a tool or user file as `UNVERIFIED_DOI`! | Model fabricated a plausible-looking DOI (`10.1016/j.jfineco.2023.103...`) not present in `papers` tool output or user attachments. Fix: call `papers({ query })` to verify exact DOI/authors/year, or remove unverified DOI. |

---

### 5.3 Role-Specialized Fresh-Context Critic Routing (`desk-harness.js`)

In Harness v3.0, `FinHarness.selectCriticPersona({ userQuestion, factLedger, activeSkills })` routes Stage B Fresh-Context Adversarial Critic to the matching domain persona instead of applying the Buy-Side Trading Critic to academic papers:

- **`academic_referee2`** (triggers when `factLedger.hasEmpiricalData()` OR active skills include `econ-*`):
  - **System Prompt (`ACADEMIC_CRITIC_SYSTEM`)**: Isolated **Top-Journal Referee #2 (JF / JFE / AER Identification & Craft Specialist)** — checks 7 lethal academic defects:
    1. **Identification & Staggered-DID Contamination**: Did the author run TWFE on staggered cohorts without CS-DID / Sun-Abraham / Bacon decomposition, or treat cross-sectional OLS as causal?
    2. **Bad Controls & Look-Ahead Bias**: Did the regression include post-treatment outcomes/mediators as controls, or future market caps as portfolio sorting weights?
    3. **Inference & Clustering Mismatch**: Is treatment assigned at city/industry/policy level while SEs are clustered only at firm level (or unclustered)? Are there `< 30` clusters without small-cluster warning? Are 2-pass Fama-MacBeth SEs missing Shanken EIV or HAC adjustment?
    4. **Weak IV & Failed Pre-Trends**: Is First-Stage / Effective F weak without Anderson-Rubin CI? Are pre-treatment event-study leads significant while prose claims parallel trends hold?
    5. **Numeric & Star-vs-SE Fidelity**: Does every abstract/prose/table coefficient, SE/t, N, R², and star count strictly match `Verified Empirical FactLedger`? Are log-point vs percentage-point conversions exact?
    6. **Economic Magnitude & Null Discipline**: Are effect sizes economically plausible and benchmarked against outcome mean/SD? Are insignificant results backed by CIs rather than declared "zero effect"?
    7. **Citation & Table Integrity**: Are all DOIs/references grounded (no hallucinated or chimeric citations), and do tables obey journal three-line conventions with complete notes?
  - Returns identical strict JSON contract `{ passed, criticalIssues: [{ section, quote, problem, fix }] }` so `desk-agent.js` executes the exact same surgical `write_file(mode:"patch")` repair loop!

---

## 6. Concrete Integration Map & Rollout Priority

| Phase | Target Files | Concrete Changes | Verification Tests (`studio/desk-pipeline.test.mjs`) |
|---|---|---|---|
| **P0 — Core Math & Clustering** | `analytics.js`, `empirical-methods.js` | Add `fTail`, `jacobiEigenSymmetric`, `weights` & `dropSingletons` in `fitLinearCore`/`demeanVector`, Petersen/CGM `seType:"twoway"` (`cluster:[c1,c2]`), `effectiveF` & exact quadratic `andersonRubin` in `regressIV`. | Exact parity vs R/Python golden fixtures: `fTail(3.5, 4, 50)`, 2-way cluster SE vs `pyfixest`, WLS vs `statsmodels.WLS`, AR disjoint-ray & bounded CI checks. |
| **P0 — Staggered DID, Oster, PSM/E-Bal** | `analytics.js`, `empirical-methods.js`, `desk-tools.js` | Implement `staggeredDid` (`csdid` DR/OR/IPW + multiplier bootstrap, `sunab` IW + analytical VCOV, `bacon` 2×2 weights), `osterBounds` (+ Cinelli-Hazlett RV), `psmMatch` (IRLS Logit + caliper + Rubin B/R), `entropyBalance` (Hainmueller Newton-Raphson). | Recover known true ATT on synthetic staggered DGP (verifying TWFE bias vs `csdid`/`sunab` recovery within `0.05`, matching AERS `sun_abraham_demo.py` & `oster_ovb_demo.py`); verify `ebalance` post-weight moment error `< 1e-6`. |
| **P1 — Empirical Asset Pricing & TS** | `analytics.js`, `empirical-methods.js`, `desk-tools.js` | Add `assetPricing` tool (`famaMacBeth` + Shanken + NW, `portfolioSort` 1D/2D EW/VW + HML, `grsTest` exact $F(N,T-N-K)$, `marketEventStudy` CAR/BHAR/Patell/BMP/KP/Corrado), plus `garch11` (QML + BW SEs) & `cointegration` (MacKinnon 2010 exact table + ECM). | Exact numerical verification: GRS $F$-stat & $p$-val vs closed-form fixture, Shanken multiplier `1 + λ'Ω⁻¹λ`, BMP event-induced-variance invariance, GARCH(1,1) stationary recovery on simulated ARCH series, Engle-Granger MacKinnon `N=2..6` exact CV lookup. |
| **P1 — Skills, FactLedger, Auditor & Three-Line Tables** | `desk-skills.js` *(new)*, `desk-harness.js`, `desk-files.js`, `desk-agent.js`, `index.html`, `studio/export.mjs` | Create `FinDeskSkills` with 6 econometrics/research playbooks; extend `FactLedger` to record all empirical tools & `papers`; plug 8 deterministic `econ_*` checks + `ACADEMIC_CRITIC_SYSTEM` into `desk-harness.js`; add `formatRegTable` & OpenXML three-line table mode in `desk-files.js`. | Adversarial unit tests for all 8 `econ_*` invariants (catching fake `***`, drifted `N`/`R²`, uncaveated staggered TWFE, failed pre-trend overclaiming, weak-IV, `exp(0.35)-1` error, missing table notes, hallucinated DOI) + offline `Findex.html` build & `vm.Script` syntax verify. |
