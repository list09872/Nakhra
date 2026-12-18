import { useState } from "react";
import { api } from "../api";

export default function Login({ onAuth }) {
  const [signup, setSignup] = useState(false);
  const [f, setF] = useState({ shop_name: "", name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      const d = await api(signup ? "/auth/signup" : "/auth/login", { method: "POST", body: f });
      onAuth(d.token, d.user);
    } catch (e) { setErr(e.message); }
  };

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3">
        <h1 className="text-2xl font-bold">{signup ? "Create your shop account" : "Log in to your shop"}</h1>
        {err && <div className="err">{err}</div>}
        {signup && <>
          <input className="input" placeholder="Shop name" value={f.shop_name} onChange={set("shop_name")} required />
          <input className="input" placeholder="Your name" value={f.name} onChange={set("name")} required />
        </>}
        <input className="input" type="email" placeholder="Email" value={f.email} onChange={set("email")} required />
        <input className="input" type="password" placeholder="Password (min 6 characters)" value={f.password} onChange={set("password")} required />
        <button className="btn w-full">{signup ? "Sign up" : "Log in"}</button>
        <button type="button" className="text-sm underline" onClick={() => setSignup(!signup)}>
          {signup ? "I already have an account" : "New shop? Create an account"}
        </button>
      </form>
    </div>
  );
}
