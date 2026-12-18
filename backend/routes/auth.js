import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db.js";
import auth from "../middleware/auth.js";

const r = Router();
const sign = (u) =>
  jwt.sign({ id: u.id, shop_name: u.shop_name }, process.env.JWT_SECRET, { expiresIn: "7d" });

r.post("/signup", async (req, res) => {
  const { shop_name, name, email, password } = req.body;
  if (!shop_name || !name || !email || !password || password.length < 6)
    return res.status(400).json({ error: "All fields required, password min 6 chars" });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (shop_name,name,email,password_hash)
       VALUES ($1,$2,$3,$4) RETURNING id,shop_name,name,email`,
      [shop_name, name, email.toLowerCase(), hash]
    );
    res.status(201).json({ token: sign(rows[0]), user: rows[0] });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email already registered" });
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

r.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query("SELECT * FROM users WHERE email=$1", [
    (email || "").toLowerCase(),
  ]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password || "", u.password_hash)))
    return res.status(401).json({ error: "Wrong email or password" });
  res.json({
    token: sign(u),
    user: { id: u.id, shop_name: u.shop_name, name: u.name, email: u.email },
  });
});

r.get("/me", auth, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id,shop_name,name,email FROM users WHERE id=$1", [req.user.id]);
  res.json(rows[0]);
});

export default r;