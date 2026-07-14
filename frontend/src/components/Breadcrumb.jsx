import { useLocation } from "react-router-dom";

const Breadcrumb = () => {
    const location = useLocation();

    const handleCurrentLoc = () => {
        if(location.pathname === '/admin-dashboard') {
            return 'DASHBOARD'
        }
        else if (location.pathname === '/sales') {
            return 'SALES HISTORY'
        }
        else if (location.pathname === '/new-sales') {
            return 'NEW TRANSACTION'
        }
        else if (location.pathname === '/inventory') {
            return 'PRODUCT MANAGEMENT'
        }
        else if (location.pathname === '/expenses') {   
            return 'EXPENSES HISTORY'
