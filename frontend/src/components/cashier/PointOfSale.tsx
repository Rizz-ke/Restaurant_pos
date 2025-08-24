import React, { useEffect, useState } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import Receipt from './Receipt';

interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

const PointOfSale: React.FC = () => {
  const {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    undoLastItem,
    total
  } = useCart();

  const { user, token } = useAuth(); // ✅ now we use token here
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/products');
        const data = await response.json();
        setProducts(data);
      } catch (error) {
        console.error('Error fetching products:', error);
      }
    };
    fetchProducts();
  }, []);

  const handleAdd = (product: Product) => {
    if (product.quantity <= 0) return alert('Out of stock');
    addItem(product);
  };

  const handlePayment = async () => {
    if (items.length === 0) return alert('Cart is empty.');
    if (!user || !token) return alert('User not authenticated.');

    const salePayload = {
      items,
      total,
      paymentMethod,
      cashierId: user.id
    };

    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` // ✅ use token here
        },
        body: JSON.stringify(salePayload)
      });

      if (!response.ok) {
        const error = await response.json();
        alert('Failed to record sale: ' + error.message);
        return;
      }

      alert(
        paymentMethod === 'mpesa'
          ? 'Simulating M-Pesa STK push...'
          : 'Cash payment accepted.'
      );

      clearCart();
    } catch (error) {
      console.error(error);
      alert('An error occurred while submitting the sale.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 grid md:grid-cols-2 gap-6">
      <div>
        <h2 className="text-xl font-bold mb-2">Available Products</h2>
        <ul className="space-y-2">
          {products.map(product => (
            <li
              key={product.id}
              className="flex justify-between bg-white p-2 rounded shadow"
            >
              <span>
                {product.name} - KES {product.price}
              </span>
              <button
                onClick={() => handleAdd(product)}
                className="bg-blue-600 text-white px-3 py-1 rounded"
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-2">Cart</h2>
        <ul className="space-y-2">
          {items.map(item => (
            <li
              key={item.id}
              className="flex justify-between bg-white p-2 rounded shadow"
            >
              <div>
                {item.name} x{item.quantity}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  className="px-2 bg-green-500 text-white rounded"
                >
                  +
                </button>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  className="px-2 bg-yellow-500 text-white rounded"
                >
                  -
                </button>
                <button
                  onClick={() => removeItem(item.id)}
                  className="px-2 bg-red-500 text-white rounded"
                >
                  X
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4">
          <p className="text-lg font-semibold">
            Total: KES {total.toFixed(2)}
          </p>

          <div className="my-2">
            <label className="mr-2">Payment Method:</label>
            <select
              value={paymentMethod}
              onChange={e => setPaymentMethod(e.target.value)}
              className="border p-1 rounded"
            >
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
            </select>
          </div>

          <div className="flex gap-2 mt-3 flex-wrap">
            <button
              onClick={handlePayment}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              {loading ? 'Processing...' : 'Complete Payment'}
            </button>
            <button
              onClick={undoLastItem}
              className="bg-yellow-500 text-white px-4 py-2 rounded"
            >
              Undo Last Item
            </button>
            <button
              onClick={() => window.print()}
              className="bg-blue-600 text-white px-4 py-2 rounded"
            >
              Print Receipt
            </button>
            <button
              onClick={clearCart}
              className="bg-gray-600 text-white px-4 py-2 rounded"
            >
              Clear Cart
            </button>
          </div>
        </div>
      </div>

      <Receipt />
    </div>
  );
};

export default PointOfSale;
