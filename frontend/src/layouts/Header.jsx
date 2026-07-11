import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useState } from "react";
import { LogOut, Menu } from 'lucide-react';

const Header = () => {
    const [showModal, setShowModal] = useState(false);
    const { user, logout, close } = useAuth();
    const { systemName, logoUrl } = useSettings();
    const navigate = useNavigate();


    const handleLogout = async () => {
        try {
            await logout();
            navigate('/'); // Redirect only if logout is successful
        } catch (error) {
            console.error("Logout failed:", error);
            alert("Logout failed. Please try again.");
        }
    };


    return (
        <div className="flex items-center justify-between h-13 w-full bg-primary sticky top-0 px-5 z-999">
            <div className="flex gap-5">
                <button 
                    className='cursor-pointer hover:bg-primary-100 rounded-md p-1 transition-all'
                    onClick={() => close()}
                >
                    <Menu size={30} className='text-white hover:text-white' />
                </button>
                <Link to={user?.role === 'admin' ? '/admin-dashboard' : '/new-sales'}>
                    <img src={logoUrl} alt={systemName} className="h-8 max-w-[140px] object-contain cursor-pointer" />
                </Link>
                </div>
            <div>
            <button 
                onClick={() => setShowModal(true)}
                className="text-white cursor-pointer md:px-4 py-2"
