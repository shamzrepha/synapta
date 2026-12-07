# School acquisition strategy and 90-day plan (Owerri first, then Lagos)

Built on the dossier of 7 Dec 2026, corrected by `01-audit-and-findings.md`. Numbers come from `sunroot-24-month-model.xlsx` (every input there is an ESTIMATE except prices).

## 1. What the model says (Base case, ESTIMATES)
- About **12 paying schools by month 12 and 22 by month 24**, roughly **₦59M invoiced and ₦53M collected over 24 months**, with total costs near ₦17M. Cash dips to about **-₦1.4M** before the first term's payments arrive, so you need that much runway or a school that pays upfront.
- **Conservative** (100 students and 8 teachers per school, 30% pilot-to-paid): about 3 schools at month 12, **a loss of about ₦2.7M over 24 months and a low point near -₦3.4M**. This is the case to plan around: you are funding SunRoot until schools renew.
- **Aggressive** (500 students per school, 55% conversion): shows more than 60 schools. Treat it as a ceiling, not a forecast. It assumes sales capacity a solo founder does not have.
- **Break-even is low** because fixed costs are small: about **one school of 250 students** covers hosting, transport and marketing with no founder pay. If you pay yourself ₦300,000 a month, you need about **2.6 schools** of 250 students.
- Contribution is about **₦3,000 per student per term** after AI, support and fees (Base). **AI cost per student is the most important unknown.** Measure it from real usage before signing more than three schools.

## 2. Who to sell to first
Mid-range private secondary schools in Owerri with 150 to 400 students and a reachable proprietor. Start with the 10 `first-priority` rows in `prospects.csv`, but call each one first: the list is directory-based and unverified. Lagos stays remote (WhatsApp and email, plus one organised trip) until you have one Owerri case study.

## 3. Pricing decisions needed before any pitch
1. Align the product with the pitch: the app currently has School at ₦3,700 per seat per term and Teacher at ₦7,500 per semester. The pitch says ₦4,000 and ₦7,000.
2. ₦4,000 per student is far above management-software prices (`03-competitors.md`). Test it with 10 decision-makers. A fallback to test: ₦2,500 to ₦3,000 per student for SS2 and SS3 exam classes only.
3. Offer a per-class pilot price after the free pilot, not a school-wide commitment.
4. Ask Paystack about the 0.7% education rate. Invoice by bank transfer where the school prefers; the fee is small either way.
5. Keep AI use fair-use capped per student until cost per student is measured.

## 4. The pilot (3 weeks, one class)
Follow the dossier's pilot design (baseline test, teacher training, usage tracking, comparable post-test, review meeting on day 21). Add three rules:
- Get **written** school approval and tell parents in writing before any student signs up. Do not enrol under-18s without the school's and parents' agreement.
- Measure **real topic-level results**, not time in the app.
- Book the decision meeting on day 15 and send the invoice on day 21.

## 5. Compliance checklist (before the first pilot)
- [ ] Lawyer review of the school contract, data-processing terms and consent flow (NDPA 2023, GAID 2025).
- [ ] Change the age rule on the privacy page and sign-up: under-18 students need parent or school authorisation.
- [ ] Confirm every AI provider is on a paid tier with no training on your data. Write down retention settings.
- [ ] Confirm `privacy@sunrootlearn.com` is monitored; remove the TODO from the privacy page.
- [ ] Decide who is the controller (the school) and who is the processor (SunRoot) in the contract.
- [ ] Write the breach-response steps and test account deletion for a school's students.

## 6. 90-day plan
**Weeks 1 to 2: ready.** Test the product on low-cost phones and weak data. Add per-student AI cost logging. Fix the site hosting (sunrootlearn.com is not rebuilding). Print a one-page leave-behind with real screenshots. Align prices in `plans.ts`.
**Weeks 3 to 4: discover.** Phone NAPPS. Verify 10 Owerri schools. Hold 10 to 15 conversations about pain points, devices, internet and budget. Book 5 demos.
**Weeks 5 to 6: recruit.** Demo, then sign 2 to 3 pilots (not 10).
**Weeks 7 to 9: run.** Weekly check-ins, bug log, baseline and post-test.
**Weeks 10 to 11: convert.** Present results, send quotation, collect payment, ask for one referral and permission for a case study.
**Weeks 12 to 13: repeat.** Review funnel numbers, update the model with real rates, start Lagos outreach remotely.

## 7. Weekly numbers to track
Schools verified, contacts made, replies, meetings, demos, pilots started, active students and teachers, support requests, pilot-to-paid conversion, cash collected, AI cost per active student, margin per school.

## 8. First real milestone
Three schools that use SunRoot weekly and pay for a term. Until then, treat every model number as a hypothesis.
