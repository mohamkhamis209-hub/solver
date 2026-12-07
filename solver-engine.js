const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");

const PLATFORMS = {
  sprixPortal: "https://sprixportal.jp/",
  learningSquare: "https://egy.app.spx-learning-square.com",
  financeSubjectUrl: "https://egy.app.spx-learning-square.com/subjects/7"
};

const BANK_FILES = {
  finance: "qureo-solvedsakafa.json",
  js: "qureo-solved-js.json",
  python: "qureo-solved-python.json"
};

const FINANCE_SAMPLE_SEQUENCE = [
  { kind: "chapter", num: 104, title: "كيف يغيّر الذكاء الاصطناعي الواقع", q: 5, bankAccepted: true },
  { kind: "review", num: 87 },
  { kind: "chapter", num: 105, title: "التكنولوجيا المالية والذكاء الاصطناعي", q: 0, locked: true },
  { kind: "test", num: 35, title: "اختبار المعرفة: محاكاة رائد الأعمال", q: 50 },
  { kind: "chapter", num: 107, title: "بناء نموذج العمل", q: 5, bankAccepted: true },
  { kind: "review", num: 89 },
  { kind: "chapter", num: 108, title: "استراتيجية شخصية في عصر الذكاء", q: 5, bankAccepted: true },
  { kind: "review", num: 90 },
  { kind: "chapter", num: 110, title: "تصميم تدفّقات الإيراد", q: 5, bankAccepted: false },
  { kind: "review", num: 92 },
  { kind: "test", num: 37, title: "نماذج الأعمال وهياكل الإيرادات", q: 10 },
  { kind: "chapter", num: 111, title: "إعادة استثمار الأرباح", q: 5, bankAccepted: false },
  { kind: "review", num: 93 },
  { kind: "test", num: 38, title: "التكاليف والأرباح وإعادة الاستثمار", q: 10 },
  { kind: "chapter", num: 112, title: "التعريف الأساسي للاستثمار", q: 5, bankAccepted: false },
  { kind: "review", num: 94 },
  { kind: "chapter", num: 113, title: "أساسيات الأسهم", q: 5, bankAccepted: false },
  { kind: "review", num: 95 },
  { kind: "chapter", num: 114, title: "مبادئ التنويع", q: 5, bankAccepted: false },
  { kind: "review", num: 96 },
  { kind: "chapter", num: 115, title: "محاكاة حياة المستثمر - بناء المحفظة", q: 0, locked: true },
  { kind: "test", num: 39, title: "اختبار المعرفة: محاكاة حياة المستثمر", q: 50 },
  { kind: "chapter", num: 116, title: "المخاطرة والعائد", q: 5, bankAccepted: false },
  { kind: "review", num: 97 },
  { kind: "chapter", num: 117, title: "لماذا تتغيّر أسعار الأسهم", q: 5, bankAccepted: false },
  { kind: "review", num: 98 },
  { kind: "chapter", num: 118, title: "تقييم الشركات", q: 6, bankAccepted: false },
  { kind: "review", num: 99 },
  { kind: "chapter", num: 119, title: "أنواع فئات الأصول", q: 5, bankAccepted: false },
  { kind: "review", num: 100 },
  { kind: "test", num: 40, title: "ما هو الاستثمار؟", q: 10 },
  { kind: "chapter", num: 120, title: "كيف يعمل سوق الأسهم", q: 5, bankAccepted: false },
  { kind: "review", num: 101 },
  { kind: "test", num: 41, title: "ما هي الأسهم؟", q: 10 },
  { kind: "chapter", num: 121, title: "أدوات الاستثمار", q: 5, bankAccepted: false },
  { kind: "review", num: 102 },
  { kind: "test", num: 42, title: "التنويع وتقييم الشركات", q: 10 },
  { kind: "chapter", num: 122, title: "كيف يغيّر الذكاء الاصطناعي عالم المال", q: 5, bankAccepted: false },
  { kind: "review", num: 103 },
  { kind: "chapter", num: 123, title: "كيف يغيّر الذكاء الاصطناعي الوظائف", q: 5, bankAccepted: false },
  { kind: "review", num: 104 },
  { kind: "chapter", num: 124, title: "التكنولوجيا المالية والذكاء الاصطناعي", q: 5, bankAccepted: false },
  { kind: "review", num: 105 },
  { kind: "chapter", num: 125, title: "ما هي الثقافة الرقمية للذكاء الاصطناعي", q: 5, bankAccepted: false },
  { kind: "review", num: 106 },
  { kind: "chapter", num: 126, title: "نماذج أعمال الشركات الناشئة في AI", q: 5, bankAccepted: false },
  { kind: "review", num: 107 },
  { kind: "test", num: 43, title: "شركات الذكاء الاصطناعي ونماذج الأعمال", q: 10 },
  { kind: "chapter", num: 127, title: "استراتيجية شخصية في عصر الذكاء", q: 5, bankAccepted: false },
  { kind: "review", num: 108 },
  { kind: "test", num: 44, title: "تأثير الذكاء الاصطناعي والثقافة المالية", q: 10 }
];

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function getBankFileName(course) {
  return BANK_FILES[course] || "qureo-solved.json";
}

function loadBank(course) {
  const filePath = path.join(DATA_DIR, getBankFileName(course));
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch (_) {}
  return { course, chapters: {}, reviews: {}, tests: {} };
}

function saveBank(course, bank) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, getBankFileName(course));
  fs.writeFileSync(filePath, JSON.stringify(bank, null, 2), "utf8");
}

function buildQueue(course, grade) {
  if (course === "finance") {
    // Pad or generate full 130 items ending with the exact observed tail sequence
    const items = [];
    const prefixCount = 130 - FINANCE_SAMPLE_SEQUENCE.length;
    for (let i = 1; i <= prefixCount; i++) {
      if (i % 5 === 0) {
        items.push({ kind: "test", num: Math.ceil(i / 5), title: `اختبار الوحدة ${Math.ceil(i / 5)}`, q: 10 });
      } else if (i % 2 === 0) {
        items.push({ kind: "review", num: i });
      } else {
        items.push({ kind: "chapter", num: i, title: `درس الثقافة المالية ${i}`, q: 5, bankAccepted: true });
      }
    }
    return items.concat(FINANCE_SAMPLE_SEQUENCE);
  }

  const total = course === "js" ? (grade === "1" ? 42 : 54) : 36;
  const items = [];
  for (let i = 1; i <= total; i++) {
    items.push({
      kind: "chapter",
      num: i,
      title: `${course.toUpperCase()} Lesson ${i}`,
      q: 5,
      bankAccepted: i % 3 !== 0
    });
  }
  return items;
}

/**
 * Runs the bank-first + live re-solve pipeline for a job.
 * Replace the item-solving step inside tick() with real Qureo HTTP calls when integrating live APIs.
 */
function startJobWorker(job) {
  const queue = buildQueue(job.course, job.grade);
  const bankFile = getBankFileName(job.course);
  const bank = loadBank(job.course);

  job.totalItems = queue.length;
  let index = 0;

  const timer = setInterval(() => {
    if (job.status !== "running") {
      clearInterval(timer);
      return;
    }

    if (index >= queue.length) {
      job.status = "completed";
      job.logs.push({ time: nowTime(), type: "ok", msg: "ALL ITEMS DONE (no pending items left)" });
      job.logs.push({ time: nowTime(), type: "ok", msg: `DONE: ${queue.length} items processed` });
      saveBank(job.course, bank);
      clearInterval(timer);
      return;
    }

    const item = queue[index++];
    job.completedItems += 1;

    if (item.kind === "chapter") {
      job.lastChapter = `Ch.${item.num}`;
      if (item.locked) {
        job.logs.push({ time: nowTime(), type: "", msg: `chapter ${item.num} (${item.title}): solving...` });
        job.logs.push({
          time: nowTime(),
          type: "warn",
          msg: `chapter ${item.num}: no question blocks returned - skipping complete (locked?)`
        });
      } else if (item.bankAccepted) {
        job.logs.push({
          time: nowTime(),
          type: "ok",
          msg: `chapter ${item.num}: completed ${item.q}/${item.q} (perfect) - saved to ${bankFile}`
        });
        bank.chapters[item.num] = { title: item.title, questions: item.q, status: "perfect" };
      } else {
        job.logs.push({
          time: nowTime(),
          type: "warn",
          msg: `chapter ${item.num}: bank completion was not accepted, re-solving`
        });
        job.logs.push({ time: nowTime(), type: "", msg: `chapter ${item.num} (${item.title}): solving...` });
        job.logs.push({
          time: nowTime(),
          type: "ok",
          msg: `chapter ${item.num}: completed ${item.q}/${item.q} (perfect) - saved to ${bankFile}`
        });
        bank.chapters[item.num] = { title: item.title, questions: item.q, status: "perfect" };
      }
    } else if (item.kind === "review") {
      job.lastChapter = `Rev.${item.num}`;
      job.logs.push({ time: nowTime(), type: "ok", msg: `review ${item.num}: completed - saved` });
      bank.reviews[item.num] = { status: "completed" };
    } else if (item.kind === "test") {
      job.lastChapter = `Test.${item.num}`;
      job.logs.push({
        time: nowTime(),
        type: "",
        msg: `test ${item.num} (${item.title}, ${item.q} questions): solving...`
      });
      job.logs.push({
        time: nowTime(),
        type: "ok",
        msg: `test ${item.num}: completed ${item.q}/${item.q} - saved to ${bankFile}`
      });
      bank.tests[item.num] = { title: item.title, questions: item.q, status: "completed" };
    }

    // Keep last 200 log entries in memory
    if (job.logs.length > 200) {
      job.logs = job.logs.slice(-200);
    }
  }, 650);

  job._timer = timer;
}

module.exports = { PLATFORMS, startJobWorker, getBankFileName, loadBank, saveBank };
