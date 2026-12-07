# SunRoot B2B research: audit of the 7 Dec 2026 dossier

Status: working document. Nothing here is final. Labels: **VERIFIED** (read from a source this session), **ESTIMATE** (reasoned, not sourced), **UNVERIFIED** (carried over, not checked), **FIELD VALIDATION REQUIRED** (only a school visit can confirm).

## 1. What I verified this session

| Claim | Result | Source |
|---|---|---|
| Paystack local fee is 1.5% + ₦100, fee capped at ₦2,000, ₦100 waived under ₦2,500 | **VERIFIED** from the help-centre article. The main pricing page refused automated access (403), so confirm on the pricing page in a browser. | https://support.paystack.com/en/articles/2130306 |
| Paystack has a separate school rate | **VERIFIED, new finding.** "0.7% capped at N1,500 for Local card payments", other methods flat ₦300, for Nigeria-based educational institutions that notify Paystack by form. Applies to the school as the payee, so probably only if SunRoot's payers are schools. **Ask Paystack whether SunRoot qualifies.** | same article |
| NDPA 2023 and the GAID (20 Mar 2025) are now the governing instruments, the 2019 NDPR is repealed (from 19 Sep 2025) | **Secondary sources only.** The GAID PDF returned 403 to the fetcher, so I could not read its children's provisions. | https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf (download in a browser) |
| Competitor pricing | **VERIFIED as published by third-party articles in Aug 2026**, not on vendor sites. See `03-competitors.md`. | Nairametrics 19 Aug 2026, HeadTeacher.ng 31 Aug 2026 |

## 2. Not verified (carried over, still open)

- **Census totals** (Lagos 11,173 and Imo 1,956 private schools, all levels). I did not reach the 2024/25 census table. The dossier gave citation IDs, not URLs. FIELD VALIDATION REQUIRED: get the report from education.gov.ng.
- **Lagos 1,773 private secondary listings.** A directory count, not an audited number. Reconcile with Lagos State OEQA records.
- **Imo secondary count.** The dossier's 350 is a placeholder. Do not use it outside the model. Extract and deduplicate the Imo directory.
- **234 average enrolment.** A mixed primary/secondary sample from one study. Planning only.
- **Fee bands.** No official source. The ₦1,716,000 Lagos example is a historical 2024/25 figure.
- **NAPPS Imo and Lagos chapter contacts.** A web search found nothing. Phone the national office.
- **All 50 prospects.** None re-verified. They are in `prospects.csv` as leads with every status field set to UNVERIFIED.

## 3. Contradictions and gaps I found

1. **Price conflict inside the product.** The dossier says ₦4,000 per student and ₦7,000 per teacher per term. The app's plan file currently has School at ₦3,700 per seat per term and Teacher at ₦7,500 per semester. Pick one set before pitching and update `lib/billing/plans.ts` to match.
2. **₦4,000 is much higher than published competitor prices** (about 4 to 13 times per-student rates of school-management tools). They sell a different product, so this is not an error, but a proprietor will compare. See `03-competitors.md`.
3. **Privacy page says users 16 and over may sign up alone.** The NDPA commentary I found says consent from a parent or guardian is needed for children, commonly under 18. A secondary-school product mostly serves under-18s. This needs a lawyer's view and probably a change to the sign-up and school flow. The privacy page also still has a TODO about confirming the privacy@ email address works.
4. **AI provider terms.** The app's model registry is built around Gemini's free quota ("highest free quota"), plus Groq and OpenRouter. If production calls run on a free tier, the provider's terms may allow using the data to improve its models. Children's learning data should not go there. Confirm the paid-tier and data-use settings for every provider before any school pilot.
5. **Payment fees are small.** The 1.5% figure is right, One lump payment per school means and one lump payment per school caps the fee at ₦2,000. The real cost drivers are AI and your time, not fees.

## 4. Product feature truth table (from the repository, 7 Dec 2026)

| Capability the pitch mentions | Status | Evidence |
|---|---|---|
| Student AI tutor, notes, practice, flashcards, quizzes | **Shipped** (not tested in real classrooms) | `app/(app)/tutor`, `practice`, `notebook`, `lib/ai/tasks.ts` |
| Teacher dashboard with class progress | **Shipped, untested in a school** | `classes/heatmap`, `schools/page.tsx` roster and CSV export |
| School accounts, invite code, bulk student and teacher registration | **Shipped, untested** | `app/(app)/schools/page.tsx` |
| WhatsApp progress report to a parent | **Shipped** as a share link, not a parent portal | `sendParentWhatsAppReport` |
| Student weak topics / knowledge gaps | **Shipped** via the student evaluation AI task | `student_evaluation` |
| Attendance | **Shipped** | `app/api/attendance` |
| Account data download and deletion | **Shipped** | `app/api/me/delete`, privacy page |
| Parent portal, school-wide login, LMS integration | **Not found. Do not promise.** | |
| Offline / low-bandwidth mode | **Partial.** An `offline` area exists. Test before claiming. | `app/(app)/offline` |
| Per-student AI cost tracking | **Partial.** Daily total spend is tracked (`aiSpend`), not per student. Needed for the model. | `lib/ai/openrouter-spend.ts` |
| Billing limits | **Built but off** until `BILLING_ENFORCED=1` | `lib/billing/plans.ts` |

Rule for sales: demo only what is in the "Shipped" rows, on real phones, before every pitch.

## 5. Research backlog (what to do next, in order)
1. Test the product end to end on a low-cost Android phone and a school PC over weak data.
2. Confirm AI provider paid-tier and data-retention settings. Add per-student cost logging.
3. Read the GAID children's sections and the census table in a browser. Get a Nigerian data-protection lawyer to review the school contract and consent flow.
4. Call NAPPS national office for the Imo and Lagos chapter contacts.
5. Verify the 10 Owerri first-priority schools by phone or visit. Fill `prospects.csv`.
6. Interview 10 proprietors or principals about price, devices and decision process. Replace the model's ESTIMATE funnel rates with real ones.
7. Get vendor price sheets for Edves, Schoolgate, Gradely and uLesson.
