import React, { useState, useEffect } from 'react';
import type { User, SalesReport } from '../types/types.tsx';

interface AdminProps {
  user: User;
}

export const AdminDashboard: React.FC<AdminProps> = ({ user }) => {
  const [report, setReport] = useState<SalesReport | null>(null);
  const [dates, setDates] = useState({ from: '2026-01-01', to: '2026-12-31' });
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReport = async () => {
      setError('');
      try {
        const res = await fetch(`http://localhost:5000/api/reports/sales?from=${dates.from}&to=${dates.to}`, {
          headers: { 'Authorization': `Bearer ${user.token}` }
        });
        if (!res.ok) {
          if (res.status === 403) throw new Error('Taqiqlangan! Kassirlar bu ma’lumotni ko‘ra olmaydi.');
          throw new Error('Hisobotni yuklashda xatolik');
        }
        const data = await res.json();
        setReport(data);
      } catch (err: any) {
        setError(err.message);
      }
    };
    fetchReport();
  }, [dates, user.token]);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Admin Strategik Paneli (Tenant ID: {user.tenantId})</h2>
      
      <div className="flex gap-4 mb-6 bg-white p-4 rounded shadow-sm">
        <div>
          <label className="block text-xs font-bold text-gray-600">DAN:</label>
          <input type="date" value={dates.from} onChange={e => setDates(prev => ({ ...prev, from: e.target.value }))} className="border p-1 rounded" />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600">GAChA:</label>
          <input type="date" value={dates.to} onChange={e => setDates(prev => ({ ...prev, to: e.target.value }))} className="border p-1 rounded" />
        </div>
      </div>

      {error ? (
        <div className="bg-red-100 text-red-700 p-4 rounded font-bold">{error}</div>
      ) : report ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded shadow space-y-4">
            <div className="border-b pb-2">
              <p className="text-gray-500">Umumiy tushum (Revenue)</p>
              <h3 className="text-3xl font-bold text-blue-600">${report.totalRevenue.toFixed(2)}</h3>
            </div>
            <div>
              <p className="text-gray-500">Sof Foyda (Total Margin — Maxfiy raqam 🤫)</p>
              <h3 className="text-3xl font-bold text-purple-600">${report.totalMargin.toFixed(2)}</h3>
            </div>
          </div>

          <div className="bg-white p-6 rounded shadow">
            <h4 className="font-bold text-lg mb-4 text-gray-700">Top Sotilgan Mahsulotlar (Aggregation)</h4>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-gray-500 text-sm">
                  <th className="pb-2">Nomi</th>
                  <th className="pb-2">Soni</th>
                  <th className="pb-2">Tushum</th>
                </tr>
              </thead>
              <tbody>
                {report.topProducts.map((p, i) => (
                  <tr key={i} className="border-b last:border-0 text-sm">
                    <td className="py-2 font-medium">{p.name}</td>
                    <td className="py-2 text-gray-600">{p.totalQty} ta</td>
                    <td className="py-2 text-green-600 font-semibold">${p.revenue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p>Yuklanmoqda...</p>
      )}
    </div>
  );
};