import { useState, useMemo, useEffect } from "react";
import Snackbar from "./Snackbar";
import { Search, Funnel, Store, X, Plus, Minus, Printer } from "lucide-react";
import api from "../api/axios";
import LoadingAnimation from "./LoadingAnimation";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../context/SettingsContext";

const CreateTransaction = () => {
    const { user } = useAuth();
    const { systemName, logoUrl } = useSettings();

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [discountType, setDiscountType] = useState('percentage'); 
    const [placeOrder, setPlaceOrder] = useState(false);
    const [custName, setCustName] = useState('Walk-in');
    const [message, setMessage] = useState('');
    const [responseStatus, setResponseStatus] = useState('');
    const [showSnackbar, setShowSnackbar] = useState(false);
    const [loading, setLoading] = useState(true);
    const [amountPaid, setAmountPaid] = useState(''); 
    const [discount, setDiscount] = useState(''); 

    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0].replaceAll('-', '/');
    const now = new Date();
    const time = now.toLocaleTimeString();

    const fetchProducts = async () => {
        try {
            const response = await api.get('/products');
            setProducts(response.data.data || response.data);
            setLoading(false);
        } catch (error) {
            setMessage(error.response?.data?.message || "Failed to fetch products");
            setResponseStatus("error");
            setShowSnackbar(true);
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await api.get('/categories');
            const cats = response.data?.data || response.data || [];
            setCategories(['All', ...cats]);
        } catch (error) {
            setMessage(error.response?.data?.message || "Failed to fetch categories");
            setResponseStatus("error");
            setShowSnackbar(true);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const handleAddProduct = (product) => {
        if (Boolean(product.track_stock) && product.stock_quantity <= 0) return;
        
        setSelectedProduct(prev => {
            const existing = prev.find(p => p.id === product.id);
            if (existing) {
                if (Boolean(product.track_stock) && existing.quantity >= product.stock_quantity) return prev;
                return prev.map(p => 
                    p.id === product.id 
                        ? {...p, quantity: (p.quantity || 1) + 1} 
                        : p
                );
            }
            return [...prev, {...product, quantity: 1}];
        });
    };

    const handleMinusProduct = (product) => {
        setSelectedProduct(prev => {
            const existingIndex = prev.findIndex(p => p.id === product.id);
            if (existingIndex !== -1) {
                const existing = prev[existingIndex];
                if (existing.quantity <= 1) {
                    return prev.filter(p => p.id !== product.id);
                }
                return prev.map(p => 
                    p.id === product.id 
                        ? {...p, quantity: p.quantity - 1} 
                        : p
                );
            }
            return prev;
        });
    };

    const handleQuantityChange = (productId, newQuantity) => {
        const product = products.find(p => p.id === productId);
        const numQuantity = Math.max(1, parseInt(newQuantity) || 1);
        const maxQuantity = !product.track_stock ? numQuantity : product.stock_quantity;
        setSelectedProduct(prev =>
            prev.map(product =>
                product.id === productId 
                    ? { ...product, quantity: Math.min(numQuantity, maxQuantity) }
                    : product
            )
        );
    };

    const numericDiscount = discount === '' ? 0 : parseFloat(discount);
    const numericAmountPaid = amountPaid === '' ? 0 : parseFloat(amountPaid);

    const subtotal = useMemo(() => 
        selectedProduct.reduce((sum, product) => 
            sum + (parseFloat(product.price) * (product.quantity || 1)), 
        0
    ), [selectedProduct]);

    const discountedAmount = useMemo(() => {
        if (discountType === 'percentage') {
            return subtotal - (subtotal * (numericDiscount / 100));
        } else {
            return subtotal - numericDiscount;
        }
    }, [subtotal, numericDiscount, discountType]);

    const change = useMemo(() => {
        return numericAmountPaid - discountedAmount;
    }, [numericAmountPaid, discountedAmount]);

    const filteredProducts = useMemo(() => 
        products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
            const productCategory = typeof product.category === 'object' ? product.category.name : product.category;
            const matchesCategory = selectedCategory === 'All' || productCategory === selectedCategory;
            return matchesSearch && matchesCategory;
        }),
        [products, searchTerm, selectedCategory]
    );

    const handleRemoveProduct = (productId) => {
        setSelectedProduct(prev => 
            prev.filter(product => product.id !== productId)
        );
    };

    const handleAmountPaid = (e) => {
        const value = e.target.value;
        if (value === '' || !isNaN(value)) {
            setAmountPaid(value);
        }
    };
      
    const handleDiscountChange = (e) => {
        const value = e.target.value;
        if ((value.match(/\./g) || []).length > 1) return;
        if (value === '' || !isNaN(value)) {
            setDiscount(value);
        }
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        
        if (!custName.trim() || amountPaid === '' || numericAmountPaid < discountedAmount || selectedProduct.length === 0) return;
        
        try {
            const transactionData = {
                customer_name: custName.trim(),
                products: selectedProduct.map(product => ({
                    product_id: product.id,
                    quantity: Number(product.quantity),
                    price: Number(product.price)
                })),
                subtotal: Number(subtotal.toFixed(2)),
                discount: numericDiscount,
                discount_type: discountType,
                amount_paid: numericAmountPaid
            };

            const response = await api.post('/sales', transactionData);

            setPlaceOrder(true);
            setMessage(response.data?.message);
            setResponseStatus(response.data?.status);
            fetchProducts();
            
        } catch (error) {
            setMessage(error.response?.data?.message || "Failed to create transaction");
            setResponseStatus(error.response?.data?.status || "error");
            setShowSnackbar(true);
        }
    };

    const resetSale = () => {
        setPlaceOrder(false);
        setCustName('Walk-in');
        setSelectedProduct([]);
        setDiscount('');
        setAmountPaid('');
    };

    const handlePrint = () => {
        window.print();
    };

    return(
        <div className="grid grid-cols-1 md:grid-cols-6 gap-10 w-full pb-3">
            {showSnackbar && (
                <Snackbar 
                    message={message}
                    type={responseStatus}
                    onClose={() => setShowSnackbar(false)}
                />
            )}

            <div className="md:col-span-3 flex flex-col items-center h-full">
                <div className="flex justify-between items-center w-full bg-white border border-gray-300 px-3 py-3 mb-10 rounded-lg">
                    <p className="font-bold text-[15px] text-primary">AVAILABLE PRODUCTS</p>
                    <div className="flex gap-2">
                        <div className="relative">
                            <Search size={20} className="text-gray-500 absolute left-1 top-1" />
                            <input 
                                type="text" 
                                placeholder="Search" 
                                className="top-0 text-[13px] border-1 border-gray-500 py-1 pl-7 pr-5 rounded-sm w-[170px]" 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="relative">
                            <Funnel size={20} className="text-gray-500 absolute left-1 top-1" />
                            <select 
                                className="text-[13px] border-1 border-gray-500 pl-7 h-full rounded-sm"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                {categories.map((category, index) => (
                                    <option key={index} value={typeof category === 'object' ? category.name : category}>
                                        {typeof category === 'object' ? category.name : category}
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                    </div>
                </div>
