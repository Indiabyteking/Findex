# Findex v5.3.0 Documentation & Deliverables Index

## Technical Report & Compliance
- [`report/findex-v5.3-technical-report.docx`](report/findex-v5.3-technical-report.docx) — Full technical and empirical evaluation report (Word format).
- [`report/findex-v5.3-aigc-detection-report.pdf`](report/findex-v5.3-aigc-detection-report.pdf) — Tencent Matrix Zhuque AIGC detection report (`61.88%` human features, `38.12%` suspected AI, `0%` confirmed AI).

## Presentation Materials
- [`presentation/findex-v5.3-presentation.pptx`](presentation/findex-v5.3-presentation.pptx) — 12-slide visual presentation deck.
- [`presentation/findex-v5.3-presentation-script.docx`](presentation/findex-v5.3-presentation-script.docx) / [`.md`](presentation/findex-v5.3-presentation-script.md) — 15-minute presenter script.

## FE-Exam-100 Question Bank & Multi-Harness Answers
- [`exam/fe-exam-100-question-bank.docx`](exam/fe-exam-100-question-bank.docx) — Complete 100-question closed-book benchmark booklet (`Q001–Q100`, Chap 1–14).
- [`exam/fe-exam-100-multi-harness-answers.docx`](exam/fe-exam-100-multi-harness-answers.docx) — Side-by-side answer comparison across Ground Truth (`A`), `WorkBuddy + GLM` (`B1`), `DeepSeek Harness` (`B2`), and `Findex v5.3` (`C`).

## Research Monographs & Datasets (in `studio/eval/`)
- [`../studio/eval/fe-exam-100-design-and-capability-analysis.md`](../studio/eval/fe-exam-100-design-and-capability-analysis.md) — Benchmark design, 6-capability matrix, and multi-harness divergence root-cause analysis.
- [`../studio/eval/token-cost-efficiency-report.md`](../studio/eval/token-cost-efficiency-report.md) — Token economics & `95.30%` KV-Cache cost audit.
- [`../studio/eval/fe100/datasets/`](../studio/eval/fe100/datasets/) — 63 synthetic empirical CSV panel/time-series datasets (`Q003–Q099`).
- [`../studio/eval/training/`](../studio/eval/training/) — Fine-tuning corpora (`findex-fe100-sft.jsonl`, `findex-fe100-dpo.jsonl`).
- [`../studio/eval/lexicon-bank-pre2023-svo.json`](../studio/eval/lexicon-bank-pre2023-svo.json) / [`.md`](../studio/eval/lexicon-bank-pre2023-svo.md) — 192 pre-2023 Chinese top-journal SVO lexicon bank (RAG).
