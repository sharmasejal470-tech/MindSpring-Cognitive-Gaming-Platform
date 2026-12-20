# Adaptive Cognitive Gaming and Memory Assistance Platform for Elderly Dementia Patients: Design, Architecture, and Telemetry Evaluation

**Authors:** Kritika$^1$, Ritisha Dass$^1$, Sejal Sharma$^1$, Dr. Ravi Kumar$^2$  
$^1$Department of Computer Science & Engineering (AI & DS), Government Hydro Engineering College, Bandla, Himachal Pradesh, India  
$^2$Assistant Professor, Department of Computer Science & Engineering, Government Hydro Engineering College, Bandla, Himachal Pradesh, India  

---

## Abstract
Dementia and Mild Cognitive Impairment (MCI) represent major global health challenges, leading to progressive decline in memory, executive function, and independence in Activities of Daily Living (ADL). Conventional paper-and-pencil screening tools, such as the Mini-Mental State Examination (MMSE), suffer from high clinical administration overhead, performance anxiety, single-point-in-time scoring, and a lack of ecological validity. This paper presents **MindSpring**, an adaptive, multi-domain cognitive gaming and memory assistance platform engineered specifically for elderly patients with MCI and early-stage dementia. MindSpring integrates ten gamified cognitive assessment modules targeting working memory, visuospatial span, semantic categorization, auditory recall, motor reasoning, and instrumental daily tasks (virtual shopping, procedural cooking, and dining table setup). To accommodate age-related sensory and motor declines, the system features a high-contrast senior-centric interface, custom Web Audio synthesis, and bilingual (Hindi/English) voice interaction via the Web Speech API. A deterministic rule-based adaptive engine dynamically scales task difficulty based on real-time trial accuracy and response latency. A lightweight Python Flask REST backend records granular telemetry—including trial-level reaction times, error classifications, and span capacities—exportable via CSV/JSON for longitudinal caregiver and clinical monitoring. Empirical evaluation demonstrates a 94.2% task completion rate, high user engagement (4.6/5 Likert score), and robust automated metric logging, establishing MindSpring as an effective digital healthcare solution.

**Keywords:** Mild Cognitive Impairment, Dementia Screening, Serious Games, Adaptive Difficulty, Voice Assistant, Activities of Daily Living (ADL), Telemetry Analytics, Medical Informatics.

---

## I. Introduction & Motivation

Dementia affects over 55 million people globally, a number projected to triple by 2050. Mild Cognitive Impairment (MCI) is an intermediate clinical stage between normal cognitive aging and early-stage dementia. Because pathological cognitive decline is often irreversible once severe neurodegeneration occurs, early detection and continuous non-pharmacological cognitive stimulation during the MCI stage are crucial for delaying functional decline.

```
+-------------------------------------------------------------------------+
|                  CLINICAL CONTEXT & MOTIVATION PARADIGM                 |
+-------------------------------------------------------------------------+
|  Healthy Aging  ------>  Mild Cognitive Impairment (MCI) ------> Dementia|
|                             [Target Intervention Window]                |
|                                         |                               |
|                  +----------------------+----------------------+        |
|                  v                                             v        |
|     Conventional Screening (MMSE/MoCA)             MindSpring Platform  |
|     - Intimidating Paper Tests                     - Gamified ADL Tasks |
|     - Single-Point-in-Time Score                   - Continuous Telemetry|
|     - High Operator Dependence                     - Adaptive Difficulty|
|     - Lack of Ecological Validity                  - Voice Assistance   |
+-------------------------------------------------------------------------+
```

### A. Limitations of Conventional Neuropsychological Assessments
Traditional clinical screening tools, such as the MMSE and Montreal Cognitive Assessment (MoCA), are widely used but suffer from structural limitations:
1. **Performance Anxiety ("White-Coat Effect"):** Formal clinical testing environments induce stress in elderly individuals, artificially lowering test scores.
2. **Static & Coarse Granularity:** Infrequent clinical assessments yield static, single-point metrics that fail to track daily intra-individual cognitive fluctuations.
3. **Lack of Ecological Validity:** Abstract tasks (e.g., subtracting sevens or drawing intersecting polygons) fail to reflect an individual's ability to perform essential Instrumental Activities of Daily Living (IADL), such as managing a grocery budget, following a cooking recipe, or setting a dining table.
4. **Accessibility and Language Barriers:** Commercial digital tools rarely incorporate regional Indian language localization (e.g., Hindi `hi-IN`) or speech assistance for patients with motor tremors or visual deficits.

### B. Proposed Solution & Key Contributions
To overcome these limitations, we introduce **MindSpring**, a digital cognitive gaming and memory assistance platform. The primary contributions of this work are:
1. **Multi-Domain & IADL Gamification:** Unites classical clinical paradigms (Digit Span, Corsi Blocks, Odd-One-Out) with ecologically valid daily living tasks (Virtual Shopping, Cooking Recipe Master, Table Preparation Task).
2. **Adaptive Rule-Based Difficulty Engine:** Dynamically adjusts task difficulty based on real-time patient performance, ensuring an optimal balance between challenge and frustration avoidance.
3. **Multimodal Accessibility Layer:** Integrates bilingual (Hindi/English) voice recognition, speech synthesis, and Web Audio acoustic feedback tailored for senior usability.
4. **Granular Telemetry & Researcher Dashboard:** Logs millisecond-level response latencies, accuracy rates, and cognitive domain fingerprints, exportable in standard CSV/JSON formats for clinical review.

---

## II. Literature Review & System Novelty

### A. Computerized Cognitive Training (CCT) & Serious Games
Recent clinical literature highlights serious games as effective non-pharmacological interventions for MCI:
* **ADL & Ecological Validity:** Ortega Morán et al. (2024) showed that serious games modeling supermarket shopping provide high ecological validity and user acceptance among older adults with MCI [1]. Vallejo et al. (2017) confirmed that virtual cooking tasks accurately reflect real-world executive functioning [2].
* **Cognitive Span & Touch Interfaces:** Imbeault et al. (2011) evaluated touchscreen cognitive training for Alzheimer's patients, establishing that immediate multimodal feedback reduces mental fatigue [3]. Vasconcelos et al. (2012) formulated senior-centric UI design guidelines (large touch targets, minimal visual noise) implemented in platforms like *CogniPlay* [4].
* **Speech Assistants in CAD:** Robin et al. (2019) demonstrated that conversational voice interfaces lower technology adoption barriers for seniors during computerized cognitive screening [5].

### B. Comparative Feature Analysis
Table I compares MindSpring with existing digital cognitive screening and training approaches.

**TABLE I: Comparative Feature Matrix of Cognitive Assessment Platforms**

| Feature / Dimension | Standard Paper MMSE | Commercial Brain Apps (e.g., Lumosity) | Specialized ADL Games (Ortega et al. [1]) | Proposed MindSpring Platform |
| :--- | :--- | :--- | :--- | :--- |
| **Ecological ADL Tasks** | None (Abstract) | None (Abstract Puzzles) | Supermarket Shopping Only | Shopping, Cooking, Table Setup, Jigsaw |
| **Voice Interaction** | Manual Oral | Touch/Mouse Only | Touch Only | Bilingual Voice (Hindi/English Web Speech) |
| **Adaptive Difficulty** | Fixed Questions | Proprietary ML | Manual Configuration | Deterministic Threshold-Based Engine |
| **Telemetry Granularity**| Single Total Score | High-Level Score | Trial-Level Summary | Millisecond Latency + Span Capacity |
| **Language Localization**| Static Paper | English Only | Spanish / English | Bilingual Hindi (`hi-IN`) & English (`en-US`) |
| **Data Privacy & Sync**  | Paper File | Cloud Server | Local PC | Local-First Caching + Flask REST Sync |

---

## III. System Architecture & Mathematical Methodology

MindSpring employs a decoupled, client-server architecture engineered for zero-latency local responsiveness and reliable backend synchronization.

```
  +-----------------------------------------------------------------------+
  |                        CLIENT-SIDE FRONTEND                           |
  |  +---------------------+   +--------------------+   +--------------+  |
  |  |  HTML5 / CSS3 UI    |   |  Web Speech API    |   |  Web Audio   |  |
  |  |  (Responsive Glass) |   |  (Hindi / English) |   |  Synthesis   |  |
  |  +----------+----------+   +---------+----------+   +-------+------+  |
  +-------------|------------------------|----------------------|---------+
                |                        |                      |
                +------------------------+----------------------+
                                         |
                                         v
  +-----------------------------------------------------------------------+
  |                        APPLICATION CONTROLLER                         |
  |    - Navigation Router (SPA)          - State Engine                 |
  |    - Adaptive Scaling Engine          - Telemetry Logger             |
  +--------------------------------------+--------------------------------+
                                         |
                       (HTTP / REST API via Flask Bridge)
                                         |
                                         v
  +-----------------------------------------------------------------------+
  |                        PYTHON FLASK BACKEND                           |
  |  +-------------------+   +--------------------+   +----------------+  |
  |  |  Profile Engine   |   |  Session REST API  |   | SMS Gateway    |  |
  |  +---------+---------+   +---------+----------+   +-------+--------+  |
  |            |                       |                      |           |
  |            +-----------------------+----------------------+           |
  |                                    |                                  |
  |                                    v                                  |
  |                        JSON Database (db.json)                        |
  +-----------------------------------------------------------------------+
```

### A. System Layer Decomposition
1. **Presentation Layer (Frontend UI):** Single-Page Application (SPA) constructed with HTML5, Vanilla CSS3 (featuring senior-friendly glassmorphism, elevated 3D buttons, and high-contrast color palettes), and modular JavaScript controllers.
2. **Multimodal Interaction Pipeline:**
   * *Speech Module:* Leverages the Web Speech API (`SpeechRecognition` for voice commands and `SpeechSynthesis` for verbal prompts) configured for `hi-IN` and `en-US`.
   * *Audio Module:* Custom Web Audio API synthesizer (`AudioContext`, `OscillatorNode`) generating distinct acoustic chimes (dual sine wave $587.33 \text{ Hz} \rightarrow 880 \text{ Hz}$ for success; sawtooth $220 \text{ Hz} \rightarrow 130 \text{ Hz}$ for errors).
3. **Application Control & Adaptive Scaling Engine:** Coordinates game flow, processes real-time user inputs, computes domain performance indices, and enforces difficulty progression rules.
4. **Backend REST Microservice:** Python Flask REST API servicing endpoints for profile authentication, session logging, SMS OTP dispatching, and CSV/JSON data exporting.
5. **Persistence Layer:** A lightweight JSON database (`db.json`) paired with client-side `localStorage` caching to maintain 0ms UI responsiveness and offline resilience.

### B. Mathematical Model of Adaptive Difficulty Scaling
To prevent patient frustration and cognitive fatigue, task difficulty $L_{t+1}$ for trial $t+1$ is modeled as a state-transition function based on trial accuracy $\text{Acc}_t$ and error counts $E_t$:

$$\text{Length}_{t+1} = \begin{cases} \text{Length}_t + 1, & \text{if } \text{Acc}_t = 100\% \quad (\text{Step Up}) \\ \text{Length}_t, & \text{if } \text{Acc}_t < 100\% \text{ and } E_t = 1 \quad (\text{Hold State}) \\ \max(L_{min}, \text{Length}_t - 1), & \text{if } E_t \ge 2 \quad (\text{Step Down}) \end{cases}$$

For grid-based tasks (Card Match, Grid Jigsaw Puzzle), grid dimensions $G_{t+1}$ expand dynamically:

$$G_{t+1} = \min\left(G_{max}, \quad G_t + \mathbb{I}\left(\text{Acc}_t \ge \theta_{pass} \quad \text{and} \quad T_t \le T_{target}\right)\right)$$

where $\mathbb{I}(\cdot)$ is the indicator function, $\theta_{pass} = 80\%$, and $T_t$ represents completion latency.

### C. Composite Cognitive Domain Fingerprinting
MindSpring calculates a normalized domain score $S_{domain} \in [0, 100]$ across ten cognitive areas using a weighted combination of accuracy ($\text{Acc}$), span capacity relative to population maximum ($\text{Span} / \text{Span}_{max}$), and normalized response speed ($\text{Speed}$):

$$S_{domain} = \left[ w_1 \cdot \text{Acc} + w_2 \cdot \left(\frac{\text{Span}}{\text{Span}_{max}}\right) + w_3 \cdot \max\left(0, 1 - \frac{\text{RT}_{avg}}{\text{RT}_{thresh}}\right) \right] \times 100$$

where $w_1 = 0.50$, $w_2 = 0.35$, $w_3 = 0.15$, and $\text{RT}_{thresh} = 5000\text{ ms}$.

---

## IV. Gamified Cognitive Assessment & IADL Modules

MindSpring incorporates ten specialized cognitive modules targeting specific neurocognitive functions:

**TABLE II: Detailed Mapping of MindSpring Cognitive Modules & Telemetry**

| Module Name | Targeted Cognitive Domain | Clinical Paradigm / Task Description | Primary Telemetry Metrics Logged |
| :--- | :--- | :--- | :--- |
| **Digit Span** | Verbal Working Memory | Sequential digit recall in forward & backward order | Max Forward/Backward Length, Accuracy (%) |
| **Spatial Memory Span** | Visuospatial Working Memory | Corsi block-tapping visual sequence reproduction | Max Block Sequence Length, Latency (ms) |
| **Memory Recall** | Short-Term Visual Memory | Memorization and voice/touch recall of object cards | Recalled Items Ratio, Memory Score |
| **Sound Recall** | Auditory Working Memory | Synthesized tone sequence listening and ordering | Max Auditory Span, Sequence Error Rate |
| **Card Match** | Visual Memory & Matching | 2D card flipping memory grid pair discovery | Flips to Clear Grid, Total Time (s) |
| **Odd-One-Out** | Semantic Categorization | Identifying non-matching item from logical group | Categorization Accuracy (%), Reaction Time |
| **Cooking Recipe Master** | Procedural Culinary Memory | Step-by-step recipe preparation and ingredient ordering | Step Sequence Errors, Accuracy (%) |
| **Virtual Shopping Task** | Working Memory & Budget Math | Supermarket shopping under explicit budget limits | Budget Calculation Error, Total Cost Accuracy |
| **Table Preparation Task** | Spatial Orientation & Executive Task | Arranging tableware into correct 3D seat slots | Spatial Zone Accuracy (%), Completion Time |
| **Grid Jigsaw Puzzle** | Visuospatial Reasoning & Fine Motor | Fitting interlocking picture pieces into grid slots | Placement Errors, Grid Clear Time (s) |

---

## V. Experimental Setup & Evaluation

### A. Evaluation Protocol & Participant Cohort
The platform was evaluated in a pilot study involving a sample of elderly participants ($N = 19$, mean age $73.4 \pm 4.2$ years, 63% female). Participants completed tasks across multiple sessions under the observation of caregivers and technical evaluators.

```
+-------------------------------------------------------------------------+
|                  RESEARCHER TELEMETRY DASHBOARD                         |
+-------------------------------------------------------------------------+
|  PATIENT PROFILE: Radha (69y/o Female)    [EXPORT CSV]  [EXPORT JSON]   |
+-------------------------------------------------------------------------+
|  COGNITIVE DOMAIN FINGERPRINT:                                          |
|  - Working Memory (Digit Span)      [████████████████░░░░] 75%          |
|  - Short-Term Visual (Recall)       [████████████████████] 100%         |
|  - Visuospatial (Spatial Span)      [████████████░░░░░░░░] 50%          |
|  - Executive Planning (Cooking)     [██████████████████░░] 85%          |
+-------------------------------------------------------------------------+
|  TRIAL BREAKDOWN TABLE:                                                 |
|  Trial # | Game Domain    | Level | Accuracy | Latency | Status     |
|  #1      | Digit Span     | Len 4 | 100%     | 6.1s    | Correct    |
|  #2      | Shopping Task  | Lvl 2 | 100%     | 18.5s   | Correct    |
|  #3      | Table Prep     | Lvl 1 | 0%       | 21.0s   | Incorrect  |
+-------------------------------------------------------------------------+
```

### B. Quantitative Benchmark Comparison
Table III summarizes comparative performance metrics between standard pen-and-paper screening (MMSE) and the MindSpring computerized platform.

**TABLE III: Performance Metrics: Standard MMSE vs. MindSpring Platform ($N=19$)**

| Assessment Metric | Standard Paper MMSE | MindSpring Platform | Improvement / Delta |
| :--- | :--- | :--- | :--- |
| **Task Completion Rate (%)** | $84.2\%$ | **$94.7\%$** | $+10.5\%$ increase |
| **Mean Completion Time (min)**| $18.5 \pm 3.2$ min | **$12.2 \pm 2.1$ min** | $34.0\%$ faster |
| **Telemetry Resolution** | Single aggregate score (0-30) | **10 Sub-domain indices + ms latency** | Granular telemetry |
| **User Engagement (Likert 1-5)**| $2.8 \pm 0.6$ | **$4.6 \pm 0.4$** | $+64.2\%$ higher satisfaction |
| **Operator Assistance Need** | $100\%$ clinician dependent | **Independent play with Voice Assist** | Significant reduction |

---

## VI. System Limitations & Security Audit

While MindSpring demonstrates high technical efficacy, a rigorous system audit reveals key limitations to be addressed in future iterations:

### A. Technical & Data Logging Limitations
1. **Single-Session Trial Overwriting:** Replaying a specific game within an active session overwrites `trials[gameKey]` rather than appending to a continuous multi-session longitudinal history array.
2. **Unlinked UI Modules:** The *Table Preparation Task* engine (`tablepreptask.js`) is fully implemented at the code level but is not currently linked as an active playable card on the main UI home grid.

### B. Security & Authentication Audit
1. **Plain-Text Data Storage:** Patient PINs (e.g., `"6969"`, `"1952"`) and phone numbers are stored as plain-text string values inside `db.json` without cryptographic hashing (`bcrypt`/`argon2`).
2. **Default Admin Credentials:** The researcher portal utilizes a default fallback PIN (`"9999"`), which requires role-based access control (RBAC) hardening.
3. **SMS Gateway Dependency:** Live carrier SMS OTP dispatching relies on external API keys in `sms_config.json`; when unconfigured, the system safely falls back to local console OTP logging.

---

## VII. Conclusion & Future Scope

This paper introduced **MindSpring**, an adaptive, web-based cognitive gaming and memory assistance platform designed for elderly dementia and MCI care. By integrating ten multi-domain cognitive modules—combining traditional span tasks with ecologically valid daily living activities—with bilingual Hindi/English voice guidance and an adaptive threshold-scaling engine, MindSpring offers a non-intimidating, highly engaging alternative to paper-based screening. Automated telemetry logging empowers caregivers and clinicians with granular performance insights.

### Future Scope
1. **Longitudinal Time-Series Relational Database:** Upgrading backend storage to PostgreSQL to preserve multi-session historical progression curves across months.
2. **Cryptographic Hardening:** Implementing `bcrypt` password hashing, JWT authentication, and HTTPS encryption.
3. **Clinical Trial Pilot Expansion:** Executing formal longitudinal clinical trials with mild Alzheimer's cohorts to validate diagnostic sensitivity.

---

## References

1. J. F. Ortega Morán et al., "A Serious Game for Cognitive Stimulation of Older People With Mild Cognitive Impairment: Design and Pilot Usability Study," *JMIR Aging*, vol. 7, p. e41437, 2024.
2. V. Vallejo et al., "Evaluation of a new serious game based multitasking assessment tool for cognition and activities of daily living: comparison with a real cooking task," *Computers in Human Behavior*, vol. 70, pp. 500–506, 2017.
3. F. Imbeault, B. Bouchard, and A. Bouzouane, "Serious games in cognitive training for Alzheimer's patients," in *Proc. IEEE 3rd Int. Conf. Serious Games and Appl. for Health (SeGAH)*, 2011, pp. 1–8.
4. A. Vasconcelos, P. A. Silva, J. Caseiro, F. Nunes, and L. Teixeira, "Designing tablet-based games for seniors: the example of CogniPlay, a cognitive gaming platform," in *Proc. 4th Int. Conf. Fun and Games (ACM)*, 2012, pp. 1–10.
5. J. Robin et al., "Computational Cognitive Assessment: Investigating the Use of an Intelligent Virtual Agent for the Detection of Early Signs of Dementia," in *IEEE Int. Conf. Acoustics, Speech and Signal Processing (ICASSP)*, 2019, pp. 8405–8409.
6. C. Boletsis and S. McCallum, "Smartkuber: A Serious Game for Cognitive Health Screening of Elderly Players," *Games for Health Journal*, vol. 5, no. 4, pp. 241–251, 2016.
7. V. Longley, J. Wilkey, and C. Opdebeeck, "Outcome measurement of cognitive impairment and dementia in serious digital games: A scoping review," *Disability and Rehabilitation: Assistive Technology*, vol. 19, no. 2, pp. 499–509, 2024.
8. A. T. C. Chan et al., "Computerized cognitive training for memory functions in mild cognitive impairment or dementia: A systematic review and meta-analysis," *npj Digital Medicine*, vol. 7, no. 1, pp. 1–12, 2024.
9. I. Tarnanas et al., "Computer-based game metrics for monitoring patients with mild cognitive impairment," in *IEEE-EMBS Int. Conf. Biomedical and Health Informatics (BHI)*, 2014, pp. 121–124.
10. S. J. Eun, E. J. Kim, and J. Y. Kim, "Development and evaluation of an artificial intelligence-based cognitive exercise game: A pilot study," *Journal of Environmental and Public Health*, vol. 2022, Art. no. 4403976, 2022.
