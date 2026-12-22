# End-to-end synthetic model scoring verification

**Result: Pass.** Atlas evaluated the controlled fixture and matched the independent score and every class-level result. It also rejected a deliberately included non-test key.

## Experiment

1. Created a dedicated, clearly named synthetic QA project and uploaded 30 fictional crop observations with two classes, `healthy` and `water_stress`. All 30 were labelled using the predetermined fixture labels.
2. Froze version 1 with seed 42 and configured proportions of 50% train, 20% validation and 30% test. Atlas produced exactly 15 training, 6 validation and 9 test rows. The test set contains six healthy and three water-stress examples.
3. Exported the nine test rows through the normal dataset UI. Recorded a rule-based QA run in Train. The rule classified soil moisture below 30% as water stress. Two predictions, one per class, were deliberately flipped to exercise the scorer's error handling. No learned model was trained and no self-reported metric was entered.
4. Submitted an extra known non-test key, `qa-ml-eval-003`, with the nine predictions. Atlas rejected the whole invalid batch with HTTP 422 and an explanatory message. No score was recorded for that batch.
5. Removed the extra key and sent nine test-only predictions. Atlas accepted the batch (HTTP 200) and measured its accuracy, macro-F1 and confusion matrix.
6. Independently calculated the same scores from the exported synthetic truth labels and predictions. Compared the result against Atlas's response, including every class precision, recall and F1 value, all confusion cells and missing predictions.

![Actual labeling completion, 30 of 30](labels-complete.png)

## Measured versus independently calculated

| Measure | Atlas | Independent calculation |
|---|---:|---:|
| Test rows | 9 | 9 |
| Correct predictions | 7 | 7 |
| Accuracy | 77.7778% | 77.7778% |
| Macro-F1 | 0.75 | 0.75 |
| Healthy F1 | 0.833333 | 0.833333… |
| Water-stress F1 | 0.666667 | 0.666667… |
| Missing predictions | 0 | 0 |

All numerical results agree within Atlas's rounding precision. The confusion matrix matches exactly.

![Actual Atlas measured score](atlas-score.png)

![Actual measured confusion matrix](confusion-matrix.png)

![Actual HTTP 422 guard message for non-test input](non-test-guard.png)

## Reproduce independently

```bash
node scripts/verify-synthetic-score.cjs reports/ml-evaluation/predictions.json
```

- [Fictional input CSV](synthetic-crops.csv)
- [Normalized test labels and controlled predictions](predictions.json)
- [Expected independent score](expected-score.json)
- [Sanitized Atlas measured score and guard result](atlas-measured-score.json)

This verifies scoring correctness for a controlled classification fixture. It is not evidence of real agricultural model quality. The fixture, project and frozen data-card descriptions explicitly identify the data as synthetic. The import sample checkbox was not selected, so raw exports marked the records `OBSERVED`; those raw exports are kept out of this public repository. Future synthetic runs should enable the sample flag during import.
