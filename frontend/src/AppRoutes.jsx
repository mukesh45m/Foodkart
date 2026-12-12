
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import FoodPartnerDashboard from "./pages/FoodPartnerDashboard";
import AddFood from "./pages/AddFood";
import FoodDetails from "./pages/FoodDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import OrderDetails from "./pages/OrderDetails";
import ReceivedOrders from "./pages/ReceivedOrders";
import AdminLogin from "./pages/admin/AdminLogin";
import ManageUsers from "./pages/admin/ManageUsers";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProtectedRoute from "./components/admin/AdminProtectedRoute";
import AdminPlaceholder from "./pages/admin/AdminPlaceholder";
import AdminLayout from "./components/admin/AdminLayout";
import ManagePartners from "./pages/admin/ManagePartners";
import ManageFoods from "./pages/admin/ManageFoods";
import ManageOrders from "./pages/admin/ManageOrders";
import ManagePayments from "./pages/admin/ManagePayments";
import Analytics from "./pages/admin/Analytics";
import AdminSettings from "./pages/admin/AdminSettings";

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/food/:foodId" element={<FoodDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/my-orders" element={<MyOrders />} />
            <Route path="/my-orders/:orderId" element={<OrderDetails />} />

            <Route
                path="/partner/dashboard"
                element={<FoodPartnerDashboard />}
            />
            <Route
                path="/partner/orders"
                element={<ReceivedOrders />}
            />

            <Route
                path="/partner/add-food"
                element={<AddFood />}
            />
            {/* Admin Login Route */}

            <Route
                path="/admin/login"
                element={<AdminLogin />}
            />

            {/* Protected Admin Layout */}

            <Route
                path="/admin"
                element={
                    <AdminProtectedRoute>

                        <AdminLayout />

                    </AdminProtectedRoute>
                }
            >

                {/* Default Admin Route */}

                <Route
                    index
                    element={
                        <Navigate
                            to="/admin/dashboard"
                            replace
                        />
                    }
                />

                {/* Admin Dashboard */}

                <Route
                    path="dashboard"
                    element={<AdminDashboard />}
                />

                


                {/* Food Partner Management */}

                <Route
                    path="partners"
                    element={<ManagePartners />}
                />

                {/* Food Management */}

                <Route
                    path="foods"
                    element={<ManageFoods />}
                />

                {/* Order Management */}

                <Route
                    path="orders"
                    element={<ManageOrders />}
                />

                {/* Payment Management */}

                <Route
                    path="payments"
                    element={<ManagePayments />}
                />

                {/* Analytics */}

                <Route
                    path="analytics"
                    element={<Analytics />}
                />

                {/* Settings */}

                <Route
                    path="settings"
                    element={<AdminSettings />}
                />
                {/* Customer Management */}
                <Route
                    path="users"
                    element={<ManageUsers />}
                />

                {/* Unknown Admin Route */}

                <Route
                    path="*"
                    element={
                        <AdminPlaceholder
                            title="Admin Page Not Found"
                        />
                    }
                />

            </Route>
        </Routes>
    );
}

export default AppRoutes;
