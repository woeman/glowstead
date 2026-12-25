// Every finance lesson, in the order the course teaches them (WUCB105). The "Finance course" screen,
// the Farm office and ?lesson=<id> links all read this list, so adding a lesson means adding a line
// here and its files to sw.js. A lesson's code is only fetched when the lesson is opened.
//   id     its name in links and in the save (state.study.lessons.<id>): never change one
//   topic  the Margin topic its check questions count for, or a list with one topic per question
//   load   fetches the lesson; its module exports open(api) and QUIZ
//   office where in the Farm office's Deals tab it's also offered, if anywhere
// tests/lessons.test.mjs checks every one.
export const LESSONS = [
  { id: 'system', week: 1, topic: 'f1', title: 'Kev needs a freezer', sub: 'The financial system. Savers, borrowers, banks in the middle, and markets.', load: () => import('./tutorial-system.js') },
  { id: 'banks', week: 2, topic: 'f2', title: 'Twenty thousand in a flour tin', sub: 'Financial institutions. Banks, insurers, funds and the government guarantee.', load: () => import('./tutorial-banks.js') },
  { id: 'rates', week: 3, topic: ['f3', 'f3', 'f9'], title: 'The rate went up', sub: 'Interest rates, the RBA and foreign exchange.', load: () => import('./tutorial-rates.js') },
  { id: 'time', week: 4, topic: 'f4', title: 'Now, or more later?', sub: 'The time value of money. Simple and compound interest, future and present value.', load: () => import('./tutorial-time.js') },
  { id: 'compound', week: 5, topic: 'f5', title: 'Three posters, one tin', sub: 'Compounding, APR and EAR, and finding the rate or the time.', load: () => import('./tutorial-compound.js') },
  { id: 'bonds', week: 6, topic: 'f6', title: 'Lending to the railway', sub: 'Bonds. An IOU with tickets on it, and why its price falls when rates rise.', load: () => import('./tutorial-bonds.js') },
  { id: 'shares', week: 7, topic: 'f7', title: 'A slice of the Galah', sub: 'Shares. Dividends, returns, P/E, franking credits and the index.', load: () => import('./tutorial-shares.js') },
  { id: 'risk', week: 8, topic: 'f8', title: 'What should Nell plant?', sub: 'Risk and return. Expected return, spreading your bets, beta and CAPM.', office: 'cover', load: () => import('./tutorial-risk.js') },
  { id: 'credit', week: 9, topic: 'fcc', title: 'Paying for a harvester', sub: 'Consumer credit. 0% deals, loans, cards and saving.', office: 'tractor', load: () => import('./tutorial-credit.js') },
  { id: 'watchdogs', week: 10, topic: 'f10', title: 'Who do you call?', sub: 'Regulators. APRA, ASIC, the deposit guarantee, and a man called Trevor.', load: () => import('./tutorial-watchdogs.js') },
  { id: 'super', week: 11, topic: 'f11', title: 'The slowest crop on the farm', sub: 'Superannuation. Twelve per cent, forty years, and what fees really cost.', load: () => import('./tutorial-super.js') },
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
export const topicFor = (lesson, k) => (Array.isArray(lesson.topic) ? lesson.topic[k] : lesson.topic);
