import { useState } from "react";
import { api } from "../api";

const faqs = [
  ["How do I add stock when new goods arrive?", "On the Dashboard, type the quantity next to the item and press Receive goods."],
  ["How do low-stock alerts work?", "Each item has an alert limit. When stock is at or below it, the item shows on the Tracker page and in your low-stock count. Change limits on the Tracker page."],
  ["How are reorder suggestions calculated?", "We average your daily sales over the last 28 days and suggest enough stock to cover 14 days, minus what you already have."],
  ["How do I bill a customer?", "Open Shoply, search items, add them to the bill and press Approve sale. Stock is reduced automatically."],
  ["Can I install this on my phone or laptop?", "Yes. In Chrome or Edge, use Install app in the address bar or browser menu."],
];

export default function Help({ user }) {
  const [f, setF] = useState({ name: user.name, email: user.email, message: "" });
  const [msg, setMsg] = useState(null);
  const send = async (e) => {
    e.preventDefault();
    try { await api("/support", { method: "POST", body: f }); setMsg({ t: "Message sent. We will reply by email." }); setF({ ...f, message: "" }); }
    catch (e) { setMsg({ bad: true, t: e.message }); }
  };
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Help and support</h1>
      <section className="card divide-y divide-stone-100">
        {faqs.map(([q, a]) => <details key={q} className="py-2"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-stone-600">{a}</p></details>)}
      </section>
      <form onSubmit={send} className="card space-y-2">
        <h2 className="font-bold">Contact support</h2>
        {msg && <div className={msg.bad ? "err" : "text-teal-800"}>{msg.t}</div>}
        <input className="input" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <textarea className="input" rows="4" placeholder="How can we help?" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required />
        <button className="btn">Send message</button>
      </form>
    </div>
  );
}
