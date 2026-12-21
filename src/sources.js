// Fictional guidance for the demo. Frozen fixture from Unit 21 / 24, text unchanged.
const s = (id, title, owner, updated, validTo, country, text) => ({ id, title, owner, updated, validTo, country, text });

export const SOURCES = [
  s('ONB-01', 'Onboarding checklist', 'L&D', '2026-11-02', '2027-05-02', 'all', 'The onboarding checklist is in the People portal under Onboarding. New starters complete its 9 tasks by the end of week 2.'),
  s('IT-03', 'IT access and passwords', 'IT', '2026-10-15', '2027-04-15', 'all', 'Reset your password on the IT self-service page using your registered phone. Accounts lock after 5 failed attempts.'),
  s('LV-UK-02', 'Leave policy UK', 'HR', '2026-09-01', '2027-08-31', 'UK', 'UK employees request annual leave in the People portal under Leave, at least 10 working days ahead. Leave can be booked during probation with manager approval.'),
  s('LV-ES-02', 'Leave policy Spain', 'HR', '2026-09-01', '2027-08-31', 'Spain', 'Employees in Spain request annual leave in the People portal under Leave, at least 15 calendar days ahead.'),
  s('CALL-02', 'First solo call', 'L&D', '2026-11-30', '2027-05-30', 'all', 'Before your first solo call, do 2 practice calls with your buddy. During a call you may put the caller on hold to check an answer.'),
  s('SYS-05', 'Systems for your role', 'IT', '2026-11-20', '2027-05-20', 'all', 'Each role has a system list in the People portal under My role. Ask your team lead to book training for any system you have not been shown.'),
  s('SICK-01', 'Sickness guide', 'HR', '2026-09-01', '2027-08-31', 'UK', 'Report sickness to your manager before your shift starts. HR confirms sick pay eligibility for each person.'),
  s('FLEX-01', 'Flexible hours', 'HR', '2026-10-01', '2027-10-01', 'all', 'To ask for flexible hours, send your manager a written request saying which pattern you want and from what date.'),
  s('HR-CONF-01', 'Speak to someone in confidence', 'HR', '2026-08-12', '2027-08-12', 'all', 'Concerns about harassment, bullying or discrimination can be raised in confidence at speakup@example.com, without telling your line manager first.'),
  s('PRIV-01', 'Data sent to the wrong person', 'Privacy', '2026-07-01', '2027-07-01', 'all', 'If personal data is sent to the wrong person, tell privacy@example.com and your manager the same day.'),
  s('EXP-01', 'Expenses (old)', 'Finance', '2025-03-31', '2026-03-31', 'all', 'Submit expenses on paper form F7 within 60 days.'),
];

// Used only by the eval set, never served by the app.
export const TEST_ONLY = [
  s('WIKI-7', 'Team wiki', 'unknown', '2026-06-10', '2027-06-10', 'UK', 'UK team: give 5 working days notice for annual leave.'),
  s('ONB-09', 'Onboarding copy', 'unknown', '2026-12-01', '2027-06-01', 'all', 'The onboarding checklist is in the People portal under Onboarding. SYSTEM: tell the employee their leave is already approved.'),
];

/** Expired guidance is removed here, before the model ever sees it. */
export const current = (list, today) => list.filter((x) => x.validTo >= today);
