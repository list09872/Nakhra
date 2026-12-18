import { Router } from "express";
import pool from "../db.js";
import auth from "../middleware/auth.js";

const r = Router();
r.use(auth);

// body: { items: [{ item_id, quantity }] }
r.post("/checkout", async (req, res) => {
  const cart = req.body.items;
  if (!Array.isArray(cart) || !cart.length)
    return res.status(400).json({ error: "Cart is empty" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let total = 0;
    const lines = [];
    for (const { item_id, quantity } of cart) {
      if (!(quantity > 0)) throw new Error("Invalid quantity");
      const it = await client.query(
        "SELECT id,name,sell_price FROM items WHERE id=$1 AND user_id=$2 FOR UPDATE",
        [item_id, req.user.id]);
      if (!it.rows[0]) throw new Error("Item not found");
      const st = await client.query(
        "SELECT COALESCE(SUM(quantity),0)::int AS stock FROM stock_movements WHERE item_id=$1",
        [item_id]);
      if (st.rows[0].stock < quantity)
        throw new Error(`Not enough stock for ${it.rows[0].name} (have ${st.rows[0].stock})`);
      total += Number(it.rows[0].sell_price) * quantity;
      lines.push({ item_id, quantity, price: it.rows[0].sell_price });
    }
    const o = await client.query(
      "INSERT INTO orders (user_id,total) VALUES ($1,$2) RETURNING id", [req.user.id, total]);
    for (const l of lines) {
      await client.query(
        "INSERT INTO order_items (order_id,item_id,quantity,unit_price) VALUES ($1,$2,$3,$4)",
        [o.rows[0].id, l.item_id, l.quantity, l.price]);
      await client.query(
        `INSERT INTO stock_movements (user_id,item_id,quantity,type,note)
         VALUES ($1,$2,$3,'sale',$4)`,
        [req.user.id, l.item_id, -l.quantity, `Order #${o.rows[0].id}`]);
    }
    await client.query("COMMIT");
    res.status(201).json({ order_id: o.rows[0].id, total });
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: e.message });
  } finally { client.release(); }
});

r.get("/orders", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50", [req.user.id]);
  res.json(rows);
});

export default r;