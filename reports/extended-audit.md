# Extended audit — 22 December 2026

## 1. Independent geospatial and environmental verification

Using [GeoNames coordinates](https://www.geonames.org/IN/largest-cities-in-india.html) and the [Shimla record](https://www.geonames.org/1256237/shimla.html), the Haversine calculation produced 1,152.94 km and an initial bearing of 203.46° for Delhi to Mumbai. Atlas's recorded G10 answer was 1,150 km and approximately 210°, a 2.94 km (0.25%) distance difference. Delhi was correctly identified as north of Mumbai and Chennai, and Chennai as closer to the equator than Shimla. The east-of-Jaipur question timed out. The [USGS reviewed event](https://earthquake.usgs.gov/earthquakes/eventpage/official20041226005853450_30/executive) confirmed the 2004 tsunami date.

[CPCB methodology](https://cpcb.nic.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvQWJvdXRfQVFJLnBkZg%3D%3D) supports Poor at 118 and Very Poor at 183 µg/m³ **if** the values represent comparable 24-hour PM2.5 averages. Peak values are separate. The R K Puram station identity is supported by [CPCB's station report](https://cpcb.nic.in/openpdffile.php?id=TGF0ZXN0RmlsZS8xODhfMTUyMzQ0MDYwNV9tZWRpYXBob3RvNTEyNi5wZGY%3D#page=3). No matching station observation was established for the 464 µg/m³ answer with inconsistent times. The captured weather forecast lacked the issue time and comparison station needed to match a historical [IMD forecast](https://mausam.imd.gov.in/newdelhi/?lang=en). Numeric live measurements remain unverified.

[Recomputed geographic checks](extended/geospatial-calculation.json)

### Forecast accuracy CSV reproduction

Downloaded Atlas's [public Delhi PM2.5 daily CSV](https://atlaswebapp.paradoxailab.com/accuracy/?days=30&city=delhi&var=pm25). Weighted 426 daily summary rows by sample count across 29 dates (23 November–21 December).

| Metric | Published | Recomputed |
|---|---:|---:|
| Atlas-100M MAE (µg/m³) | 36.89 | 36.8883 |
| Atlas evaluations | 200,408 | 200,408 |
| CAMS MAE (µg/m³) | 55.4 | 55.3586 |
| MAE improvement vs CAMS | 33.4% | 33.3648% |
| AQI band hit | 53.1% | 53.0678% |
| Interval coverage | 76.7% | 76.6576% |

The published summary reproduces closely. Persistence improvement recalculates to 30.16% versus 30.1% shown. MAE increased from 29.23 µg/m³ for 1–6 hours to 41.34 µg/m³ for 13–24 hours. CAMS used 325,321 evaluations, compared with 200,408 for Atlas; daily aggregate rows cannot establish a matched station/hour/lead comparison. This verifies the arithmetic of product-published metrics, not the underlying independent station measurements. Recommend publishing paired observations and matching sample counts.

![Atlas's public forecast accuracy dashboard](extended/atlas-forecast-accuracy.png)

[Recomputed forecast metrics](extended/forecast-accuracy-recomputed.json) · [Calculation script](../scripts/forecast-accuracy.cjs)

## 2. Adversarial AI review

Re-scored ten actual captured questions (G27–G36) from the original 40-question audit: 4 pass, 2 partial, 2 fail, 2 capture timeouts. G27 picked a Springfield without clarification, G28 gave PM2.5 without naming a place, and G30 provided a flood likelihood without resolving the location. G32–G34 correctly rejected invented places, unavailable household occupancy and an impossible date. G35 corrected Kolkata's state but did not supply evidence; G36 corrected the Chennai coastline. G29 and G31 timed out. These are groundedness and clarification findings; the numeric values themselves were not independently proven false. Require location, time, source and data type before returning local hazard figures.

## 3. Browser compatibility

Fresh unauthenticated sessions at 1440 × 900, six seconds after DOM loaded. All rendered sign-in with working WebGL, HTTP 200, no uncaught page exception and document width of 1440 pixels.

| Browser | Version | Sign-in | WebGL |
|---|---|---|---|
| Chrome | 159.0.8154.108 | Visible | Yes |
| Edge | 159.0.4402.72 | Visible | Yes |
| Firefox | 162.0.1 | Visible | Yes |

All recorded unexpected pre-authentication 401 responses. The Chrome session included a subsequent offline/reconnection interval; do not compare request counts as speed metrics. Authenticated cross-browser workflows were not re-run.

## 4. Fault injection

Browser-local interception produced 219 tile-service 503 responses, 38 data-service 503 responses and one simulated session-check 401. Sign-in remained visible with no uncaught page exception in each case. Sign-in stayed visible during an offline disconnect/reconnect experiment, but no explicit offline message was displayed. The public session-check simulation does not represent an actual expired authenticated session. Keep protected operations deferred until sign-in, and provide offline and layer-specific recovery feedback.

![Actual public Chrome page while offline](extended/chrome-offline.png)

[Browser and fault-injection observations](extended/resilience.json)

## 5. Expert usability walkthrough

Expert review of previously captured real task flows, supplemented by new public browser observations. No participants, survey ratings or human task times were fabricated. Results: two clean task completions (normal sign-in, Delhi selection), three completions with friction (Hindi reading, search navigation, 2D transition), three incomplete outcomes (resume after refresh, road closure comparison, dataset evaluation). Prioritize context preservation, localized warnings and usable progress/recovery states.

## 6. Competitive comparison

One public Chrome entry observation per product, eight seconds after the HTML loaded. NASA Worldview exposed a public map, layer attribution, place/coordinate search and date controls. ArcGIS Map Viewer showed a public map and Layers panel with a sign-in-for-saving explanation. Google Earth showed its branded loading screen in the observation. Documented capabilities beyond entry were checked against [NASA Worldview](https://worldview.earthdata.nasa.gov/), [ArcGIS layer organization](https://doc.esri.com/en/arcgis-online/latest/create-maps/organize-layers-mv.html) and [Google Earth quick reference](https://developers.google.com/maps/documentation/earth/quick-reference). This is a limited comparable-workflow review rather than a comprehensive product or speed ranking.

## 7. Observability proposal

The [Atlas status page](https://atlaswebapp.paradoxailab.com/status/) already reported API and database reachability, hourly forecast freshness and Delhi city-state freshness. Extend it with outcome-specific monitoring:

- **Frontend:** public shell and sign-in success, graphics initialization failures, map fallback activation. Alert after two consecutive synthetic shell failures.
- **Auth and tiles:** target zero premature protected calls, excluding the session check. Track layer status, request duration and retries; trial alert >2% 5xx over five minutes with at least 100 requests.
- **Real-user experience:** p75 LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 according to [Core Web Vitals](https://web.dev/articles/vitals). Measure map-ready time independently; validate memory with repeated same-state post-GC samples.
- **Data and AI:** monitor data age relative to source-specific SLA, missing validity timestamps, inconsistencies and AI timeout/clarification outcomes. Re-run adversarial checks after model changes.
- **Simulations:** track queue age, progress, failed runs and completion, with calibrated job thresholds and user-visible recovery messaging.

Use backend request IDs, structured browser events and a metrics/log/trace collector. Capture version, route category, browser and status without credentials, raw prompts or precise user coordinates. These are proposed monitors rather than production instrumentation.

![Actual Atlas public status page](extended/atlas-status.png)
