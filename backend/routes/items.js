import { Router } from "express";
import pool from "../db.js";
import auth from "../middleware/auth.js";

const r = Router();
r.use(auth);

// list with current stock
r.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.*, COALESCE(SUM(m.quantity),0)::int AS stock
     FROM items i LEFT JOIN stock_movements m ON m.item_id = i.id
     WHERE i.user_id=$1 GROUP BY i.id ORDER BY i.name`, [req.user.id]);
  res.json(rows);
});

// add item (optional opening stock)
r.post("/", async (req, res) => {
  const { name, unit, cost_price, sell_price, low_stock_limit, opening_stock } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `INSERT INTO items (user_id,name,unit,cost_price,sell_price,low_stock_limit)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.user.id, name, unit || "pcs", cost_price || 0, sell_price || 0, low_stock_limit ?? 5]);
    if (opening_stock > 0)
      await client.query(
        `INSERT INTO stock_movements (user_id,item_id,quantity,type,note)
         VALUES ($1,$2,$3,'in','Opening stock')`, [req.user.id, rows[0].id, opening_stock]);
    await client.query("COMMIT");
    res.status(201).json(rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
    res.status(500).json({ error: "Server error" });
  } finally { client.release(); }
});

// edit item / set limits / toggle tracking
r.put("/:id", async (req, res) => {
  const { name, unit, cost_price, sell_price, low_stock_limit, is_tracked } = req.body;
  const { rows } = await pool.query(
    `UPDATE items SET name=COALESCE($1,name), unit=COALESCE($2,unit),
       cost_price=COALESCE($3,cost_price), sell_price=COALESCE($4,sell_price),
       low_stock_limit=COALESCE($5,low_stock_limit), is_tracked=COALESCE($6,is_tracked)
     WHERE id=$7 AND user_id=$8 RETURNING *`,
    [name, unit, cost_price, sell_price, low_stock_limit, is_tracked, req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: "Item not found" });
  res.json(rows[0]);
});

r.delete("/:id", async (req, res) => {
  const { rowCount } = await pool.query(
    "DELETE FROM items WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: "Item not found" });
  res.json({ ok: true });
});

// receive new goods
r.post("/:id/receive", async (req, res) => {
  const qty = parseInt(req.body.quantity);
  if (!qty || qty <= 0) return res.status(400).json({ error: "Quantity must be positive" });
  const own = await pool.query("SELECT id FROM items WHERE id=$1 AND user_id=$2",
    [req.params.id, req.user.id]);
  if (!own.rows[0]) return res.status(404).json({ error: "Item not found" });
  await pool.query(
    `INSERT INTO stock_movements (user_id,item_id,quantity,type,note)
     VALUES ($1,$2,$3,'in',$4)`, [req.user.id, req.params.id, qty, req.body.note || "New goods"]);
  res.status(201).json({ ok: true });
});

export default r;