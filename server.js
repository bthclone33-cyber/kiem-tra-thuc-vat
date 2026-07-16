const express = require("express");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

const { mcQuestions, essayQuestions } = require("./questions");
const { shuffledIndices } = require("./utils/shuffle");
const { computeRisk } = require("./utils/risk");
const { findBestMatches, scanAllPairs } = require("./utils/plagiarism");

const app = express();
const PORT = process.env.PORT || 3000;
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || "giaovien123";
const TIME_LIMIT_SECONDS = 30 * 60; // 30 phút cho 10 câu trắc nghiệm + 2 câu tự luận
const DATA_DIR = path.join(__dirname, "data");
const SUBMISSIONS_FILE = path.join(DATA_DIR, "submissions.json");
const PHOTOS_DIR = path.join(DATA_DIR, "photos");
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024; // ~1.5MB, đủ cho ảnh webcam chất lượng vừa

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(PHOTOS_DIR)) fs.mkdirSync(PHOTOS_DIR, { recursive: true });
if (!fs.existsSync(SUBMISSIONS_FILE)) fs.writeFileSync(SUBMISSIONS_FILE, "[]", "utf-8");

// limit tăng lên để chứa ảnh chụp webcam dạng base64 (ảnh JPEG nén ở phía trình duyệt trước khi gửi)
app.use(express.json({ limit: "3mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Lưu ảnh xác nhận (base64 dataURL) vào file JPEG riêng cho từng phiên thi.
// Trả về true/false, không bao giờ throw ra ngoài — ảnh chỉ là bổ trợ, không được làm hỏng luồng thi.
function saveStudentPhoto(sessionId, photoDataUrl) {
  try {
    if (typeof photoDataUrl !== "string") return false;
    const match = photoDataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/);
    if (!match) return false;
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length === 0 || buffer.length > MAX_PHOTO_BYTES) return false;
    fs.writeFileSync(path.join(PHOTOS_DIR, `${sessionId}.jpg`), buffer);
    return true;
  } catch (e) {
    return false;
  }
}

// Phiên làm bài đang diễn ra (lưu tạm trong bộ nhớ - đủ dùng cho quy mô lớp học)
const activeSessions = new Map();

function readSubmissions() {
  try {
    return JSON.parse(fs.readFileSync(SUBMISSIONS_FILE, "utf-8"));
  } catch (e) {
    return [];
  }
}

function writeSubmissions(list) {
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(list, null, 2), "utf-8");
}

function buildMcExamForStudent() {
  const questionOrder = shuffledIndices(mcQuestions.length);
  return questionOrder.map((qIdx) => {
    const q = mcQuestions[qIdx];
    const optionOrder = shuffledIndices(q.options.length);
    const shuffledOptions = optionOrder.map((i) => q.options[i]);
    const correctPosition = optionOrder.indexOf(q.correctIndex);
    return {
      id: q.id,
      question: q.question,
      options: shuffledOptions,
      correctPosition // giữ lại server-side, KHÔNG gửi cho client
    };
  });
}

// Câu tự luận: chỉ xáo trộn thứ tự hiển thị, nội dung câu hỏi giữ nguyên cho mọi học sinh
function buildEssayExamForStudent() {
  const order = shuffledIndices(essayQuestions.length);
  return order.map((qIdx) => {
    const q = essayQuestions[qIdx];
    return { id: q.id, question: q.question, minWords: q.minWords || 0 };
  });
}

function sanitizeExamForClient(exam) {
  return exam.map(({ id, question, options }) => ({ id, question, options }));
}

// ---------- API HỌC SINH ----------

// Bắt đầu bài thi: tạo phiên, xáo trộn câu hỏi + đáp án riêng cho từng học sinh
app.post("/api/exam/start", (req, res) => {
  const { name, className, photo } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Vui lòng nhập họ tên học sinh." });
  }

  const sessionId = uuidv4();
  const exam = buildMcExamForStudent();
  const essayExam = buildEssayExamForStudent();

  // Ảnh xác nhận danh tính chụp lúc bắt đầu bài thi (tuỳ chọn — máy không có camera vẫn thi bình thường).
  // Chỉ dùng để giáo viên đối chiếu thủ công "ai thực sự ngồi làm bài", KHÔNG có xử lý nhận diện tự động.
  const hasPhoto = photo ? saveStudentPhoto(sessionId, photo) : false;

  const session = {
    sessionId,
    name: name.trim(),
    className: (className || "").trim(),
    startTime: Date.now(),
    timeLimitSeconds: TIME_LIMIT_SECONDS,
    exam,
    essayExam,
    answers: {},       // { questionId: { selectedIndex, timeSpentMs, changeCount } }
    essayAnswers: {},  // { questionId: { text, timeSpentMs, changeCount } }
    events: [],  // { type, timestamp }
    tabSwitchCount: 0,
    copyPasteCount: 0,
    hasPhoto,
    submitted: false
  };

  activeSessions.set(sessionId, session);

  res.json({
    sessionId,
    timeLimitSeconds: TIME_LIMIT_SECONDS,
    questions: sanitizeExamForClient(exam),
    essayQuestions: essayExam.map(({ id, question, minWords }) => ({ id, question, minWords }))
  });
});

// Ghi nhận sự kiện: chuyển tab, copy, paste, cut...
app.post("/api/exam/event", (req, res) => {
  const { sessionId, type } = req.body || {};
  const session = activeSessions.get(sessionId);
  if (!session || session.submitted) {
    return res.status(404).json({ error: "Phiên làm bài không hợp lệ hoặc đã nộp." });
  }

  const validTypes = ["tab_switch", "copy", "paste", "cut", "blur", "contextmenu"];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: "Loại sự kiện không hợp lệ." });
  }

  session.events.push({ type, timestamp: Date.now() });

  if (type === "tab_switch" || type === "blur") {
    session.tabSwitchCount += 1;
  } else if (type === "copy" || type === "paste" || type === "cut") {
    session.copyPasteCount += 1;
  }

  res.json({ ok: true, tabSwitchCount: session.tabSwitchCount, copyPasteCount: session.copyPasteCount });
});

// Ghi nhận câu trả lời + thời gian trả lời câu đó
app.post("/api/exam/answer", (req, res) => {
  const { sessionId, questionId, selectedIndex, timeSpentMs } = req.body || {};
  const session = activeSessions.get(sessionId);
  if (!session || session.submitted) {
    return res.status(404).json({ error: "Phiên làm bài không hợp lệ hoặc đã nộp." });
  }

  const qExists = session.exam.some((q) => q.id === questionId);
  if (!qExists) {
    return res.status(400).json({ error: "Câu hỏi không hợp lệ." });
  }

  const prev = session.answers[questionId];
  session.answers[questionId] = {
    selectedIndex,
    timeSpentMs: typeof timeSpentMs === "number" ? timeSpentMs : (prev ? prev.timeSpentMs : 0),
    changeCount: prev ? (prev.changeCount || 0) + 1 : 0
  };

  res.json({ ok: true });
});

// Ghi nhận câu trả lời tự luận + thời gian làm câu đó
app.post("/api/exam/essay-answer", (req, res) => {
  const { sessionId, questionId, text, timeSpentMs } = req.body || {};
  const session = activeSessions.get(sessionId);
  if (!session || session.submitted) {
    return res.status(404).json({ error: "Phiên làm bài không hợp lệ hoặc đã nộp." });
  }

  const qExists = session.essayExam.some((q) => q.id === questionId);
  if (!qExists) {
    return res.status(400).json({ error: "Câu hỏi không hợp lệ." });
  }

  const MAX_ESSAY_CHARS = 8000;
  const safeText = typeof text === "string" ? text.slice(0, MAX_ESSAY_CHARS) : "";

  const prev = session.essayAnswers[questionId];
  session.essayAnswers[questionId] = {
    text: safeText,
    timeSpentMs: typeof timeSpentMs === "number" ? timeSpentMs : (prev ? prev.timeSpentMs : 0),
    changeCount: prev ? (prev.changeCount || 0) + 1 : 0
  };

  res.json({ ok: true });
});

// Nộp bài: chấm điểm + tính điểm rủi ro gian lận, lưu kết quả
app.post("/api/exam/submit", (req, res) => {
  const { sessionId } = req.body || {};
  const session = activeSessions.get(sessionId);
  if (!session) {
    return res.status(404).json({ error: "Phiên làm bài không tồn tại hoặc đã hết hạn." });
  }
  if (session.submitted) {
    return res.status(400).json({ error: "Bài thi này đã được nộp." });
  }

  session.submitted = true;
  session.submittedAt = Date.now();

  let correctCount = 0;
  const detail = session.exam.map((q) => {
    const ans = session.answers[q.id];
    const isCorrect = ans && ans.selectedIndex === q.correctPosition;
    if (isCorrect) correctCount += 1;
    return {
      id: q.id,
      question: q.question,
      options: q.options,
      correctPosition: q.correctPosition,
      selectedIndex: ans ? ans.selectedIndex : null,
      isCorrect: !!isCorrect,
      timeSpentMs: ans ? ans.timeSpentMs : 0
    };
  });

  const score10 = Math.round((correctCount / session.exam.length) * 10 * 100) / 100;
  const risk = computeRisk(session, session.exam.length);

  // Ghép câu tự luận + câu trả lời của học sinh (giáo viên chấm thủ công, không có đáp án đúng cố định)
  const essay = session.essayExam.map((q) => {
    const ans = session.essayAnswers[q.id];
    return {
      id: q.id,
      question: q.question,
      text: ans ? ans.text : "",
      timeSpentMs: ans ? ans.timeSpentMs : 0
    };
  });

  // Đối chiếu đạo văn với các bài đã nộp trước đó tại thời điểm nộp bài này.
  // Đây chỉ là kết quả "nhanh" lưu kèm bài làm; báo cáo đầy đủ và luôn cập nhật
  // (đối xứng giữa mọi cặp học sinh) nằm ở API /api/teacher/plagiarism-report.
  const existingSubmissions = readSubmissions();
  const otherSubmissionsForCompare = existingSubmissions.map((s) => ({
    id: s.id,
    name: s.name,
    className: s.className,
    essayAnswers: Object.fromEntries((s.essay || []).map((e) => [e.id, e.text]))
  }));
  const currentEssayAnswers = Object.fromEntries(essay.map((e) => [e.id, e.text]));
  const essayPlagiarism = findBestMatches(currentEssayAnswers, otherSubmissionsForCompare);

  const record = {
    id: sessionId,
    name: session.name,
    className: session.className,
    startTime: session.startTime,
    submittedAt: session.submittedAt,
    durationMs: session.submittedAt - session.startTime,
    correctCount,
    totalQuestions: session.exam.length,
    score10,
    tabSwitchCount: session.tabSwitchCount,
    copyPasteCount: session.copyPasteCount,
    events: session.events,
    detail,
    risk,
    essay,
    essayPlagiarism,
    hasPhoto: !!session.hasPhoto
  };

  const submissions = existingSubmissions;
  submissions.push(record);
  writeSubmissions(submissions);

  activeSessions.delete(sessionId);

  // Học sinh chỉ nhận điểm số và bảng đúng/sai, KHÔNG nhận thông tin về cờ rủi ro
  // hay kết quả đối chiếu đạo văn (những thông tin đó chỉ dành cho giáo viên).
  res.json({
    score10,
    correctCount,
    totalQuestions: session.exam.length,
    detail: detail.map(({ id, question, options, correctPosition, selectedIndex, isCorrect }) => ({
      id, question, options, correctPosition, selectedIndex, isCorrect
    })),
    essay: essay.map(({ id, question, text }) => ({ id, question, text }))
  });
});

// ---------- API GIÁO VIÊN ----------

function checkTeacherAuth(req, res, next) {
  const password = req.header("x-teacher-password");
  if (password !== TEACHER_PASSWORD) {
    return res.status(401).json({ error: "Sai mật khẩu giáo viên." });
  }
  next();
}

app.post("/api/teacher/login", (req, res) => {
  const { password } = req.body || {};
  if (password !== TEACHER_PASSWORD) {
    return res.status(401).json({ error: "Sai mật khẩu." });
  }
  res.json({ ok: true });
});

app.get("/api/teacher/submissions", checkTeacherAuth, (req, res) => {
  const submissions = readSubmissions();
  const summary = submissions
    .slice()
    .sort((a, b) => b.submittedAt - a.submittedAt)
    .map((s) => {
      const plagiarismEntries = Object.values(s.essayPlagiarism || {});
      const maxPlagiarismSimilarity = plagiarismEntries.reduce(
        (max, e) => Math.max(max, e.similarity || 0),
        0
      );
      const plagiarismFlagged = plagiarismEntries.some((e) => e.flagged);
      return {
        id: s.id,
        name: s.name,
        className: s.className,
        submittedAt: s.submittedAt,
        durationMs: s.durationMs,
        score10: s.score10,
        correctCount: s.correctCount,
        totalQuestions: s.totalQuestions,
        tabSwitchCount: s.tabSwitchCount,
        copyPasteCount: s.copyPasteCount,
        riskScore: s.risk.score,
        riskLevel: s.risk.level,
        flagged: s.risk.flagged,
        maxPlagiarismSimilarity,
        plagiarismFlagged,
        hasPhoto: !!s.hasPhoto
      };
    });
  res.json(summary);
});

app.get("/api/teacher/submissions/:id", checkTeacherAuth, (req, res) => {
  const submissions = readSubmissions();
  const record = submissions.find((s) => s.id === req.params.id);
  if (!record) return res.status(404).json({ error: "Không tìm thấy bài làm." });
  res.json(record);
});

// Ảnh xác nhận danh tính (chụp lúc bắt đầu bài thi) — chỉ giáo viên xem được, không public.
// Chấp nhận mật khẩu qua query string (?pw=) vì thẻ <img> không gửi được header tuỳ chỉnh.
app.get("/api/teacher/photo/:id", (req, res) => {
  const password = req.header("x-teacher-password") || req.query.pw;
  if (password !== TEACHER_PASSWORD) {
    return res.status(401).json({ error: "Sai mật khẩu giáo viên." });
  }
  const safeId = String(req.params.id || "").replace(/[^a-zA-Z0-9-]/g, "");
  const filePath = path.join(PHOTOS_DIR, `${safeId}.jpg`);
  if (!safeId || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Không có ảnh cho bài làm này." });
  }
  res.sendFile(filePath);
});

// Báo cáo đạo văn tổng quan: quét lại TOÀN BỘ các cặp học sinh theo dữ liệu mới nhất,
// đảm bảo đối xứng (không phụ thuộc ai nộp bài trước/sau).
app.get("/api/teacher/plagiarism-report", checkTeacherAuth, (req, res) => {
  const submissions = readSubmissions();
  const forScan = submissions.map((s) => ({
    id: s.id,
    name: s.name,
    className: s.className,
    essay: s.essay || []
  }));
  const flaggedPairs = scanAllPairs(forScan);
  res.json({
    totalSubmissions: submissions.length,
    flaggedPairCount: flaggedPairs.length,
    pairs: flaggedPairs
  });
});

app.listen(PORT, () => {
  console.log(`✅ Server đang chạy tại http://localhost:${PORT}`);
  console.log(`   Trang học sinh: http://localhost:${PORT}/index.html`);
  console.log(`   Trang giáo viên: http://localhost:${PORT}/teacher.html`);
  console.log(`   Mật khẩu giáo viên mặc định: ${TEACHER_PASSWORD}`);
});
