import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { api } from "./api";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tracker from "./pages/Tracker";
import Shoply from "./pages/Shoply";
import Help from "./pages/Help";

const links = [["/", "Dashboard"], ["/tracker", "Tracker"], ["/shoply", "Shoply"], ["/help", "Help"]];
const cls = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium ${isActive ? "bg-brand text-white" : "hover:bg-stone-200"}`;

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) return setReady(true);
    api("/auth/me").then(setUser).catch(() => {}).finally(() => setReady(true));
  }, []);

  if (!ready) return null;
  if (!user) return <Login onAuth={(t, u) => { localStorage.setItem("token", t); setUser(u); }} />;
  const logout = () => { localStorage.removeItem("token"); setUser(null); };

  return (
    <BrowserRouter>
      <div className="md:flex min-h-screen">
        <aside className="hidden md:flex md:flex-col w-56 p-4 border-r border-stone-200 bg-white gap-1">
          <div className="font-bold text-lg mb-4">{user.shop_name}</div>
          {links.map(([to, label]) => <NavLink key={to} to={to} end className={cls}>{label}</NavLink>)}
          <button onClick={logout} className="btn-ghost mt-auto">Log out</button>
        </aside>
        <header className="md:hidden flex justify-between items-center px-4 py-3 bg-white border-b border-stone-200">
          <b>{user.shop_name}</b>
          <button onClick={logout} className="text-sm underline">Log out</button>
        </header>
        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-5xl w-full">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tracker" element={<Tracker />} />
            <Route path="/shoply" element={<Shoply />} />
            <Route path="/help" element={<Help user={user} />} />
          </Routes>
        </main>
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-stone-200 flex justify-around p-2">
          {links.map(([to, label]) => <NavLink key={to} to={to} end className={cls}>{label}</NavLink>)}
        </nav>
      </div>
    </BrowserRouter>
  );
}
