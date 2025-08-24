import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { Store, ShoppingCart, LogOut } from 'lucide-react';

const CashierSidebar = () => {
  const { user, logout } = useAuth();
  const { items, total } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Logo and title */}
      <div className="flex items-center px-6 py-4 border-b">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Store className="h-6 w-6 text-white" />
        </div>
        <div className="ml-3">
          <h1 className="text-lg font-semibold text-gray-900">Restaurant POS</h1>
          <p className="text-sm text-gray-500">Point of Sale</p>
        </div>
      </div>

      {/* User info */}
      <div className="px-6 py-4 border-b bg-gray-50">
        <div className="flex items-center">
          <div className="bg-green-100 rounded-full p-2">
            <Store className="h-5 w-5 text-green-600" />
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-900">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Cart Summary */}
      <div className="px-6 py-4 border-b">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-900 flex items-center">
            <ShoppingCart className="h-4 w-4 mr-2" />
            Current Order
          </h3>
          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
            {items.length} items
          </span>
        </div>
        <div className="text-2xl font-bold text-green-600">
          ${total.toFixed(2)}
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 px-6 py-4 overflow-y-auto">
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
          Order Items
        </h4>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">
            No items in cart
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="bg-gray-50 rounded-lg p-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h5 className="text-sm font-medium text-gray-900 truncate">
                      {item.name}
                    </h5>
                    <p className="text-xs text-gray-500">
                      ${item.price.toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Logout button */}
      <div className="px-4 py-4 border-t">
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-3 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          <LogOut className="h-5 w-5 mr-3" />
          Logout
        </button>
      </div>
    </div>
  );
};

export default CashierSidebar;