import { useState, useMemo, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { CirclePlus, X, Calendar } from 'lucide-react';
import { format, parseISO, isWithinInterval } from 'date-fns';
import api from '../api/axios';
import Snackbar from './Snackbar';
import LoadingAnimation from './LoadingAnimation';
import AlertPopUp from './AlertPopUp';

const ExpensesTable = () => {
  // Data state
  const [data, setData] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ 
    pageIndex: 0, 
    pageSize: 10 
  });
  const [showModal, setShowModal] = useState(false);
  const [newExpense, setNewExpense] = useState({
    description: '', 
    amount: ''
  });
  const [loading, setLoading] = useState(true);
  const [dateRangeError, setDateRangeError] = useState('');
  const [message, setMessage] = useState('');
  const [responseStatus, setResponseStatus] = useState('');
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [showDateRange, setShowDateRange] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [paginationData, setPaginationData] = useState({
    total: 0,
    last_page: 1,
  });

  const capitalize = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

  const handleChangeInput = (e) => {
    const { name, value } = e.target;
    setNewExpense(prev => ({
      ...prev,
      [name]: name === 'amount'
        ? value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
        : value
    }));
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        description: newExpense.description.trim(),
        amount: Number(newExpense.amount),
      };
      const response = await api.post('/expense', payload);
      setMessage(response.data?.message);
      setResponseStatus('success');
      setShowModal(false);
      setNewExpense({ description: '', amount: '' });
      fetchExpenses(); // Refresh data after adding
      setShowSnackbar(true);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to add expense');
      setResponseStatus('error');
      setShowSnackbar(true);
    }
  };

   const handleDateRangeSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const startDateValue = formData.get('start_date');
    const endDateValue = formData.get('end_date');
    
    // Validate date range
    if (startDateValue && endDateValue && new Date(endDateValue) < new Date(startDateValue)) {
      setDateRangeError('End date cannot be earlier than start date');
      return;
    }
    
    // Clear any previous errors
    setDateRangeError('');
    
    setStartDate(startDateValue);
    setEndDate(endDateValue);
    setShowDateRange(false);
    
    // Reset pagination to first page when applying date filter
    setPagination(prev => ({ ...prev, pageIndex: 0 }));
  }

  const clearDateFilter = () => {
    setStartDate('');
    setEndDate('');
    setPagination(prev => ({ ...prev, pageIndex: 0 }));
  }

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
      };
      
      // Add date parameters if they exist
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await api.get('/expenses', { params });
      const paginator = response.data?.data;

      setData(paginator?.data || []);
      setTotalExpenses(Number(response.data?.total_expenses ?? 0));
      setPaginationData({
        total: paginator?.total ?? 0,
        last_page: paginator?.last_page ?? 1,
      });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to fetch expenses');
      setResponseStatus('error');
      setShowSnackbar(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [pagination.pageIndex, pagination.pageSize, startDate, endDate]);

  // Define columns
  const columns = useMemo(
    () => [
      {
        id: 'rowNumber',
        header: '#',
        cell: ({ row }) => pagination.pageIndex * pagination.pageSize + row.index + 1,
        size: 50,
      },
      {
        accessorKey: 'created_at',
        header: 'Date Paid',
        cell: info => info.getValue() ? format(parseISO(info.getValue()), "MMM dd, yyyy") : '-',
        size: 160,
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: info => info.getValue() || '-',
        size: 190,
      },
      {
        accessorKey: 'amount',
        header: 'Amount (₱)',
        cell: info => Number(info.getValue()).toLocaleString('en-PH', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        }) || '0.00',
        size: 160,
      },
      {
        id: 'name',
        accessorFn: row => `${row.user?.fname || ''} ${row.user?.lname || ''} - ${capitalize(row.user?.role || '')}`,
        header: 'Recorded By',
        cell: info => info.getValue() || '-',
        size: 160,
      },
    ],
    [pagination.pageIndex, pagination.pageSize]
  );

  // Initialize the table
  const table = useReactTable({
    data,
    columns,
    pageCount: paginationData.last_page,
    state: {
      sorting,
      pagination,
    },
    manualPagination: true,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="w-full">
      {showSnackbar && (
        <Snackbar 
          message={message}
          type={responseStatus}
          onClose={() => setShowSnackbar(false)}
        />
      )}

      {!showSnackbar && (
        <AlertPopUp />
      )}

      {/* Search Controls */}
      <div className="flex flex-col w-full sm:flex-row">
        <div className='flex justify-between w-full py-3 rounded-2xl'>
          {/* Date Filter Display */}
          {(startDate || endDate) && (
            <div className="flex items-center w-full gap-2 px-5 py-2 rounded-md">
              <Calendar size={16} className="hidden md:block text-primary" />
              <span className="flex flex-col md:flex-row md:gap-2 text-sm text-primary text-[15px]">
                <span>
                  Filtered by:
                </span> 
                <span className='font-bold md:font-normal'>
                  {startDate && format(new Date(startDate), 'MMM dd, yyyy')} 
                  {startDate && endDate && ' - '} 
                  {endDate && format(new Date(endDate), 'MMM dd, yyyy')}
                </span>
              </span>
            </div>
          )}
          <div className='flex justify-end w-full'>
            <button 
              onClick={() => setShowDateRange(true)}
              className='flex items-center gap-2 h-[35px] bg-primary text-white text-[13px] font-medium  px-3 py-5 md:px-5 rounded-md cursor-pointer hover:bg-primary-100'>
                <Calendar className='h-[30px] md:h-[13px]' />
                <p className='hidden md:block'>
                  Change Date Range
                </p>
            </button>
            {(startDate || endDate) && (
              <button 
                onClick={clearDateFilter}
                className='flex items-center gap-2 h-[35px] bg-gray-500 text-white text-[13px] font-medium px-3 py-5 md:px-5 rounded-md cursor-pointer hover:bg-gray-600 ml-2'>
                  <X className='h-[25px] md:h-[13px]' />
                  <p className='hidden md:block'>
                    Clear Filter
                  </p>
              </button>
            )}
            <div className='flex justify-end ml-2'>
              <button 
                onClick={() => setShowModal(true)}
                className='flex items-center gap-2 h-[35px] bg-primary text-white text-[13px] font-medium px-3 py-5 md:px-5 rounded-md cursor-pointer hover:bg-primary-100'>
                <CirclePlus className='h-[30px] md:h-[13px]' />
                <p className='hidden md:block'>
                  Add Expense
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
