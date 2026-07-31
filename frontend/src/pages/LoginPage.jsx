import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { OctagonAlert, Eye, EyeOff, Loader2 } from "lucide-react";

const LoginPage = () => {
    const [formData, setFormData] = useState({
        username: "",
        password: ""
    });
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { login } = useAuth();
    const { systemName, logoUrl } = useSettings();
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setValidationErrors([]);
        setIsSubmitting(true);
    
        try {
            const user = await login(formData.username, formData.password);
            
            // Redirect based on user role after successful login
            if (user?.role === "admin") {
                navigate('/admin-dashboard');
            } else if (user?.role === "staff") {
                navigate('/new-sales');
            } else {
                navigate('/'); // Default redirect if role is unknown
            }
        } catch (err) {
            console.error('Login error:', err);
            if (err.response?.data?.errors) {
                setValidationErrors(Object.values(err.response.data.errors).flat());
            } else {
                setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear errors when user starts typing
        if (error || validationErrors.length) {
            setError('');
            setValidationErrors([]);
        }
    };

    return (
        <div className="min-h-screen flex flex-col justify-center items-center bg-[url('/images/bg1.png')] bg-cover bg-center bg-no-repeat p-4">
            <div className="flex flex-col items-center justify-center text-center mb-8">
                <h1 className="text-2xl font-bold">{systemName}</h1>
                <h2 className="text-lg">POS System</h2>
            </div>

            <form 
                onSubmit={handleSubmit} 
                className="w-full max-w-md bg-white rounded-lg shadow-lg border border-gray-400 overflow-hidden"
            >
                <div className="flex justify-between items-center p-6 bg-gray-50 border-b border-gray-400 mb-7">
                    <h2 className="text-2xl font-bold text-primary">Login</h2>
                    <img 
                        src={logoUrl} 
                        alt={systemName} 
                        className="h-12 max-w-[140px] object-contain" 
                    />
                </div>

                <div className="p-6 space-y-6">
                    <div className="space-y-2">
                        <label htmlFor="username" className="block font-medium">
                            Username*
                        </label>
                        <input
                            id="username"
                            name="username"
                            value={formData.username}
                            onChange={handleInputChange}
                            type="text"
                            className="w-full px-4 py-2 border border-primary rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition"
                            disabled={isSubmitting}
                            required
                            autoComplete="username"
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="password" className="block font-medium">
                            Password*
                        </label>
                        <div className="relative">
