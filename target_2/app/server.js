const express = require("express");
const mysql = require("mysql2/promise");

const PORT = 3000;

for (const name of ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"]) {
  if (!process.env[name]) {
    console.error(`Missing environment variable ${name}`);
    process.exit(1);
  }
}

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: { rejectUnauthorized: false },
  waitForConnections: true,
  connectionLimit: 5,
};

let pool;

async function connectWithRetry(retries = 30, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      pool = mysql.createPool(dbConfig);
      await pool.query("SELECT 1");
      console.log(`Connected to MySQL at ${dbConfig.host}`);
      return;
    } catch (err) {
      console.log(
        `DB not ready (attempt ${i}/${retries}): ${err.code || err.message}`,
      );
      if (pool) await pool.end().catch(() => {});
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error("Could not connect to MySQL");
}

async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      text VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    endpoints: [
      "GET /health",
      "GET /notes",
      "GET /notes/search?q=",
      "POST /notes {text}",
    ],
  });
});

app.get("/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT VERSION() AS version");
    res.json({ app: "up", db: "up", mysql: rows[0].version });
  } catch (err) {
    res.status(500).json({ app: "up", db: "down", error: err.message });
  }
});

app.get("/notes", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM notes ORDER BY id DESC");
  res.json(rows);
});

// Search notes by substring. The query string is assembled with
// mysql.format(), which is re-exported straight from SqlString (the
// sql-escaper package), so this endpoint exercises the library on every call.
app.get("/notes/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const sql = mysql.format(
    "SELECT * FROM notes WHERE text LIKE ? ORDER BY id DESC",
    [`%${q}%`],
  );
  const [rows] = await pool.query(sql);
  res.json({ q, sql, rows });
});

app.post("/notes", async (req, res) => {
  const text = req.body?.text;
  if (!text) return res.status(400).json({ error: "text is required" });
  const [result] = await pool.query("INSERT INTO notes (text) VALUES (?)", [
    text,
  ]);
  res.status(201).json({ id: result.insertId, text });
});

(async () => {
  await connectWithRetry();
  await initSchema();
  app.listen(PORT, "0.0.0.0", () =>
    console.log(`App listening on 0.0.0.0:${PORT}`),
  );
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
