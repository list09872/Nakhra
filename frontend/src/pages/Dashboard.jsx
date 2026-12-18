import { useEffect, useState } from "react";
import { api, rs } from "../api";

const blank = { name: "", unit: "pcs", cost_price: "", sell_price: "", low_stock_limit: 5, opening_stock: "" };

export default function Dashboard() {
  const [sum, setSum] = useState({});
  const [items, setItems] = useState([]);
  const [f, setF] = useState(blank);
  const [exp, setExp] = useState({ category: "", amount: "" });
  const [qty, setQty] = useState({});
  const [err, setErr] = useState("");

  const load = () => {
    api("/insights/summary").then(setSum).catch((e) => setErr(e.message));
    api("/items").then(setItems).catch((e) => setErr(e.message));
  };
  useEffect(load, []);
  const run = async (fn) => { setErr(""); try { await fn(); load(); } catch (e) { setErr(e.message); } };
  const num = (v) => (v === "" ? 0 : Number(v));

  const addItem = (e) => { e.preventDefault(); run(async () => {
    await api("/items", { method: "POST", body: { ...f, cost_price: num(f.cost_price), sell_price: num(f.sell_price),
      low_stock_limit: num(f.low_stock_limit), opening_stock: num(f.opening_stock) } });
    setF(blank);
  }); };
  const addExpense = (e) => { e.preventDefault(); run(async () => {
    await api("/insights/expenses", { method: "POST", body: { ...exp, amount: num(exp.amount) } });
    setExp({ category: "", amount: "" });
  }); };
  const receive = (id) => run(async () => {
    await api(`/items/${id}/receive`, { method: "POST", body: { quantity: num(qty[id]) } });
    setQty({ ...qty, [id]: "" });
  });

  const stats = [["Sales today", rs(sum.today_sales)], ["Expenses today", rs(sum.today_expenses)],
    ["Profit today", rs(sum.today_profit)], ["Low-stock items", sum.low_stock_count ?? 0]];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {err && <div className="err">{err}</div>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(([k, v]) => <div key={k} className="card"><div className="text-sm text-stone-500">{k}</div><div className="text-xl font-bold">{v}</div></div>)}
      </div>

      <form onSubmit={addItem} className="card grid grid-cols-2 md:grid-cols-4 gap-2">
        <h2 className="font-bold col-span-full">Add an item</h2>
        <input className="input col-span-2" placeholder="Item name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
        <input className="input" placeholder="Unit (pcs, kg)" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} />
        <input className="input" type="number" placeholder="Opening stock" value={f.opening_stock} onChange={(e) => setF({ ...f, opening_stock: e.target.value })} />
        <input className="input" type="number" step="0.01" placeholder="Cost price" value={f.cost_price} onChange={(e) => setF({ ...f, cost_price: e.target.value })} />
        <input className="input" type="number" step="0.01" placeholder="Selling price" value={f.sell_price} onChange={(e) => setF({ ...f, sell_price: e.target.value })} />
        <input className="input" type="number" placeholder="Low-stock limit" value={f.low_stock_limit} onChange={(e) => setF({ ...f, low_stock_limit: e.target.value })} />
        <button className="btn">Add item</button>
      </form>

      <section className="card">
        <h2 className="font-bold mb-3">Current inventory</h2>
        {items.length === 0 && <p className="text-stone-500">No items yet. Add your first item above.</p>}
        <ul className="divide-y divide-stone-100">
          {items.map((i) => (
            <li key={i.id} className="py-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-40">
                <div className="font-medium">{i.name}</div>
                <div className="text-sm text-stone-500">{rs(i.sell_price)} per {i.unit}</div>
              </div>
              <div className={`font-bold ${i.stock <= i.low_stock_limit ? "text-amber-700" : ""}`}>{i.stock} {i.unit}</div>
              <input className="input !w-20" type="number" placeholder="+ qty" value={qty[i.id] || ""} onChange={(e) => setQty({ ...qty, [i.id]: e.target.value })} />
              <button className="btn-ghost" onClick={() => receive(i.id)}>Receive goods</button>
              <label className="text-sm flex gap-1 items-center">
                <input type="checkbox" checked={i.is_tracked} onChange={(e) => run(() => api(`/items/${i.id}`, { method: "PUT", body: { is_tracked: e.target.checked } }))} /> Track
              </label>
              <button className="text-sm text-red-700 underline" onClick={() => confirm(`Delete ${i.name}?`) && run(() => api(`/items/${i.id}`, { method: "DELETE" }))}>Delete</button>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={addExpense} className="card flex flex-wrap gap-2 items-end">
        <h2 className="font-bold w-full">Add an expense</h2>
        <input className="input flex-1 min-w-32" placeholder="Category (rent, tea, transport)" value={exp.category} onChange={(e) => setExp({ ...exp, category: e.target.value })} required />
        <input className="input !w-32" type="number" step="0.01" placeholder="Amount" value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} required />
        <button className="btn">Save expense</button>
      </form>
    </div>
  );
}
