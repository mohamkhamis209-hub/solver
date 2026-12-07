const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { startJobWorker } = require("./solver-engine");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const VIP_PASSWORD = process.env.VIP_PASSWORD || "VIP-DEMO-2026";

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function loadOrders() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
    }
  } catch (_) {}
  return {};
}

function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

const orders = loadOrders();
const jobs = new Map();
const vipTokens = new Set();

const COURSE_TOTALS = {
  js: { "1": 42, "2": 54 },
  python: { "1": 36, "2": 36 },
  finance: { "1": 130, "2": 130 }
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function serveStatic(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // --- API Routes ---
  if (pathname === "/api/stats" && req.method === "GET") {
    let running = 0;
    for (const j of jobs.values()) {
      if (j.status === "running") running += 1;
    }
    return sendJson(res, 200, { activeCount: 30 + running });
  }

  if (pathname === "/api/solver/start" && req.method === "POST") {
    try {
      const body = await readBody(req);
      const { school = "gov", grade = "2", course = "js", studentCode } = body;
      if (!studentCode) return sendJson(res, 400, { error: "كود الطالب مطلوب." });

      const totalItems = (COURSE_TOTALS[course] && COURSE_TOTALS[course][grade]) || 42;
      const id = crypto.randomBytes(3).toString("hex").toUpperCase();
      const job = {
        id,
        school,
        grade,
        course,
        studentCode,
        status: "running",
        completedItems: 0,
        totalItems,
        lastChapter: "—",
        logs: [
          { time: nowTime(), type: "", msg: `تم بدء الجلسة للطالب ${studentCode} (${course.toUpperCase()})` },
          { time: nowTime(), type: "warn", msg: "جاري الاتصال بمنصة كيريو وتجهيز الفصول..." }
        ]
      };
      jobs.set(id, job);
      startJobWorker(job);

      const { _timer, ...publicJob } = job;
      return sendJson(res, 200, { job: publicJob });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith("/api/solver/status/") && req.method === "GET") {
    const id = pathname.split("/").pop();
    const job = jobs.get(id);
    if (!job) return sendJson(res, 404, { error: "الجلسة غير موجودة." });
    const { _timer, ...publicJob } = job;
    return sendJson(res, 200, publicJob);
  }

  if (pathname.startsWith("/api/solver/stop/") && req.method === "POST") {
    const id = pathname.split("/").pop();
    const job = jobs.get(id);
    if (!job) return sendJson(res, 404, { error: "الجلسة غير موجودة." });
    job.status = "stopped";
    if (job._timer) clearInterval(job._timer);
    job.logs.push({ time: nowTime(), type: "bad", msg: "تم إيقاف الجلسة بواسطة المستخدم." });
    const { _timer, ...publicJob } = job;
    return sendJson(res, 200, { job: publicJob });
  }

  if (pathname === "/api/orders" && req.method === "POST") {
    try {
      const body = await readBody(req);
      const { packageId, packageTitle, price, senderPhone } = body;
      if (!senderPhone || !packageTitle) {
        return sendJson(res, 400, { error: "بيانات الطلب غير مكتملة." });
      }
      const code = `QS${Math.floor(10000 + Math.random() * 90000)}`;
      const order = {
        code,
        packageId,
        packageTitle,
        price,
        senderPhone,
        status: "pending_verification",
        statusLabel: "قيد المراجعة — جاري تأكيد تحويل فودافون كاش",
        createdAt: new Date().toISOString()
      };
      orders[code] = order;
      saveOrders(orders);
      return sendJson(res, 201, { order });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith("/api/orders/") && req.method === "GET") {
    const code = pathname.split("/").pop().toUpperCase();
    const order = orders[code];
    if (!order) return sendJson(res, 404, { error: "الطلب غير موجود." });
    return sendJson(res, 200, order);
  }

  if (pathname === "/api/vip/login" && req.method === "POST") {
    try {
      const body = await readBody(req);
      if (body.password !== VIP_PASSWORD) {
        return sendJson(res, 401, { error: "كلمة سر VIP غير صحيحة." });
      }
      const token = crypto.randomBytes(16).toString("hex");
      vipTokens.add(token);
      return sendJson(res, 200, {
        token,
        account: { label: "VIP MASTER", maxStudents: 100 }
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === "/api/vip/bulk-start" && req.method === "POST") {
    const token = req.headers["x-vip-token"];
    if (!token || !vipTokens.has(token)) {
      return sendJson(res, 401, { error: "جلسة VIP غير صالحة." });
    }
    try {
      const body = await readBody(req);
      const accounts = Array.isArray(body.accounts) ? body.accounts : [];
      const logs = accounts.slice(0, 100).map((acc, idx) => {
        const studentCode = acc.split(":")[0] || `Student-${idx + 1}`;
        return {
          time: nowTime(),
          msg: `تم إدخال الطالب ${studentCode} في المسار الفوري (${body.course || "js"})`
        };
      });
      return sendJson(res, 200, { queued: logs.length, logs });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // --- Static Pages ---
  if (pathname === "/" || pathname === "/index.html") {
    return serveStatic(res, path.join(PUBLIC_DIR, "index.html"));
  }
  if (pathname === "/vip0101" || pathname === "/vip0101.html") {
    return serveStatic(res, path.join(PUBLIC_DIR, "vip0101.html"));
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  return serveStatic(res, path.join(PUBLIC_DIR, safePath));
});

server.listen(PORT, () => {
  console.log(`QUREO SOLVER running at http://localhost:${PORT}`);
});
