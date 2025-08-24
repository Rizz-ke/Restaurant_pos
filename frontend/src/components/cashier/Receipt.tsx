import React from 'react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';

const Receipt: React.FC = () => {
  const { items, total } = useCart();
  const { user } = useAuth();

  const now = new Date();
  const formattedDate = now.toLocaleDateString();
  const formattedTime = now.toLocaleTimeString();

  return (
    <div className="p-6 text-black bg-white font-mono print:text-black print:bg-white">
      <h2 className="text-center text-lg font-bold mb-2">Restaurant Receipt</h2>
      <p>Date: {formattedDate}</p>
      <p>Time: {formattedTime}</p>
      <p>Cashier: {user?.username}</p>

      <hr className="my-2" />

      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b border-gray-400">
            <th>Item</th>
            <th>Qty</th>
            <th>Price (KES)</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id} className="border-b">
              <td>{item.name}</td>
              <td>{item.quantity}</td>
              <td>{item.price.toFixed(2)}</td>
              <td>{(item.price * item.quantity).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <hr className="my-2" />
      <p className="text-right font-bold">Grand Total: KES {total.toFixed(2)}</p>

      <p className="text-center mt-4">Thank you for your purchase!</p>
    </div>
  );
};

export default Receipt;
