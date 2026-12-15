# Findex v5.0 Track B — Live Financial Intelligence, Multi-Source Web Search, Filings, Consensus, Yield Curves & Deep URL Reader Audit

- **Author**: `econ-researcher` (Findex v5.0 Phase 1 Track B)
- **Constraints Respected**: `0` paid LLM API calls; strictly read-only on all production source files; every candidate endpoint empirically live-probed via zero-key Node.js `fetch()` (5s–8s timeouts, clean headers, zero CAPTCHA bypass).
- **Target Consumers**: `@optimizer` (server routes, `market.js` data clients, caching & SSRF/reader hardening) and `@corpfin-engineer` (`desk-tools.js` tool schemas, normalizers & compact FactLedger/context contracts).

---

## Section 1: Diagnosis of Current Findex v4.1 Online Intelligence Layer

Audited line-by-line across `studio/server.mjs` (750 lines), `studio/dist/market.js` (1,866 lines), and `studio/dist/desk-tools.js` (`papers:438-570`, tool dispatch `6139-6257`):

| Area | Current Implementation (`file:line`) | Concrete Weaknesses & Failure Modes |
| :--- | :--- | :--- |
| **1. Web Search** | `market.js:1288-1312` (`loadWebSearch`), `server.mjs:545-553` | Single engine (`cn.bing.com` → `www.bing.com` RSS only). **Zero federation**, zero news vertical, zero encyclopedic/entity fallback, **zero LRU cache** (repeated queries hit network), no progressive BYOK adapters (`Tavily`/`Brave`/`Serper`/`Bocha`/`Jina`). Bing RSS often returns generic SEO/Baike hits for breaking company events (verified live: `"宁德时代 2025 财报"` returned `"宁德市_百度百科"` as #1!). |
| **2. 7×24 Financial News Wires** | **Absent** | Zero real-time breaking finance feeds (no Sina 7×24, no EastMoney 7×24, no WallstreetCN Live/Search, no EastMoney stock news search, no Google News RSS, no Yahoo Finance News). Analysts cannot inspect intraday catalysts or policy wires. |
| **3. Exchange Filings & Announcements** | `market.js:589-642` (SEC `companyfacts`/`submissions`), `885` (EM A-share 5 titles), `1020` (EM HK 5 titles, **URLs omitted** on `1088-1091`) | (a) No searchable A-share announcement engine (**no CNINFO 巨潮资讯** category/keyword/date search or official PDF URLs); (b) SEC `submissions` strips out **8-K / S-4 / DEF 14A / SC 13D** (`627-629` only keeps 10-K/10-Q/6-K); (c) **no SEC EFTS full-text search**; (d) **no direct 10-K/10-Q HTML Item 1A / Item 7 / Financial Statement section extractor**. |
| **4. Analyst Consensus & Research Reports** | `market.js:877, 986-995` (4 A-share stock reports inside `loadFinancials`, skipped in browser) | Missing **A-share F10 3-year consensus (`ProfitForecast`)** (rating counts, EPS/Rev/ROE consensus, 1M revision delta, broker-by-broker table); missing **industry reports (`qType=1`)** and **macro/strategy reports (`qType=3`)**; missing report body/PDF extraction; missing **US analyst target price / ratings / 4-year EPS consensus & revisions**; missing **Northbound HSGT flow** and **A-share sector valuation board**. |
| **5. Sovereign Yield Curves & Macro** | `market.js:1458-1514` (`EM_MACRO_MAP` 6 CN series + FRED full CSV + World Bank) | **Zero US Treasury daily par yield curve (1M–30Y)**; **zero ChinaBond sovereign & AAA credit yield curves (3M–30Y)**; **zero CFETS DR007 / FR007 / Shibor / LPR / CNY central parity**; **zero CN customs trade / new RMB loans**; FRED endpoint (`1495`) downloads full 60-year ~250KB CSVs without `&cosd=` date filtering and with **zero cache**. |
| **6. Academic Preprints** | `desk-tools.js:438-570` (`papers`: OpenAlex + Crossref) | Completely misses **arXiv (`q-fin.*`, `econ.*`)** working papers & recent preprints; missing `mailto=` polite-pool parameter on OpenAlex/Crossref; missing **BibTeX** export; zero LRU cache. |
| **7. Deep URL Reader (`fetch_url`)** | `market.js:1329-1440`, `server.mjs:537-577` | (a) `htmlToReadableText` destroys multi-column HTML `<table>` structure (flattens `</td>` to `\|` with no Markdown/CSV table reconstruction), lacks `<main>`/`<article>` isolation, and returns no heading outline index; (b) **zero document LRU cache** — paginating with `offset` re-downloads multi-MB pages on every tool turn; (c) default `maxChars=14000` dumps ~4K–7K tokens of raw text into context; (d) SSRF `isPrivateIp` (`server.mjs:541`) omits hex IPv4-mapped IPv6 (`::ffff:7f00:1`), `192.0.2.0/24`, `198.18.0.0/15`, and lacks per-host rate limiting & opt-in `r.jina.ai` SPA fallback. |

---

## Section 2: Empirical Live-Probe Verification Matrix (Windows Runtime, Zero-Key)

All probes executed live via Node.js `fetch()` on 2026-12-13 with `5.5s–8s` timeouts.

### 2.1 Verified Working Zero-Key Endpoints (31 Endpoints — Production Ready)

#### Category 1 — Federated Web Search & Entity Reference (CN + EN)
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **1.1** | **Bing RSS (CN)** | `https://cn.bing.com/search?format=rss&q={q}` | Browser `User-Agent` | 200 | 442 ms | 6.0 KB | `<item><title>,<link>,<description>,<pubDate>` (10 items) |
| **1.2** | **Bing RSS (EN)** | `https://www.bing.com/search?format=rss&q={q}` | Browser `User-Agent` | 200 | 857 ms | 4.7 KB | `<item><title>,<link>,<description>,<pubDate>` (10 items) |
| **1.3** | **Wikipedia EN API** | `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json&srlimit=5` | **MUST use descriptive UA**: `FindexResearch/5.0 (https://findex.local; research@findex.local)` (Chrome UA gets 429!) | 200 | 818 ms | 1.4 KB | `query.search[].{title, pageid, snippet, timestamp}` |
| **1.4** | **Wikipedia ZH API** | `https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json&srlimit=5` | **MUST use descriptive UA** (same as 1.3) | 200 | 745 ms | 3.6 KB | `query.search[].{title, pageid, snippet, timestamp}` |
| **1.5** | **Wikidata Search API** | `https://www.wikidata.org/w/api.php?action=wbsearchentities&search={q}&language=en&format=json&limit=5` | **MUST use descriptive UA** (same as 1.3) | 200 | 725 ms | 1.5 KB | `search[].{id, label, description, concepturi}` |

#### Category 2 — Real-Time 7×24 Financial News Wires & Financial News Search
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **2.1** | **新浪财经 7×24 快讯** | `https://zhibo.sina.com.cn/api/zhibo/feed?page=1&page_size={n}&zhibo_id=152&tag_id=0&type=0` | `Referer: https://finance.sina.com.cn/7x24/` | 200 | **170 ms** | 12.7 KB | `result.data.feed.list[].{id, create_time, rich_text, tag[].name, docurl}` |
| **2.2** | **东方财富 7×24 快讯** | `https://np-listapi.eastmoney.com/comm/web/getFastNewsList?client=web&biz=web_724&fastColumn=102&sortEnd=&pageSize={n}&req_trace=1` | `Referer: https://kuaixun.eastmoney.com/` (`fastColumn`: `102`=全球, `103`=A股, `104`=公司, `105`=数据, `106`=央行) | 200 | **195 ms** | 4.2 KB | `data.fastNewsList[].{code, title, summary, showTime, stockList, url}` |
| **2.3** | **东方财富 关键词/个股资讯** | `https://search-api-web.eastmoney.com/search/jsonp?cb=jQuery&param={encodedJSON}` | `Referer: https://so.eastmoney.com/`; JSON `type:["cmsArticleWebOld"]` | 200 | **217 ms** | 2.9 KB | `result.cmsArticleWebOld[].{title, content, date, mediaName, url}` |
| **2.4** | **华尔街见闻 7×24 Live** | `https://api-one-wscn.awtmt.com/apiv1/content/lives?channel=global-channel&client=pc&limit={n}` | Channels: `global-channel`, `a-stock-channel`, `us-stock-channel`, `macro-channel` | 200 | **361 ms** | 8.2 KB | `data.items[].{id, title, content_text, display_time, score, channels, uri}` |
| **2.5** | **华尔街见闻 深度文章搜索** | `https://api-one-wscn.awtmt.com/apiv1/search/article?query={q}&cursor=&limit={n}` | Standard UA | 200 | **772 ms** | 6.1 KB | `data.items[].{id, title, content_short, display_time, author.display_name, uri}` |
| **2.6** | **Bing News RSS (EN)** | `https://www.bing.com/news/search?q={q}&format=rss` | Use `www.bing.com` (NOT `cn.bing.com/news`!) | 200 | **792 ms** | 11.8 KB | `<item><title>,<link>,<description>,<pubDate>,<News:Source>` (12 items) |
| **2.7** | **Google News RSS (ZH-CN)** | `https://news.google.com/rss/search?q={q}+when:7d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans` | Syndicates 财联社 / 证券时报 / 第一财经 / 界面! | 200 | **990 ms** | 104 KB | `<item><title>,<link>,<pubDate>,<source>` (up to 100 items) |
| **2.8** | **Google News RSS (EN)** | `https://news.google.com/rss/search?q={q}+when:7d&hl=en-US&gl=US&ceid=US:en` | Syndicates Reuters / Bloomberg / WSJ / FT / CNBC | 200 | **966 ms** | 130 KB | `<item><title>,<link>,<pubDate>,<source>` (up to 50 items) |
| **2.9** | **Yahoo Finance News JSON** | `https://query1.finance.yahoo.com/v1/finance/search?q={q}&quotesCount=2&newsCount={n}` | Browser UA (zero crumb required!) | 200 | 1254 ms | 5.1 KB | `news[].{uuid, title, publisher, link, providerPublishTime, relatedTickers}` |

#### Category 3 — Official Exchange Filings & Announcements (CN A-Share, HKEX, US SEC EDGAR)
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **3.1** | **巨潮资讯 CNINFO 代码→OrgId** | `POST https://www.cninfo.com.cn/new/information/topSearch/query?keyWord={code}&maxNum=5` | `Referer: https://www.cninfo.com.cn/` | 200 | **259 ms** | 149 B | `[].{code, orgId, zwjc, type, category}` (e.g. `600519` → `gssh0600519`) |
| **3.2** | **巨潮资讯 CNINFO 官方公告检索** | `POST https://www.cninfo.com.cn/new/hisAnnouncement/query` | Form body: `pageNum=1&pageSize=10&column={sse\|szse}&tabName=fulltext&stock={code},{orgId}&searchkey={kw}&category={cat}&seDate={from}~{to}&isHLtitle=false`; `X-Requested-With: XMLHttpRequest`. Works with `stock` OR keyword-only! | 200 | **187–229 ms** | 3.3 KB | `totalAnnouncement`, `announcements[].{secCode, secName, announcementTitle, announcementTime, adjunctUrl}` → Official PDF: `https://static.cninfo.com.cn/{adjunctUrl}`. Category codes: `category_ndbg_szsh;` (年报), `category_bndbg_szsh;` (半年报), `category_yjdbg_szsh;` (一季报), `category_sjdbg_szsh;` (三季报), `category_yjygjxz_szsh;` (业绩预告), `category_zf_szsh;` (增发), `category_gqjl_szsh;` (股权激励) |
| **3.3** | **东方财富 A股/港股公告** | `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size={n}&page_index=1&ann_type={A\|H}&stock_list={code}&f_node=0` | `ann_type=A` (A-share) or `H` (HKEX); URL: `https://data.eastmoney.com/notices/detail/{code}/{art_code}.html` | 200 | **138–165 ms** | 1.6–3.3 KB | `data.total_hits`, `data.list[].{title, notice_date, art_code, columns[].column_name}` |
| **3.4** | **SEC EDGAR EFTS Full-Text** | `https://efts.sec.gov/LATEST/search-index?q={q}&forms={10-K,10-Q,8-K}&dateRange=custom&startdt={YYYY-MM-DD}` | **MUST use SEC UA**: `FindexResearch/5.0 (research@findex.local)` | 200 | 1905 ms | 58.6 KB | `hits.total.value`, `hits.hits[]._source.{ciks, display_names, form, file_date, adsh, root_forms}` |
| **3.5** | **SEC EDGAR Submissions** | `https://data.sec.gov/submissions/CIK{cik10}.json` | SEC UA; keep **10-K, 10-Q, 8-K, 20-F, 6-K, S-4, DEF 14A, SC 13D**! | 200 | **621 ms** | 160 KB | `name, sic, sicDescription, filings.recent.{form, filingDate, reportDate, accessionNumber, primaryDocument, items}` |
| **3.6** | **SEC EDGAR 10-K/10-Q/8-K HTML** | `https://www.sec.gov/Archives/edgar/data/{cikInt}/{accNoDash}/{primaryDocument}` | SEC UA; direct filing HTML verified on NVDA 10-K (2.06 MB, `hasItem1A=true`, `hasItem7=true`, 68 tables) | 200 | **745 ms** | 2.06 MB | Full inline-XBRL HTML; strip `<ix:hidden>`/`<ix:header>`, anchor on Item 1A / Item 7 / Item 8 / Consolidated Statements |

#### Category 4 — Institutional Equity Research Reports, Analyst Consensus & Market Flow
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **4.1** | **东方财富 F10 盈利预测与一致预期 (A股)** | `https://emweb.securities.eastmoney.com/PC_HSF10/ProfitForecast/PageAjax?code={SH\|SZ\|BJ}{code6}` | `Referer: https://emweb.securities.eastmoney.com/` | 200 | **50–119 ms** | 36.2 KB | **`pjtj`** (1M/2M/3M/6M/1Y rating counts: `COMPRE_RATING`, `RATING_ORG_NUM`, `RATING_BUY_NUM`, `RATING_ADD_NUM`, `RATING_NEUTRAL_NUM`); **`yctj_list`** (3Y Actual + **3Y Consensus `YEAR_MARK="E"`**: `EPS`, `EPS_LASTMONTHS` revision!, `BVPS`, `ROE`, `PARENT_NETPROFIT`, `TOTAL_OPERATE_INCOME`, `EPS_COUNT`); **`jgyc`** (broker-level 3Y EPS & PE table!) |
| **4.2** | **东方财富 研报中心 — 个股研报** | `https://reportapi.eastmoney.com/report/list?industryCode=*&pageSize={n}&industry=*&rating=&ratingChange=&beginTime={from}&endTime={to}&pageNo=1&fields=&qType=0&orgCode=&code={code6}&rcode=` | `Referer: https://data.eastmoney.com/report/` | 200 | **165 ms** | 7.1 KB | `hits`, `data[].{title, orgSName, researcher, publishDate, emRatingName, sRatingName, predictThisYearEps, predictNextYearEps, predictThisYearPe, predictNextYearPe, infoCode}` |
| **4.3** | **东方财富 研报中心 — 行业研报** | `...reportapi.eastmoney.com/report/list?...&qType=1&code=&...` (optional `industryCode`) | `Referer: https://data.eastmoney.com/report/` | 200 | **194 ms** | 6.3 KB | `hits` (34,742+), `data[].{title, industryName, orgSName, publishDate, emRatingName, infoCode}` |
| **4.4** | **东方财富 研报中心 — 宏观/策略研报** | `https://reportapi.eastmoney.com/report/jg?pageSize={n}&beginTime={from}&endTime={to}&pageNo=1&qType=3` | `qType=3` (Macro), `qType=2` (Strategy) | 200 | **209 ms** | 2.3 KB | `hits` (8,002+), `data[].{title, orgSName, publishDate, infoCode}` |
| **4.5** | **东方财富 研报正文 & PDF 链接** | `https://data.eastmoney.com/report/zw_stock.jshtml?infocode={infoCode}` | Standard UA | 200 | **232 ms** | 35.2 KB | Summary body inside `class="ctx-content"` + direct PDF link `https://pdf.dfcfw.com/pdf/H3_{infoCode}_1.pdf` |
| **4.6** | **Nasdaq Official US Analyst Target Price** | `https://api.nasdaq.com/api/analyst/{TICKER}/targetprice` | `Origin: https://www.nasdaq.com`, `Referer: https://www.nasdaq.com/`, `Accept: application/json`; verified on BOTH NASDAQ (`NVDA`) & NYSE (`JPM`)! | 200 | **577–1376 ms** | 1.8 KB | `data.consensusOverview.{lowPriceTarget, highPriceTarget, priceTarget, buy, hold, sell}`, `data.historicalConsensus[]` |
| **4.7** | **Nasdaq Official US Analyst Ratings** | `https://api.nasdaq.com/api/analyst/{TICKER}/ratings` | Same Nasdaq headers | 200 | **1389 ms** | 0.9 KB | `data.{meanRatingType, ratingsSummary, brokerNames[], upgradesDowngrades[]}` |
| **4.8** | **Nasdaq Official US Earnings Forecast** | `https://api.nasdaq.com/api/analyst/{TICKER}/earnings-forecast` | Same Nasdaq headers | 200 | **1353 ms** | 2.0 KB | `data.yearlyForecast.rows[]` & `quarterlyForecast.rows[]`: `{fiscalEnd, consensusEPSForecast, highEPSForecast, lowEPSForecast, noOfEstimates, up, down}` (4 forward fiscal years + 4-week revision count!) |
| **4.9** | **东方财富 北向资金 (沪深港通)** | `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_MUTUAL_DEAL_HISTORY&columns=ALL&filter=(MUTUAL_TYPE="001")&pageNumber=1&pageSize={n}&sortTypes=-1&sortColumns=TRADE_DATE` | `MUTUAL_TYPE`: `"001"`=沪股通, `"003"`=深股通, `"002"`=港股通(沪), `"004"`=港股通(深) | 200 | **118 ms** | 2.2 KB | `result.data[].{TRADE_DATE, DEAL_AMT, BUY_AMT, SELL_AMT, LEAD_STOCKS_NAME, INDEX_CHANGE_RATE}` |
| **4.10** | **东方财富 行业板块实时行情/涨跌统计** | `https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz={n}&po=1&np=1&fltt=2&invt=2&fid={f3\|f20}&fs=m:90+t:2+f:!50&fields=f12,f14,f2,f3,f20,f104,f105,f128,f140` | `Referer: https://quote.eastmoney.com/` | 200 | **93–112 ms** | 1.3 KB | `data.total` (496 sectors), `data.diff[].{f12:code, f14:name, f2:idx, f3:chgPct, f20:mcap, f104:advancers, f105:decliners, f128:leaderName}` |

#### Category 5 — Live Sovereign Yield Curves, Interbank Rates, FX & Global Macro
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **5.1** | **US Treasury Official Daily Par Yield CSV** | `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{YYYY}/all?type=daily_treasury_yield_curve&field_tdr_date_value={YYYY}&page&_format=csv` | 18× smaller than XML! Full year = 19 KB; fall back to `YYYY-1` on Jan 1–3 | 200 | 2095–2455 ms | 19.3 KB | CSV columns: `Date, 1 Mo, 1.5 Month, 2 Mo, 3 Mo, 4 Mo, 6 Mo, 1 Yr, 2 Yr, 3 Yr, 5 Yr, 7 Yr, 10 Yr, 20 Yr, 30 Yr` (14 par tenors ready for `FinAnalytics.yieldCurve()`!) |
| **5.2** | **中债登官方收益率曲线 (国债 + AAA 商行/中票)** | `https://yield.chinabond.com.cn/cbweb-pbc-web/pbc/historyQuery?startDate={from}&endDate={to}&gjqx=0&qxId=ycqx&locale=cn_ZH` | `Referer: https://yield.chinabond.com.cn/`; 7-day window keeps payload <10 KB | 200 | 1118–1135 ms | 9.8 KB | HTML table rows: `曲线名称, 日期, 3月, 6月, 1年, 3年, 5年, 7年, 10年, 30年` across 3 curves: `中债国债收益率曲线`, `中债商业银行普通债收益率曲线(AAA)`, `中债中短期票据收益率曲线(AAA)` (instant AAA credit spread!) |
| **5.3** | **东方财富 中美国债收益率对比 (极速JSON)** | `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPTA_WEB_TREASURYYIELD&columns=ALL&pageNumber=1&pageSize={n}&sortTypes=-1&sortColumns=SOLAR_DATE` | Ultra-fast 217ms cross-verified 100% against ChinaBond & US Treasury CSV | 200 | **217–757 ms** | 0.7–1.5 KB | `SOLAR_DATE`, CN: `EMM00588704`(2Y), `EMM00166462`(5Y), `EMM00166466`(10Y), `EMM00166469`(30Y), `EMM01276014`(10Y-2Y); US: `EMG00001306`(2Y), `EMG00001308`(5Y), `EMG00001310`(10Y), `EMG00001312`(30Y), `EMG01339436`(10Y-2Y) |
| **5.4** | **CFETS 官方 DR/FDR 定盘利率 (DR007)** | `https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/currency/fdr.json` | `Referer: https://www.chinamoney.com.cn/` | 200 | **193 ms** | ~0.8 KB | `records[].{productCode:"FDR001"\|"FDR007"\|"FDR014", produceDate, value}` |
| **5.5** | **CFETS 官方 FR 回购定盘利率 (FR007)** | `https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/currency/frr.json` | `Referer: https://www.chinamoney.com.cn/` | 200 | **326 ms** | ~0.8 KB | `records[].{productCode:"FR001"\|"FR007"\|"FR014", produceDate, value}` |
| **5.6** | **CFETS 官方 Shibor (O/N–1Y)** | `https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/shibor/shibor.json` | `Referer: https://www.chinamoney.com.cn/` | 200 | 931 ms | 1.1 KB | `data.showDateCN`, `records[].{termCode, shibor, shibIdUpDownNum}` (8 tenors) |
| **5.7** | **CFETS 官方 LPR + EastMoney LPR 历史** | `https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/currency/bk-lpr.json` + `...datacenter-web.eastmoney.com/...reportName=RPTA_WEB_RATE...` | CFETS = latest snapshot; EastMoney `RPTA_WEB_RATE` = full history (`LPR1Y, LPR5Y`) | 200 | **192–785 ms** | 0.4 KB | `LPR1Y`, `LPR5Y`, `TRADE_DATE` |
| **5.8** | **CFETS 官方人民币汇率中间价** | `https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/fx/ccpr.json` | `Referer: https://www.chinamoney.com.cn/` | 200 | **170 ms** | 10.4 KB | `data.lastDate`, `records[].{vrtEName:"USD/CNY", price, bpDouble}` |
| **5.9** | **东方财富 中国海关进出口 & 新增信贷** | `RPT_ECONOMY_CUSTOMS` & `RPT_ECONOMY_RMB_LOAN` on `datacenter-web.eastmoney.com/api/data/v1/get` | Extends `EM_MACRO_MAP` cleanly from 6 → 8 CN macro series | 200 | **169–187 ms** | 0.5–0.8 KB | `EXIT_BASE`, `IMPORT_BASE`, `EXIT_BASE_SAME`, `RMB_LOAN`, `RMB_LOAN_SAME` |
| **5.10** | **FRED Compact CSV (`&cosd=`)** | `https://fred.stlouisfed.org/graph/fredgraph.csv?id={SERIES}&cosd={YYYY-MM-DD}` | Adding `&cosd=` cuts transfer size **30×** (8 KB vs 250 KB)! | 200 | 2033 ms | 8.0 KB | `observation_date,{SERIES}` |
| **5.11** | **World Bank Open Data API v2** | `https://api.worldbank.org/v2/country/{ISO3}/indicator/{IND}?format=json&per_page={n}` | Zero-key global macro JSON | 200 | 1880 ms | 1.2 KB | `[1][].{date, value, country.value, indicator.value}` |

#### Category 6 — Federated Academic Working Papers & Preprints
| ID | Source | Verified Endpoint URL | Headers / Notes | HTTP | Latency | Payload | Verified Fields / Output |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **6.1** | **arXiv API (`q-fin.*`, `econ.*`)** | `https://export.arxiv.org/api/query?search_query={q}&start=0&max_results={n}&sortBy={relevance\|submittedDate}&sortOrder=descending` | Atom XML; filter `cat:q-fin.* OR cat:econ.*` when finance/econ mode active | 200 | **881 ms** | 6.0 KB | `<entry><id>,<title>,<summary>,<published>,<author><name>,<arxiv:primary_category>, pdf link` |
| **6.2** | **OpenAlex Works API (Polite Pool)** | `https://api.openalex.org/works?search={q}&per-page={n}&mailto=research@findex.local&select=...` | Always pass `mailto=` (or user `api_key`) for 10 req/s polite pool | 200 | 1225 ms | 2.2 KB | `results[].{id, doi, title, publication_year, cited_by_count, authorships, primary_location, open_access, abstract_inverted_index}` |
| **6.3** | **Crossref Works API (Polite Pool)** | `https://api.crossref.org/works?query.bibliographic={q}&rows={n}&mailto=research@findex.local&select=...` | Always pass `mailto=` for polite pool | 200 | 4209 ms | 1.2 KB | `message.items[].{DOI, title, author, published, container-title, is-referenced-by-count, abstract}` |

#### Category 7 — Deep Web Page & Financial Document Reader
| ID | Source | Verified Mechanism | HTTP | Latency | Notes |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **7.1** | **Direct SSRF-Hardened Fetch** | Server-side Node `fetch()` + DNS IP validation + GB18030/UTF-8 decode + HTML table/section parser | 200 | **193–745 ms** | Tested on EastMoney notice (193ms), SEC 10-K 2.06MB (745ms), Wikipedia (648ms) |
| **7.2** | **`r.jina.ai` Markdown Reader (Opt-In SPA Fallback)** | `https://r.jina.ai/{publicUrl}` with `Accept: text/plain` (optional user `Authorization: Bearer {JINA_KEY}`) | 200 | 3147 ms | Clean Markdown extraction for JS-rendered SPAs when direct HTML body `< 400` chars; **NEVER** send private/auth URLs |

---

### 2.2 Rejected / Blocked / Flaky Endpoints — DO NOT Wire as Zero-Key Defaults

| Candidate Endpoint | Empirical Probe Result | Root Cause | Action in Findex v5.0 |
| :--- | :--- | :--- | :--- |
| `html.duckduckgo.com/html/` & `lite.duckduckgo.com/lite/` | **HTTP 202**, `0` results (15 KB challenge page) | Anti-bot challenge gate | **DO NOT USE** |
| `www.cls.cn/nodeapi/telegraphList`, `/nodeapi/updateTelegraphList`, `/v1/roll/get_roll_list` | **HTTP 404** or empty `39 B` response | Migrated / requires dynamic cryptographic `sign` | **DO NOT USE** (use Sina 7×24 + EastMoney 7×24 + WallstreetCN + Google News RSS which already syndicates 财联社!) |
| `cn.bing.com/news/search?format=rss` | **HTTP 200** (226 KB HTML, **`0` RSS `<item>`s**) | `cn.bing.com/news` ignores `format=rss` | Use `www.bing.com/news/search?format=rss` (EN) + `news.google.com/rss/search?hl=zh-CN` (CN) |
| `query1.finance.yahoo.com/v10/finance/quoteSummary/{sym}` | **HTTP 401** (`Invalid Crumb`) | Requires Yahoo cookie/crumb session handshake | **DO NOT USE** — replaced by **Nasdaq official zero-key JSON API** (`4.6–4.8`)! |
| `api.semanticscholar.org/graph/v1/paper/search` (zero-key) | **HTTP 429** (rate limited on first call!) | Shared unauthenticated IP pool saturated | **Opt-in BYOK only** (`x-api-key`), never default zero-key |
| `api.nasdaq.com/api/calendar/earnings` | **Timeout > 6000 ms** | Heavy unindexed calendar payload | Skip in default path; only allow with 10s timeout on explicit earnings-calendar request |
| `finviz.com/quote.ashx` | **HTTP 200** (370 KB), `0` regex matches | Heavy HTML / changing table classes; slower (2.3s) than Nasdaq JSON (0.6–1.3s) | **DO NOT SCRAPE** — Nasdaq official JSON API is cleaner, faster, structured |
| Non-existent EastMoney Datacenter Tables | `success: false` (`RPT_US_STOCK_PROFITFORECAST`, `RPT_HKF10_FN_PROFITFORECAST`, `RPT_BOND_CB_YIELD`, `RPT_BOARD_VALUATION`, `RPT_ECONOMY_TOTAL_FINANCING`, `RPT_ECONOMY_FOREIGN_RESERVE`, `RPT_ECONOMY_GOLD_RESERVE`, `RPTA_WEB_LPR`, `RPTA_WEB_SHIBOR`, `RPTA_WEB_BOND_LPR`) | Invalid / retired report names | Use ONLY the verified table names in §2.1 (`RPTA_WEB_TREASURYYIELD`, `RPTA_WEB_RATE`, `RPT_ECONOMY_CUSTOMS`, `RPT_ECONOMY_RMB_LOAN`, `RPT_MUTUAL_DEAL_HISTORY`, `PC_HSF10/ProfitForecast/PageAjax`) |
| `chinamoney.com.cn/.../ClsYcCurvHis` & `cbt-yc-curv.json` | **HTTP 404** | Retired paths | Use **`yield.chinabond.com.cn/cbweb-pbc-web/pbc/historyQuery`** (full 3-curve table) + EastMoney `RPTA_WEB_TREASURYYIELD` |

---

## Section 3: Implementation-Ready v5.0 Architecture & Tool Specifications

### 3.1 New & Upgraded Routes (`studio/server.mjs`) & `FinMarket` Clients (`studio/dist/market.js`)

Add lightweight GET routes on `studio/server.mjs` (same local-origin CORS pattern as line 672) and matching browser-aware wrappers in `FinMarket`:
1. `GET /api/web/search?q=&count=&site=&scope=web|news|wiki&provider=` → **Federated Web Search**
2. `GET /api/news?q=&channels=&count=` → **7×24 Real-Time Financial Wires & News Search**
3. `GET /api/filings?q=&market=cn|hk|us|all&type=&from=&to=&count=` → **CNINFO + EastMoney + SEC EDGAR EFTS/Submissions**
4. `GET /api/filings/section?url=&section=item1a|item7|item8|financials|all` → **SEC 10-K/10-Q/8-K Section Extractor**
5. `GET /api/consensus?q=&include=forecast,reports,industry,macro,northbound` → **A-Share F10 ProfitForecast + Broker Reports + Nasdaq US Consensus**
6. `GET /api/yield-curve?market=us|cn|both&days=5` → **US Treasury CSV + ChinaBond Sovereign/AAA Curves + CFETS Money Market (DR007/FR007/Shibor/LPR/CCPR)**
7. `GET /api/web/fetch?url=&mode=auto|text|tables|outline|jina&offset=&maxChars=&search=` → **Hardened Deep Reader + Table Extractor + Cached Paging**

### 3.2 Exact Tool Designs & Fallback Chains (`desk-tools.js` + `market.js`)

#### Tool 1: Upgraded `web_search` (Federated + RRF Dedup + Progressive BYOK)
- **Zero-Key Fallback Chain** (parallel `Promise.allSettled`, Reciprocal Rank Fusion $1/(60+r)$, URL canonical dedup):
  - **General Web (`scope:"web"`)**:
    - If user configured optional key (`FINDEX_TAVILY_KEY` / `FINDEX_BRAVE_KEY` / `FINDEX_SERPER_KEY` / `FINDEX_BOCHA_KEY` via local settings/env): call chosen structured search API first (1-hop, crisp snippets!).
    - Zero-key default:
      - CN queries (`/[\u4e00-\u9fff]/`): parallel `[cn.bing.com RSS, EastMoney cmsArticleWebOld (when finance keywords present), Google News RSS ZH-CN (if recency/news terms present)]`, plus Wikipedia ZH (`Polite UA`) when conceptual/entity query.
      - EN queries: parallel `[www.bing.com RSS, Google News RSS EN (if recency/news), Wikipedia EN / Wikidata (Polite UA, if conceptual/entity)]`.
- **Cache**: 10-min LRU cache (max 128 keys) normalized by `(scope, site, query.toLowerCase())`.
- **Compact Return Schema** (`<= 1,000 tokens`): `{ query, providersUsed, cached, count, items: [{ title, url, source, publishedAt?, snippet (<=220 chars) }] }`.

#### Tool 2: New `news_wire` (7×24 Breaking Financial News & Event Radar)
- **Arguments**: `{ query?: string, market?: "cn"|"us"|"global"|"all", count?: 1..15 }`.
- **Execution**:
  - **Live Feed Mode (no `query`)**: Parallel fetch `[Sina 7×24 (170ms), EastMoney 7×24 fastColumn=102 (195ms), WallstreetCN global-channel (361ms)]` → merge by Unix timestamp desc, deduplicate near-identical headlines (Jaccard token overlap `>= 0.65`), return top `count` timestamped flashes (`<= 180` chars each).
  - **Event Search Mode (with `query`)**:
    - CN/All: parallel `[EastMoney Stock News Search (217ms), WallstreetCN Article Search (772ms), Google News RSS ZH-CN (990ms)]`.
    - US/Global: parallel `[Yahoo Finance News Search (1254ms), Google News RSS EN (966ms), Bing News RSS EN (792ms)]`.
- **Cache**: 60s TTL for live 7×24 feed; 3-min TTL for keyword news search.

#### Tool 3: New `filings` (Exchange Filings Search + SEC Section Extraction)
- **Arguments**: `{ symbol?: string, query?: string, market?: "cn"|"hk"|"us", category?: "annual"|"interim"|"earnings"|"8k"|"ma"|"inquiry"|"all", from?: string, to?: string, count?: 1..12, extractSection?: { url: string, section: "item1a"|"item7"|"item8"|"outline" } }`.
- **Execution**:
  - **A-Share (`market:"cn"`)**:
    1. If `symbol` given: resolve `orgId` via CNINFO `topSearch/query` (cached 24h!) → `POST cninfo.com.cn/new/hisAnnouncement/query` with exact `stock=${code},${orgId}` + mapped CNINFO `category` + `searchkey` + `seDate`.
    2. Fallback / supplement: `np-anotice-stock.eastmoney.com/api/security/ann?ann_type=A` (165ms).
    3. Return official PDF link `https://static.cninfo.com.cn/{adjunctUrl}` AND notice detail URL.
  - **HKEX (`market:"hk"`)**: `np-anotice-stock.eastmoney.com/api/security/ann?ann_type=H` **with proper `url: https://data.eastmoney.com/notices/detail/${ticker}/${art_code}.html`** (fixing v4.1's missing HK URL bug!).
  - **US SEC EDGAR (`market:"us"`)**:
    - Company filings: `data.sec.gov/submissions/CIK{cik10}.json` returning **ALL key forms** (`10-K`, `10-Q`, `8-K` with `items` codes like `2.02` Earnings / `1.01` Material Agreement, `20-F`, `6-K`, `S-4`, `DEF 14A`, `SC 13D`).
    - Cross-company full-text search: `efts.sec.gov/LATEST/search-index?q=...&forms=...`.
    - **Direct HTML Section Extractor (`extractSection`)**: Fetches filing HTML with SEC UA (cached 30 min in server LRU!), strips `<ix:hidden>`/`<ix:header>`/`<script>`/`<style>`, locates **actual section start** (skipping Table-of-Contents links by requiring >= 800 chars of prose after the matched `Item 1A.` / `Item 7.` / `Item 8.` heading rather than an anchor `<a href>`!), extracts structured Markdown + financial tables, returns bounded chunk (`<= 8,000` chars) with `nextOffset` for follow-up reads.

#### Tool 4: New `consensus` (Analyst Consensus, Research Reports & Sector Valuation)
- **Arguments**: `{ symbol?: string, scope?: "stock"|"industry"|"macro"|"northbound"|"sectors", count?: 1..10, reportInfoCode?: string }`.
- **Execution**:
  - **A-Share Stock (`symbol` is A-share)**: Parallel `[EastMoney F10 ProfitForecast (50ms), EastMoney Broker Reports qType=0 (165ms)]` → returns:
    - `ratingSummary` (latest 1M/3M/6M buy/add/hold/sell counts & consensus rating)
    - `consensusForecast[]` (3Y Actual + 3Y Forward `E`: `year, eps, eps1mAgo, epsRevisionPct, revYi, netProfitYi, roePct, analystCount`)
    - `recentReports[]` (`date, org, title, rating, eps0, eps1, pe0, pe1, infoCode, detailUrl`)
  - **Broker Report Detail (`reportInfoCode`)**: Fetch `zw_stock.jshtml?infocode=...` (232ms) → extract `ctx-content` investment thesis + direct `pdf.dfcfw.com` PDF URL!
  - **Industry (`scope:"industry"`) / Macro (`scope:"macro"`) Reports**: `reportapi.eastmoney.com/report/list?qType=1` (194ms) / `reportapi.eastmoney.com/report/jg?qType=3` (209ms).
  - **US Equity Stock (`symbol` is US NASDAQ or NYSE)**: Parallel `[Nasdaq targetprice (577–1376ms), Nasdaq ratings (1389ms), Nasdaq earnings-forecast (1353ms)]` → returns `targetPrice { low, mean, high }`, `ratings { mean, buy, hold, sell, summary }`, `yearlyEpsForecast[]` (4 forward years with `consensus, high, low, nEst, revUp4w, revDown4w`) and `quarterlyEpsForecast[]`.
  - **Northbound Flow (`scope:"northbound"`)**: `RPT_MUTUAL_DEAL_HISTORY` (`001`+`003` parallel, 118ms).
  - **Sector Board (`scope:"sectors"`)**: `push2.eastmoney.com/api/qt/clist/get?fs=m:90+t:2+f:!50` (93ms).
- **Cache**: 15-min TTL for consensus/reports; 3-min TTL for sectors/northbound.

#### Tool 5: New `yield_curve` & Upgraded `macro`
- **`yield_curve({ market: "us"|"cn"|"both", includeCredit?: true, includeMoneyMarket?: true, days?: 1..10 })`**:
  - **US**: Fetch `home.treasury.gov` daily par yield CSV for current year (fallback prior year if empty), parse all **14 tenors** (`1M, 1.5M, 2M, 3M, 4M, 6M, 1Y, 2Y, 3Y, 5Y, 7Y, 10Y, 20Y, 30Y`), compute `10Y-2Y` & `10Y-3M` spreads, and emit `bootstrapInstruments[]` formatted directly for `FinAnalytics.yieldCurve()`!
  - **CN**: Parallel `[ChinaBond yield.chinabond.com.cn (3M–30Y Sovereign + AAA Bank + AAA MTN curves, 1135ms), EastMoney RPTA_WEB_TREASURYYIELD (fast fallback + 2Y CN + US-CN 10Y spread, 217ms)]` + optional CFETS Money Market (`fdr.json` DR007, `frr.json` FR007, `shibor.json`, `bk-lpr.json`, `fx/ccpr.json`). Compute CN `10Y-1Y`, `10Y-2Y`, `30Y-10Y`, **CN-US 10Y spread**, and **AAA 5Y/10Y credit spreads** (`AAA_MTN - CGB`)!
- **Upgraded `macro`**:
  - Add `cn_customs` (`RPT_ECONOMY_CUSTOMS`), `cn_rmb_loan` (`RPT_ECONOMY_RMB_LOAN`), `cn_lpr` (`RPTA_WEB_RATE`), `cn_shibor` (CFETS), `cn_dr007` (CFETS `fdr.json`), `cn_fx_parity` (CFETS `ccpr.json`).
  - Optimize FRED (`market.js:1495`) to append `&cosd=${lookbackDate}` (2Y lookback for daily/monthly when `count <= 24`, cutting bandwidth **30×** from ~250 KB to ~8 KB!).
  - Add 15-min LRU cache for macro & yield curves.

#### Tool 6: Upgraded `papers` (3-Source Zero-Key Federation + BibTeX)
- Add **arXiv API (`export.arxiv.org/api/query`)** as 3rd parallel source alongside **OpenAlex** and **Crossref** (both upgraded with `mailto=research@findex.local` polite pool!).
- Auto-add `cat:q-fin.* OR cat:econ.*` filter option (`includePreprints !== false`, `domain?: "finance"|"econ"|"all"`).
- Add optional BYOK **Semantic Scholar** (`FINDEX_S2_API_KEY` header `x-api-key`) when user supplies a key (never zero-key!).
- Emit deterministic **BibTeX** entry (`@article` / `@misc` for arXiv preprints) on every returned item (`bibtex` field), plus 60-min LRU cache!

#### Tool 7: Hardened Deep URL & Financial Table Reader (`fetch_url`)
1. **SSRF Hardening (`server.mjs:537-562`)**:
   - Block ALL RFC-reserved IPv4 (`0.0.0.0/8`, `10/8`, `100.64/10`, `127/8`, `169.254/16`, `172.16/12`, `192.0.0/24`, `192.0.2/24`, `192.168/16`, `198.18/15`, `198.51.100/24`, `203.0.113/24`, `224/4`, `240/4`) and IPv6 (`::`, `::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`, AND **both dotted-quad and hex IPv4-mapped** `::ffff:0:0/96` parsed to numeric IPv4!).
   - Keep hop-by-hop `redirect: "manual"` validation (max 4 hops), disallow non-80/443 ports and userinfo.
   - Add per-hostname rate limiter (token bucket: max 4 req/sec per host, SEC strict max 5 req/sec).
2. **Charset & Boilerplate Cleanup (`market.js:1329-1388`)**:
   - Auto-detect `gb18030` / `gbk` / `gb2312` / `big5` / `utf-8` from both HTTP `Content-Type` header and `<meta charset>` / `<meta http-equiv>`.
   - Strip `<script>`, `<style>`, `<noscript>`, `<svg>`, `<nav>`, `<header>`, `<footer>`, `<aside>`, `<ix:hidden>`, `<ix:header>`; prefer `<article>` or `<main>` when text length `>= 40%` of `<body>`.
3. **Structured HTML `<table>` → Markdown & CSV Extractor**:
   - Before stripping tags, extract every `<table>` with `>= 2` rows and `>= 2` columns (resolving simple `colspan` repetition, skipping layout tables where average cell length `> 200` chars).
   - Return `tables: [{ index, caption?, rowsCount, colsCount, markdown (<=1500 chars), csv? }]` (max 5 tables in default mode, or all tables in `mode: "tables"`).
4. **Outline Index + Server-Side Document LRU Cache (15-min TTL, max 32 docs / 16 MB)**:
   - Store parsed `{ title, publishedDate, outline: [{ level, heading, charOffset }], tables, fullText }` in LRU cache keyed by canonical URL.
   - Default `maxChars` tightened from `14000` → **`6000`** (~1,800 tokens!) with returned `outline[]` so the agent inspects headings + tables first and fetches ONLY target sections via `offset` or `search` from RAM in `< 5 ms`!
   - **Smart Bot-Wall Detector + Opt-In `r.jina.ai` Fallback**: Flag bot-wall ONLY on HTTP `403`/`429`/`503` OR (`text.length < 400` AND challenge pattern / JS-empty SPA shell); never false-positive on normal 100KB+ pages (like Wikipedia) that mention `"captcha"` in footer JS! When SPA shell detected and `allowJinaFallback === true`, fall back to `https://r.jina.ai/${curUrl}` (public URLs only).

---

## Section 4: Token-Budgeted Output & Caching Contract (Anti-Bloat Guardrails)

| Tool / Endpoint | Default Max Items | Default Max Payload to LLM | Server LRU Cache TTL | Max Cache Entries |
| :--- | :---: | :---: | :---: | :---: |
| `web_search` | 6 | `<= 3,500 chars` (~900 tok) | 10 min | 128 |
| `news_wire` | 10 | `<= 3,200 chars` (~850 tok) | 60s (live) / 3 min (search) | 64 |
| `filings` (list) | 8 | `<= 3,000 chars` (~800 tok) | 10 min (24h CNINFO `orgId`) | 128 |
| `filings` (`extractSection`) | 1 section | `<= 8,000 chars` (~2,100 tok) | 30 min (parsed doc) | 24 |
| `consensus` | 6 reports + 3Y/4Y table | `<= 4,500 chars` (~1,200 tok) | 15 min | 64 |
| `yield_curve` | 1–5 days, 8–14 tenors | `<= 2,800 chars` (~750 tok) | 15 min | 32 |
| `macro` | 6 obs/series | `<= 3,000 chars` (~800 tok) | 15 min | 64 |
| `papers` | 5 | `<= 4,000 chars` (~1,050 tok) | 60 min | 128 |
| `fetch_url` | 1 chunk + outline + top 3 tables | `<= 6,000 chars` (~1,600 tok) | 15 min (parsed doc) | 32 |

*All 31 working endpoints and 9 rejected endpoints above were empirically verified directly from this Windows workspace on 2026-12-13 with zero paid API calls and zero production code edits.*
