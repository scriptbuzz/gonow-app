
import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Users,
  LogOut,
  Building2
} from 'lucide-react';
import { format, addMonths, subMonths, addWeeks, subWeeks, addDays, subDays, startOfDay } from 'date-fns';
import { User, Role, Todo, Status, ViewMode, TaskCategory, DeliveryDestination } from './types';
import CalendarView from './components/CalendarView';
import TaskModal from './components/TaskModal';
import UserManagement from './components/UserManagement';
import CategoryManagement from './components/CategoryManagement';
import UserModal from './components/UserModal';
import LoginPage from './components/LoginPage';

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
    name: 'Global Corp', 
    address: '100 Financial District Blvd', 
    city: 'Metropolis',
    region: 'Downtown',
    phone1: '+15550101000',
    phone2: '+15550101002',
    geoLocation: 'https://maps.google.com/?q=34.0522,-118.2437',
    color: 'blue' 
  },
  { 
    id: 'c2', 
    name: 'City Market', 
    address: '25 Market Square', 
    city: 'Old Town',
    region: 'Northside',
    phone1: '+15550201000',
    geoLocation: 'https://maps.google.com/?q=40.7128,-74.0060',
    color: 'orange' 
  },
  { 
    id: 'c3', 
    name: 'Tech Solutions', 
    address: '88 Innovation Park', 
    city: 'Silicon Valley',
    region: 'West',
    phone1: '+15550301000',
    phone2: '+15550301001',
    phone3: '+15550301002',
    geoLocation: 'https://maps.google.com/?q=37.7749,-122.4194',
    color: 'purple' 
  },
  { 
    id: 'c4', 
    name: 'Airport Authority', 
    address: 'Cargo Terminal 4', 
    city: 'Metropolis',
    region: 'Airport Zone',
    phone1: '+15550401000',
    geoLocation: 'https://maps.google.com/?q=51.5074,-0.1278',
    color: 'red' 
  },
  { 
    id: 'c5', 
    name: 'Community Hospital', 
    address: '500 Health Way', 
    city: 'Suburbia',
    region: 'East End',
    phone1: '+15550501000',
    geoLocation: 'https://maps.google.com/?q=48.8566,2.3522',
    color: 'green' 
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
        description: `Daily delivery manifest for ${format(date, 'EEEE, MMMM do')}.\n\nAssigned Route:\n${selectedCustomers.map((c, i) => `${i+1}. ${c.name} (${c.address})`).join('\n')}\n\nInstructions:\n- Verify ID for deliveries to ${selectedCustomers[0].name}\n- Collect signatures on all stops`,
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

type AppView = 'CALENDAR' | 'TEAM' | 'CATEGORIES';

const App = () => {
  // --- State ---
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [todos, setTodos] = useState<Todo[]>(INITIAL_TODOS);
  const [categories, setCategories] = useState<TaskCategory[]>(INITIAL_CATEGORIES);
  
  const [currentView, setCurrentView] = useState<AppView>('CALENDAR');
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.MONTH);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Todo | null>(null);
  
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // --- Helpers ---
  const isManager = currentUser?.role === Role.MANAGER;

  // Filter todos based on user role
  const visibleTodos = useMemo(() => {
    if (!currentUser) return [];
    // Manager and Viewer see everything
    if (currentUser.role === Role.MANAGER || currentUser.role === Role.VIEWER) return todos;
    // Employee sees only assigned
    return todos.filter(t => t.assigneeId === currentUser.id);
  }, [todos, currentUser]);

  // --- Authentication ---
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setCurrentView('CALENDAR');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('CALENDAR');
    // In a real app, we would clear tokens here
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
    // Confirmation is handled in TaskModal now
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
  };

  // --- User CRUD ---
  const handleSaveUser = (userData: Omit<User, 'id'> | User) => {
    if ('id' in userData) {
      setUsers(prev => prev.map(u => u.id === userData.id ? { ...u, ...userData } : u));
      // Update current user if we are editing ourselves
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
    if (window.confirm('Are you sure you want to remove this user? Assigned tasks will remain.')) {
      setUsers(prev => prev.filter(u => u.id !== userId));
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

  // --- Login Guard ---
  if (!currentUser) {
    return <LoginPage users={users} onLogin={handleLogin} />;
  }

  // --- Main App Render ---
  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">
      
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3 text-indigo-600 font-bold text-xl">
            <LayoutDashboard />
            <span>GoNow Planner</span>
          </div>
        </div>

        <div className="flex-1 p-4 space-y-8 overflow-y-auto">
          {/* User Profile Snippet */}
          <div className="flex items-center gap-3 px-2 py-3 bg-gray-50 rounded-xl border border-gray-100">
             <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm border border-indigo-200 shrink-0">
                {getInitials(currentUser.name)}
             </div>
             <div className="overflow-hidden">
               <div className="text-sm font-bold truncate">{currentUser.name}</div>
               <div className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{currentUser.role}</div>
             </div>
          </div>

          {/* Main Navigation */}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">Menu</p>
            <button 
              onClick={() => setCurrentView('CALENDAR')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CALENDAR' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <CalendarIcon size={18} />
              Calendar
            </button>
             <button 
              onClick={() => setCurrentView('TEAM')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'TEAM' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Users size={18} />
              Team Members
            </button>
            {isManager && (
              <button 
                onClick={() => setCurrentView('CATEGORIES')}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CATEGORIES' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <Building2 size={18} />
                Customers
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
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
             <h1 className="text-xl font-bold text-gray-800">
               {currentView === 'CALENDAR' ? (
                 viewMode === ViewMode.DAY 
                   ? format(currentDate, 'MMMM d, yyyy') 
                   : format(currentDate, 'MMMM yyyy')
               ) : currentView === 'TEAM' ? 'Team Management' : 'Customer Management'}
             </h1>
             
             {currentView === 'CALENDAR' && (
               <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                 <button onClick={handlePrev} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronLeft size={18}/></button>
                 <button onClick={() => setCurrentDate(new Date())} className="text-xs font-medium px-2 text-gray-600 hover:text-indigo-600">Today</button>
                 <button onClick={handleNext} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronRight size={18}/></button>
               </div>
             )}
          </div>

          <div className="flex items-center gap-4">
             {/* View Mode Toggles (Only for Calendar) */}
             {currentView === 'CALENDAR' && (
               <div className="flex bg-gray-100 p-1 rounded-lg">
                 {[ViewMode.MONTH, ViewMode.WEEK, ViewMode.DAY].map((mode) => (
                   <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all capitalize ${
                      viewMode === mode ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                   >
                     {mode.toLowerCase()}
                   </button>
                 ))}
               </div>
             )}

             {isManager && currentView === 'CALENDAR' && (
               <button 
                onClick={handleCreateTaskClick}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-200 hover:shadow-xl transform hover:-translate-y-0.5"
               >
                 <Plus size={18} />
                 <span>New Task</span>
               </button>
             )}
          </div>
        </header>

        {/* View Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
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
    </div>
  );
};

export default App;
