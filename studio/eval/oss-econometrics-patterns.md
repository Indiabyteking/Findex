# Open-Source Financial Econometrics & Quant Finance Patterns for Findex (Wave 2)

> Scope: Concrete, zero-dependency pure-JS algorithmic patterns distilled from leading open-source financial econometrics and quantitative finance libraries — mapped directly to Findex's real codebase (`studio/dist/analytics.js`, `empirical-methods.js`, `desk-tools.js`, `desk-transform.js`, `desk-agent.js`) so `@optimizer` implements universal, institutional-grade upgrades without reinventing the wheel or adding external npm dependencies.

---

## 1. GitHub OSS Project Audit & Mapping to Findex

| OSS Project / Ecosystem | Gold-Standard Mechanism | Current Findex State | Concrete Universal Upgrade for Findex |
| :--- | :--- | :--- | :--- |
| **[Auto-Empirical-Research-Skills (AERS)](https://github.com/brycewang-stanford/Auto-Empirical-Research-Skills)** | End-to-end empirical pipeline contract: Schema/quality audit → Key-normalized `m:1` merge → Sample attrition ledger → Table 1 descriptive + balance → Baseline / Controls / TWFE comparison → Parallel trends joint F-test + Placebo + Heterogeneity + IV → Organized exhibits + replication memo. | `FinDeskTools` already has `inspect`, `join`, `transform`, `panel`, `describe`, `compare`, `robustness`, `organize_files`, `write_file`. | Add **Joint Pre-Trend Wald/F-test** (`H0: all pre-period leads = 0`) in `analytics.js:eventStudy`, add **AERS-grade empirical memo checklist** to `methods.data` / `methods.identification`, and auto-trigger `identification`/`specifications` on econometrics prompts (including IV/HAC/factor pricing). |
| **[py-econometrics/pyfixest](https://github.com/py-econometrics/pyfixest)** & **[bashtage/linearmodels](https://github.com/bashtage/linearmodels)** | Fast alternating-projection HDFE (`demeanVector`), 2SLS/IV with **First-Stage F (Cragg-Donald / Kleibergen-Paap)** vs **Stock-Yogo 10% critical value (16.38)**, **Reduced-Form check**, **Durbin-Wu-Hausman (DWH) endogeneity test**, and **OLS vs 2SLS** comparison; linear factor models (`LinearFactorModel`). | `analytics.js:regressIV` (`1731–1843`) computes single-IV 2SLS + `firstStageF` (`t^2`) + `strongIV (F>=10)`. | Upgrade `regressIV` to also return: (1) **OLS baseline term** on the exact same complete sample (`olsTerm`, `olsVsIvDiff`); (2) **Reduced-Form regression** (`Y ~ Z + Controls + FE`, verifying `beta_2SLS = beta_RF / beta_FS`); (3) **Durbin-Wu-Hausman (DWH) endogeneity test** (control-function: regress `Y ~ X + v_hat + Controls + FE` where `v_hat = X - X_hat`, test `t`/`p` on `v_hat`); (4) **Stock-Yogo 10% critical value (16.38)** alongside Staiger-Stock (10); (5) optional multi-IV (`iv: [z1, z2]`) + Sargan/Hansen J test. |
| **[statsmodels](https://github.com/statsmodels/statsmodels)** & **[bashtage/arch](https://github.com/bashtage/arch)** | Time-series econometrics backbone: **Newey-West (HAC)** covariance with Bartlett kernel `w(j,L) = 1 - j/(L+1)` & auto-bandwidth `L = floor(4*(T/100)^(2/9))`; **Durbin-Watson**; **Ljung-Box Q(m)** autocorrelation test; **Engle's ARCH-LM(p)** volatility clustering test; **Augmented Dickey-Fuller (ADF)** unit-root test with MacKinnon critical values; **Granger causality F-test**. | `empirical-methods.js:78` restricts `seType` to `["cluster","hc1","classical"]` — **ZERO HAC / time-series diagnostics exist!** | (1) Add **`seType: "hac"` (Newey-West)** with optional `maxLags` (default `Math.floor(4 * Math.pow(n / 100, 2/9))`) in `analytics.js:fitLinearCore` & `empirical-methods.js:design`; (2) Add **`timeseries` tool** (or `robustness(kind: 'tsDiagnostics' | 'factorModel')`) computing **OLS + Newey-West HAC** alpha/betas, **annualized alpha**, **Information Ratio (IR)**, **Tracking Error**, **Durbin-Watson**, **Ljung-Box Q(m)** on residuals & squared residuals, **ARCH-LM(p)**, **ADF unit-root test**, and **Granger causality**. |
| **[PyPortfolioOpt](https://github.com/robertmartin8/PyPortfolioOpt)** & **[Riskfolio-Lib](https://github.com/dcajasn/Riskfolio-Lib)** | Quantitative portfolio construction: Sample/shrinkage covariance matrix `Σ`, **Global Minimum Variance (GMV)**, **Maximum Sharpe (Tangency)**, **Equal Risk Contribution / Risk Parity (ERC)**, **Marginal & Component Risk Contribution (MRC/CRC)**, **Diversification Ratio**, and **Parametric / Historical VaR & CVaR (ES)**. | `finance.risk` only evaluates a single return series or user-supplied static weights — **NO optimizer or covariance/ERC solver**. | Add **`finance.portfolio`** accepting either `assets: [{ name, returns }]` OR direct `{ names, expectedReturns, volatilities, corrMatrix | covMatrix, rf, allowShort?, confidence?, notional? }` to deterministically compute: **GMV**, **Max-Sharpe**, **Risk Parity (ERC)**, **Equal-Weight** portfolios (weights, expected return, vol, Sharpe, Diversification Ratio, RC% breakdown, and Parametric/Historical VaR & CVaR). |
| **[AI4Finance-Foundation/FinRobot](https://github.com/AI4Finance-Foundation/FinRobot)** & **[anthropics/financial-services](https://github.com/anthropics/financial-services)** | Pure-code corporate finance & sector valuation engines: **LBO model** (`lbo-model` skill: debt paydown/cash sweep, interest tax shield, Exit Equity, MoM/MOIC, Equity IRR, value-creation bridge) and **Bank / REITs specialist valuation** (Justified P/B = `(ROE-g)/(Ke-g)`, NIM, NPL/Provision Coverage, FFO/AFFO/NAV). | `desk-tools.js` has `dcf`, `wacc`, `ma`, `forensic`, `multiples` — **NO `lbo`, `bank`, or `reit` calculators**. | Add **`finance.lbo`** (deterministic multi-year debt schedule + cash sweep + tax shield + IRR/MoM + 3-driver value bridge: EBITDA growth / Multiple expansion / Deleveraging) and **`finance.bank`** (NIM, PPOP, Credit Cost, ROE, NPL, Provision Coverage, Loan-Loss Reserve Ratio, Justified P/B-ROE, Implied Equity/PPS + ROE×Ke sensitivity) + **`finance.reit`** (FFO, AFFO, P/FFO, P/AFFO, Distribution Yield, Cap-Rate NAV). |
| **[QuantLib](https://github.com/lballabio/QuantLib)** | Institutional pricing & risk engines: **Merton structural credit** (Distance-to-Default DD, physical & risk-neutral PD, risky debt valuation, credit spread, EL = EAD×PD×LGD) + **Altman Z-Score**; **BS Implied Volatility (IV) inversion** + **Delta-Gamma-Vega neutral hedge solver**; **Spot curve bootstrapping** (`PiecewiseYieldCurve`), **forward rates**, **Key Rate Durations (KRD)**, **Convertible bonds**; **FX Covered Interest Parity (CIP)** & carry trade. | `desk-tools.js` has BS pricing (`option`, given `vol` only) & flat-YTM `bond` / `bondPortfolio`. Missing IV inversion, Greeks hedge solver, credit/Merton, yieldCurve bootstrap/KRD, convertible bond, and FX CIP. | Add deterministic calculators to `FinDeskTools.finance`: **`credit`** (Altman Z + Merton DD/PD/Spread/EL), **`option` IV inversion + `greeksHedge`** (2×2 Gamma-Vega + Delta neutral solver), **`yieldCurve`** (par→spot bootstrap, discount factors, forward rates, KRD), **`convertible`** (straight bond floor, conversion value, conv/bond premium rates, double-low), and **`fx`** (CIP forward, swap points, arbitrage deviation, hedged vs unhedged carry). |
| **[OpenBB](https://github.com/OpenBB-finance/OpenBB)** | Unified market-data + quantitative risk analytics pipeline: fetched OHLCV bars automatically expose realized volatility, max drawdown, Sharpe, beta, and cross-asset correlation matrix alongside live fundamentals. | `quote` (`desk-tools.js:1144-1171`) ALREADY fetches full `d.candles` daily bars via `FinMarket.get`, but only returns `from`, `to`, `sessions`, `priceChangePct` — discarding realized vol, Sharpe, MDD, and correlation! | Add `includeRiskStats: true` (or auto-include compact `riskStats: { annReturnPct, annVolPct, maxDrawdownPct, sharpe }` per ticker + `correlationMatrix` when ≥2 tickers have overlapping dates) directly in `quote`! Zero extra network calls! |

---

## 2. Pure-JS Algorithmic Blueprints (Zero External Dependencies)

### A. Newey-West (HAC) Covariance (`analytics.js:fitLinearCore`)
Given demeaned/full design matrix $X$ ($n \times k$), residuals $e_t$, and $(X'X)^{-1}$:
1. Default Bartlett bandwidth: $L = \text{maxLags} ?? \max(1, \lfloor 4 (n / 100)^{2/9} \rfloor)$.
2. Meat matrix $S$ ($k \times k$):
   - Lag $0$: $S_0 = \sum_{t=0}^{n-1} e_t^2 x_t x_t'$
   - Lags $j = 1 \dots L$: weight $w_j = 1 - \frac{j}{L+1}$, add $w_j \sum_{t=j}^{n-1} e_t e_{t-j} (x_t x_{t-j}' + x_{t-j} x_t')$.
3. Small-sample DOF scaling: $\widehat{V}_{\text{HAC}} = \frac{n}{n - k_{\text{eff}}} (X'X)^{-1} S (X'X)^{-1}$ (matches `statsmodels(..., use_correction=True)` & Stata `newey`).

### B. Time-Series Diagnostics (`analytics.js` → `timeseries` / `robustness`)
1. **Durbin-Watson**: $DW = \frac{\sum_{t=1}^{n-1} (e_t - e_{t-1})^2}{\sum_{t=0}^{n-1} e_t^2}$ ($\approx 2(1 - \hat{\rho}_1)$).
2. **Ljung-Box $Q(m)$** (for residuals $e_t$ AND squared residuals $e_t^2$):
   - Sample ACF $\hat{r}_k = \frac{\sum_{t=k}^{n-1} (u_t - \bar{u})(u_{t-k} - \bar{u})}{\sum_{t=0}^{n-1} (u_t - \bar{u})^2}$
   - $Q(m) = n(n+2)\sum_{k=1}^{m} \frac{\hat{r}_k^2}{n - k} \sim \chi^2(m)$ (use existing `chiSquareTail(Q, m)`!).
3. **Engle's ARCH-LM($p$)**:
   - Regress $e_t^2$ on $[1, e_{t-1}^2, \dots, e_{t-p}^2]$ for $t = p \dots n-1$ ($T_{\text{eff}} = n - p$).
   - $\text{LM} = T_{\text{eff}} R^2 \sim \chi^2(p)$, $p\text{-val} = \text{chiSquareTail}(\text{LM}, p)$.
4. **Augmented Dickey-Fuller (ADF)** (with constant `'c'` or constant+trend `'ct'`):
   - Regress $\Delta y_t = \alpha (+ \beta t) + \gamma y_{t-1} + \sum_{i=1}^{p} \delta_i \Delta y_{t-i} + \varepsilon_t$, auto-lag $p$ via AIC up to $\lfloor 12(n/100)^{1/4} \rfloor$.
   - Compare $\tau = \hat{\gamma}/\text{SE}(\hat{\gamma})$ against MacKinnon (2010) asymptotic/finite-sample critical values (`'c'`: 1% `-3.43 - 6.0/T`, 5% `-2.86 - 2.9/T`, 10% `-2.57 - 1.5/T`).
5. **Factor Model (CAPM / Fama-French) Metrics**:
   - Given excess portfolio return $R_{p,t} - R_{f,t}$ and factors (e.g., `mkt_rf`, `smb`, `hml`):
   - Monthly/daily OLS + Newey-West HAC $\alpha, \beta_i$, **Annualized Alpha** (`alpha * ppy` & `(1+alpha)^ppy - 1`), **Residual Vol (Tracking Error vs factor model)** `sd(e) * sqrt(ppy)`, **Information Ratio (IR)** = `annAlpha / residualVolAnn` (or `mean(Rp - Rm) / sd(Rp - Rm) * sqrt(ppy)` for benchmark IR — return BOTH clearly labeled `factorAppraisalRatio` and `benchmarkIR`!).

### C. IV / 2SLS & Event-Study Joint F-Test (`analytics.js`)
1. **DWH Endogeneity Test (Control Function)**:
   - Stage 1 residuals $\hat{v} = X - \hat{X}$ (after FE demeaning if FE active).
   - Augment structural regression: $Y \sim X + \hat{v} + \text{Controls} (+ \text{FE})$ with same `seType`.
   - `dwhStat = t_v^2` (or `t_v`), `dwhP = p_v`: rejecting $H_0$ ($p < 0.05$) proves $X$ is endogenous and 2SLS is preferred over OLS.
2. **Reduced-Form Check**:
   - Run $Y \sim Z + \text{Controls} (+ \text{FE})$ → `reducedFormCoef`, verify $\hat{\beta}_{\text{2SLS}} = \hat{\beta}_{\text{RF}} / \hat{\beta}_{\text{FS}}$.
3. **Joint Pre-Trend Wald / F-Test (`eventStudy`)**:
   - Let $\hat{\theta}_{\text{pre}}$ ($q \times 1$) be the estimated pre-period lead coefficients ($k < 0, k \neq \text{ref}$) and $\hat{V}_{\text{pre}}$ ($q \times q$) the corresponding submatrix of the cluster-robust covariance matrix $\hat{V}$.
   - Compute $W = \hat{\theta}_{\text{pre}}' \hat{V}_{\text{pre}}^{-1} \hat{\theta}_{\text{pre}}$, $F = W / q$, and $p$-value via $\chi^2(q)$ / $F(q, G-1)$!

### D. Portfolio Optimization (`finance.portfolio`)
Given mean vector $\mu$ ($N$), covariance matrix $\Sigma$ ($N \times N$, or built from `volatilities` + `corrMatrix` or raw `returns` series), and risk-free rate $r_f$:
1. **Unconstrained Closed-Form** (when `allowShort: true`) & **Long-Only (`w >= 0, sum(w) = 1`)** via projected gradient / active-set / Frank-Wolfe (10–30 lines pure JS, converges to `1e-10` for $N \le 20$!):
   - **GMV**: minimize $w' \Sigma w$ s.t. $\mathbf{1}'w = 1$ (and $w_i \ge 0$ if long-only). Closed-form unconstrained: $w_{\text{GMV}} = \Sigma^{-1}\mathbf{1} / (\mathbf{1}'\Sigma^{-1}\mathbf{1})$.
   - **Max Sharpe (Tangency)**: maximize $(w'\mu - r_f)/\sqrt{w'\Sigma w}$. Closed-form unconstrained: $w_{\text{MSR}} = \Sigma^{-1}(\mu - r_f\mathbf{1}) / (\mathbf{1}'\Sigma^{-1}(\mu - r_f\mathbf{1}))$. For long-only, solve quadratic program $\min \frac{1}{2} y'\Sigma y$ s.t. $(\mu - r_f\mathbf{1})'y = 1, y \ge 0$ and set $w = y / \mathbf{1}'y$ (Cornuejols-Tutuncu transformation — exact convex global optimum!).
   - **Risk Parity (ERC, Spinu 2013 / Cyclical Coordinate Descent)**: solve $\min_{y > 0} \frac{1}{2} y'\Sigma y - \frac{1}{N}\sum_{i=1}^N \ln y_i$ via coordinate updates:
     $$y_i \leftarrow \frac{-b_i + \sqrt{b_i^2 + 4 \Sigma_{ii}/N}}{2 \Sigma_{ii}}, \quad b_i = \sum_{j \neq i} \Sigma_{ij} y_j$$
     then $w = y / \sum y_j$. Guaranteed unique global optimum, converges in < 50 iterations, ~15 lines of pure JS!
   - **Risk Attribution & Tail Risk**: Marginal Risk Contribution $\text{MRC}_i = (\Sigma w)_i / \sigma_p$, Component RC $\text{CRC}_i = w_i \text{MRC}_i$, Diversification Ratio $\text{DR} = (\sum w_i \sigma_i) / \sigma_p$, Parametric VaR/CVaR (Normal: $\text{VaR}_\alpha = -(\mu_p - z_\alpha \sigma_p)$, $\text{CVaR}_\alpha = -(\mu_p - \sigma_p \phi(z_\alpha)/(1-\alpha))$).

### E. LBO, Credit (Altman + Merton), Advanced Options, Yield Curve/Convertible, FX CIP & Bank/REITs
1. **`finance.lbo`**: Entry EV = `entryEBITDA * entryMultiple`, Sources (Debt tranches + Sponsor Equity), Uses (Entry EV + fees). Year $t = 1 \dots H$: compute `EBITDA_t`, `EBIT_t = EBITDA_t - D&A_t`, `Interest_t = BegDebt_t * debtRate`, `Tax_t = max(0, (EBIT_t - Interest_t) * taxRate)`, `TaxShield_t = min(EBIT_t, Interest_t) * taxRate`, `LeveredFCF_t = EBIT_t - Interest_t - Tax_t + D&A_t - CapEx_t - ΔNWC_t`, `DebtPaydown_t = min(BegDebt_t, max(0, LeveredFCF_t * cashSweepPct))`. Exit Equity = `ExitEBITDA * exitMultiple - EndDebt + EndCash`, `MoM = ExitEquity / EntryEquity`, `IRR = MoM^(1/H) - 1`, Value Bridge: `EBITDA Growth = (ExitEBITDA - EntryEBITDA) * entryMultiple`, `Multiple Expansion = ExitEBITDA * (exitMultiple - entryMultiple)`, `Deleveraging = EntryNetDebt - ExitNetDebt` (exact identity summing to `ExitEquity - EntryEquity`!).
2. **`finance.credit`**:
   - **Altman Z** (public manufacturing): `Z = 1.2*(WC/TA) + 1.4*(RE/TA) + 3.3*(EBIT/TA) + 0.6*(MVE/TL) + 1.0*(Sales/TA)` (`>2.99` Safe, `1.81–2.99` Grey, `<1.81` Distress).
   - **Merton Structural Model**: Given firm asset value $V$, face debt $D$, asset volatility $\sigma_V$, maturity $T$, risk-free $r$, physical asset drift $\mu$:
     - Physical DD: $d_{2,\mu} = \frac{\ln(V/D) + (\mu - \frac{1}{2}\sigma_V^2)T}{\sigma_V\sqrt{T}}$, $\text{PD}_{\text{phys}} = \Phi(-d_{2,\mu})$.
     - Risk-neutral: $d_{1,r} = \frac{\ln(V/D) + (r + \frac{1}{2}\sigma_V^2)T}{\sigma_V\sqrt{T}}$, $d_{2,r} = d_{1,r} - \sigma_V\sqrt{T}$, $\text{PD}_{\text{RN}} = \Phi(-d_{2,r})$.
     - Equity $E = V\Phi(d_{1,r}) - D e^{-rT}\Phi(d_{2,r})$, Risky Debt $B = V - E$, Debt Yield $y_D = -\frac{1}{T}\ln(B/D)$, Credit Spread $s = y_D - r$, Expected Loss $\text{EL} = \text{EAD} \times \text{PD} \times \text{LGD}$.
3. **`finance.option` IV Inversion + `finance.greeksHedge`**:
   - **IV**: Given `marketPrice` and no `vol`, bracket `[1e-4, 5.0]` and run Newton-Raphson with Vega fallback to bisection (converges to `1e-8` in < 12 iterations).
   - **Delta-Gamma-Vega Neutral Solver**: Given portfolio `(delta, gamma, vega)` and 2 option instruments `(d1, g1, v1)`, `(d2, g2, v2)` (with optional `multiplier`): solve $\begin{pmatrix} g_1 & g_2 \\ v_1 & v_2 \end{pmatrix}\begin{pmatrix} n_1 \\ n_2 \end{pmatrix} = \begin{pmatrix} -\Gamma_P \\ -\nu_P \end{pmatrix}$, then underlying shares $n_S = -(\Delta_P + n_1 d_1 + n_2 d_2)$.
4. **`finance.yieldCurve` & `finance.convertible`**:
   - **Spot Bootstrapping** (annual or semiannual par yields $c_1, \dots, c_m$): iteratively solve $1 = \sum_{k=1}^{t-1} \frac{c_t}{f} DF_k + (1 + \frac{c_t}{f}) DF_t \Rightarrow DF_t = \frac{1 - (c_t/f)\sum_{k=1}^{t-1} DF_k}{1 + c_t/f}$, spot $z_t = f(DF_t^{-1/(ft)} - 1)$ (or annual $DF_t^{-1/t} - 1$), forward $f(t_1, t_2) = [(1+z_{t_2})^{t_2}/(1+z_{t_1})^{t_1}]^{1/(t_2 - t_1)} - 1$.
   - **KRD**: Reprice bond on spot curve $P_0$; for each key maturity $k$, bump $z_k$ by $\pm \Delta y$ (`1bp`), $\text{KRD}_k = \frac{P_- - P_+}{2 P_0 \Delta y}$ (sum of KRDs $\approx$ Effective Duration!).
   - **Convertible Bond**: Conversion Ratio $CR = \text{Face}/K_{\text{conv}}$, Conversion Value $CV = CR \times S$, Straight Bond Value $BV = \sum \text{CF}_t / (1+r_{\text{credit}}/f)^t$, Conversion Premium $= (P_{\text{CB}} / CV - 1) \times 100\%$, Pure Bond Premium $= (P_{\text{CB}} / BV - 1) \times 100\%$, Double-Low $= P_{\text{CB}} + \text{ConvPremPct}$.
5. **`finance.fx` (CIP & Carry Trade)**:
   - Money-market CIP forward: $F_{\text{CIP}} = S \cdot \frac{1 + r_{\text{quote}} T}{1 + r_{\text{base}} T}$ (also output continuous $S e^{(r_{\text{quote}}-r_{\text{base}})T}$).
   - Swap points: $(F - S) \times 10000$ (or `pipScale`).
   - Arbitrage check when `marketForward` given: compare covered foreign investment return $\frac{F_{\text{mkt}}}{S}(1 + r_{\text{base}} T) - 1$ vs domestic deposit $r_{\text{quote}} T$ (or vice versa), outputting exact direction, basis (bps), and riskless profit per notional!
   - Carry trade return: Unhedged $= (1 + r_{\text{high}} T)(S_{\text{end}}/S_0) - (1 + r_{\text{low}} T)$ vs Hedged $= (1 + r_{\text{high}} T)(F_{\text{mkt}}/S_0) - (1 + r_{\text{low}} T)$.
6. **`finance.bank` & `finance.reit`**:
   - **Bank**: `NII = earningAssets * nim`, `Revenue = NII + nonInterestIncome`, `PPOP = Revenue * (1 - costToIncome)`, `Provisions = avgLoans * creditCost`, `NetIncome = (PPOP - Provisions) * (1 - taxRate)`, `ROE = NetIncome / avgEquity`, `Justified PB = (ROE - g) / (Ke - g)`, `ProvisionCoverage = loanLossReserves / nplBalance`, `LoanLossReserveRatio = loanLossReserves / totalLoans` (`= ProvisionCoverage * NPLRatio`).
   - **REIT**: `FFO = NetIncome + D&A - GainOnSales`, `AFFO = FFO - MaintenanceCapEx - StraightLineRentAdj`, `P/FFO`, `P/AFFO`, `DistributionYield`, `NAV = NOI / CapRate - NetDebt`.

---

## 3. Recommended Rollout Priority for `@optimizer`

1. **P0 — Financial Econometrics Core (`analytics.js`, `empirical-methods.js`, `desk-tools.js`)**:
   - Add `seType: "hac"` (Newey-West Bartlett HAC) in `fitLinearCore` & `estimate` / `compare`.
   - Add `timeseries` tool (or `robustness` kinds `tsDiagnostics` / `factorModel`): OLS + HAC, DW, Ljung-Box Q(m) on resid & resid², Engle ARCH-LM(p), ADF unit root, Granger causality, annualized alpha & IR.
   - Upgrade `regressIV` with OLS baseline, reduced-form check, DWH endogeneity test, and Stock-Yogo 16.38 threshold.
   - Upgrade `eventStudy` with exact joint pre-trend Wald/F-test (`preTrendSummary.jointWald`, `jointF`, `jointP`).
2. **P0 — Quantitative & Corporate Finance Calculators (`desk-tools.js`)**:
   - Add `finance.portfolio` (GMV / Max Sharpe / ERC Risk Parity / VaR-CVaR / DR), `finance.lbo`, `finance.credit` (Altman Z + Merton DD/PD/Spread/EL), `finance.option` IV inversion + `finance.greeksHedge`, `finance.yieldCurve` (bootstrap/forwards/KRD) + `finance.convertible`, `finance.fx` (CIP/Carry), and `finance.bank` / `finance.reit`.
3. **P1 — Live Market Quant Enrichment & Method Routing (`desk-tools.js`, `desk-agent.js`)**:
   - Enrich `quote` with realized `riskStats` (`annReturnPct`, `annVolPct`, `maxDrawdownPct`, `sharpe`) and cross-asset `correlationMatrix` computed directly from already-fetched `d.candles` (zero extra API latency!).
   - Expand `desk-agent.js` method auto-loader and `ledgerNote()` so all new econometric & quant tools preserve exact computed metrics without context truncation.
