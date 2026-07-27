import { useState, useMemo, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { format, parseISO, isSameDay, isWithinInterval } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Calendar, Eye, X, CirclePlus } from 'lucide-react';
import api from '../api/axios';
import LoadingAnimation from './LoadingAnimation';
import Snackbar from './Snackbar';
import AlertPopUp from './AlertPopUp';
import { useAuth } from "../contexts/AuthContext";

const SalesTable = () => {
  // Data state
  const { user } = useAuth();

  const [data, setData] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [searchDate, setSearchDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [viewModal, setViewModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [totalRecords, setTotalRecords] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showDateRange, setShowDateRange] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [message, setMessage] = useState('');
  const [responseStatus, setResponseStatus] = useState('');
  const [dateRangeError, setDateRangeError] = useState('');
  const [totalSales, setTotalSales] = useState(0);

  const navigate = useNavigate();

  const handleViewModal = (row) => {
    setSelectedRow(row.original);
    setViewModal(true);
  }

  const capitalize = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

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

 useEffect(() => {
  const fetchSaleProducts = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
      };
      
      // Add date parameters if they exist
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await api.get('/sales', { params });
      const paginator = res.data?.data;

      setData(paginator?.data || []);
      setTotalSales(Number(res.data?.total_sales_amount ?? 0));
      setTotalRecords(paginator?.total ?? 0);
      setPageCount(paginator?.last_page ?? 1);
    } catch (err) {
      setMessage(err.response?.data?.message);
      setResponseStatus(err.response?.data?.status);
      setShowSnackbar(true);
    } finally {
      setLoading(false);
    }
  };

  fetchSaleProducts();
}, [pagination.pageIndex, pagination.pageSize, startDate, endDate]); // Add date dependencies
  
  

  // Define columns
  const columns = useMemo(
    () => [
      {
        id: 'rowNumber',
        header: '#',
        cell: ({ row }) => pagination.pageIndex * pagination.pageSize + row.index + 1,
        size: 50,
      }
      ,
      {
        accessorKey: 'created_at',
        header: 'Date & Time',
        cell: info => format(parseISO(info.getValue()), "MMM dd yyyy, hh:mm:ss a"),
        size: 290,
      },
      {
        accessorKey: 'customer.name',
        header: 'Customer',
        cell: info => info.getValue(),
        size: 290,
      },
      {
        accessorKey: 'subtotal',
        header: 'Subtotal (₱)',
        cell: info => `${Number(info.getValue()).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        size: 190,
      },
      {
        accessorKey: 'discount',
        header: 'Discount (₱)',
        cell: info => ` ${Number(info.getValue()).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        size: 190,
      },
      {
        accessorFn: row => Number(row.subtotal) - Number(row.discount),
        header: 'Total Amount (₱)',
        cell: info => 
          Number(info.getValue()).toLocaleString('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }),
        size: 190,
      },
      {
        id: 'actions',
        header: 'View',
        cell: ({ row }) => (
          <button 
            onClick={() => handleViewModal(row)}
            className="text-white bg-primary hover:bg-primary-100 cursor-pointer rounded-sm px-2 py-2">
            <Eye className='text-white' size={17} />
          </button>
        ),
        size: 20,
      },
    ],
    [pagination.pageIndex, pagination.pageSize]
  );

  // Initialize the table
  const table = useReactTable({
    data,
    columns,
    pageCount,
    rowCount: totalRecords,
    state: {
      sorting,
      pagination,
    },
    manualPagination: true,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="w-full">

      {showSnackbar && (
          <Snackbar 
            message={message && message}
            type={responseStatus}
            onClose={() => setShowSnackbar(false)}
          />
        )}

      {user.role == 'admin' && !showSnackbar && (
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
                  className='hidden md:flex items-center gap-2 h-[35px] bg-gray-500 text-white text-[13px] font-medium px-5 rounded-md cursor-pointer hover:bg-gray-600 ml-2'>
                    <X size={13} />
                    Clear Filter
                </button>
              )}
              <div className='flex justify-end ml-2'>
                <button 
                    onClick={() => navigate('/new-sales')}
                    className='flex items-center gap-2 h-[35px] bg-primary text-white text-[13px] font-medium px-3 py-5 md:px-5  rounded-md cursor-pointer hover:bg-primary-100'
                >
                  <CirclePlus className='h-[30px] md:h-[13px]' />
                  <p className='hidden md:block'>
                    New Sale Entry
                  </p>
                </button>
              </div>
            </div>
        </div>
      </div>

      {/* View Modal */}
      {viewModal && selectedRow && (
        <div
          className="fixed inset-0 flex items-center justify-center z-1000 scrollbar-thin overflow-y-auto pt-80 md:pt-40 pb-10"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
        >
          <div className="w-[90%] md:w-[800px] bg-white pb-5 rounded-sm shadow-lg">
            <p className="flex justify-between w-full text-[19px] border-b-1 border-dashed border-gray-400 font-medium text-primary mb-8 p-5">
              Sale Detail
              <span className="text-gray-800 hover:text-gray-600 font-normal">
                <button
                  onClick={() => setViewModal(false)}
                  className="cursor-pointer"
                >
                  <X size={20} />
                </button>
