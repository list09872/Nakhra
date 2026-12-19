import { Router } from "express";
import pool from "../db.js";
import auth from "../middleware/auth.js";

const r = Router();
r.use(auth);

r.get("/summary", async (req, res) => {
  const id = req.user.id;
try {
    const id = req.user.id;

    const sales = await pool.query(
      `SELECT COALESCE(SUM(total),0)::float AS v
       FROM orders
       WHERE user_id=$1
       AND created_at::date=CURRENT_DATE`,
      [id]
    );

    const exp = await pool.query(
      `SELECT COALESCE(SUM(amount),0)::float AS v
       FROM expenses
       WHERE user_id=$1
       AND created_at::date=CURRENT_DATE`,
      [id]
    );

    const low = await pool.query(
      `SELECT COUNT(*)::int AS v FROM (
         SELECT i.id
         FROM items i
         LEFT JOIN stock_movements m ON m.item_id=i.id
         WHERE i.user_id=$1 AND i.is_tracked
         GROUP BY i.id
         HAVING COALESCE(SUM(m.quantity),0) <= i.low_stock_limit
       ) t`,
      [id]
    );

    res.json({
      today_sales: sales.rows[0].v,
      today_expenses: exp.rows[0].v,
      today_profit: sales.rows[0].v - exp.rows[0].v,
      low_stock_count: low.rows[0].v,
    });

  } catch (error) {
    console.error("SUMMARY API ERROR:", error);

    res.status(500).json({
      error: "Failed to fetch dashboard summary",
      details: error.message,
    });
  }
});

// alerts: tracked items at or below their limit
r.get("/alerts", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.id,i.name,i.low_stock_limit,COALESCE(SUM(m.quantity),0)::int AS stock
     FROM items i LEFT JOIN stock_movements m ON m.item_id=i.id
     WHERE i.user_id=$1 AND i.is_tracked
     GROUP BY i.id HAVING COALESCE(SUM(m.quantity),0) <= i.low_stock_limit
     ORDER BY stock`, [req.user.id]);
  res.json(rows);
});

// chart data: daily units sold + units received, last N days
r.get("/movements", async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 30, 365);
  const { rows } = await pool.query(
    `SELECT created_at::date AS day,
       COALESCE(SUM(CASE WHEN type='sale' THEN -quantity END),0)::int AS sold,
       COALESCE(SUM(CASE WHEN type='in' THEN quantity END),0)::int AS received
     FROM stock_movements
     WHERE user_id=$1 AND created_at >= NOW() - ($2 || ' days')::interval
     GROUP BY day ORDER BY day`, [req.user.id, days]);
  res.json(rows);
});

// top sellers
r.get("/top-items", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.name, SUM(-m.quantity)::int AS sold
     FROM stock_movements m JOIN items i ON i.id=m.item_id
     WHERE m.user_id=$1 AND m.type='sale' AND m.created_at >= NOW() - INTERVAL '30 days'
     GROUP BY i.name ORDER BY sold DESC LIMIT 10`, [req.user.id]);
  res.json(rows);
});

// reorder suggestions: avg daily sales over 28 days -> cover 14 days
r.get("/suggestions", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.id,i.name,i.unit,
       COALESCE(SUM(m.quantity),0)::int AS stock,
       COALESCE(SUM(CASE WHEN m.type='sale' AND m.created_at >= NOW() - INTERVAL '28 days'
                    THEN -m.quantity END),0)::float / 28 AS daily_avg
     FROM items i LEFT JOIN stock_movements m ON m.item_id=i.id
     WHERE i.user_id=$1 AND i.is_tracked GROUP BY i.id`, [req.user.id]);
  const out = rows
    .map((x) => ({
      ...x,
      weekly_avg: +(x.daily_avg * 7).toFixed(1),
      suggested_order: Math.max(0, Math.ceil(x.daily_avg * 14 - x.stock)),
    }))
    .filter((x) => x.suggested_order > 0)
    .sort((a, b) => b.suggested_order - a.suggested_order);
  res.json(out);
});

// expenses
r.get("/expenses", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM expenses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100", [req.user.id]);
  res.json(rows);
});
r.post("/expenses", async (req, res) => {
  const { category, amount, note } = req.body;
  if (!category || !(amount > 0)) return res.status(400).json({ error: "Category and amount required" });
  const { rows } = await pool.query(
    "INSERT INTO expenses (user_id,category,amount,note) VALUES ($1,$2,$3,$4) RETURNING *",
    [req.user.id, category, amount, note || null]);
  res.status(201).json(rows[0]);
});

export default r;
