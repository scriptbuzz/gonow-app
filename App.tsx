
import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users,
  LogOut,
  Building2,
  Menu,
  X,
  BarChart
} from 'lucide-react';
import { format, addMonths, subMonths, addWeeks, subWeeks, addDays, subDays, startOfDay, isAfter, isBefore, endOfDay } from 'date-fns';
import { User, Role, Todo, Status, ViewMode, TaskCategory, DeliveryDestination } from './types';
import CalendarView from './components/CalendarView';
import TaskModal from './components/TaskModal';
import UserManagement from './components/UserManagement';
import CategoryManagement from './components/CategoryManagement';
import UserModal from './components/UserModal';
import ConfirmationModal from './components/ConfirmationModal';
import LoginPage from './components/LoginPage';
import Reporting from './components/Reporting';

// --- Helper for Initials ---
const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// --- Mock Data Initializer ---
const INITIAL_USERS: User[] = [
  {
    id: 'u1',
    name: 'Rabee Zureikat',
    email: 'rabee@company.com',
    phoneNumber: '+962790000001', // E.164 format
    password: 'password123',
    role: Role.MANAGER
  },
  {
    id: 'u5',
    name: 'Lama Khatib',
    email: 'lama@company.com',
    phoneNumber: '+962790000002',
    password: 'password123',
    role: Role.MANAGER
  },
  {
    id: 'u2',
    name: 'Mohammed Ali',
    email: 'mohammed@company.com',
    phoneNumber: '+15551234567',
    password: 'password123',
    role: Role.EMPLOYEE
  },
  {
    id: 'u3',
    name: 'Sara Ahmed',
    email: 'sara@company.com',
    phoneNumber: '+15557654321',
    password: 'password123',
    role: Role.EMPLOYEE
  },
  {
    id: 'u4',
    name: 'Omar Khalid',
    email: 'omar@company.com',
    phoneNumber: '+15559876543',
    password: 'password123',
    role: Role.VIEWER
  },
];

const INITIAL_CATEGORIES: TaskCategory[] = [
  {
    id: 'c1',
    name: 'Miles',
    address: 'Mecca Street',
    city: 'Amman',
    region: 'West Amman',
    contactName: 'Fadi Jaber',
    phone1: '+96265510001',
    phone2: '+962795551001',
    geoLocation: 'https://maps.google.com/?q=31.9632,35.9304',
    color: 'blue'
  },
  {
    id: 'c2',
    name: 'Rex Bakery',
    address: 'Rainbow Street',
    city: 'Amman',
    region: 'Jabal Amman',
    contactName: 'Mahmoud Abbas',
    phone1: '+96264620002',
    geoLocation: 'https://maps.google.com/?q=31.9500,35.9333',
    color: 'orange'
  },
  {
    id: 'c3',
    name: 'Safeway',
    address: '7th Circle',
    city: 'Amman',
    region: 'Seventh Circle',
    contactName: 'Rania Obeidat',
    phone1: '+96265850003',
    phone2: '+962775552003',
    geoLocation: 'https://maps.google.com/?q=31.9550,35.8950',
    color: 'red'
  },
  {
    id: 'c4',
    name: 'Qabalan Bakery',
    address: 'Madina Munawara St',
    city: 'Amman',
    region: 'Tla Al Ali',
    contactName: 'Khaled Qabalan',
    phone1: '+96265660004',
    geoLocation: 'https://maps.google.com/?q=31.9800,35.8900',
    color: 'amber'
  },
  {
    id: 'c5',
    name: 'Mukhtar Supermarket',
    address: 'Sport City Circle',
    city: 'Amman',
    region: 'Sport City',
    contactName: 'Samir Khalil',
    phone1: '+96265150005',
    geoLocation: 'https://maps.google.com/?q=31.9900,35.9100',
    color: 'green'
  },
  {
    id: 'c6',
    name: 'Yassir Supermarket',
    address: 'Gardens Street',
    city: 'Amman',
    region: 'Gardens',
    contactName: 'Yassir Al-Hajj',
    phone1: '+96265690006',
    phone2: '+962785553006',
    geoLocation: 'https://maps.google.com/?q=31.9750,35.8980',
    color: 'emerald'
  },
  {
    id: 'c7',
    name: 'Centro',
    address: 'Abdoun Circle',
    city: 'Amman',
    region: 'Abdoun',
    contactName: 'Layla Naber',
    phone1: '+96265920007',
    geoLocation: 'https://maps.google.com/?q=31.9480,35.8880',
    color: 'purple'
  },
  {
    id: 'c8',
    name: 'Cozmo',
    address: '7th Circle',
    city: 'Amman',
    region: 'Sweifieh',
    contactName: 'George Khoury',
    phone1: '+96265800008',
    phone2: '+962796664008',
    geoLocation: 'https://maps.google.com/?q=31.9560,35.8600',
    color: 'indigo'
  },
];

// Generate mock delivery tasks
const generateInitialTodos = (): Todo[] => {
  const todos: Todo[] = [];
  const employees = INITIAL_USERS.filter(u => u.role === Role.EMPLOYEE);
  const startDate = startOfDay(new Date());

  employees.forEach(emp => {
    // Generate for next 7 days
    for (let day = 0; day < 7; day++) {
      const date = addDays(startDate, day);
      const routeId = Math.floor(Math.random() * 10000) + 1000;

      // Select 3 to 5 unique customers for this route
      const shuffledCustomers = [...INITIAL_CATEGORIES].sort(() => 0.5 - Math.random());
      const selectedCustomers = shuffledCustomers.slice(0, Math.floor(Math.random() * 3) + 3);

      // Create destinations
      const destinations: DeliveryDestination[] = selectedCustomers.map(customer => ({
        id: Math.random().toString(36).substr(2, 9),
        customerId: customer.id,
        // If it's today (day 0), randomize completion status for realism
        isCompleted: day === 0 ? Math.random() > 0.6 : false
      }));

      // Determine status based on destinations completion
      let status = Status.PENDING;
      if (day === 0) {
        const completedCount = destinations.filter(d => d.isCompleted).length;
        if (completedCount === destinations.length) status = Status.COMPLETED;
        // else remain PENDING
      } else if (day < 0) {
        status = Status.COMPLETED; // Past days assumed done
      }

      todos.push({
        id: `task-${emp.id}-${day}`,
        title: `Route #${routeId} - ${selectedCustomers.length} Stops`,
        description: `Daily delivery manifest for ${format(date, 'EEEE, MMMM do')}.\n\nAssigned Route:\n${selectedCustomers.map((c, i) => `${i + 1}. ${c.name} (${c.address})`).join('\n')}\n\nInstructions:\n- Verify ID for deliveries to ${selectedCustomers[0].name}\n- Collect signatures on all stops`,
        assigneeId: emp.id,
        dueDate: date,
        status: status,
        createdAt: new Date(),
        destinations: destinations
      });
    }
  });
  return todos;
};

const INITIAL_TODOS: Todo[] = generateInitialTodos();

type AppView = 'CALENDAR' | 'TEAM' | 'CATEGORIES' | 'REPORTS';

const App = () => {
  // --- State ---
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [todos, setTodos] = useState<Todo[]>(INITIAL_TODOS);
  const [categories, setCategories] = useState<TaskCategory[]>(INITIAL_CATEGORIES);

  const [currentView, setCurrentView] = useState<AppView>('CALENDAR');
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.MONTH);
  const [currentDate, setCurrentDate] = useState(new Date());

  // --- Filters ---
  const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Todo | null>(null);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- Helpers ---
  const isManager = currentUser?.role === Role.MANAGER;

  // Filter todos based on user role, status and optional date range
  const visibleTodos = useMemo(() => {
    if (!currentUser) return [];

    // Start from role-based visibility
    let list = todos;
    if (currentUser.role === Role.EMPLOYEE) {
      list = list.filter(t => t.assigneeId === currentUser.id);
    }

    // Apply status filter
    if (statusFilter !== 'ALL') {
      list = list.filter(t => t.status === statusFilter);
    }

    // Apply date range (inclusive)
    if (filterStartDate) {
      const s = startOfDay(filterStartDate);
      list = list.filter(t => !isBefore(t.dueDate, s));
    }
    if (filterEndDate) {
      const e = endOfDay(filterEndDate);
      list = list.filter(t => !isAfter(t.dueDate, e));
    }

    return list;
  }, [todos, currentUser, statusFilter, filterStartDate, filterEndDate]);

  // --- Authentication ---
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setCurrentView('CALENDAR');
    // Reset date to today
    setCurrentDate(new Date());

    // If Employee, default to DAY view for focus. Managers default to MONTH.
    if (user.role === Role.EMPLOYEE) {
      setViewMode(ViewMode.DAY);
    } else {
      setViewMode(ViewMode.MONTH);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('CALENDAR');
    setIsMobileMenuOpen(false);
  };

  // --- Calendar Nav Handlers ---
  const handlePrev = () => {
    if (viewMode === ViewMode.MONTH) setCurrentDate(subMonths(currentDate, 1));
    else if (viewMode === ViewMode.WEEK) setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const handleNext = () => {
    if (viewMode === ViewMode.MONTH) setCurrentDate(addMonths(currentDate, 1));
    else if (viewMode === ViewMode.WEEK) setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  // --- Task CRUD ---
  const handleSaveTask = (taskData: Omit<Todo, 'id' | 'createdAt'> | Todo) => {
    if ('id' in taskData) {
      setTodos(prev => prev.map(t => t.id === taskData.id ? { ...t, ...taskData } : t));
    } else {
      const newTask: Todo = {
        ...taskData,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date()
      };
      setTodos(prev => [...prev, newTask]);
    }
    setSelectedTask(null);
  };

  const handleDeleteTask = (taskId: string) => {
    setTodos(prev => prev.filter(t => t.id !== taskId));
    setIsTaskModalOpen(false);
    setSelectedTask(null);
  };

  const handleTaskClick = (task: Todo) => {
    setSelectedTask(task);
    setIsTaskModalOpen(true);
  };

  const handleCreateTaskClick = () => {
    setSelectedTask(null);
    setIsTaskModalOpen(true);
    setIsMobileMenuOpen(false);
  };

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // --- User CRUD ---
  const handleSaveUser = (userData: Omit<User, 'id'> | User) => {
    if ('id' in userData) {
      setUsers(prev => prev.map(u => u.id === userData.id ? { ...u, ...userData } : u));
      if (currentUser && currentUser.id === userData.id) {
        setCurrentUser({ ...currentUser, ...userData } as User);
      }
    } else {
      const newUser: User = {
        ...userData,
        id: Math.random().toString(36).substr(2, 9),
      };
      setUsers(prev => [...prev, newUser]);
    }
    setSelectedUser(null);
  };

  const handleDeleteUser = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setUserToDelete(user);
      setIsDeleteModalOpen(true);
    }
  };

  const confirmDeleteUser = () => {
    if (userToDelete) {
      setUsers(prev => prev.filter(u => u.id !== userToDelete.id));
      setUserToDelete(null);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);
  };

  const handleAddUserClick = () => {
    setSelectedUser(null);
    setIsUserModalOpen(true);
  };

  // --- Category CRUD ---
  const handleAddCategory = (category: Omit<TaskCategory, 'id'>) => {
    const newCategory: TaskCategory = {
      ...category,
      id: Math.random().toString(36).substr(2, 9)
    };
    setCategories(prev => [...prev, newCategory]);
  };

  const handleUpdateCategory = (category: TaskCategory) => {
    setCategories(prev => prev.map(c => c.id === category.id ? category : c));
  };

  const handleDeleteCategory = (id: string) => {
    if (window.confirm('Delete this customer? Tasks associated with them will lose the customer label.')) {
      setCategories(prev => prev.filter(c => c.id !== id));
    }
  };

  // --- Sidebar Content (Reusable) ---
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <div className="flex items-center gap-3 text-indigo-600 font-bold text-xl">
          <LayoutDashboard />
          <span>GoNow Planner</span>
        </div>
        <button className="md:hidden text-gray-500" onClick={() => setIsMobileMenuOpen(false)}>
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 p-4 space-y-8 overflow-y-auto">
        {/* User Profile Snippet */}
        <div className="flex items-center gap-3 px-2 py-3 bg-gray-50 rounded-xl border border-gray-100">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm border border-indigo-200 shrink-0">
            {currentUser && getInitials(currentUser.name)}
          </div>
          <div className="overflow-hidden">
            <div className="text-sm font-bold truncate">{currentUser?.name}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{currentUser?.role}</div>
          </div>
        </div>

        {/* Main Navigation */}
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">Menu</p>
          <button
            onClick={() => { setCurrentView('CALENDAR'); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CALENDAR' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <CalendarIcon size={18} />
            Calendar
          </button>
          <button
            onClick={() => { setCurrentView('TEAM'); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'TEAM' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Users size={18} />
            Team Members
          </button>
          {isManager && (
            <button
              onClick={() => { setCurrentView('CATEGORIES'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CATEGORIES' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Building2 size={18} />
              Customers
            </button>
          )}
          {isManager && (
            <button
              onClick={() => { setCurrentView('REPORTS'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'REPORTS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <BarChart size={18} />
              Reporting
            </button>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-500 cursor-pointer hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut size={16} />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  // --- Login Guard ---
  if (!currentUser) {
    return <LoginPage users={users} onLogin={handleLogin} />;
  }

  // --- Main App Render ---
  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">

      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex-col hidden md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-4/5 max-w-xs bg-white shadow-2xl animate-slide-in-left">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative w-full">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 h-auto min-h-[64px] flex flex-col md:flex-row items-center justify-between px-4 md:px-8 py-2 md:py-0 shrink-0 gap-2 md:gap-0">
          <div className="flex items-center justify-between w-full md:w-auto gap-4">
            <div className="flex items-center gap-2">
              <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <Menu size={24} />
              </button>
              <h1 className="text-lg md:text-xl font-bold text-gray-800 truncate">
                {currentView === 'CALENDAR' ? (
                  viewMode === ViewMode.DAY
                    ? format(currentDate, 'MMM d')
                    : format(currentDate, 'MMMM yyyy')
                ) : currentView === 'TEAM' ? 'Team' : currentView === 'CATEGORIES' ? 'Customers' : 'Reports'}
              </h1>
            </div>

            {/* Mobile New Task Button (Icon Only) */}
            {isManager && currentView === 'CALENDAR' && (
              <button
                onClick={handleCreateTaskClick}
                className="md:hidden bg-indigo-600 text-white p-2 rounded-lg shadow-md"
              >
                <Plus size={20} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 md:gap-4 w-full md:w-auto justify-between md:justify-end">
            {currentView === 'CALENDAR' && (
              <>
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                  <button onClick={handlePrev} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronLeft size={16} /></button>
                  <button onClick={() => setCurrentDate(new Date())} className="text-xs font-medium px-2 text-gray-600 hover:text-indigo-600">Today</button>
                  <button onClick={handleNext} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronRight size={16} /></button>
                </div>

                <div className="flex bg-gray-100 p-1 rounded-lg overflow-x-auto">
                  {[ViewMode.MONTH, ViewMode.WEEK, ViewMode.DAY].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      className={`px-2 md:px-3 py-1.5 text-xs font-medium rounded-md transition-all capitalize ${viewMode === mode ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                      {mode.toLowerCase()}
                    </button>
                  ))}
                </div>
                {/* Filters - status + date range (desktop) */}
                <div className="hidden md:flex items-center gap-2 ml-3">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Status)}
                    className="text-sm px-2 py-1 rounded-lg border border-gray-200 bg-white"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value={Status.PENDING}>Pending</option>
                    <option value={Status.COMPLETED}>Completed</option>
                  </select>

                  <input
                    type="date"
                    value={filterStartDate ? format(filterStartDate, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setFilterStartDate(e.target.value ? new Date(e.target.value) : null)}
                    className="text-sm px-2 py-1 rounded-lg border border-gray-200 bg-white"
                    title="Start date"
                  />

                  <input
                    type="date"
                    value={filterEndDate ? format(filterEndDate, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setFilterEndDate(e.target.value ? new Date(e.target.value) : null)}
                    className="text-sm px-2 py-1 rounded-lg border border-gray-200 bg-white"
                    title="End date"
                  />

                  <button
                    onClick={() => { setStatusFilter('ALL'); setFilterStartDate(null); setFilterEndDate(null); }}
                    className="text-sm px-2 py-1 rounded-lg border border-gray-200 bg-gray-50"
                    title="Clear filters"
                  >
                    Clear
                  </button>
                </div>
              </>
            )}

            {isManager && currentView === 'CALENDAR' && (
              <button
                onClick={handleCreateTaskClick}
                className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-200 hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <Plus size={18} />
                <span>New Task</span>
              </button>
            )}
          </div>
        </header>

        {/* View Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-gray-50">
          {currentView === 'CALENDAR' && (
            <CalendarView
              currentDate={currentDate}
              todos={visibleTodos}
              categories={categories}
              viewMode={viewMode}
              onTaskClick={handleTaskClick}
            />
          )}
          {currentView === 'TEAM' && (
            <UserManagement
              users={users}
              currentUser={currentUser}
              todos={visibleTodos}
              categories={categories}
              onAddUser={handleAddUserClick}
              onEditUser={handleEditUser}
              onDeleteUser={handleDeleteUser}
              onTaskClick={handleTaskClick}
            />
          )}
          {currentView === 'CATEGORIES' && (
            <CategoryManagement
              categories={categories}
              currentUser={currentUser}
              onAdd={handleAddCategory}
              onUpdate={handleUpdateCategory}
              onDelete={handleDeleteCategory}
            />
          )}
          {currentView === 'REPORTS' && (
            <Reporting
              categories={categories}
              todos={todos}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        users={users}
        categories={categories}
        currentUser={currentUser}
        existingTask={selectedTask}
      />

      <UserModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        onSave={handleSaveUser}
        existingUser={selectedUser}
      />

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDeleteUser}
        title="Delete Team Member"
        message={`Are you sure you want to remove ${userToDelete?.name}? They will no longer be able to log in. Assigned tasks will remain but may need reassignment.`}
        confirmLabel="Delete User"
        isDanger={true}
      />
    </div>
  );
};

export default App;
