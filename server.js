require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "freelancer-tracker-secret";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ─── MongoDB Connection ───────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// ─── Schemas ──────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  googleId: { type: String, sparse: true },
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  photo: String,
  skills: { type: [String], default: [] },
  country: { type: String, default: "" },
  nativeCurrency: { type: String, default: "USD" },
  createdAt: { type: Date, default: Date.now },
});

const projectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  client: { type: String, default: "" },
  clientEmail: { type: String, default: "" },
  clientPhone: { type: String, default: "" },
  description: { type: String, default: "" },
  status: { type: String, enum: ["active", "on_hold", "completed", "cancelled"], default: "active" },
  hourlyRate: { type: Number, default: 0 },
  currency: { type: String, default: "USD" },
  budget: { type: Number, default: 0 }, // total project budget (0 = unlimited)
  deadline: { type: Date },
  color: { type: String, default: "#6366f1" },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const timeEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true,
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  duration: { type: Number, default: 0 }, // seconds
  earnings: { type: Number, default: 0 },
  notes: { type: String, default: "" },
  date: { type: String }, // YYYY-MM-DD
  isBilled: { type: Boolean, default: false },
  billedAt: { type: Date },
});

const User = mongoose.model("User", userSchema);
const Project = mongoose.model("Project", projectSchema);
const TimeEntry = mongoose.model("TimeEntry", timeEntrySchema);

// ─── Auth Middleware ──────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

// ─── Config ───────────────────────────────────────────────────────────────────
app.get("/api/config", (req, res) => {
  res.json({ googleClientId: GOOGLE_CLIENT_ID || null });
});

// ─── Auth Routes ──────────────────────────────────────────────────────────────
app.post("/api/auth/google", async (req, res) => {
  try {
    const { credential } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const { sub: googleId, name, email, picture: photo } = ticket.getPayload();
    const user = await User.findOneAndUpdate(
      { $or: [{ googleId }, { email }] },
      { googleId, name, email, photo },
      { upsert: true, new: true },
    );
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photo: user.photo,
        skills: user.skills,
        country: user.country,
        nativeCurrency: user.nativeCurrency
      },
    });
  } catch (err) {
    console.error("Google auth error:", err.message);
    res.status(400).json({ error: "Google auth failed" });
  }
});

app.post("/api/auth/guest", async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email)
      return res.status(400).json({ error: "Name and email required" });
    const user = await User.findOneAndUpdate(
      { email },
      { name, email },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        photo: user.photo,
        skills: user.skills,
        country: user.country,
        nativeCurrency: user.nativeCurrency
      },
    });
  } catch (err) {
    console.error("Guest auth error:", err.message);
    res.status(400).json({ error: "Authentication failed" });
  }
});

// ─── Project Routes ───────────────────────────────────────────────────────────
app.get("/api/projects", auth, async (req, res) => {
  const projects = await Project.find({
    userId: req.user.userId,
    isActive: true,
  }).sort({ createdAt: -1 });
  res.json(projects);
});

app.post("/api/projects", auth, async (req, res) => {
  const project = new Project({ ...req.body, userId: req.user.userId });
  await project.save();
  res.json(project);
});

app.put("/api/projects/:id", auth, async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.userId },
    req.body,
    { new: true },
  );
  res.json(project);
});

app.delete("/api/projects/:id", auth, async (req, res) => {
  try {
    const result = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { isActive: false },
    );
    if (!result) return res.status(404).json({ error: "Project not found" });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete project error:", err.message);
    res.status(500).json({ error: "Failed to delete project" });
  }
});

// ─── Time Entry Routes ────────────────────────────────────────────────────────
app.get("/api/time-entries", auth, async (req, res) => {
  const { startDate, endDate, projectId } = req.query;
  const filter = { userId: req.user.userId };
  if (startDate && endDate) {
    filter.startTime = {
      $gte: new Date(startDate),
      $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)),
    };
  }
  if (projectId) filter.projectId = projectId;
  const entries = await TimeEntry.find(filter)
    .populate("projectId", "name color currency hourlyRate client")
    .sort({ startTime: -1 });
  res.json(entries);
});

app.post("/api/time-entries", auth, async (req, res) => {
  const entry = new TimeEntry({ ...req.body, userId: req.user.userId });
  await entry.save();
  const populated = await entry.populate(
    "projectId",
    "name color currency hourlyRate client",
  );
  res.json(populated);
});

app.delete("/api/time-entries/:id", auth, async (req, res) => {
  try {
    const result = await TimeEntry.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!result) return res.status(404).json({ error: "Entry not found" });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete time-entry error:", err.message);
    res.status(500).json({ error: "Failed to delete entry" });
  }
});

// ⚠️ IMPORTANT: bulk route MUST come before :id route
// Mark multiple entries as billed/unbilled
app.patch("/api/time-entries/bulk/billing", auth, async (req, res) => {
  try {
    const { ids, isBilled } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "ids required" });
    await TimeEntry.updateMany(
      { _id: { $in: ids }, userId: req.user.userId },
      { isBilled: !!isBilled, billedAt: isBilled ? new Date() : null }
    );
    res.json({ success: true, count: ids.length });
  } catch (err) {
    console.error("Bulk billing error:", err.message);
    res.status(500).json({ error: "Failed to update entries" });
  }
});

// Toggle billed status for a single entry
app.patch("/api/time-entries/:id/billing", auth, async (req, res) => {
  try {
    const { isBilled } = req.body;
    const entry = await TimeEntry.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { isBilled: !!isBilled, billedAt: isBilled ? new Date() : null },
      { new: true }
    ).populate("projectId", "name color currency hourlyRate client");
    if (!entry) return res.status(404).json({ error: "Entry not found" });
    res.json(entry);
  } catch (err) {
    console.error("Billing toggle error:", err.message);
    res.status(500).json({ error: "Failed to update entry" });
  }
});

// ─── Dashboard Route ──────────────────────────────────────────────────────────
app.get("/api/dashboard", auth, async (req, res) => {
  const { period = "week" } = req.query;
  const now = new Date();
  let startDate;

  if (period === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    startDate.setHours(0, 0, 0, 0);
  } else {
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    startDate = new Date(now);
    startDate.setDate(now.getDate() + diff);
    startDate.setHours(0, 0, 0, 0);
  }

  const entries = await TimeEntry.find({
    userId: req.user.userId,
    startTime: { $gte: startDate },
  }).populate("projectId", "name color currency hourlyRate");

  const byDate = {};
  const byProject = {};
  let totalSeconds = 0;
  let totalEarnings = 0;

  entries.forEach((e) => {
    const d = e.date || new Date(e.startTime).toISOString().split("T")[0];
    if (!byDate[d]) byDate[d] = { hours: 0, earnings: 0 };
    byDate[d].hours += e.duration / 3600;
    byDate[d].earnings += e.earnings;
    totalSeconds += e.duration;
    totalEarnings += e.earnings;

      if (e.projectId) {
        const pid = e.projectId._id.toString();
        if (!byProject[pid])
          byProject[pid] = {
            name: e.projectId.name,
            color: e.projectId.color,
            currency: e.projectId.currency || "USD",
            hours: 0,
            earnings: 0,
          };
        byProject[pid].hours += e.duration / 3600;
        byProject[pid].earnings += e.earnings;
      }
    });
  
    res.json({
      totalHours: totalSeconds / 3600,
      totalEarnings,
      activeProjects: Object.keys(byProject).length,
      byDate,
      byProject,
      entries: entries // Also include entries for the recent sessions table
    });
});

// ─── Reports Route ────────────────────────────────────────────────────────────
app.get("/api/reports", auth, async (req, res) => {
  const { startDate, endDate, billed } = req.query;
  const filter = { userId: req.user.userId };
  if (startDate && endDate) {
    filter.startTime = {
      $gte: new Date(startDate),
      $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)),
    };
  }
  // billed filter: 'true' = only billed, 'false' = only unbilled, omit = all
  if (billed === 'true') filter.isBilled = true;
  else if (billed === 'false') filter.isBilled = false;

  const entries = await TimeEntry.find(filter)
    .populate("projectId", "name client currency hourlyRate color")
    .sort({ startTime: 1 });
  res.json(entries);
});

// ─── Profile Routes ───────────────────────────────────────────────────────────
app.get("/api/profile", auth, async (req, res) => {
  const user = await User.findById(req.user.userId);
  res.json(user);
});

app.put("/api/profile", auth, async (req, res) => {
  const { name, photo, skills, country, nativeCurrency } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { name, photo, skills, country, nativeCurrency },
    { new: true },
  );
  res.json(user);
});

// ─── Catch-all ────────────────────────────────────────────────────────────────
app.get("*", (req, res) => {
  if (req.path.startsWith("/api"))
    return res.status(404).json({ error: "Not found" });
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 Aeva running at http://localhost:${PORT}`);
});
