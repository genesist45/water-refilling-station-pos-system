import { useState, useMemo, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { X, SquarePen, Search, CirclePlus, Settings, Notebook, Package, Trash, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import Snackbar from './Snackbar';
import LoadingAnimation from './LoadingAnimation';
import AlertPopUp from './AlertPopUp';
import StockSettings from './StockSettings';


const InventoryTable = () => {
  // Data state
  const [data, setData] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal,setShowUpdateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [toStock, setToStock] = useState(0);
  const [currentStock, setCurrentStock] = useState(0);
  const [newStock, setNewStock] = useState(currentStock);
  const [stockAction, setStockAction] = useState('');
  const [categories, setCategories] = useState([]);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [message, setMessage ] = useState('');
  const [refreshKey, setRefreshKey] = useState(0); // Refresh trigger
  const [loading, setLoading] = useState(true);
  const [selectionModal, setSelectionModal] = useState(false);
  const [selectRow, setSelectRow] = useState(null);
  const [showUpdateStockModal, setShowUpdateStockModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [responseStatus, setResponseStatus] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [lowStock, setLowStock] = useState({ low_stock_threshold: '' });
  const [lowStockThreshold, setLowStockThreshold] = useState(0);



  // New Product States
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    stock_quantity: '',
    category_id: '',
    unit: '',
  });


  const [newDetails, setNewDetails] = useState({
    name: '',
    price: '',
    category_id: '',
    unit: ''
  });

  const deleteProduct = async (e) => {
    e.preventDefault();
    try {
      const response = await api.patch(`/product/delete/${selectedRow.id}`);
      setMessage(response.data?.message);
      setResponseStatus(response.data?.status);
      setShowDeleteModal(false);
      setRefreshKey(prev => prev + 1);
      setShowSnackbar(true);
    } catch (error) {
      setMessage(error.response?.data?.message);
      setResponseStatus(error.response?.data?.status);
      setShowDeleteModal(false);
      setShowSnackbar(true);
    }
  };


  const AddProduct = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        category_id: Number(newProduct.category_id),
        stock_quantity: Number(newProduct.category_id) === 1 ? 0 : Number(newProduct.stock_quantity || 0),
        unit: newProduct.unit,
      };
      const response = await api.post('/product', payload);
      setMessage(response.data?.message);
      setResponseStatus(response.data?.status)
      setShowModal(false); 
      setRefreshKey(prev => prev + 1);
      setNewProduct({
        name: '',
        price: '',
        stock_quantity: '',
        category_id: '',
        unit: ''});
      setShowSnackbar(true);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed adding product');
      setResponseStatus(error.response?.data?.status || 'error');
      setNewProduct({
        name: '',
        price: '',
        stock_quantity: '',
        category_id: '', 
        unit: ''});
      setShowModal(false);
      setShowSnackbar(true);
    }
  };


  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setData(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to fetch products');
      setResponseStatus(error.response?.data?.status || 'error');
      setShowSnackbar(true);
    } finally {
      setLoading(false);
    }
  };


  // New product input onChange handler
const handleNewProductChange = (e) => {
  const { name, value } = e.target;
  
  let processedValue = value;
  
  // Process value based on field type
  if (name === 'category_id') {
    processedValue = value === '' ? null : Number(value);
  } else if (name === 'price' || name === 'stock_quantity') {
    processedValue = value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  }
  
  setNewProduct(prev => ({
    ...prev, 
    [name]: processedValue
  }));
};


  const handleNewDetailsChange = (e) => {
    const { name, value } = e.target;

    let processedValue = value;
    
    // Process value based on field type
    if (name === 'category_id') {
      processedValue = value === '' ? null : Number(value);
      // Find the selected category to get its name
      const selectedCategory = categories.find(cat => cat.id === processedValue);
      
      setNewDetails(prev => ({
        ...prev, 
        [name]: processedValue,
        category_name: selectedCategory ? selectedCategory.name : prev.category_name
      }));
    } else if (name === 'price') {
      processedValue = value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
      setNewDetails(prev => ({
        ...prev, [name]: processedValue
      }));
    } else {
      setNewDetails(prev => ({
        ...prev, [name]: value
      }));
    }
  };


  const handleSaveChanges = async (e) => {
    e.preventDefault();    
    try {
        if (!selectedRow || !selectedRow.id) {
            return;
        }

        const response = await api.put(`/product/${selectedRow.id}`, newDetails);
        setMessage(response.data?.message);
        setResponseStatus(response.data?.status);
        setShowUpdateModal(false);
        setShowSnackbar(true);
        setRefreshKey(prev => prev + 1);
    } catch (error) {
        setMessage(error.response?.data?.message);
        setResponseStatus(error.response?.data?.status);
        setShowUpdateModal(false);
        setShowSnackbar(true);
    }
  };


  useEffect(() => {
    const curr = Number(currentStock);
    const to = Number(toStock);

    if (isNaN(curr) || isNaN(to)) return;

    if (stockAction === 'stock-in') {
      setNewStock(curr + to);
    } else if (stockAction === 'stock-out') {
      setNewStock(curr - to);
    }
  }, [toStock, stockAction, currentStock]);

  const handleToStockChange = (e) => {
    const value = Number(e.target.value);
    if (!isNaN(value)) {
      setToStock(value);
    }
  };

  const handleUpdateClick = (row) => {
    setSelectedRow(row.original);
    setNewDetails({
      name: row.original.name,
      price: row.original.price,
      category_id: row.original.category_id,
      category_name: row.original.category.name,
      unit: row.original.unit
    });
    setShowUpdateModal(true);
    setSelectionModal(false); //
  };


  const handleUpdateStockClick = (row) => {
    setSelectRow(row.original);
    setShowUpdateStockModal(true);
    setSelectionModal(false);
    setCurrentStock(row.original.stock_quantity);
  };

  const handleDeleteClick = (row) => {
    setSelectedRow(row.original);
    setShowDeleteModal(true);
  }


  const capitalize = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }


  // Fetch categories in mount
  useEffect(() => {
    fetchCategories();
    fetchProducts();
    fetchLowStocks();
  }, [refreshKey]);

  
  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories');
      setCategories(response.data?.data);
    } catch (error) {
      setMessage(error.response?.data?.message);
      setResponseStatus(error.response?.data?.status);
      setShowSnackbar(true);
    }
  }


  const updateStock = async (e) => {
    e.preventDefault();

    try {
      const response = await api.put(`/product/${selectRow.id}/update-stock`, {
        stockAction,
        toStock
      }); 
      setMessage(response.data?.message);
      setResponseStatus(response.data?.status);
      setShowUpdateStockModal(false);
      setRefreshKey(prev => prev + 1);
      setShowSnackbar(true);
      setToStock(0);
      setStockAction('');
    } catch (error) {
      setMessage(error.response?.data?.message);
      console.log(error);
      setResponseStatus(error.response?.data?.status)
      setShowUpdateStockModal(false);
      setShowSnackbar(true);
    }
  };


  const fetchLowStocks = async () => {
      try {
          const res = await api.get('/alert/low_stock_products');
          setLowStockThreshold(res.data?.threshold ?? 0);
      } catch (err) {
          setMessage(err.response?.data?.message || 'Error fetching low stock threshold.');
          setResponseStatus('error');
          setShowSnackbar(true);
      }
  };


  const updateLowStockThreshold = async (e) => {
      e.preventDefault();

      try {
        const res = await api.put('/low_stock/update', lowStock);
        setResponseStatus('success');        
        setMessage('Low Stock Alert Updated.');  
        setRefreshKey(prev => prev + 1);
      } catch (err) {
        setResponseStatus('error');
        setMessage(err.response?.data?.message);
      } finally {
        setShowSnackbar(true);
        setShowSettings(false);
        setLowStock({ low_stock_threshold: '' });
      }
  }; 


  const handleSetLowStockChange = (e) => {
    const { name, value } = e.target;

    setLowStock((prev) => ({
            ...prev, 
            [name]: Number(value.replace(/[^0-9]/g, ''))
        })
    );
  };


  const showLowStockProducts = (stock) => {
    if (Number(stock) <= 0) {
      return <div className='flex items-center gap-3'>
                <p className='text-red-600'>{stock}</p> 
                <AlertCircle size={17} className='text-red-600' />
              </div>
    } if(Number(stock) <= Number(lowStockThreshold)) {
      return <div className='flex items-center gap-3'>
                <p className='text-yellow-600'>{stock}</p> 
                <AlertCircle size={17} className='text-yellow-600' />
              </div> 
    } else {
      return stock
    }
  };


  // Define columns
  const columns = useMemo(
    () => [
      {
        id: 'rowNumber',
        header: '#',
        cell: ({ row }) => row.index + 1,
        size: 50,
        accessorFn: (row, index) => index + 1,
      },
      {
        id: 'name',
        accessorKey: 'name',
        header: 'Name',
        cell: info => info.getValue(),
        size: 290,
      },
      {
        id: 'category.name',
        accessorKey: 'category.name',
        header: 'Category',
        cell: info => info.getValue(),
        size: 160,
      },
      {
        accessorKey: 'price',
        header: 'Price (₱)',
        cell: info => Number(info.getValue()).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        size: 260,
      },
      {
        accessorKey: 'stock_quantity',
        header: 'Stock',
        cell: ({ row, getValue }) =>
          row.original.track_stock ? showLowStockProducts(getValue()) : '∞',
        size: 260,
      },
      {
        id: 'user',
        accessorFn: row => `${row.user?.fname || ''} ${row.user?.lname || ''} - ${capitalize(row.user?.role || '')}`,
        header: 'Created by',
        cell: info => info.getValue(),
        size: 260,
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => (
          <div className='flex space-x-1'>
            <button 
              onClick={() => {setSelectionModal(true); setSelectRow(row)}}
              className="text-white bg-primary hover:bg-primary-100 cursor-pointer rounded-sm px-2 py-2"
            >
              <SquarePen size={15} />
            </button>
            <button 
              onClick={() => handleDeleteClick(row)}
              className="text-white bg-red-400 hover:bg-red-300 cursor-pointer rounded-sm px-2 py-2"
            >
              <Trash size={15} />
            </button>
          </div>
        ),
        size: 20,
      },
    ],
    [lowStockThreshold]
  );

  const columnFilters = useMemo(() => {
    const filters = [];
  
    if (nameFilter) {
      filters.push({ id: 'name', value: nameFilter });
    }
  
    if (categoryFilter) {
      filters.push({ id: 'category.name', value: categoryFilter });
    }
  
    return filters;
  }, [nameFilter, categoryFilter]);
  
  // Initialize the table
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      pagination,
      columnFilters,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="w-full overflow-x-hidden">

      {showSnackbar && (
        <Snackbar 
          message={message && message}
          type={responseStatus}
          onClose={() => setShowSnackbar(false)}
        />
      )}

      {!showSnackbar && (
        <AlertPopUp 
          refresh={refreshKey} 
        />
      )}

      <div className='flex justify-between'>
        <div></div>
          <div className='w-full md:w-fit pb-3'>
            <div className='flex justify-between md:gap-1'>
                <div className='flex items-center h-[35px]'>
                    <div className='relative'>
                      <Search size={20} className='absolute top-2 left-2 text-gray-500' />
                      <input 
                          type='text' 
                          placeholder='Search' 
                          value={nameFilter}
                          onChange={(e) => setNameFilter(e.target.value)}
                          className='text-[13px] h-[35px] min-w-[100px] max-w-[180px] border border-gray-400 pl-9 pr-2 py-1 rounded-sm' 
                      />
                    </div>
                </div>
                <select 
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className='h-[35px] border border-gray-400 rounded-sm px-2'>
                    <option value="">All</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                </select>
                <button 
                    onClick={() => setShowModal(true)}
                    className='flex items-center gap-2 h-[35px] bg-primary text-white text-[13px] font-medium px-2 md:px-5 rounded cursor-pointer hover:bg-primary-100'>
                    <CirclePlus className='h-[20px] w-[20px] md:h-[13px] md:w-[13px]' />
                    <p className='hidden md:block'>
                      Add Product
                    </p>
                </button>
                <button
                  type="button" 
                  onClick={() => setShowSettings(true)}
                  className='bg-primary py-1 px-2 rounded cursor-pointer hover:bg-primary-100'>
                  <Settings size={20} className='text-white' />
                </button>
            </div>
        </div>
      </div>

      {showSettings && (
