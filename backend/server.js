import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();

// ─── Middleware Setup ───────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Secret Key for JWT ─────────────────────────────────────────────────────
// In production, this should be stored in a .env file
const JWT_SECRET = "notebook_secret_key_2024";

// ─── MongoDB Connection ──────────────────────────────────────────────────────
mongoose
  .connect("mongodb://127.0.0.1:27017/notebook")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Error:", err));

// ─── USER MODEL ──────────────────────────────────────────────────────────────
// Each user's name, email, and hashed password will be stored
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true }, // Will be hashed using bcrypt
  },
  { timestamps: true } // createdAt, updatedAt will be added automatically
);

const User = mongoose.model("User", userSchema);

// ─── ENTRY MODEL ─────────────────────────────────────────────────────────────
// Each user's journal entries will be stored
const entrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    mood: { type: String, default: "Neutral" },
  },
  { timestamps: true } // createdAt helps track the date
);

const Entry = mongoose.model("Entry", entrySchema);

// ─── AUTH MIDDLEWARE ──────────────────────────────────────────────────────────
// This function checks whether a valid token is present in the request
// It will be applied to protected routes
const authMiddleware = (req, res, next) => {
  // Get token from header: "Bearer <token>"
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ msg: "Access denied. Token not found." });
  }

  try {
    // Verify token and extract userId
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId; // will be used in next routes
    next();
  } catch (err) {
    res.status(401).json({ msg: "Invalid or expired token." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
//                              AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// ── TEST ROUTE ────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ msg: "✅ Notebook Backend is running!" });
});

// ── SIGNUP ROUTE ──────────────────────────────────────────────────────────────
// POST /api/signup
// Body: { name, email, password }
app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Input validation
    if (!name || !email || !password) {
      return res.status(400).json({ msg: "All fields are required." });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ msg: "Password must be at least 6 characters long." });
    }

    // Check if email is already registered
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ msg: "This email is already registered." });
    }

    // Hash password using bcrypt (10 = salt rounds)
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const user = new User({ name, email, password: hashedPassword });
    await user.save();

    // Generate JWT token — userId will be stored inside
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: "7d", // will expire in 7 days
    });

    // Send token and user info back (not password!)
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({ msg: "Server error. Try again." });
  }
});

// ── LOGIN ROUTE ───────────────────────────────────────────────────────────────
// POST /api/login
// Body: { email, password }
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json({ msg: "Invalid email or password." });
    }

    // Compare entered password with stored hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ msg: "Invalid email or password." });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ msg: "Server error. Try again." });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
//                           ENTRY ROUTES (Protected)
//           All these routes require authMiddleware — token is required
// ═══════════════════════════════════════════════════════════════════════════════

// ── GET ALL ENTRIES ───────────────────────────────────────────────────────────
// GET /api/entries
// Only logged-in user's entries will be returned
app.get("/api/entries", authMiddleware, async (req, res) => {
  try {
    // req.userId was set by authMiddleware
    const entries = await Entry.find({ userId: req.userId }).sort({
      createdAt: -1, // newest entries first
    });
    res.json(entries);
  } catch (err) {
    console.error("Get Entries Error:", err);
    res.status(500).json({ msg: "Failed to load entries." });
  }
});

// ── CREATE ENTRY ──────────────────────────────────────────────────────────────
// POST /api/entries
// Body: { title, content, mood }
app.post("/api/entries", authMiddleware, async (req, res) => {
  try {
    const { title, content, mood } = req.body;

    if (!title || !content) {
      return res
        .status(400)
        .json({ msg: "Both title and content are required." });
    }

    const entry = new Entry({
      userId: req.userId, // received from authMiddleware
      title,
      content,
      mood: mood || "Neutral",
    });

    await entry.save();
    res.status(201).json(entry);
  } catch (err) {
    console.error("Create Entry Error:", err);
    res.status(500).json({ msg: "Failed to save entry." });
  }
});

// ── DELETE ENTRY ──────────────────────────────────────────────────────────────
// DELETE /api/entries/:id
// User can delete only their own entry
app.delete("/api/entries/:id", authMiddleware, async (req, res) => {
  try {
    // Check userId — prevent deleting others' entries
    const entry = await Entry.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!entry) {
      return res
        .status(404)
        .json({ msg: "Entry not found or no permission to delete." });
    }

    res.json({ msg: "Entry deleted successfully." });
  } catch (err) {
    console.error("Delete Entry Error:", err);
    res.status(500).json({ msg: "Failed to delete entry." });
  }
});

// ─── Server Start ─────────────────────────────────────────────────────────────
app.listen(5000, () => {
  console.log("🚀 Server is running on port 5000");
  console.log("📍 http://localhost:5000");
});