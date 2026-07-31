import { useState, useMemo, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { X, Pencil, CirclePlus, Search, Trash } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import api from '../api/axios';
import LoadingAnimation from './LoadingAnimation';
import Snackbar from './Snackbar';
import AlertPopUp from './AlertPopUp';


const UsersTable = () => {
  // Data state
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [selectedRow, setSelectedRow] = useState(null);
  const [addUserModal, setAddUserModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [message, setMessage ] = useState('');
  const [responseStatus, setResponseStatus ] = useState('');
  const [refreshKey, setRefreshKey] = useState(0); 
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [globalFilter, setGlobalFilter] = useState('');

  const [newUser, setNewUser] = useState({
    fname: '',
    lname: '', 
    username: '',
    password: '',
    password_confirmation: '',
    role: ''
  });

  const [newDetails, setNewDetails] = useState({
    fname: '',
    lname: '', 
    username: '',
    password: '',
    password_confirmation: '',
    role: ''
  });

  const handleUpdateClick = (row) => {
    setSelectedRow(row.original);
    setNewDetails({
      fname: row.original.fname,
      lname: row.original.lname,
      username: row.original.username,
      role: row.original.role,
      password: '',
      password_confirmation: ''
    });
    setShowUpdateModal(true);
  };

   const handleSaveChanges = async (e) => {
      e.preventDefault();    
      try {
          if (!selectedRow || !selectedRow.id) {
              return;
          }
  
          const response = await api.put(`/user/update/${selectedRow.id}`, newDetails);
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

  const handleNewUserChange = (e) => {
    const { name, value } = e.target;
    
    setNewUser(prev => ({
      ...prev, 
      [name]: value
    }));
  };

  const handleNewDetailsChange = (e) => {
    const { name, value } = e.target;
    
    setNewDetails(prev => ({
      ...prev, 
      [name]: value
    }));
  };

  const addUser = async (e) => {
    e.preventDefault();

    try {
      const res = await api.post('/user/add', newUser);
      setMessage(res.data?.message);
      setResponseStatus(res.data?.status);
      setNewUser({
        fname: '',
        lname: '', 
        username: '',
        password: '',
        password_confirmation: '',
        role: ''
      });
      setAddUserModal(false);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      setResponseStatus('error');
      setMessage(err.response?.data?.message);
    } finally {
      setShowSnackbar(true);
    }
  }

  const capitalize = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

  const handleDeleteClick = (row) => {
    setSelectedRow(row.original);
    setShowDeleteModal(true);
  };

  const handleDeleteUser = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/user/${selectedRow.id}/disable`);
      setRefreshKey(prev => prev + 1);
      setMessage('User deleted successfully');
      setResponseStatus('success');
      setShowSnackbar(true);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error deleting user');
      setResponseStatus('error');
    } finally {
      setShowDeleteModal(false);
      setShowSnackbar(true);
    }
  };

  useEffect(() => {
    // Fetch Users data from server
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users');
        setData(response.data);
        setLoading(false);
      } catch (error) {
        setLoading(false);
        setError(error);
      }
    }
    fetchUsers();
  }, [refreshKey]);

  // Define columns
  const columns = useMemo(
    () => [
      {
        id: 'rowNumber',
        header: '#',
        cell: ({ row }) => row.index + 1,
        size: 100,
        accessorFn: (row, index) => index + 1,
      },
      {
        accessorKey: 'fname',
        header: 'First Name',
        cell: info => info.getValue(),
        size: 200,
      },
      {
        accessorKey: 'lname',
        header: 'Last Name',
        cell: info => info.getValue(),
        size: 200,
      },
      {
        accessorKey: 'username',
        header: 'Username',
        cell: info => info.getValue(),
        size: 200,
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: info => capitalize(info.getValue()),
        size: 150,
      },
      {
        accessorKey: 'created_at',
        header: 'Created At',
        cell: info => format(parseISO(info.getValue()), "MMM dd, yyyy, hh:mm a"),
        size: 250,
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => (
             <div className='flex space-x-1'>
                 <button 
                     onClick={() => handleUpdateClick(row)}
                     className="text-white bg-primary hover:bg-primary-100 cursor-pointer rounded-sm px-2 py-2"
                 >
                     <Pencil size={15} />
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
    []
  );

  // Initialize the table
  const table = useReactTable({
    data: data,
    columns,
    state: {
      sorting,
      pagination,
      globalFilter,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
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

      {!showSnackbar && (
        <AlertPopUp 
          refresh={refreshKey} 
        />
      )}

      <div className='flex justify-between w-full'>
        <div className='flex justify-end w-full py-3'>
            <div className='flex gap-3'>
              <div className='flex items-center h-[35px]'>
                  <Search className='mr-[-30px] text-gray-600' />
                  <input 
                      type='text' 
                      placeholder='Search' 
                      value={globalFilter}
                      onChange={(e) => setGlobalFilter(e.target.value)}
                      className='text-[13px] h-[35px] border border-gray-400 pl-9 pr-2 py-1 rounded-sm' 
                  />
              </div>
              <button 
                  onClick={() => setAddUserModal(true)}
                  className='flex items-center gap-2 h-[35px] bg-primary text-white text-[13px] font-medium px-2 md:px-5 rounded cursor-pointer hover:bg-primary-100'>
                  <CirclePlus className='h-[25px] md:h-[13px]' />
                  <p className='hidden md:block'>
                    Add User
                  </p>
              </button>
          </div>
        </div>
      </div>

      {/* Edit User Modal */}
      {showUpdateModal && selectedRow && (
      <div 
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }} 
        className={`fixed inset-0 flex items-center justify-center z-1000 transition-opacity pt-80 pb-5 md:pt-0 md:pb-0 duration-300 scrollbar-thin overflow-y-auto
            ${showUpdateModal ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        <form onSubmit={handleSaveChanges} className={`w-[90%] md:w-[500px] bg-white pb-5 rounded-sm shadow-lg transform transition-transform duration-300
            ${showUpdateModal ? 'scale-100' : 'scale-95'}`
        }>
            <p className="flex justify-between w-full text-[19px] border-b-1 border-dashed border-gray-400 font-medium text-primary mb-8 p-5">
                Edit User
                <span className="text-gray-800 hover:text-gray-600 font-normal">
                    <button
                      type='button'
                      onClick={() =>setShowUpdateModal(false)}
                      className="cursor-pointer"
                    >
                      <X size={20} />
                    </button>
                </span>
            </p>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-2 w-full p-5'>
              <div>
                <label htmlFor='fname' className='text-[14px] font-medium text-blue-800'>First Name <span className='text-red-500'>*</span></label>
                <input 
                    id='fname'
                    type='text' 
                    required
                    name='fname'
                    value={newDetails.fname || ''}
                    onChange={handleNewDetailsChange}
                    className='w-full text-[15px] border border-gray-400 px-3 py-2 rounded-sm outline-gray-500 mb-5 mt-2'                      
                />
              </div>      
              <div>          
                <label htmlFor='lname' className='text-[14px] font-medium text-blue-800'>Last Name <span className='text-red-500'>*</span></label>
                <input 
                    id='lname'
                    type='text' 
                    name='lname'
                    value={newDetails.lname || ''}
                    onChange={handleNewDetailsChange}
                    className='w-full text-[15px] border border-gray-400 px-3 py-2 rounded-sm outline-gray-500 mb-5 mt-2'
                />
              </div>
              <div>
                <label htmlFor='username' className='text-[14px] font-medium text-blue-800'>Username <span className='text-red-500'>*</span></label>
