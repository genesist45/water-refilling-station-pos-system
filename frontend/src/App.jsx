import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import SalesPage from "./pages/SalesPage";
import NewSalesPage from "./pages/NewSalesPage";
import InventoryPage from "./pages/InventoryPage";
import LoadingScreen from "./pages/LoadingScreen";
import ExpensesPage from "./pages/ExpensesPage";
import ReportsPage from "./pages/ReportsPage";
import UsersPage from "./pages/UsersPage";
import NetProfit from "./pages/NetProfit";
import SettingsPage from "./pages/SettingsPage";

// Protected Route Wrapper
const ProtectedRoute = ({ element, role }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />; // 

  if (!user) return <Navigate to="/" replace />; 

  if (role && !role.includes(user.role)) return <Navigate to="/" replace />; 

  return element;
};

const App = () => {
