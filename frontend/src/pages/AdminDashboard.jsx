import Header from "../layouts/Header";
import AdminSidemenu from "../layouts/AdminSidemenu";
import Breadcrumb from "../components/Breadcrumb";
import Card1 from "../components/Card1";
import { Calculator, Store, Coins, ChartNoAxesCombined, Calendar } from 'lucide-react';
import SalesGraph from '../components/SalesGraph';
import Footer from "../layouts/Footer";
import api from "../api/axios";
import { useEffect, useState } from "react";
import Snackbar from '../components/Snackbar';
import ComponentLoading from "../components/ComponentLoading";
import AlertPopUp from "../components/AlertPopUp";
import { useAuth } from "../contexts/AuthContext";

const AdminDashboard = () => {
    const { isClose } = useAuth();

    const [range, setRange] = useState('last_year');
    const [summary, setSummary] = useState([]);
    const [showSnackbar, setShowSnackbar] = useState(false);
    const [message, setMessage] = useState('');
    const [responseStatus, setResponseStatus] = useState('');
    const [loading, setLoading] = useState(true);
    
    const fetchSummaryByRange = async () => {
        try {
          const response = await api.get('/dashboard-summary', {
            params: { range: range }
          });
          setSummary(response.data?.data);
        } catch (err) {
          setMessage(err.response?.data?.message || 'Something went wrong');
          setResponseStatus(err.response?.data?.status || 'error');
          setShowSnackbar(true);
        } finally {
          setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchSummaryByRange();
    }, [range]);

    const formatCurrency = (value) => {
        if(loading) {
            return <ComponentLoading />
        }
        if(isNaN(value)) {
            return  <ComponentLoading />
        }
        return `₱ ${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    };

    return (
        <div className="flex h-full w-full overflow-x-hidden">

            {showSnackbar && (
                <Snackbar 
                    message={message && message}
                    type={responseStatus}
                    onClose={() => setShowSnackbar(false)}
                />
            )}
            
            <AdminSidemenu />

            <div className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden scrollbar-thin">
                <Header />
                <div className="flex flex-col justify-between w-full min-w-0 h-fit gap-5 overflow-x-hidden">
                    <Breadcrumb />
                    {isClose && (
