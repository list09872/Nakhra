import { useEffect, useState } from "react";
import { api, rs } from "../api";

export default function Shoply() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState({});
  const [msg, setMsg] = useState(null);

  const load = () => api("/items").then(setItems).catch((e) => setMsg({ bad: true, t: e.message }));
  useEffect(() => { load(); }, []);

  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const lines = Object.entries(cart).map(([id, quantity]) => ({ item: byId[id], quantity })).filter((l) => l.item);
  const total = lines.reduce((s, l) => s + Number(l.item.sell_price) * l.quantity, 0);
  const shown = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));

  const add = (i) => { setMsg(null); setCart((c) => ({ ...c, [i.id]: Math.min((c[i.id] || 0) + 1, i.stock) })); };
  const dec = (id) => setCart((c) => { const n = { ...c, [id]: c[id] - 1 }; if (n[id] <= 0) delete n[id]; return n; });
  const remove = (id) => setCart((c) => { const n = { ...c }; delete n[id]; return n; });

  const approve = async () => {
    try {
      const r = await api("/shoply/checkout", { method: "POST", body: { items: lines.map((l) => ({ item_id: l.item.id, quantity: l.quantity })) } });
      setMsg({ t: `Sale approved. Order #${r.order_id}, total ${rs(r.total)}.` });
      setCart({}); load();
    } catch (e) { setMsg({ bad: true, t: e.message }); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Shoply</h1>
      {msg && <div className={msg.bad ? "err" : "card border-teal-300 bg-teal-50"}>{msg.t}</div>}
      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <input className="input mb-3" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="divide-y divide-stone-100">
            {shown.map((i) => (
              <li key={i.id} className="py-2 flex items-center gap-2">
                <div className="flex-1"><div className="font-medium">{i.name}</div><div className="text-sm text-stone-500">{rs(i.sell_price)} · {i.stock} in stock</div></div>
                <button className="btn-ghost" disabled={i.stock <= (cart[i.id] || 0)} onClick={() => add(i)}>Add</button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-2 text-stone-500">No items match your search.</li>}
          </ul>
        </section>
        <section className="card h-fit">
          <h2 className="font-bold mb-3">Current bill</h2>
          {lines.length === 0 ? <p className="text-stone-500">Add items from the list to start a bill.</p> : (
            <>
              <ul className="space-y-2">
                {lines.map((l) => (
                  <li key={l.item.id} className="flex items-center gap-2">
                    <span className="flex-1">{l.item.name}</span>
                    <button className="btn-ghost !px-2" onClick={() => dec(l.item.id)}>−</button>
                    <span className="w-6 text-center">{l.quantity}</span>
                    <button className="btn-ghost !px-2" disabled={l.quantity >= l.item.stock} onClick={() => add(l.item)}>+</button>
                    <span className="w-20 text-right">{rs(Number(l.item.sell_price) * l.quantity)}</span>
                    <button className="text-red-700 text-sm" onClick={() => remove(l.item.id)}>Remove</button>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between font-bold text-lg border-t border-stone-200 mt-3 pt-3"><span>Total</span><span>{rs(total)}</span></div>
              <button className="btn w-full mt-3" onClick={approve}>Approve sale</button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
