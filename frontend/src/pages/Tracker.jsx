import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { api } from "../api";

export default function Tracker() {
  const [days, setDays] = useState(30);
  const [mv, setMv] = useState([]);
  const [top, setTop] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [sug, setSug] = useState([]);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");

  const loadStatic = () => {
    api("/insights/top-items").then(setTop);
    api("/insights/alerts").then(setAlerts);
    api("/insights/suggestions").then(setSug);
    api("/items").then(setItems);
  };
  useEffect(() => { loadStatic(); }, []);
  useEffect(() => { api(`/insights/movements?days=${days}`).then((d) => setMv(d.map((x) => ({ ...x, day: x.day.slice(5, 10) })))); }, [days]);

  const setLimit = async (id, v) => {
    try { await api(`/items/${id}`, { method: "PUT", body: { low_stock_limit: Number(v) } }); loadStatic(); }
    catch (e) { setErr(e.message); }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Inventory tracker</h1>
      {err && <div className="err">{err}</div>}

      {alerts.length > 0 && (
        <div className="card border-amber-300 bg-amber-50">
          <h2 className="font-bold mb-2">Low-stock alerts</h2>
          <ul className="text-sm space-y-1">
            {alerts.map((a) => <li key={a.id}><b>{a.name}</b>: {a.stock} left (limit {a.low_stock_limit})</li>)}
          </ul>
        </div>
      )}

      <section className="card">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-bold">Units sold and received</h2>
          <select className="input !w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </div>
        {mv.length === 0 ? <p className="text-stone-500">No stock movement in this period yet.</p> : (
          <div className="h-64"><ResponsiveContainer>
            <BarChart data={mv}><XAxis dataKey="day" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
              <Bar dataKey="sold" name="Sold" fill="#0f766e" /><Bar dataKey="received" name="Received" fill="#d6a23a" />
            </BarChart>
          </ResponsiveContainer></div>
        )}
      </section>

      <section className="card">
        <h2 className="font-bold mb-3">Top sellers (30 days)</h2>
        {top.length === 0 ? <p className="text-stone-500">Sell something in Shoply to see your best items.</p> : (
          <div style={{ height: top.length * 36 + 20 }}><ResponsiveContainer>
            <BarChart data={top} layout="vertical"><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={100} /><Tooltip />
              <Bar dataKey="sold" fill="#0f766e" />
            </BarChart>
          </ResponsiveContainer></div>
        )}
      </section>

      <section className="card">
        <h2 className="font-bold mb-1">Suggested reorders</h2>
        <p className="text-sm text-stone-500 mb-3">Based on your average daily sales over 28 days, enough to cover the next 14 days.</p>
        {sug.length === 0 ? <p className="text-stone-500">No reorders needed right now.</p> : (
          <table className="w-full text-sm"><thead><tr className="text-left text-stone-500"><th>Item</th><th>In stock</th><th>Sells / week</th><th>Order</th></tr></thead>
            <tbody>{sug.map((s) => <tr key={s.id} className="border-t border-stone-100"><td className="py-2">{s.name}</td><td>{s.stock}</td><td>{s.weekly_avg}</td><td className="font-bold">{s.suggested_order} {s.unit}</td></tr>)}</tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2 className="font-bold mb-3">Alert limits</h2>
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3">
              <span className="flex-1">{i.name}</span>
              <span className="text-sm text-stone-500">Alert at or below</span>
              <input className="input !w-20" type="number" defaultValue={i.low_stock_limit} onBlur={(e) => e.target.value !== String(i.low_stock_limit) && setLimit(i.id, e.target.value)} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
