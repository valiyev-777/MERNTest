import React, { useState, useEffect } from 'react';
import type { User, Product, CartItem, Order } from '../types/types.tsx';

interface CashierProps {
  user: User;
}

export const CashierDashboard: React.FC<CashierProps> = ({ user }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [productNames, setProductNames] = useState<Record<string, string>>({});

  // Stage 2: Mahsulotlarni qidirish
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/products?search=${search}&page=1&limit=10`, {
          headers: { 'Authorization': `Bearer ${user.token}` }
        });
        const data = await res.json();
        setProducts(data.products || []);
      } catch (err) {
        console.error(err);
      }
    };
    const delayDebounce = setTimeout(() => fetchProducts(), 300);
    return () => clearTimeout(delayDebounce);
  }, [search, user.token]);

  // Stage 3: Savatchaga qo'shish (Faqat ID va miqdor muhimligi xavfsizlik asosi)
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product._id === product._id);
      if (existing) {
        return prev.map(item => item.product._id === product._id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  // Stage 4: Checkout va Sinxronlik (Concurrency) xatolarini ushlash
  const handleCheckout = async () => {
    setCheckoutError('');
    setCurrentOrder(null);
    try {
      const res = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`
        },
        body: JSON.stringify({
          items: cart.map(item => ({ productId: item.product._id, quantity: item.quantity }))
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Sotuv jarayonida xatolik!');
      
      // Savatdagi mahsulot nomlarini saqlash (chek uchun)
      const nameMap: Record<string, string> = {};
      cart.forEach(item => { nameMap[item.product._id] = item.product.name; });
      setProductNames(nameMap);
      
      setCurrentOrder(data); // backend to'g'ridan-to'g'ri order qaytaradi
      setCart([]); // Savatchani tozalash
    } catch (err: any) {
      setCheckoutError(err.message); // Masalan: "Mahsulot qoldig'i yetarli emas (Oversell)"
    }
  };

  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Mahsulotlar qidiruvi */}
      <div className="lg:col-span-2 bg-white p-4 rounded-lg shadow">
        <input type="text" placeholder="Mahsulot qidirish (N+1 va Indeks testi)..." value={search} onChange={e => setSearch(e.target.value)} className="w-full border p-2 rounded mb-4" />
        <div className="grid grid-cols-2 gap-4">
          {products.map(p => (
            <div key={p._id} className="border p-4 rounded shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-lg">{p.name}</h3>
                <p className="text-gray-500 text-sm">SKU: {p.sku}</p>
                <p className="text-green-600 font-semibold">${p.price}</p>
                <p className={`text-xs ${p.stock > 0 ? 'text-gray-600' : 'text-red-500'}`}>Zaxira: {p.stock}</p>
              </div>
              <button onClick={() => addToCart(p)} disabled={p.stock <= 0} className="mt-2 w-full bg-green-600 text-white p-1 rounded disabled:bg-gray-300">Savatchaga</button>
            </div>
          ))}
        </div>
      </div>

      {/* Savatcha va Chek bo'limi */}
      <div className="bg-white p-4 rounded-lg shadow flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-bold mb-4">Savatcha</h2>
          {cart.map(item => (
            <div key={item.product._id} className="flex justify-between items-center mb-2 border-b pb-1">
              <span>{item.product.name} (x{item.quantity})</span>
              <span className="font-medium">${(item.product.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          {cart.length > 0 && (
            <button onClick={handleCheckout} className="w-full mt-4 bg-blue-600 text-white p-2 rounded hover:bg-blue-700">Buyurtma berish (Post)</button>
          )}
          {checkoutError && <div className="mt-4 bg-red-100 text-red-700 p-2 rounded text-sm font-medium">{checkoutError}</div>}
        </div>

        {/* Stage 6: Chek (Receipt) ekrani */}
        {currentOrder && (
          <div className="mt-6 border-t-2 border-dashed pt-4 bg-yellow-50 p-4 rounded">
            <h3 className="text-center font-bold text-lg mb-2">🧾 SOTUV CHEKI</h3>
            <p className="text-xs text-gray-500">ID: {currentOrder._id}</p>
            <p className="text-xs text-gray-500 mb-2">Holati: <span className="font-bold text-orange-600">{currentOrder.status}</span></p>
            {currentOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span>{productNames[item.productId] || 'Mahsulot'} x{item.quantity}</span>
                <span>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t mt-2 pt-2 flex justify-between font-bold">
              <span>Jami:</span>
              <span>${currentOrder.totalAmount.toFixed(2)}</span>
            </div>
            <p className="text-[10px] text-gray-400 mt-4 text-center">Eslatma: Bu yerda costPrice yoki margin mutlaqo mavjud emas (Data Layer himoyasi).</p>
          </div>
        )}
      </div>
    </div>
  );
};