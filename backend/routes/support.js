import { Router } from "express";
import pool from "../db.js";

const r = Router();
r.post("/", async (req, res) => {
  const { name, email, message } = req.body;
  if (!message) return res.status(400).json({ error: "Message required" });
  await pool.query(
    "INSERT INTO support_messages (name,email,message) VALUES ($1,$2,$3)",
    [name || null, email || null, message]);
  res.status(201).json({ ok: true });
});
export default r;