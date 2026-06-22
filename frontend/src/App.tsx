import { useState } from 'react';
import type { User } from './types/types.tsx';
import { Login } from './components/Login';
import { CashierDashboard } from './components/CashierDashboard';
import { AdminDashboard } from './components/AdminDashboard';

function App() {
  const [user, setUser] = useState<User | null>(null);

  if (!user) {
    return <Login onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-slate-800 text-white p-4 flex justify-between items-center shadow-md">
        <div className="flex items-center space-x-4">
          <span className="font-black text-xl tracking-wider text-blue-400">BITO POS SaaS</span>
          <span className="bg-slate-700 px-3 py-1 rounded-full text-xs uppercase font-semibold">
            Rol: {user.role}
          </span>
        </div>
        <button onClick={() => setUser(null)} className="bg-red-500 hover:bg-red-600 text-sm font-bold px-4 py-2 rounded transition">
          Tizimdan chiqish
        </button>
      </nav>

      <main className="container mx-auto py-6">
        {user.role === 'admin' ? (
          <AdminDashboard user={user} />
        ) : (
          <CashierDashboard user={user} />
        )}
      </main>
    </div>
  );
}

export default App;