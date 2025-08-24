import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  DollarSign, 
  ShoppingCart, 
  TrendingUp, 
  Package,
  Calendar,
  Clock
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

interface DashboardStats {
  today?: { orders: number; sales: number };
  thisMonth?: { orders: number; sales: number };
  topProducts?: Array<{ name: string; quantity_sold: number; revenue: number }>;
  recentOrders?: Array<{ order_number: string; total_amount: number; created_at: string; cashier: string }>;
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/reports/dashboard`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, subtitle, icon: Icon, color }: any) => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="flex items-center text-sm text-gray-500">
          <Calendar className="h-4 w-4 mr-2" />
          {new Date().toLocaleDateString()}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Today's Sales"
          value={`$${stats.today?.sales || '0.00'}`}
          subtitle={`${stats.today?.orders || 0} orders`}
          icon={DollarSign}
          color="bg-green-500"
        />
        <StatCard
          title="This Month"
          value={`$${stats.thisMonth?.sales || '0.00'}`}
          subtitle={`${stats.thisMonth?.orders || 0} orders`}
          icon={TrendingUp}
          color="bg-blue-500"
        />
        <StatCard
          title="Today's Orders"
          value={stats.today?.orders || 0}
          subtitle="Active orders"
          icon={ShoppingCart}
          color="bg-purple-500"
        />
        <StatCard
          title="Products"
          value={stats.topProducts?.length || 0}
          subtitle="Top selling items"
          icon={Package}
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Products This Month</h2>
          <div className="space-y-4">
            {stats.topProducts?.slice(0, 5).map((product, index) => (
              <div key={index} className="flex items-center justify-between py-2">
                <div className="flex items-center">
                  <div className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full mr-3">
                    #{index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-sm text-gray-500">{product.quantity_sold} sold</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">${parseFloat(product.revenue).toFixed(2)}</p>
                </div>
              </div>
            ))}
            {(!stats.topProducts || stats.topProducts.length === 0) && (
              <p className="text-gray-500 text-center py-4">No sales data available</p>
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Orders</h2>
          <div className="space-y-4">
            {stats.recentOrders?.slice(0, 5).map((order, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                <div>
                  <p className="font-medium text-gray-900">{order.order_number}</p>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-3 w-3 mr-1" />
                    {new Date(order.created_at).toLocaleTimeString()}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">${parseFloat(order.total_amount).toFixed(2)}</p>
                  <p className="text-sm text-gray-500">{order.cashier}</p>
                </div>
              </div>
            ))}
            {(!stats.recentOrders || stats.recentOrders.length === 0) && (
              <p className="text-gray-500 text-center py-4">No recent orders</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;