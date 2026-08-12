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

                {loading ? (
                    <div className="flex justify-center items-center h-full">
                        <LoadingAnimation />
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">                        
                        <div className="flex md:grid md:grid-cols-3 gap-8 md:w-full w-[800px] scrollbar-thin overflow-x-auto sticky top-45">
                            <Card2 
                                products={filteredProducts} 
                                add={handleAddProduct} 
                                selectedProducts={selectedProduct}
                            />
                        </div>
                    </div>
                )}
            </div>

            <form 
                onSubmit={handlePlaceOrder}
                className="md:col-span-3 w-full h-fit bg-white rounded-md p-4"
            >
                <p className="font-medium text-center bg-primary text-gray-200 rounded-sm py-2 mb-1">Current Order</p>
                <div className="w-full min-h-[20%] bg-gray-200 border-1 border-gray-100 rounded-sm p-3 overflow-auto">
                    <div className="flex flex-col justify-center items-center gap-3 w-full h-full">
                        {selectedProduct.length === 0 && 
                            <div className="flex justify-center items-center h-full w-full">
                                <p className="text-[17px] font-medium text-gray-500 my-5">Select a product to create new sale</p>
                            </div>
                        }

                        {selectedProduct.map((product, index) => (
                            <Card3
                                key={index} 
                                product={product} 
                                onQuantityChange={handleQuantityChange}
                                onRemove={handleRemoveProduct}
                                add={() => handleAddProduct(product)}
                                minus={() => handleMinusProduct(product)}
                            />
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-10 justify-between p-5 mt-10">
                    <div className="flex flex-col gap-2">
                        <label 
                            htmlFor="cust-name"
                            className={`text-[14px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}
                        >
                            Customer Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                            <button 
                                type="button"
                                onClick={() => setCustName('Walk-in')}
                                className="cursor-pointer"
                            >
                                <Store size={20} className={`absolute right-2 top-2 ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-white'}`} />
                            </button>
                            <input 
                                type="text" 
                                id="cust-name"
                                required
                                disabled={selectedProduct.length === 0}
                                onChange={(e) => setCustName(e.target.value)}
                                value={selectedProduct.length === 0 ? '' : custName}
                                className={`min-h-[40px] text-[15px] w-full border-1 border-gray-400 rounded-sm px-5 border-r-37 ${selectedProduct.length == 0 ? 'border-r-gray-500' : 'border-r-primary'}`}
                            />
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <label 
                            htmlFor="discount"
                            className={`text-[14px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}
                        >
                            Discount
                        </label>
                        <div className="flex gap-3">
                            <button 
                                type="button"
                                disabled={selectedProduct.length === 0}
                                className={`${discountType === 'percentage' ? 'bg-primary' : 'bg-gray-400'} text-white text-[13px] font-medium px-3 py-1 rounded-sm cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed`}
                                onClick={() => setDiscountType('percentage')}
                            >
                                Percent
                            </button>
                            <button
                                type="button" 
                                disabled={selectedProduct.length === 0}
                                className={`${discountType === 'fixed' ? 'bg-primary' : 'bg-gray-400'} text-white text-[13px] font-medium px-3 py-1 rounded-sm cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed`}
                                onClick={() => setDiscountType('fixed')}
                            >
                                Fixed
                            </button>
                        </div>
                        <input 
                            type="text"
                            min={0}
                            max={discountType === 'percentage' ? 100 : subtotal}
                            disabled={selectedProduct.length === 0}
                            value={discount}
                            onChange={handleDiscountChange}
                            className="border border-gray-400 text-[15px] min-h-[40px] rounded-sm px-5 py-1"
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-3 h-[60px] w-full mt-2 p-5 mb-25">
                    <div className="flex justify-between w-full">
                        <p className={`text-[18px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            Subtotal
                        </p>
                        <p className={`text-[18px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            ₱{subtotal.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                    </div>
                    <div className="flex justify-between w-full">
                        <p className={`text-[18px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            Discount Applied
                        </p>
                        <p className={`text-[18px] font-medium ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            ₱{(subtotal - discountedAmount).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                    </div>
                    <div className="flex justify-between w-full">
                        <p className={`text-[25px] font-bold ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            To Pay
                        </p>
                        <p className={`text-[25px] font-bold ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-primary'}`}>
                            ₱{discountedAmount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col gap-3 w-[95%] bg-primary p-5 rounded-sm mx-auto">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="amount_paid" className={`text-[20px] font-bold ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-white'}`}>Amount Paid</label>
                        <input 
                            id="amount-paid"
                            min={0}
                            step="0.01"
                            disabled={selectedProduct.length === 0}
                            onChange={handleAmountPaid}
                            value={amountPaid}  
                            autoComplete="off"
                            className={`min-h-[45px] text-[20px] font-medium bg-white w-full border-1 border-gray-700 rounded-sm px-5 ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-black'}`}
                        />
                    </div>
                    {numericAmountPaid > 0 && (
                        <div className="flex flex-col justify-between gap-2 mt-5">
                            <label htmlFor="change" className={`text-[20px] font-bold ${selectedProduct.length == 0 ? 'text-gray-500' : 'text-white'}`}>Change</label>
                            <input 
                                type="text" 
                                id="change"
                                disabled
                                value={change.toLocaleString('en-PH', { 
                                    style: 'currency', 
                                    currency: 'PHP',
                                    minimumFractionDigits: 2, 
                                    maximumFractionDigits: 2 
                                })}
                                className={`min-h-[45px] text-[20px] font-medium bg-gray-200 px-5 rounded-sm ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}
                            />
                        </div>        
                    )}
                </div>

                <div className="flex justify-end items-end h-[110px] bg-white w-full mt-6 px-15 pb-5">
                    <button 
                        type="submit"
                        disabled={!custName.trim() || amountPaid === '' || numericAmountPaid < discountedAmount || selectedProduct.length === 0}
                        className={`
                            bg-primary w-full h-[50px] text-white text-[20px] font-medium rounded-md shadow-md disabled:cursor-not-allowed shadow-black transition-colors duration-200
                            ${!custName.trim() || amountPaid === '' || numericAmountPaid < discountedAmount || selectedProduct.length === 0
                            ? 'opacity-50 cursor-default' 
                            : 'cursor-pointer hover:bg-primary-100'}`}
                    >
                        Proceed
                    </button>
                </div>
            </form>

            {/* Print styles - only applied when printing */}
            <style>{`
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    .receipt-container, .receipt-container * {
                        visibility: visible;
                    }
                    .receipt-container {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        margin: 0;
                        padding: 20px;
                        background: white !important;
                        color: black !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .receipt-content {
                        max-width: 600px;
                        margin: 0 auto;
                        font-family: 'Courier New', monospace;
                        line-height: 1.2;
                        color: black !important;
                    }
                    .receipt-header {
                        text-align: center;
                        margin-bottom: 20px;
                    }
                    .receipt-title {
                        font-size: 18px;
                        font-weight: bold;
                        text-transform: uppercase;
                        margin-bottom: 5px;
                    }
                    .receipt-business {
                        font-size: 22px;
                        font-weight: bold;
                        text-transform: uppercase;
                        margin-bottom: 15px;
                    }
                    .receipt-divider {
                        border-bottom: 2px dashed #666;
                        margin: 10px 0;
                    }
                    .receipt-date-time {
                        display: flex;
                        justify-content: space-between;
                        padding: 0 60px;
                        margin: 20px 0;
                    }
                    .receipt-items-header {
                        display: grid;
                        grid-template-columns: 1fr 2fr 1fr;
                        padding: 0 20px;
                        font-weight: bold;
                        margin-bottom: 10px;
                    }
                    .receipt-items {
                        padding: 0 20px;
                        margin: 20px 0;
