import htm from '/vendor/htm/htm.module.js';
const React = window.React;
const ReactDOM = window.ReactDOM;

const html = htm.bind(React.createElement);
const { useState, useEffect, useMemo, useRef } = React;

const API_BASE = '/api';

const globalFormatDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return 'N/A';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

function DatePicker({ value, onChange, placeholder = 'DD/MM/YYYY' }) {
  const parseVal = (val) => {
    if (!val) return null;
    let parts;
    if (val.includes('/')) {
      parts = val.split('/');
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      return new Date(y, m, d);
    } else if (val.includes('-')) {
      parts = val.split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return new Date(y, m, d);
    }
    return null;
  };

  const getFormatted = (val) => {
    const d = parseVal(val);
    if (!d || isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const [inputValue, setInputValue] = useState(getFormatted(value));
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setInputValue(getFormatted(value));
  }, [value]);

  const parsedDate = parseVal(value) || new Date();
  const [viewYear, setViewYear] = useState(parsedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsedDate.getMonth());
  
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day) => {
    const selectedDate = new Date(viewYear, viewMonth, day);
    const dd = String(selectedDate.getDate()).padStart(2, '0');
    const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const yyyy = selectedDate.getFullYear();
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const totalDays = getDaysInMonth(viewYear, viewMonth);
  const firstDayIndex = getFirstDayOfMonth(viewYear, viewMonth);

  const blanks = Array(firstDayIndex).fill(null);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  const grid = [...blanks, ...days];

  return html`
    <div ref=${containerRef} class="relative w-full">
      <div class="relative">
        <input 
          type="text" 
          value=${inputValue} 
          placeholder=${placeholder}
          onFocus=${() => setIsOpen(true)}
          onInput=${(e) => {
            const val = e.target.value;
            setInputValue(val);

            const match = val.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (match) {
              const d = parseInt(match[1], 10);
              const m = parseInt(match[2], 10);
              const y = parseInt(match[3], 10);
              if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1000 && y <= 9999) {
                const dd = String(d).padStart(2, '0');
                const mm = String(m).padStart(2, '0');
                onChange(`${y}-${mm}-${dd}`);
              }
            } else if (!val) {
              onChange('');
            }
          }}
          class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold pr-10 cursor-pointer animate-fade-in" 
        />
        <div class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      ${isOpen && html`
        <div class="absolute z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl p-4 w-72 select-none animate-fade-in">
          <div class="flex items-center justify-between mb-4">
            <button type="button" onClick=${handlePrevMonth} class="p-1 hover:bg-slate-100 rounded text-slate-600 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div class="font-bold text-slate-800 text-sm">
              ${monthNames[viewMonth]} ${viewYear}
            </div>
            <button type="button" onClick=${handleNextMonth} class="p-1 hover:bg-slate-100 rounded text-slate-600 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
            <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
          </div>

          <div class="grid grid-cols-7 gap-1">
            ${grid.map((day, idx) => {
              if (day === null) return html`<span key="blank-${idx}"></span>`;
              
              const isSelected = value && (() => {
                const sDate = parseVal(value);
                return sDate && sDate.getDate() === day && sDate.getMonth() === viewMonth && sDate.getFullYear() === viewYear;
              })();

              return html`
                <button 
                  key="day-${day}"
                  type="button"
                  onClick=${() => handleSelectDay(day)}
                  class="h-8 w-8 text-xs font-semibold rounded-lg flex items-center justify-center transition-colors ${isSelected 
                    ? 'bg-blue-600 text-white' 
                    : 'text-slate-700 hover:bg-slate-100'}"
                >
                  ${day}
                </button>
              `;
            })}
          </div>
        </div>
      `}
    </div>
  `;
}

// --- CENTRALIZED REUSABLE CSS CONSTANTS ---
const CSS_BTN_PRIMARY = 'bg-[#007bff] hover:bg-blue-700 text-white font-semibold text-sm px-4 py-2 rounded transition-all active:scale-95 shadow-sm';
const CSS_BTN_CANCEL = 'bg-[#dc3545] hover:bg-red-700 text-white font-semibold text-sm px-4 py-2.5 rounded flex items-center justify-center space-x-1.5 transition-all active:scale-95 shadow-sm font-outfit uppercase';
const CSS_BTN_EYE = 'bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm';
const CSS_SELECT_DISABLED = 'bg-[#f1f3f5] border border-slate-300 text-slate-800 rounded p-2.5 w-full cursor-not-allowed appearance-none font-medium text-sm focus:outline-none';
const CSS_INPUT_DISABLED = 'bg-[#eef2f6] border border-slate-300 text-slate-700 rounded p-2.5 w-full cursor-not-allowed font-medium text-sm focus:outline-none';

// --- STRICT STATUS ENUMS ---
const TASK_STATUS = {
  TODO: 'TO DO',
  IN_PROGRESS: 'IN PROGRESS',
  DONE: 'DONE'
};

const ALL_COUNTRIES = [
  'India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Saudi Arabia', 'Singapore', 'Canada', 'Australia', 'Germany', 'France',
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Austria', 'Azerbaijan',
  'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan', 'Bolivia',
  'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia', 'Cameroon',
  'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba',
  'Cyprus', 'Czechia', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea',
  'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'Gabon', 'Gambia', 'Georgia', 'Ghana',
  'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland',
  'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan',
  'Kenya', 'Kiribati', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya',
  'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands',
  'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique',
  'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea',
  'North Macedonia', 'Norway', 'Oman', 'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru',
  'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines',
  'Samoa', 'San Marino', 'Sao Tome and Principe', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Slovakia', 'Slovenia', 'Solomon Islands',
  'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland',
  'Syria', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia',
  'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela',
  'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe', 'Other', 'N/A'
];

const COUNTRY_STATES_MAP = {
  'India': [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
    'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 
    'Ladakh', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 
    'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Lakshadweep', 'Puducherry', 'Other'
  ],
  'United States': ['Texas', 'California', 'Other'],
  'Saudi Arabia': ['Riyadh', 'Other'],
  'United Kingdom': ['London', 'Other'],
  'United Arab Emirates': ['Other'],
  'Singapore': ['Other'],
  'Other': ['Other'],
  'N/A': ['N/A']
};

// Simple Alert Banner Helper
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  const bg = type === 'error' ? 'bg-red-500' : 'bg-green-500';
  return html`
    <div class="fixed bottom-5 right-5 z-50 text-white px-4 py-3 rounded-lg shadow-xl flex items-center space-x-2 animate-bounce ${bg}">
      <i data-lucide="${type === 'error' ? 'alert-triangle' : 'check-circle'}" class="w-5 h-5"></i>
      <span class="font-medium">${message}</span>
    </div>
  `;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('pp_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('pp_user')) || null);
  const [activeRole, setActiveRole] = useState(localStorage.getItem('pp_active_role') || '');
  
  // Navigation & UI States
  const [currentPath, setCurrentPath] = useState('dashboard');
  const [detailId, setDetailId] = useState(null);
  const [detailView, setDetailView] = useState(null); // 'customer', 'project', 'task', 'consultant'
  const [activeTab, setActiveTab] = useState('details'); // tabs: 'details', 'sprints', 'consultants', 'projects'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Modal States
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddSprintModal, setShowAddSprintModal] = useState(false);
  const [showLogTimeModal, setShowLogTimeModal] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState(null);
  
  // Feedback alerts
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // Persist Auth
  useEffect(() => {
    if (token) {
      localStorage.setItem('pp_token', token);
      localStorage.setItem('pp_user', JSON.stringify(user));
      if (!activeRole && user && user.roles.length > 0) {
        setActiveRole(user.roles[0]);
        localStorage.setItem('pp_active_role', user.roles[0]);
      }
    } else {
      localStorage.removeItem('pp_token');
      localStorage.removeItem('pp_user');
      localStorage.removeItem('pp_active_role');
      setUser(null);
      setActiveRole('');
    }
  }, [token, user]);

  // Fetch Notifications
  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Poll Notifications every 30 seconds
  useEffect(() => {
    if (token) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [token]);

  // Render icons after every DOM mount
  useEffect(() => {
    window.lucide && window.lucide.createIcons();
  });

  const handleLogin = async (email, password) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Login failed', 'error');
        return;
      }
      setToken(data.token);
      setUser(data.user);
      setActiveRole(data.user.roles[0]);
      localStorage.setItem('pp_active_role', data.user.roles[0]);
      setCurrentPath('dashboard');
      showToast(`Welcome back, ${data.user.consultant.firstName}!`);
    } catch (e) {
      showToast('Network error connecting to API', 'error');
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setActiveRole('');
    showToast('Logged out successfully.');
  };

  const handleRoleChange = (newRole) => {
    setActiveRole(newRole);
    localStorage.setItem('pp_active_role', newRole);
    showToast(`Switched active view to ${newRole}`);
  };

  // Mark notification read
  const markNotificationRead = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, readStatus: true } : n));
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!token) {
    return html`
      <div class="h-full flex items-center justify-center bg-slate-900 bg-cover bg-center overflow-hidden" style=${{ backgroundImage: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)' }}>
        <!-- Login Card -->
        <div class="w-full max-w-md p-8 glass-card border border-white/20 rounded-2xl shadow-2xl flex flex-col items-center">
          <div class="w-full text-center border-b border-slate-200 pb-4 mb-6">
            <h1 class="text-sm font-semibold tracking-wider text-slate-500 font-outfit uppercase">Risk Quotient</h1>
            <span class="text-xs text-brand-teal/80">A Cygeniq Company</span>
          </div>

          <!-- ProjectPulse Icon -->
          <div class="w-16 h-16 rounded-full bg-brand-crimson/10 flex items-center justify-center mb-2 shadow-inner">
            <span class="text-brand-crimson font-outfit font-bold text-3xl italic">PP</span>
          </div>

          <h2 class="text-2xl font-bold font-outfit text-slate-800 tracking-tight">ProjectPulse</h2>
          <p class="text-brand-crimson font-semibold tracking-wider uppercase text-sm mt-3 mb-6">LOG IN</p>

          <!-- Form -->
          <form class="w-full space-y-4" onSubmit=${(e) => {
            e.preventDefault();
            const email = e.target.email.value;
            const password = e.target.password.value;
            handleLogin(email, password);
          }}>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <i data-lucide="mail" class="w-5 h-5"></i>
              </span>
              <input type="email" id="email" required placeholder="Enter Email ID" class="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-crimson/30 focus:border-brand-crimson font-medium text-sm transition-all" />
            </div>

            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <i data-lucide="lock" class="w-5 h-5"></i>
              </span>
              <input type="password" id="password" required placeholder="Enter Password" class="w-full pl-10 pr-10 py-3 bg-slate-100 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-crimson/30 focus:border-brand-crimson font-medium text-sm transition-all" />
              <button type="button" class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600">
                <i data-lucide="eye-off" class="w-5 h-5"></i>
              </button>
            </div>

            <button type="submit" class="w-full py-3 bg-brand-crimson hover:bg-brand-crimson-dark text-white font-semibold rounded-lg shadow-lg hover:shadow-xl active:scale-[0.98] transition-all duration-200 font-outfit text-sm uppercase">Login</button>
          </form>

          <a href="#" class="mt-4 text-brand-crimson hover:text-brand-crimson-dark text-xs font-semibold hover:underline">Forgot Password?</a>

          <div class="mt-8 text-center text-[10px] text-slate-400 font-medium">
            Version: V0.0.22 (Beta); Build On: 02-April-2026@10:00 PM IST
          </div>
        </div>
        ${toast && html`<${Toast} message=${toast.message} type=${toast.type} onClose=${() => setToast(null)} />`}
      </div>
    `;
  }

  // --- NAVIGATION MAP ---
  const navItems = [
    { name: 'Dashboard', path: 'dashboard', icon: 'layout-dashboard' },
    { name: 'Customers', path: 'customers', icon: 'users', roles: ['Manager', 'PMO', 'Consultant'] },
    { name: 'Consultants', path: 'consultants', icon: 'user-cog', roles: ['Manager', 'PMO'] },
    { name: 'Projects', path: 'projects', icon: 'folder-git2', roles: ['Manager', 'PMO', 'Consultant'] },
    { name: 'Sprints', path: 'sprints', icon: 'milestone', roles: ['Manager', 'PMO', 'Consultant'] },
    { name: 'Tasks', path: 'tasks', icon: 'list-todo', roles: ['Manager', 'PMO', 'Consultant'] },
    { name: 'My Profile', path: 'profile', icon: 'user' },
    { name: 'Reports', path: 'reports', icon: 'file-bar-chart', roles: ['Manager', 'PMO', 'Consultant'] },
  ];

  const visibleNavItems = navItems.filter(item => {
    if (!item.roles) return true;
    return item.roles.includes(activeRole);
  });

  const handleNavClick = (path) => {
    setCurrentPath(path);
    setDetailId(null);
    setDetailView(null);
    setActiveTab('details');
  };

  const handleViewDetail = (view, id) => {
    setDetailId(id);
    setDetailView(view);
    setActiveTab('details');
  };

  return html`
    <div class="h-full flex overflow-hidden bg-slate-50">
      
      <!-- Side Navigation panel -->
      <aside className="${sidebarCollapsed ? 'w-20' : 'w-64'} h-full flex flex-col justify-between glass-sidebar border-r border-slate-800 transition-all duration-300 select-none z-20">
        <div className="flex flex-col">
          
          <!-- Brand Logo Header -->
          <div className="h-16 flex items-center ${sidebarCollapsed ? 'justify-center' : 'px-6 justify-between'} border-b border-slate-800">
            <a href="#" onClick=${() => handleNavClick('dashboard')} className="flex items-center space-x-2">
              <span className="w-9 h-9 rounded-full bg-brand-crimson/15 flex items-center justify-center font-bold italic font-outfit text-brand-crimson text-xl shadow-inner">PP</span>
              ${!sidebarCollapsed && html`
                <span className="text-white font-bold font-outfit text-lg tracking-wide uppercase">ProjectPulse</span>
              `}
            </a>
            ${!sidebarCollapsed && html`
              <button onClick=${handleLogout} className="text-brand-crimson hover:scale-110 active:scale-95 transition-all">
                <i data-lucide="power" className="w-5 h-5"></i>
              </button>
            `}
          </div>

          <!-- User Info Summary panel -->
          ${!sidebarCollapsed && user && html`
            <div className="px-6 py-6 border-b border-slate-800/60 flex items-center space-x-3">
              <img src="${user.consultant.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb'}" className="w-12 h-12 rounded-full border border-slate-700 object-cover shadow" />
              <div className="flex flex-col">
                <span className="text-white font-semibold text-sm leading-tight">${user.consultant.firstName} ${user.consultant.lastName}</span>
                <span className="text-slate-400 text-xs mt-1 uppercase font-bold tracking-wider">${activeRole}</span>
              </div>
            </div>
          `}

          <!-- Nav Items -->
          <nav className="mt-4 px-2 space-y-1">
            ${visibleNavItems.map(item => {
              const isActive = currentPath === item.path && !detailId;
              return html`
                <button
                  key=${item.path}
                  onClick=${() => handleNavClick(item.path)}
                  className="w-full flex items-center py-3 px-4 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium ${isActive ? 'nav-item-active text-white' : ''} ${sidebarCollapsed ? 'justify-center' : ''}"
                >
                  <i data-lucide="${item.icon}" className="w-5 h-5 ${sidebarCollapsed ? '' : 'mr-3'}"></i>
                  ${!sidebarCollapsed && html`<span>${item.name}</span>`}
                </button>
              `;
            })}
          </nav>
        </div>

        <!-- System Version info footer -->
        ${!sidebarCollapsed && html`
          <div className="p-6 border-t border-slate-800 text-center text-[10px] text-slate-500 font-medium tracking-wide">
            ProjectPulse V0.0.22 (Beta)
          </div>
        `}
      </aside>

      <!-- Main Shell Area -->
      <div class="flex-1 h-full flex flex-col overflow-hidden">
        
        <!-- Header bar -->
        <header class="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10 shadow-sm select-none">
          <div class="flex items-center space-x-4">
            <button onClick=${() => setSidebarCollapsed(!sidebarCollapsed)} class="p-1 rounded text-slate-500 hover:bg-slate-100 transition-all active:scale-95">
              <i data-lucide="menu" class="w-6 h-6"></i>
            </button>
            ${!detailId && html`
              <h2 class="text-2xl font-bold font-outfit text-slate-800 leading-tight capitalize">
                ${currentPath}
              </h2>
            `}
          </div>

          <!-- Right Nav bar (Notifications, Switcher, Logout) -->
          <div class="flex items-center space-x-4">
            
            <!-- Notifications panel Trigger -->
            <div class="relative">
              <button onClick=${() => setShowNotifications(!showNotifications)} class="relative p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-all active:scale-95">
                <i data-lucide="bell" class="w-5 h-5"></i>
                ${notifications.filter(n => !n.readStatus).length > 0 && html`
                  <span class="absolute top-0 right-0 w-2.5 h-2.5 bg-brand-crimson rounded-full animate-ping"></span>
                  <span class="absolute top-0 right-0 w-2.5 h-2.5 bg-brand-crimson rounded-full"></span>
                `}
              </button>

              <!-- Notifications Overlay dropdown -->
              ${showNotifications && html`
                <div class="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 animate-slide-in overflow-hidden">
                  <div class="px-4 py-3 bg-slate-50 border-b border-slate-200 font-semibold text-sm text-slate-800 flex justify-between items-center">
                    <span>Notifications</span>
                    <button onClick=${fetchNotifications} class="text-brand-teal hover:underline text-xs">Refresh</button>
                  </div>
                  <div class="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    ${notifications.length === 0 ? html`
                      <div class="p-4 text-center text-xs text-slate-400">No new alerts</div>
                    ` : notifications.map(notif => html`
                      <div key=${notif.id} class="p-3 hover:bg-slate-50 flex flex-col space-y-1 ${notif.readStatus ? 'opacity-60' : 'bg-brand-teal/5'}">
                        <p class="text-xs text-slate-700 font-medium leading-tight">${notif.message}</p>
                        <div class="flex justify-between items-center text-[10px] text-slate-400">
                          <span>${globalFormatDate(notif.createdAt)}</span>
                          ${!notif.readStatus && html`
                            <button onClick=${() => markNotificationRead(notif.id)} class="text-brand-crimson hover:underline">Mark read</button>
                          `}
                        </div>
                      </div>
                    `)}
                  </div>
                </div>
              `}
            </div>

            <!-- Role Selector switcher -->
            ${user && user.roles.length > 1 && html`
              <div class="relative select-none">
                <select
                  value=${activeRole}
                  onChange=${(e) => handleRoleChange(e.target.value)}
                  class="bg-white border border-slate-300 text-slate-700 font-bold font-sans text-sm px-4 py-2 pr-8 rounded shadow-sm hover:border-slate-400 focus:outline-none appearance-none cursor-pointer"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.75rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1em' }}
                >
                  ${user.roles.map(r => html`<option key=${r} value=${r}>${r.toUpperCase()}</option>`)}
                </select>
              </div>
            `}

            <!-- Logout -->
            <button onClick=${handleLogout} class="p-2 rounded-full hover:bg-red-50 text-brand-crimson active:scale-95 transition-all" title="Logout">
              <i data-lucide="log-out" class="w-5 h-5"></i>
            </button>
          </div>
        </header>

        <!-- Main Body Page Container -->
        <main class="flex-1 overflow-y-auto p-6 bg-slate-50">
          ${detailId ? html`
            <${DetailRouter}
              view=${detailView}
              id=${detailId}
              token=${token}
              activeRole=${activeRole}
              activeTab=${activeTab}
              setActiveTab=${setActiveTab}
              onBack=${() => { setDetailId(null); setDetailView(null); }}
              onViewDetail=${handleViewDetail}
              showToast=${showToast}
              setShowLogTimeModal=${(taskId) => { setActiveTaskId(taskId); setShowLogTimeModal(true); }}
            />
          ` : html`
            <${ViewRouter}
              path=${currentPath}
              token=${token}
              activeRole=${activeRole}
              user=${user}
              onViewDetail=${handleViewDetail}
              showToast=${showToast}
              openAddTaskModal=${() => setShowAddTaskModal(true)}
              openAddSprintModal=${() => setShowAddSprintModal(true)}
              onUpdateUser=${(updatedUser) => setUser(updatedUser)}
              onLogout=${handleLogout}
            />
          `}
        </main>
      </div>

      <!-- Modals (Add Task, Add Sprint, Log Time) -->
      ${showAddTaskModal && html`
        <${AddTaskModal}
          token=${token}
          onClose=${() => setShowAddTaskModal(false)}
          showToast=${showToast}
        />
      `}
      ${showAddSprintModal && html`
        <${AddSprintModal}
          token=${token}
          onClose=${() => setShowAddSprintModal(false)}
          showToast=${showToast}
        />
      `}
      ${showLogTimeModal && html`
        <${LogTimeModal}
          taskId=${activeTaskId}
          token=${token}
          onClose=${() => { setShowLogTimeModal(false); setActiveTaskId(null); }}
          showToast=${showToast}
        />
      `}

      ${toast && html`<${Toast} message=${toast.message} type=${toast.type} onClose=${() => setToast(null)} />`}
    </div>
  `;
}

// --- ROUTER VIEW COMPONENTS ---

function ViewRouter({ path, token, activeRole, user, onViewDetail, showToast, openAddTaskModal, openAddSprintModal, onUpdateUser, onLogout }) {
  if (path === 'dashboard') {
    return html`<${DashboardView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} onLogout=${onLogout} />`;
  }
  if (path === 'customers') {
    return html`<${CustomersListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (path === 'consultants') {
    return html`<${ConsultantsListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (path === 'projects') {
    return html`<${ProjectsListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (path === 'sprints') {
    return html`<${SprintsListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} openAddSprintModal=${openAddSprintModal} />`;
  }
  if (path === 'tasks') {
    return html`<${TasksListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} openAddTaskModal=${openAddTaskModal} showToast=${showToast} />`;
  }
  if (path === 'profile') {
    return html`<${ProfileView} token=${token} onUpdateUser=${onUpdateUser} showToast=${showToast} />`;
  }
  if (path === 'reports') {
    return html`<${ReportsView} token=${token} activeRole=${activeRole} user=${user} />`;
  }
  return html`<div>Module not loaded yet</div>`;
}

function DetailRouter({ view, id, token, activeRole, activeTab, setActiveTab, onBack, onViewDetail, showToast, setShowLogTimeModal }) {
  if (view === 'customer') {
    return html`<${CustomerDetailView} id=${id} token=${token} activeRole=${activeRole} activeTab=${activeTab} setActiveTab=${setActiveTab} onBack=${onBack} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (view === 'project') {
    return html`<${ProjectDetailView} id=${id} token=${token} activeRole=${activeRole} activeTab=${activeTab} setActiveTab=${setActiveTab} onBack=${onBack} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (view === 'task') {
    return html`<${TaskDetailView} id=${id} token=${token} activeRole=${activeRole} onBack=${onBack} showToast=${showToast} setShowLogTimeModal=${setShowLogTimeModal} onViewDetail=${onViewDetail} />`;
  }
  if (view === 'consultant') {
    return html`<${ConsultantDetailView} id=${id} token=${token} activeRole=${activeRole} activeTab=${activeTab} setActiveTab=${setActiveTab} onBack=${onBack} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  if (view === 'sprint') {
    return html`<${SprintDetailView} id=${id} token=${token} activeRole=${activeRole} activeTab=${activeTab} setActiveTab=${setActiveTab} onBack=${onBack} onViewDetail=${onViewDetail} showToast=${showToast} />`;
  }
  return html`<div>Detail view error</div>`;
}

// Helper: shorthand view detail dispatch
let onViewDetailInstance = null;
const onViewDetail = (view, id) => {
  if (onViewDetailInstance) onViewDetailInstance(view, id);
};

// --- MODULE: DASHBOARD VIEW ---
function DashboardView({ token, activeRole, onViewDetail: onViewDetailCb, onLogout }) {
  const [stats, setStats] = useState(null);
  const [expandedProjId, setExpandedProjId] = useState(null);
  onViewDetailInstance = onViewDetailCb;

  useEffect(() => {
    fetch(`${API_BASE}/dashboard?role=${activeRole}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (res.status === 401 || res.status === 403) {
          if (typeof onLogout === 'function') onLogout();
          throw new Error('Unauthorized');
        }
        if (!res.ok) throw new Error('Failed to fetch dashboard');
        return res.json();
      })
      .then(data => {
        if (data && data.projectVsTime) {
          setStats(data);
        } else {
          console.error('Invalid stats data:', data);
        }
      })
      .catch(e => console.error(e));
  }, [token, activeRole]);

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [stats, expandedProjId]);

  if (!stats) return html`<div class="flex items-center justify-center p-12 text-slate-500 font-medium">Loading statistics...</div>`;

  return html`
    <div class="space-y-6 select-none">
      
      <!-- Stats Summary widgets -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        <!-- Projects Widget -->
        <div class="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-brand-emerald tracking-wider uppercase mb-1">Projects</span>
            <span class="text-4xl font-bold font-outfit text-slate-800 leading-tight">${stats.projects}</span>
          </div>
          <div class="w-12 h-12 bg-brand-emerald/10 text-brand-emerald rounded-xl flex items-center justify-center shadow-inner">
            <i data-lucide="briefcase" class="w-6 h-6"></i>
          </div>
        </div>

        <!-- Sprints Widget -->
        <div class="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-brand-gold tracking-wider uppercase mb-1">Sprints</span>
            <span class="text-4xl font-bold font-outfit text-slate-800 leading-tight">${stats.sprints}</span>
          </div>
          <div class="w-12 h-12 bg-brand-gold/10 text-brand-gold rounded-xl flex items-center justify-center shadow-inner">
            <i data-lucide="list" class="w-6 h-6"></i>
          </div>
        </div>

        <!-- Tasks Widget -->
        <div class="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-brand-teal tracking-wider uppercase mb-1">Tasks</span>
            <span class="text-4xl font-bold font-outfit text-slate-800 leading-tight">${stats.tasks}</span>
          </div>
          <div class="w-12 h-12 bg-brand-teal/10 text-brand-teal rounded-xl flex items-center justify-center shadow-inner">
            <i data-lucide="check-square" class="w-6 h-6"></i>
          </div>
        </div>

        <!-- Time spent Widget -->
        <div class="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-brand-crimson tracking-wider uppercase mb-1">Time Spent (Hrs)</span>
            <span class="text-4xl font-bold font-outfit text-slate-800 leading-tight">${stats.timeSpent}</span>
          </div>
          <div class="w-12 h-12 bg-brand-crimson/10 text-brand-crimson rounded-xl flex items-center justify-center shadow-inner">
            <i data-lucide="clock" class="w-6 h-6"></i>
          </div>
        </div>
      </div>

      <!-- Detail analytics split grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <!-- Project Vs Time bar list (Screenshot 3) -->
        <div class="lg:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 font-bold font-outfit text-slate-800 text-sm tracking-wide uppercase">
            Project Vs Time
          </div>
          <div class="flex-1 flex flex-col overflow-hidden">
            <!-- Header -->
            <div class="grid grid-cols-12 px-6 py-3 bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wide">
              <span class="col-span-8">Project Name (Click to expand)</span>
              <span class="col-span-4 text-right">Time (In Hours)</span>
            </div>
            <!-- Rows -->
            <div class="divide-y divide-slate-100 overflow-y-auto">
              ${stats.projectVsTime.length === 0 ? html`
                <div class="px-6 py-8 text-center text-sm text-slate-400 font-medium">No active projects found</div>
              ` : stats.projectVsTime.map((p, index) => {
                const isExpanded = expandedProjId === p.projectId;
                return html`
                  <div key=${p.projectId} class="border-b border-slate-100 last:border-b-0">
                    <!-- Row Header / Clickable Summary -->
                    <div 
                      onClick=${() => setExpandedProjId(isExpanded ? null : p.projectId)}
                      class="grid grid-cols-12 px-6 py-4 text-sm font-medium ${index % 2 === 0 ? 'bg-slate-50/30' : 'bg-white'} hover:bg-slate-50/80 transition-all items-center cursor-pointer select-none"
                    >
                      <div class="col-span-8 flex items-center space-x-3">
                        <i data-lucide=${isExpanded ? 'chevron-down' : 'chevron-right'} class="w-4 h-4 text-slate-400 flex-shrink-0 transition-transform"></i>
                        <span class="text-slate-700 font-semibold hover:text-brand-crimson transition-colors">${p.projectName}</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${p.customerSignOff === 'Yes' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200'}">
                          Sign Off: ${p.customerSignOff || 'No'}
                        </span>
                      </div>
                      <div class="col-span-4 text-right flex items-center justify-end space-x-2">
                        <span class="text-slate-800 font-bold font-outfit text-base">${p.hours} <span class="text-[10px] text-slate-400 font-normal">hrs</span></span>
                      </div>
                    </div>
                    
                    <!-- Expanded Detail View -->
                    ${isExpanded && html`
                      <div class="px-10 py-5 bg-slate-50/50 border-t border-slate-100 space-y-4 animate-slide-in select-none">
                        
                        <!-- Timeline & Effort Row -->
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          
                          <!-- Timeline Info -->
                          <div class="p-3 bg-white border border-slate-200/60 rounded-xl shadow-xs">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Timeline</span>
                            <div class="flex items-center space-x-2 text-slate-700 font-semibold text-xs">
                              <i data-lucide="calendar" class="w-3.5 h-3.5 text-brand-teal"></i>
                              <span>
                                ${p.startDate ? globalFormatDate(p.startDate) : 'N/A'} 
                                <span class="text-slate-400 font-normal mx-1">to</span> 
                                ${p.endDate ? globalFormatDate(p.endDate) : 'N/A'}
                              </span>
                            </div>
                          </div>

                          <!-- Hours Consumed (User specific) -->
                          ${activeRole === 'Consultant' ? html`
                            <div class="p-3 bg-white border border-slate-200/60 rounded-xl shadow-xs">
                              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Hours Consumed by You</span>
                              <div class="flex items-center space-x-2 text-slate-700 font-semibold text-xs">
                                <i data-lucide="user-check" class="w-3.5 h-3.5 text-brand-emerald"></i>
                                <span>${p.myHours || 0} <span class="text-slate-400 font-normal">hrs</span></span>
                              </div>
                            </div>
                          ` : null}

                          <!-- Total Time Spent (Cumulative) -->
                          <div class="p-3 bg-white border border-slate-200/60 rounded-xl shadow-xs">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Time Spent</span>
                            <div class="flex items-center space-x-2 text-slate-700 font-semibold text-xs">
                              <i data-lucide="clock" class="w-3.5 h-3.5 text-brand-crimson"></i>
                              <span>${p.totalHours || 0} <span class="text-slate-400 font-normal">hrs</span></span>
                            </div>
                          </div>

                          <!-- Sign Off status -->
                          <div class="p-3 bg-white border border-slate-200/60 rounded-xl shadow-xs">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Customer Sign Off</span>
                            <div class="flex items-center space-x-2 text-slate-700 font-semibold text-xs">
                              <i data-lucide="file-check" class="w-3.5 h-3.5 text-blue-600"></i>
                              <span class="font-bold uppercase ${p.customerSignOff === 'Yes' ? 'text-blue-600' : 'text-slate-500'}">${p.customerSignOff || 'No'}</span>
                            </div>
                          </div>
                        </div>

                        <!-- Team Members / Consultants Involved -->
                        <div class="space-y-2">
                          <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Consultants Involved (${p.consultants ? p.consultants.length : 0})</span>
                          <div class="flex flex-wrap gap-2">
                            ${!p.consultants || p.consultants.length === 0 ? html`
                              <span class="text-xs text-slate-400 italic font-medium">No consultants allocated to this project</span>
                            ` : p.consultants.map(c => html`
                              <div key=${c.id} class="inline-flex items-center space-x-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-xs hover:border-slate-300 transition-colors">
                                <div class="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 flex-shrink-0">
                                  <span class="text-[9px] font-bold text-slate-500 uppercase">${c.firstName[0]}${c.lastName[0]}</span>
                                </div>
                                <div class="flex flex-col text-left">
                                  <span class="text-xs font-bold text-slate-700 leading-none">${c.firstName} ${c.lastName}</span>
                                  <span class="text-[9px] text-slate-400 font-medium mt-0.5">${c.designation || 'Consultant'}</span>
                                </div>
                              </div>
                            `)}
                          </div>
                        </div>

                        <!-- Quick Navigation Action -->
                        <div class="flex justify-end pt-2">
                          <button 
                            onClick=${(e) => {
                              e.stopPropagation();
                              onViewDetail('project', p.projectId);
                            }}
                            class="px-4 py-2 bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-xs rounded-lg shadow-sm hover:shadow active:scale-[0.98] transition-all flex items-center space-x-1.5 uppercase font-outfit"
                          >
                            <i data-lucide="arrow-right-circle" class="w-3.5 h-3.5"></i>
                            <span>Go to Project Workspace</span>
                          </button>
                        </div>

                      </div>
                    `}
                  </div>
                `;
              })}
            </div>
          </div>
        </div>

        <!-- Task Status distribution (Screenshot 3) -->
        <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 font-bold font-outfit text-slate-800 text-sm tracking-wide uppercase">
            Task Status
          </div>
          <div class="flex-1 flex flex-col overflow-hidden">
            <!-- Header -->
            <div class="grid grid-cols-2 px-6 py-3 bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wide">
              <span>Status</span>
              <span class="text-right">Count</span>
            </div>
            <!-- Rows -->
            <div class="divide-y divide-slate-100 overflow-y-auto flex-1 flex flex-col justify-between p-4">
              <div class="space-y-4">
                ${stats.taskStatus.map(s => html`
                  <div key=${s.status} class="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 hover:shadow-sm transition-all">
                    <span class="text-sm font-semibold uppercase text-slate-600 flex items-center space-x-2">
                      <span class="w-3 h-3 rounded-full ${s.status === 'TO DO' ? 'bg-slate-400' : s.status === 'IN PROGRESS' ? 'bg-brand-teal' : 'bg-brand-emerald'}"></span>
                      <span>${s.status}</span>
                    </span>
                    <span class="text-sm font-bold text-slate-800 font-outfit">${s.count}</span>
                  </div>
                `)}
              </div>
              
              <!-- Mini SVG visual distribution bar -->
              <div class="mt-6 flex h-4 rounded-full overflow-hidden bg-slate-100 shadow-inner">
                ${stats.taskStatus.map(s => {
                  const total = stats.taskStatus.reduce((acc, curr) => acc + curr.count, 0) || 1;
                  const pct = (s.count / total) * 100;
                  const bg = s.status === 'TO DO' ? 'bg-slate-400' : s.status === 'IN PROGRESS' ? 'bg-brand-teal' : 'bg-brand-emerald';
                  return html`
                    <div key=${s.status} class="${bg}" style=${{ width: `${pct}%` }} title="${s.status}: ${s.count}"></div>
                  `;
                })}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `;
}

// --- MODULE: ADD CUSTOMER FORM (PMO ONLY) ---
function AddCustomerForm({ token, onBack, onSuccess, showToast }) {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    contactPerson: '',
    country: '',
    state: '',
    address: '',
    city: '',
    email: '',
    mobile: '',
    status: 'Active',
    description: '',
    signOff: 'No'
  });

  const [allConsultants, setAllConsultants] = useState([]);
  const [selectedConsultants, setSelectedConsultants] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/consultants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAllConsultants(data))
      .catch(e => console.error(e));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      showToast('Customer Name is required', 'error');
      return;
    }
    if (!formData.country || !formData.state || !formData.category) {
      showToast('Customer Name, Category, Country, and State are required', 'error');
      return;
    }
    if (selectedConsultants.length === 0) {
      showToast('Every customer must be matched with at least one consultant', 'error');
      return;
    }

    try {
      const payload = {
        ...formData,
        consultantIds: selectedConsultants.map(c => c.id)
      };

      const res = await fetch(`${API_BASE}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to add customer', 'error');
        return;
      }
      showToast('Customer added successfully!');
      onSuccess();
    } catch (e) {
      console.error(e);
      showToast('Network error adding customer', 'error');
    }
  };

  const remainingConsultants = allConsultants.filter(c => !selectedConsultants.some(sel => sel.id === c.id));

  const handleRemoveConsultant = (idToRemove) => {
    setSelectedConsultants(prev => prev.filter(c => c.id !== idToRemove));
  };

  const handleAddConsultant = (idToAdd) => {
    const found = allConsultants.find(c => c.id === parseInt(idToAdd));
    if (found) {
      setSelectedConsultants(prev => [...prev, found]);
    }
  };

  return html`
    <div class="space-y-6 select-none">
      <h2 class="text-3xl font-bold text-slate-800 font-outfit">Add Customer</h2>
      
      <!-- Blue tab header (matches screenshot 3) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
          Customer Details
        </div>
      </div>

      <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
        <form onSubmit=${handleSubmit} class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            
            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Customer ID</label>
              <input 
                type="text" 
                disabled 
                readOnly 
                value="(Auto-generated by system)" 
                class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded text-sm cursor-not-allowed focus:outline-none" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Customer Name<span class="text-red-500">*</span></label>
              <input 
                type="text" 
                placeholder="Enter customer name" 
                value=${formData.name} 
                onChange=${(e) => setFormData({...formData, name: e.target.value})} 
                required 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Category<span class="text-red-500">*</span></label>
              <select 
                value=${formData.category} 
                onChange=${(e) => setFormData({...formData, category: e.target.value})} 
                required 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="">Select Category</option>
                <option value="IT">IT</option>
                <option value="Banking">Banking</option>
                <option value="Finance">Finance</option>
                <option value="Engineering">Engineering</option>
                <option value="Telecom">Telecom</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Education">Education</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Contact Person</label>
              <input 
                type="text" 
                placeholder="Enter contact person" 
                value=${formData.contactPerson} 
                onChange=${(e) => setFormData({...formData, contactPerson: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Country<span class="text-red-500">*</span></label>
              <select 
                value=${formData.country} 
                onChange=${(e) => setFormData({...formData, country: e.target.value, state: ''})} 
                required 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="">Select Country</option>
                ${ALL_COUNTRIES.map(c => html`
                  <option key=${c} value=${c}>${c}</option>
                `)}
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">State<span class="text-red-500">*</span></label>
              <select 
                value=${formData.state} 
                onChange=${(e) => setFormData({...formData, state: e.target.value})} 
                required 
                disabled=${!formData.country}
                class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!formData.country ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-slate-50 text-slate-800'}"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="">${formData.country ? 'Select State' : 'Select Country First'}</option>
                ${formData.country && (COUNTRY_STATES_MAP[formData.country] || ['Other', 'N/A']).map(st => html`
                  <option key=${st} value=${st}>${st}</option>
                `)}
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Address</label>
              <input 
                type="text" 
                placeholder="Enter address" 
                value=${formData.address} 
                onChange=${(e) => setFormData({...formData, address: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">City</label>
              <input 
                type="text" 
                placeholder="Enter City" 
                value=${formData.city} 
                onChange=${(e) => setFormData({...formData, city: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Email</label>
              <input 
                type="email" 
                placeholder="Enter Email" 
                value=${formData.email} 
                onChange=${(e) => setFormData({...formData, email: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Mobile</label>
              <input 
                type="text" 
                placeholder="(XXX) XXX-XXXX" 
                value=${formData.mobile} 
                onChange=${(e) => setFormData({...formData, mobile: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
              <select 
                value=${formData.status} 
                onChange=${(e) => setFormData({...formData, status: e.target.value})} 
                required 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-bold"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="Active">ACTIVE</option>
                <option value="Inactive">INACTIVE</option>
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Sign Off (Yes/No)</label>
              <select 
                value=${formData.signOff} 
                onChange=${(e) => setFormData({...formData, signOff: e.target.value})} 
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-bold"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>

            <div class="flex flex-col md:col-span-2">
              <label class="text-sm font-semibold text-slate-800 mb-1">Description</label>
              <textarea 
                placeholder="Enter Description" 
                value=${formData.description} 
                onChange=${(e) => setFormData({...formData, description: e.target.value})} 
                class="w-full px-4 py-3 bg-slate-50 border border-slate-200 text-slate-800 rounded text-sm h-24 focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 resize-none"
              ></textarea>
            </div>

            <!-- Consultant Staffing Multi-Select Tag Box -->
            <div class="flex flex-col md:col-span-2">
              <label class="text-sm font-semibold text-slate-800 mb-1">Staff Consultants</label>
              <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 w-full flex flex-wrap gap-1.5 min-h-[46px] items-center focus-within:ring-2 focus-within:ring-[#007bff]/20">
                ${selectedConsultants.map(c => html`
                  <span key=${c.id} class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                    <span>${c.firstName} ${c.lastName}</span>
                    <button type="button" onClick=${() => handleRemoveConsultant(c.id)} class="text-blue-500 font-bold hover:text-blue-700 cursor-pointer text-xs">×</button>
                  </span>
                `)}
                ${remainingConsultants.length > 0 ? html`
                  <select 
                    onChange=${(e) => {
                      handleAddConsultant(e.target.value);
                      e.target.value = '';
                    }}
                    class="bg-transparent border-none text-slate-700 text-xs font-semibold focus:outline-none cursor-pointer py-1 px-2 appearance-none"
                  >
                    <option value="">+ Staff Consultant</option>
                    ${remainingConsultants.map(c => html`
                      <option value=${c.id}>${c.firstName} ${c.lastName} (${c.designation || 'Consultant'})</option>
                    `)}
                  </select>
                ` : null}
              </div>
            </div>

          </div>

          <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end space-x-3">
            <button 
              key="btn-add-cust-save"
              type="submit" 
              class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]"
            >
              <span>✓ Save</span>
            </button>
            <button 
              key="btn-add-cust-cancel"
              type="button" 
              onClick=${onBack} 
              class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]"
            >
              <span>✗ Cancel</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// --- MODULE: CUSTOMERS LIST VIEW ---
function CustomersListView({ token, activeRole, onViewDetail, showToast }) {
  const [list, setList] = useState([]);
  const [status, setStatus] = useState('ACTIVE');
  const [searchBy, setSearchBy] = useState('All');
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
 
  const fetchCustomers = () => {
    fetch(`${API_BASE}/customers?status=${status}&searchBy=${searchBy}&query=${encodeURIComponent(query)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setList(data))
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchCustomers();
  }, [token, status]);

  if (isAdding) {
    return html`
      <${AddCustomerForm} 
        token=${token} 
        onBack=${() => setIsAdding(false)} 
        onSuccess=${() => { setIsAdding(false); fetchCustomers(); }} 
        showToast=${showToast} 
      />
    `;
  }

  return html`
    <div class="space-y-6">
      
      <!-- Customer List filter box (Screenshot 2) -->
      <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap gap-4 items-end select-none">
        
        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Status</label>
          <select value=${status} onChange=${(e) => setStatus(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="DELETED">DELETED</option>
            <option value="ALL">ALL</option>
          </select>
        </div>

        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search Filter By</label>
          <select value=${searchBy} onChange=${(e) => setSearchBy(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="All">Search All</option>
            <option value="Customer ID">Customer ID</option>
            <option value="Customer Name">Customer Name</option>
            <option value="Contact Person">Contact Person</option>
          </select>
        </div>

        <div class="flex flex-col flex-1 min-w-[200px]">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search Text</label>
          <input
            type="text"
            value=${query}
            onChange=${(e) => setQuery(e.target.value)}
            placeholder="Search keyword..."
            class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20"
          />
        </div>

        <div class="flex space-x-2">
          <button onClick=${fetchCustomers} class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="search" class="w-3.5 h-3.5"></i>
            <span>Search</span>
          </button>
          <button onClick=${() => {
            setStatus('ACTIVE');
            setSearchBy('All');
            setQuery('');
            fetch(`${API_BASE}/customers?status=ACTIVE&searchBy=All&query=`, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
              .then(res => res.json())
              .then(data => setList(data))
              .catch(e => console.error(e));
          }} class="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>Reset</span>
          </button>
        </div>
      </div>

      <!-- Add Customer Button (PMO Only) -->
      ${activeRole === 'PMO' && html`
        <div class="flex justify-start">
          <button 
            onClick=${() => setIsAdding(true)} 
            class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]"
          >
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            <span>Add Customer</span>
          </button>
        </div>
      `}

      <!-- Customers Table -->
      <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wide">
                <th class="px-6 py-4">Customer ID</th>
                <th class="px-6 py-4">Customer Name</th>
                <th class="px-6 py-4">Contact Person</th>
                <th class="px-6 py-4">Mobile</th>
                <th class="px-6 py-4">City</th>
                <th class="px-6 py-4">Sign Off</th>
                <th class="px-6 py-4">Status</th>
                <th class="px-6 py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${list.length === 0 ? html`
                <tr>
                  <td colSpan="8" class="p-8 text-center text-sm text-slate-400 font-medium">No customers found</td>
                </tr>
              ` : list.map((item, index) => html`
                <tr key=${item.id} class="text-sm font-medium hover:bg-slate-50 transition-all ${index % 2 === 0 ? 'bg-slate-50/20' : 'bg-white'}">
                  <td class="px-6 py-4 font-bold text-slate-800">${item.id}</td>
                  <td class="px-6 py-4 font-semibold text-slate-700">${item.name}</td>
                  <td class="px-6 py-4 text-slate-600">${item.contactPerson || 'N/A'}</td>
                  <td class="px-6 py-4 text-slate-600">${item.mobile || 'N/A'}</td>
                  <td class="px-6 py-4 text-slate-600">${item.city || 'N/A'}</td>
                  <td class="px-6 py-4">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold border ${item.signOff === 'Yes' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200'}">
                      ${item.signOff || 'No'}
                    </span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide border ${item.status.toUpperCase() === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : item.status.toUpperCase() === 'INACTIVE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-red-100 text-red-700 border-red-200'}">
                      ${item.status.toUpperCase()}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-center">
                    <button onClick=${() => onViewDetail('customer', item.id)} class="p-1.5 rounded-full hover:bg-green-50 text-green-600 hover:scale-110 active:scale-95 transition-all inline-flex items-center justify-center border border-green-200">
                      <i data-lucide="eye" class="w-4 h-4"></i>
                    </button>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// --- MODULE: CUSTOMER DETAIL VIEW (TABBED) ---
function CustomerDetailView({ id, token, activeRole, activeTab, setActiveTab, onBack, onViewDetail, showToast }) {
  const [customer, setCustomer] = useState(null);
  const [consultants, setConsultants] = useState([]);
  const [selectedConsultants, setSelectedConsultants] = useState([]);
  const [allConsultants, setAllConsultants] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    category: '',
    contactPerson: '',
    country: '',
    state: '',
    address: '',
    city: '',
    email: '',
    mobile: '',
    status: '',
    description: '',
    signOff: 'No'
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchCustomerDetails = () => {
    // Fetch details
    fetch(`${API_BASE}/customers/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setCustomer(data);
        setEditData({
          name: data.name || '',
          category: data.category || '',
          contactPerson: data.contactPerson || '',
          country: data.country || '',
          state: data.state || '',
          address: data.address || '',
          city: data.city || '',
          email: data.email || '',
          mobile: data.mobile || '',
          status: data.status || 'Active',
          description: data.description || '',
          signOff: data.signOff || 'No'
        });
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchCustomerDetails();

    // Fetch consultants staffing mapping
    fetch(`${API_BASE}/customers/${encodeURIComponent(id)}/consultants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setConsultants(data);
        setSelectedConsultants(data);
      })
      .catch(e => console.error(e));
  }, [id, token]);

  useEffect(() => {
    if (isEditing && allConsultants.length === 0) {
      fetch(`${API_BASE}/consultants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setAllConsultants(data))
        .catch(e => console.error(e));
    }
  }, [isEditing, token]);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!editData.name) {
      showToast('Customer Name is required', 'error');
      return;
    }
    if (selectedConsultants.length === 0) {
      showToast('Every customer must be matched with at least one consultant', 'error');
      return;
    }

    try {
      const payload = {
        ...editData,
        consultantIds: selectedConsultants.map(c => c.id)
      };

      const res = await fetch(`${API_BASE}/customers/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update customer', 'error');
        return;
      }
      showToast('Customer details updated successfully!');
      setIsEditing(false);
      fetchCustomerDetails();
      // Fetch consultants staffing mapping again to refresh
      fetch(`${API_BASE}/customers/${encodeURIComponent(id)}/consultants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setConsultants(data);
          setSelectedConsultants(data);
        })
        .catch(e => console.error(e));
    } catch (e) {
      console.error(e);
      showToast('Network error updating customer', 'error');
    }
  };

  const paginatedConsultants = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return consultants.slice(start, start + itemsPerPage);
  }, [consultants, currentPage]);

  const totalPages = Math.ceil(consultants.length / itemsPerPage) || 1;

  if (!customer) return html`<div class="p-12 text-center text-slate-400">Loading details...</div>`;

  return html`
    <div class="space-y-0">
      <h2 class="text-3xl font-bold text-slate-800 mb-6 font-outfit">View Customer</h2>
      
      <!-- Tabs Switcher bar (Screenshot 4/5 visual match) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <button
          onClick=${() => { if (!isEditing) setActiveTab('details'); }}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'details' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'} ${isEditing ? 'cursor-not-allowed opacity-50' : ''}"
        >
          Customer Details
        </button>
        <button
          onClick=${() => { if (!isEditing) setActiveTab('consultants'); }}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'consultants' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'} ${isEditing ? 'cursor-not-allowed opacity-50' : ''}"
        >
          Consultant List
        </button>
      </div>

      ${activeTab === 'details' ? html`
        
        <!-- Customer Details Tab (Screenshot 4 visual match) -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
          <form onSubmit=${handleSave}>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 select-none">
              
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Customer ID</label>
                <input type="text" readOnly disabled value=${customer.id} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none" />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Customer Name<span class="text-red-500">*</span></label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.name : customer.name} 
                  onChange=${(e) => setEditData({...editData, name: e.target.value})}
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Category<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <select 
                    value=${editData.category} 
                    onChange=${(e) => setEditData({...editData, category: e.target.value})}
                    required
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="">Select Category</option>
                    <option value="IT">IT</option>
                    <option value="Banking">Banking</option>
                    <option value="Finance">Finance</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Telecom">Telecom</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Education">Education</option>
                    <option value="Other">Other</option>
                  </select>
                ` : html`
                  <select disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${customer.category || 'N/A'}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Contact Person</label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.contactPerson : (customer.contactPerson || '')} 
                  onChange=${(e) => setEditData({...editData, contactPerson: e.target.value})}
                  placeholder="Enter Contact Person" 
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Country<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <select 
                    value=${editData.country} 
                    onChange=${(e) => setEditData({...editData, country: e.target.value, state: ''})}
                    required
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="">Select Country</option>
                    ${ALL_COUNTRIES.map(c => html`
                      <option key=${c} value=${c}>${c}</option>
                    `)}
                  </select>
                ` : html`
                  <select disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${customer.country || 'N/A'}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">State<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <select 
                    value=${editData.state} 
                    onChange=${(e) => setEditData({...editData, state: e.target.value})}
                    required
                    disabled=${!editData.country}
                    class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!editData.country ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="">${editData.country ? 'Select State' : 'Select Country First'}</option>
                    ${editData.country && (COUNTRY_STATES_MAP[editData.country] || ['Other', 'N/A']).map(st => html`
                      <option key=${st} value=${st}>${st}</option>
                    `)}
                  </select>
                ` : html`
                  <select disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${customer.state || 'N/A'}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Address</label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.address : (customer.address || '')} 
                  onChange=${(e) => setEditData({...editData, address: e.target.value})}
                  placeholder="Enter address" 
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">City</label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.city : (customer.city || '')} 
                  onChange=${(e) => setEditData({...editData, city: e.target.value})}
                  placeholder="Enter City" 
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Email</label>
                <input 
                  type="email" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.email : (customer.email || '')} 
                  onChange=${(e) => setEditData({...editData, email: e.target.value})}
                  placeholder="Enter Email" 
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Mobile</label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.mobile : (customer.mobile || '')} 
                  onChange=${(e) => setEditData({...editData, mobile: e.target.value})}
                  placeholder="Enter Mobile" 
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <select 
                    value=${editData.status} 
                    onChange=${(e) => setEditData({...editData, status: e.target.value})}
                    required
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-bold"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="Active">ACTIVE</option>
                    <option value="Inactive">INACTIVE</option>
                    <option value="Deleted">DELETED</option>
                  </select>
                ` : html`
                  <select disabled class="w-full px-4 py-2.5 border rounded text-sm cursor-not-allowed focus:outline-none appearance-none font-bold ${customer.status.toUpperCase() === 'ACTIVE' ? 'bg-green-50 border-green-200 text-green-700' : customer.status.toUpperCase() === 'INACTIVE' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-red-50 border-red-200 text-red-700'}" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${(customer.status || 'Active').toUpperCase()}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Sign Off (Yes/No)</label>
                ${isEditing ? html`
                  <select 
                    value=${editData.signOff} 
                    onChange=${(e) => setEditData({...editData, signOff: e.target.value})}
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-bold"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                ` : html`
                  <select disabled class="w-full px-4 py-2.5 border rounded text-sm cursor-not-allowed focus:outline-none appearance-none font-bold ${customer.signOff === 'Yes' ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-slate-50 border-slate-200 text-slate-700'}" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${customer.signOff || 'No'}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col md:col-span-2">
                <label class="text-sm font-semibold text-slate-800 mb-1">Description</label>
                <textarea 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.description : (customer.description || '')} 
                  onChange=${(e) => setEditData({...editData, description: e.target.value})}
                  placeholder="Enter Description" 
                  class=${isEditing ? "w-full px-4 py-3 bg-white border border-slate-200 text-slate-800 rounded text-sm h-24 focus:outline-none resize-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-3 bg-[#eef2f6] border border-slate-200 text-slate-600 rounded text-sm h-24 focus:outline-none resize-none cursor-not-allowed"}
                ></textarea>
              </div>

              <!-- Consultant Staffing Multi-Select Tag Box -->
              ${isEditing ? html`
                <div class="flex flex-col md:col-span-2 select-none mt-2">
                  <label class="text-sm font-semibold text-slate-800 mb-1">Staff Consultants</label>
                  <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 w-full flex flex-wrap gap-1.5 min-h-[46px] items-center focus-within:ring-2 focus-within:ring-[#007bff]/20">
                    ${selectedConsultants.map(c => html`
                      <span key=${c.id} class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                        <span>${c.firstName} ${c.lastName}</span>
                        <button type="button" onClick=${() => setSelectedConsultants(prev => prev.filter(x => x.id !== c.id))} class="text-blue-500 font-bold hover:text-blue-700 cursor-pointer text-xs">×</button>
                      </span>
                    `)}
                    ${(() => {
                      const remainingConsultants = allConsultants.filter(c => !selectedConsultants.some(sel => sel.id === c.id));
                      return remainingConsultants.length > 0 ? html`
                        <select 
                          onChange=${(e) => {
                            const found = allConsultants.find(x => x.id === parseInt(e.target.value));
                            if (found) {
                              setSelectedConsultants(prev => [...prev, found]);
                            }
                            e.target.value = '';
                          }}
                          class="bg-transparent border-none text-slate-700 text-xs font-semibold focus:outline-none cursor-pointer py-1 px-2 appearance-none"
                        >
                          <option value="">+ Staff Consultant</option>
                          ${remainingConsultants.map(c => html`
                            <option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName} (${c.designation || 'Consultant'})</option>
                          `)}
                        </select>
                      ` : null;
                    })()}
                  </div>
                </div>
              ` : null}
            </div>

            <!-- Action buttons bottom right (PMO only has Edit role) -->
            <div class="mt-6 border-t border-slate-100 pt-5">
              ${isEditing ? html`
                <div class="flex items-center justify-end space-x-3 w-full">
                  <button key="btn-cust-save" type="submit" class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✓ Save</span>
                  </button>
                  <button key="btn-cust-cancel" type="button" onClick=${() => { setIsEditing(false); setSelectedConsultants(consultants); }} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✗ Cancel</span>
                  </button>
                </div>
              ` : html`
                <div class="flex items-center justify-end space-x-3 w-full">
                  ${activeRole === 'PMO' ? html`
                    <button key="btn-cust-edit" type="button" onClick=${() => setIsEditing(true)} class="px-5 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 inline-block mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
                      <span>Edit</span>
                    </button>
                  ` : null}
                  <button key="btn-cust-back" type="button" onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✖ Cancel</span>
                  </button>
                </div>
              `}
            </div>
          </form>
        </div>

      ` : html`
        
        <!-- Customer Consultant staffing Mapping Tab (Screenshot 5 visual match) -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm flex flex-col overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-center border-collapse select-none">
              <thead>
                <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Email ID</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">First Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Last Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Designation</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Department</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Status</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${paginatedConsultants.length === 0 ? html`
                  <tr>
                    <td colSpan="7" class="p-8 text-center text-sm text-slate-400 font-medium">No consultants mapped to this client</td>
                  </tr>
                ` : paginatedConsultants.map((c, index) => html`
                  <tr key=${c.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.email}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.firstName}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.lastName}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[120px] mx-auto leading-relaxed">${c.designation}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.department}</td>
                    <td class="px-6 py-5 text-center align-middle">
                      <span class="bg-[#28a745] text-white text-[10px] font-bold px-3 py-1 rounded tracking-wide uppercase">
                        ${c.status.toUpperCase()}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-center align-middle">
                      <button onClick=${() => onViewDetail('consultant', c.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm">
                        <i data-lucide="eye" class="w-4 h-4"></i>
                      </button>
                    </td>
                  </tr>
                `)}
              </tbody>
            </table>
          </div>

          <!-- Pagination (Screenshot 5 bottom right) -->
          <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center select-none text-sm font-semibold text-slate-500 space-x-3">
            <button
              onClick=${() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled=${currentPage === 1}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Previous
            </button>
            <span class="text-slate-800 font-medium">Page ${currentPage} of ${totalPages}</span>
            <button
              onClick=${() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled=${currentPage === totalPages}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Next
            </button>
          </div>

          <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end">
            <button onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✖ Cancel</span>
            </button>
          </div>

        </div>
      `}
    </div>
  `;
}

// --- MODULE: ADD CONSULTANT FORM (PMO ONLY) ---
function AddConsultantForm({ token, onBack, onSuccess, showToast }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    mobile: '',
    department: '',
    designation: '',
    ratePerMonth: '',
    status: 'Active',
    roles: ['Consultant']
  });

  const availableRoles = ['PMO', 'Manager', 'Consultant'];
  const remainingRoles = availableRoles.filter(r => !formData.roles.includes(r));

  const handleRemoveRole = (roleToRemove) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.filter(r => r !== roleToRemove)
    }));
  };

  const handleAddRole = (roleToAdd) => {
    if (roleToAdd && !formData.roles.includes(roleToAdd)) {
      setFormData(prev => ({
        ...prev,
        roles: [...prev.roles, roleToAdd]
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password || !formData.firstName || !formData.lastName || !formData.status) {
      showToast('Email, Password, First Name, Last Name, and Status are required', 'error');
      return;
    }
    if (formData.roles.length === 0) {
      showToast('At least one role must be assigned', 'error');
      return;
    }

    try {
      const payload = {
        ...formData,
        ratePerMonth: formData.ratePerMonth ? parseFloat(formData.ratePerMonth) : null
      };

      const res = await fetch(`${API_BASE}/consultants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to add consultant', 'error');
        return;
      }
      showToast('Consultant added successfully!');
      onSuccess();
    } catch (e) {
      console.error(e);
      showToast('Network error adding consultant', 'error');
    }
  };

  return html`
    <div class="space-y-6 select-none">
      <h2 class="text-3xl font-bold text-slate-800 font-outfit">Add Consultant</h2>
      
      <!-- Blue tab header (matches style) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
          Consultant Details
        </div>
      </div>

      <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
        <form onSubmit=${handleSubmit} class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            
            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Email ID<span class="text-red-500">*</span></label>
              <input 
                type="email" 
                value=${formData.email} 
                onChange=${(e) => setFormData({...formData, email: e.target.value})} 
                placeholder="Email Address" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
                required
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Password<span class="text-red-500">*</span></label>
              <input 
                type="password" 
                value=${formData.password} 
                onChange=${(e) => setFormData({...formData, password: e.target.value})} 
                placeholder="Password" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
                required
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">First Name<span class="text-red-500">*</span></label>
              <input 
                type="text" 
                value=${formData.firstName} 
                onChange=${(e) => setFormData({...formData, firstName: e.target.value})} 
                placeholder="First Name" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
                required
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Last Name<span class="text-red-500">*</span></label>
              <input 
                type="text" 
                value=${formData.lastName} 
                onChange=${(e) => setFormData({...formData, lastName: e.target.value})} 
                placeholder="Last Name" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
                required
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Mobile</label>
              <input 
                type="text" 
                value=${formData.mobile} 
                onChange=${(e) => setFormData({...formData, mobile: e.target.value})} 
                placeholder="Mobile Number" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Department</label>
              <select 
                value=${formData.department} 
                onChange=${(e) => setFormData({...formData, department: e.target.value})} 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium"
              >
                <option value="">Select Department</option>
                <option value="Consulting">Consulting</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="Sales">Sales</option>
                <option value="Finance">Finance</option>
                <option value="Engineering">Engineering</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Designation</label>
              <input 
                type="text" 
                value=${formData.designation} 
                onChange=${(e) => setFormData({...formData, designation: e.target.value})} 
                placeholder="Designation" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Rate Per Month ( INR )</label>
              <input 
                type="number" 
                value=${formData.ratePerMonth} 
                onChange=${(e) => setFormData({...formData, ratePerMonth: e.target.value})} 
                placeholder="Rate Per Month" 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium" 
              />
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
              <select 
                value=${formData.status} 
                onChange=${(e) => setFormData({...formData, status: e.target.value})} 
                class="w-full px-4 py-2 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-medium"
              >
                <option value="Active">ACTIVE</option>
                <option value="Inactive">INACTIVE</option>
                <option value="Deleted">DELETED</option>
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-sm font-semibold text-slate-800 mb-1">Role <span class="text-red-500">*</span></label>
              <div class="bg-white border border-slate-200 rounded p-1.5 w-full flex flex-wrap gap-1.5 min-h-[38px] items-center focus-within:ring-2 focus-within:ring-blue-600/20">
                ${formData.roles.map(role => html`
                  <span key=${role} class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                    <span>${role}</span>
                    <button type="button" onClick=${() => handleRemoveRole(role)} class="text-blue-500 font-bold hover:text-blue-700 cursor-pointer text-xs">×</button>
                  </span>
                `)}
                ${remainingRoles.length > 0 ? html`
                  <select 
                    onChange=${(e) => {
                      handleAddRole(e.target.value);
                      e.target.value = '';
                    }}
                    class="bg-transparent border-none text-slate-700 text-xs font-semibold focus:outline-none cursor-pointer py-1 px-2 appearance-none"
                  >
                    <option value="">+ Add Role</option>
                    ${remainingRoles.map(r => html`
                      <option value=${r}>${r}</option>
                    `)}
                  </select>
                ` : null}
              </div>
            </div>

          </div>

          <!-- Buttons -->
          <div class="mt-8 flex justify-end space-x-3">
            <button type="submit" class="px-5 py-2.5 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✓ Save</span>
            </button>
            <button type="button" onClick=${onBack} class="px-5 py-2.5 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✖ Cancel</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// --- MODULE: CONSULTANTS LIST VIEW ---
function ConsultantsListView({ token, activeRole, onViewDetail, showToast }) {
  const [list, setList] = useState([]);
  const [status, setStatus] = useState('ACTIVE');
  const [searchBy, setSearchBy] = useState('All');
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const fetchConsultants = () => {
    fetch(`${API_BASE}/consultants?status=${status}&searchBy=${searchBy}&query=${encodeURIComponent(query)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setList(data);
        } else {
          setList([]);
        }
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchConsultants();
  }, [token, status]);

  const handleDelete = async (c) => {
    if (!window.confirm(`Are you sure you want to soft-delete consultant ${c.firstName} ${c.lastName}?`)) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(c.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          email: c.email,
          firstName: c.firstName,
          lastName: c.lastName,
          mobile: c.mobile || '',
          department: c.department || '',
          designation: c.designation || '',
          ratePerMonth: c.ratePerMonth || '0',
          status: 'Deleted',
          roles: c.roles
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to soft-delete consultant', 'error');
        return;
      }
      showToast('Consultant soft-deleted successfully!');
      fetchConsultants();
    } catch (e) {
      console.error(e);
      showToast('Network error soft-deleting consultant', 'error');
    }
  };

  if (isAdding) {
    return html`
      <${AddConsultantForm} 
        token=${token} 
        onBack=${() => setIsAdding(false)} 
        onSuccess=${() => { setIsAdding(false); fetchConsultants(); }} 
        showToast=${showToast} 
      />
    `;
  }

  return html`
    <div class="space-y-6 select-none">
      
      <!-- Filter panel -->
      <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap gap-4 items-end select-none">
        
        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Status</label>
          <select value=${status} onChange=${(e) => setStatus(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="DELETED">DELETED</option>
            <option value="ALL">ALL</option>
          </select>
        </div>

        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search Filter By</label>
          <select value=${searchBy} onChange=${(e) => setSearchBy(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="All">Search All</option>
            <option value="Email ID">Email ID</option>
            <option value="First Name">First Name</option>
            <option value="Last Name">Last Name</option>
            <option value="Role">Role</option>
            <option value="Designation">Designation</option>
            <option value="Department">Department</option>
          </select>
        </div>

        <div class="flex flex-col flex-1 min-w-[200px]">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search Text</label>
          <input
            type="text"
            value=${query}
            onChange=${(e) => setQuery(e.target.value)}
            placeholder="Search details..."
            class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20"
          />
        </div>

        <div class="flex space-x-2">
          <button onClick=${fetchConsultants} class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="search" class="w-3.5 h-3.5"></i>
            <span>Search</span>
          </button>
          <button onClick=${() => {
            setStatus('ACTIVE');
            setSearchBy('All');
            setQuery('');
            fetch(`${API_BASE}/consultants?status=ACTIVE&searchBy=All&query=`, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
              .then(res => res.json())
              .then(data => {
                if (Array.isArray(data)) {
                  setList(data);
                } else {
                  setList([]);
                }
              })
              .catch(e => console.error(e));
          }} class="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>Reset</span>
          </button>
        </div>
      </div>

      <!-- Add Consultant Button (PMO Only) -->
      ${activeRole === 'PMO' && html`
        <div class="flex justify-start">
          <button 
            onClick=${() => setIsAdding(true)} 
            class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]"
          >
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            <span>Add Consultant</span>
          </button>
        </div>
      `}

      <!-- Consultants Table -->
      <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wide">
                <th class="px-6 py-4">Email ID</th>
                <th class="px-6 py-4">First Name</th>
                <th class="px-6 py-4">Last Name</th>
                <th class="px-6 py-4">Role</th>
                <th class="px-6 py-4">Designation</th>
                <th class="px-6 py-4">Department</th>
                <th class="px-6 py-4">Status</th>
                <th class="px-6 py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${list.length === 0 ? html`
                <tr>
                  <td colSpan="8" class="p-8 text-center text-sm text-slate-400 font-medium">No consultants registered</td>
                </tr>
              ` : list.map((c, index) => html`
                <tr key=${c.id} class="text-sm font-medium hover:bg-slate-50 transition-all ${index % 2 === 0 ? 'bg-slate-50/20' : 'bg-white'}">
                  <td class="px-6 py-4 text-slate-700 font-semibold break-all">${c.email}</td>
                  <td class="px-6 py-4 text-slate-700 font-semibold">${c.firstName}</td>
                  <td class="px-6 py-4 text-slate-700 font-semibold">${c.lastName}</td>
                  <td class="px-6 py-4">
                    <div class="flex flex-col space-y-1">
                      ${c.roles.map(r => html`
                        <span key=${r} class="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-bold uppercase tracking-wider w-max">${r}</span>
                      `)}
                    </div>
                  </td>
                  <td class="px-6 py-4 text-slate-600">${c.designation || 'N/A'}</td>
                  <td class="px-6 py-4 text-slate-600">${c.department || 'N/A'}</td>
                  <td class="px-6 py-4">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide border ${c.status.toUpperCase() === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : c.status.toUpperCase() === 'INACTIVE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-red-100 text-red-700 border-red-200'}">
                      ${c.status.toUpperCase()}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-center">
                    <button onClick=${() => onViewDetail('consultant', c.id)} class="p-1.5 rounded-full hover:bg-green-50 text-green-600 hover:scale-110 active:scale-95 transition-all inline-flex items-center justify-center border border-green-200" title="View Details">
                      <i data-lucide="eye" class="w-4 h-4"></i>
                    </button>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// --- MODULE: CONSULTANT DETAIL VIEW ---
function ConsultantDetailView({ id, token, activeRole, activeTab: routerActiveTab, setActiveTab: routerSetActiveTab, onBack, onViewDetail, showToast }) {
  const [c, setC] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activeTab, setActiveTab] = useState('details'); // 'details', 'projects'
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    mobile: '',
    department: '',
    designation: '',
    ratePerMonth: '',
    status: '',
    roles: [],
    profileImage: ''
  });

  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const MAX_SIZE = 2 * 1024 * 1024; // 2MB
      if (file.size > MAX_SIZE) {
        showToast('Profile picture size must be less than 2MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData(prev => ({ ...prev, profileImage: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Pagination for project list
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const getProjectCode = (id) => {
    if (!id) return 'P000';
    const firstPart = id.split('-')[0];
    return `P${firstPart}`;
  };

  const fetchConsultantDetails = () => {
    fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setC(data);
        setEditData({
          email: data.email || '',
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          mobile: data.mobile || '',
          department: data.department || '',
          designation: data.designation || '',
          ratePerMonth: data.ratePerMonth || '0',
          status: data.status || 'Active',
          roles: data.roles || [],
          profileImage: data.profileImage || ''
        });
        setTimeout(() => {
          if (window.lucide) window.lucide.createIcons();
        }, 100);
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchConsultantDetails();

    fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}/projects`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setProjects(data))
      .catch(e => console.error(e));
  }, [id, token]);

  useEffect(() => {
    if (window.lucide) window.lucide.createIcons();
  }, [activeTab, c, isEditing]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editData.email || !editData.firstName || !editData.lastName) {
      showToast('Email, First Name, and Last Name are required', 'error');
      return;
    }
    if (editData.roles.length === 0) {
      showToast('At least one role must be assigned', 'error');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/consultants/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editData)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update consultant details', 'error');
        return;
      }
      showToast('Consultant details updated successfully!');
      setIsEditing(false);
      fetchConsultantDetails();
    } catch (e) {
      console.error(e);
      showToast('Network error updating consultant details', 'error');
    }
  };

  const paginatedProjects = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return projects.slice(start, start + itemsPerPage);
  }, [projects, currentPage]);

  const totalPages = Math.ceil(projects.length / itemsPerPage) || 1;

  if (!c) return html`<div class="p-12 text-center text-slate-400">Loading details...</div>`;

  const availableRoles = ['PMO', 'Manager', 'Consultant'];
  const remainingRoles = availableRoles.filter(r => !editData.roles.includes(r));

  const handleRemoveRole = (roleToRemove) => {
    setEditData(prev => ({
      ...prev,
      roles: prev.roles.filter(r => r !== roleToRemove)
    }));
  };

  const handleAddRole = (roleToAdd) => {
    if (roleToAdd && !editData.roles.includes(roleToAdd)) {
      setEditData(prev => ({
        ...prev,
        roles: [...prev.roles, roleToAdd]
      }));
    }
  };

  return html`
    <div class="space-y-6 select-none">
      
      <!-- Page Title -->
      <div class="border-b border-slate-100 pb-4">
        <h2 class="text-3xl font-bold font-outfit text-slate-800">View Consultant</h2>
      </div>

      <!-- Blue Tab Switcher Bar -->
      <div class="flex flex-col">
        <div class="bg-[#007bff] rounded-t-lg p-1.5 flex space-x-1.5 shadow-sm">
          <button
            onClick=${() => { if (!isEditing) setActiveTab('details'); }}
            class=${`px-5 py-2.5 rounded text-sm font-bold transition-all focus:outline-none ${activeTab === 'details' ? 'bg-white text-slate-800 shadow-sm' : 'text-white hover:bg-blue-600/40'} ${isEditing ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            Consultant Details
          </button>
          <button
            onClick=${() => { if (!isEditing) setActiveTab('projects'); }}
            class=${`px-5 py-2.5 rounded text-sm font-bold transition-all focus:outline-none ${activeTab === 'projects' ? 'bg-white text-slate-800 shadow-sm' : 'text-white hover:bg-blue-600/40'} ${isEditing ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            Project Details
          </button>
        </div>

        <!-- Tab Body Cards -->
        ${activeTab === 'details' ? html`
          <div class="bg-white border-x border-b border-slate-200 rounded-b-lg p-6 shadow-sm">
            <form onSubmit=${handleSave}>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                
                <!-- Column 1 -->
                <div class="space-y-6">
                  <!-- Email ID -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Email ID<span class="text-red-500">*</span></label>
                    <input 
                      type="email" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      value=${isEditing ? editData.email : c.email || ''} 
                      onChange=${(e) => setEditData({...editData, email: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- First Name -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">First Name<span class="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      value=${isEditing ? editData.firstName : c.firstName || ''} 
                      onChange=${(e) => setEditData({...editData, firstName: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- Department -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Department</label>
                    <div class="relative">
                      ${isEditing ? html`
                        <select 
                          value=${editData.department} 
                          onChange=${(e) => setEditData({...editData, department: e.target.value})}
                          class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-medium"
                          style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                        >
                          <option value="">Select Department</option>
                          <option value="Consulting">Consulting</option>
                          <option value="IT">IT</option>
                          <option value="HR">HR</option>
                          <option value="Sales">Sales</option>
                          <option value="Finance">Finance</option>
                          <option value="Engineering">Engineering</option>
                          <option value="Other">Other</option>
                        </select>
                      ` : html`
                        <select disabled class=${CSS_SELECT_DISABLED} value=${c.department || 'Consulting'}>
                          <option value=${c.department || 'Consulting'}>${c.department || 'Consulting'}</option>
                        </select>
                      `}
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <i data-lucide="chevron-down" class="w-4 h-4"></i>
                      </div>
                    </div>
                  </div>

                  <!-- Mobile -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Mobile</label>
                    <input 
                      type="text" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      placeholder="Contact Mobile" 
                      value=${isEditing ? editData.mobile : c.mobile || ''} 
                      onChange=${(e) => setEditData({...editData, mobile: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- Status -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Status<span class="text-red-500">*</span></label>
                    <div class="relative">
                      ${isEditing ? html`
                        <select 
                          value=${editData.status} 
                          onChange=${(e) => setEditData({...editData, status: e.target.value})}
                          class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-medium"
                          style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                        >
                          <option value="Active">ACTIVE</option>
                          <option value="Inactive">INACTIVE</option>
                          <option value="Deleted">DELETED</option>
                        </select>
                      ` : html`
                        <div class=${`w-full px-4 py-2.5 rounded text-sm font-bold border ${c.status ? (c.status.toUpperCase() === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : c.status.toUpperCase() === 'INACTIVE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-red-100 text-red-700 border-red-200') : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          ${c.status ? c.status.toUpperCase() : 'ACTIVE'}
                        </div>
                      `}
                      ${isEditing ? html`
                        <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                          <i data-lucide="chevron-down" class="w-4 h-4"></i>
                        </div>
                      ` : null}
                    </div>
                  </div>

                  <!-- Profile Image Avatar -->
                  <div class="pt-2">
                    <label class="block text-slate-800 text-sm font-bold mb-3">Consultant Profile Image</label>
                    <div class="flex items-center space-x-6">
                      <div class="relative w-28 h-28 rounded-full border border-slate-200 shadow-md overflow-hidden bg-slate-50 flex items-center justify-center">
                        ${(isEditing ? editData.profileImage : c.profileImage) ? html`
                          <img src=${isEditing ? editData.profileImage : c.profileImage} class="w-full h-full object-cover" />
                        ` : html`
                          <div class="w-full h-full bg-[#007bff]/10 flex items-center justify-center text-[#007bff]">
                            <i data-lucide="user" class="w-12 h-12"></i>
                          </div>
                        `}
                        ${isEditing && html`
                          <button
                            type="button"
                            onClick=${() => fileInputRef.current && fileInputRef.current.click()}
                            class="absolute inset-0 bg-slate-900/60 flex flex-col items-center justify-center text-white hover:bg-slate-900/75 transition-all cursor-pointer"
                          >
                            <i data-lucide="camera" class="w-5 h-5 mb-1 animate-pulse"></i>
                            <span class="text-[9px] font-bold uppercase tracking-wider">Upload</span>
                          </button>
                        `}
                      </div>
                      ${isEditing && html`
                        <input
                          type="file"
                          ref=${fileInputRef}
                          onChange=${handleFileChange}
                          accept="image/*"
                          class="hidden"
                        />
                      `}
                    </div>
                  </div>
                </div>

                <!-- Column 2 -->
                <div class="space-y-6">
                  <!-- Role Tags Box -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Role <span class="text-red-500">*</span></label>
                    ${isEditing ? html`
                      <div class="bg-white border border-slate-200 rounded p-1.5 w-full flex flex-wrap gap-1.5 min-h-[42px] items-center focus-within:ring-2 focus-within:ring-[#007bff]/20">
                        ${editData.roles.map(role => html`
                          <span key=${role} class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                            <span>${role}</span>
                            <button type="button" onClick=${() => handleRemoveRole(role)} class="text-blue-500 font-bold hover:text-blue-700 cursor-pointer text-xs">×</button>
                          </span>
                        `)}
                        ${remainingRoles.length > 0 ? html`
                          <select 
                            onChange=${(e) => {
                              handleAddRole(e.target.value);
                              e.target.value = '';
                            }}
                            class="bg-transparent border-none text-slate-700 text-xs font-semibold focus:outline-none cursor-pointer py-1 px-2 appearance-none"
                          >
                            <option value="">+ Add Role</option>
                            ${remainingRoles.map(r => html`
                              <option value=${r}>${r}</option>
                            `)}
                          </select>
                        ` : null}
                      </div>
                    ` : html`
                      <div class="bg-[#f1f3f5] border border-slate-300 rounded p-1.5 w-full cursor-not-allowed flex flex-wrap gap-1.5 min-h-[42px] items-center">
                        ${c.roles.map(role => html`
                          <span key=${role} class="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                            <span>${role}</span>
                            <span class="text-slate-400 font-bold hover:text-slate-600 cursor-not-allowed text-xs">×</span>
                          </span>
                        `)}
                      </div>
                    `}
                  </div>

                  <!-- Last Name -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Last Name<span class="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      value=${isEditing ? editData.lastName : c.lastName || ''} 
                      onChange=${(e) => setEditData({...editData, lastName: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- Designation -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Designation</label>
                    <input 
                      type="text" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      value=${isEditing ? editData.designation : c.designation || ''} 
                      onChange=${(e) => setEditData({...editData, designation: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- Rate Per Month -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Rate Per Month ( INR )</label>
                    <input 
                      type="number" 
                      disabled=${!isEditing}
                      readOnly=${!isEditing}
                      value=${isEditing ? editData.ratePerMonth : c.ratePerMonth || '0'} 
                      onChange=${(e) => setEditData({...editData, ratePerMonth: e.target.value})}
                      class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <!-- Password (always disabled readOnly displaying Changeme@123 for PMO) -->
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Password</label>
                    <input 
                      type="password" 
                      disabled 
                      readOnly 
                      value="Changeme@123" 
                      class=${CSS_INPUT_DISABLED} 
                    />
                    <p class="text-xs text-slate-400 mt-1">Password resets are restricted to Administrators only.</p>
                  </div>
                </div>
              </div>

              <!-- Action buttons -->
              <div class="mt-8 flex justify-end space-x-3">
                ${isEditing ? html`
                  <div class="flex space-x-3">
                    <button key="btn-save" type="submit" class="px-5 py-2.5 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <span>✓ Save</span>
                    </button>
                    <button key="btn-edit-cancel" type="button" onClick=${() => setIsEditing(false)} class="px-5 py-2.5 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <span>✗ Cancel</span>
                    </button>
                  </div>
                ` : html`
                  <div class="flex space-x-3">
                    ${activeRole === 'PMO' ? html`
                      <button key="btn-edit" type="button" onClick=${() => setIsEditing(true)} class="px-5 py-2.5 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 inline-block mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
                        <span>Edit</span>
                      </button>
                    ` : null}
                    <button key="btn-cancel" type="button" onClick=${onBack} class=${CSS_BTN_CANCEL}>
                      <span>✖ Cancel</span>
                    </button>
                  </div>
                `}
              </div>
            </form>
          </div>
        ` : html`
          <div class="bg-white border-x border-b border-slate-200 rounded-b-lg p-6 shadow-sm flex flex-col overflow-hidden animate-fadeIn">
            <div class="overflow-x-auto">
              <table class="w-full text-center border-collapse select-none">
                <thead>
                  <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Project ID</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Project Name</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Start Date</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">End Date</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Status</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${paginatedProjects.length === 0 ? html`
                    <tr>
                      <td colSpan="6" class="p-8 text-center text-sm text-slate-400 font-semibold bg-[#f8f9fa]">No projects assigned to this consultant</td>
                    </tr>
                  ` : paginatedProjects.map(p => html`
                    <tr key=${p.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                      <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${getProjectCode(p.id)}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[250px] mx-auto leading-relaxed">${p.name}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(p.startDate)}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(p.endDate)}</td>
                      <td class="px-6 py-5 text-center align-middle">
                        <span class="bg-[#28a745] text-white text-[10px] font-bold px-3 py-1 rounded tracking-wide uppercase leading-relaxed inline-block">
                          ${p.status.toUpperCase()}
                        </span>
                      </td>
                      <td class="px-6 py-5 text-center align-middle">
                        <button onClick=${() => onViewDetail('project', p.id)} class=${CSS_BTN_EYE}>
                          <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                      </td>
                    </tr>
                  `)}
                </tbody>
              </table>
            </div>

            <!-- Pagination -->
            ${totalPages > 1 ? html`
              <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center text-sm font-semibold text-slate-500 space-x-3">
                <button
                  onClick=${() => setCurrentPage(pg => Math.max(pg - 1, 1))}
                  disabled=${currentPage === 1}
                  class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
                >
                  Previous
                </button>
                <span class="text-slate-800 font-medium">Page ${currentPage} of ${totalPages}</span>
                <button
                  onClick=${() => setCurrentPage(pg => Math.min(pg + 1, totalPages))}
                  disabled=${currentPage === totalPages}
                  class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
                >
                  Next
                </button>
              </div>
            ` : null}
            <div class="mt-8 flex justify-end">
              <button onClick=${onBack} class=${CSS_BTN_CANCEL}>
                <span>✖ Cancel</span>
              </button>
            </div>
          </div>
        `}
      </div>

    </div>
  `;
}

// --- MODULE: ADD PROJECT FORM (PMO ONLY) ---
function AddProjectForm({ token, onBack, onSuccess, showToast }) {
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    customerId: '',
    startDate: '',
    endDate: '',
    billingType: '',
    projectType: '',
    status: 'Active',
    managerId: '',
    actingManagerId: '',
    plannedEffortHours: '',
    salesOrderNumber: '',
    overheadPerPersonMonth: '0',
    description: ''
  });

  const [errors, setErrors] = useState({});
  const [allCustomers, setAllCustomers] = useState([]);
  const [allConsultants, setAllConsultants] = useState([]);

  useEffect(() => {
    // Fetch customers
    fetch(`${API_BASE}/customers`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAllCustomers(data))
      .catch(e => console.error(e));

    // Fetch consultants
    fetch(`${API_BASE}/consultants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAllConsultants(data))
      .catch(e => console.error(e));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Enforce validations
    const newErrors = {};
    if (!formData.customerId) newErrors.customerId = 'Customer is required';
    if (!formData.name) newErrors.name = 'Project Name is required';
    if (!formData.startDate) newErrors.startDate = 'Start Date is required';
    if (!formData.endDate) newErrors.endDate = 'End Date is required';

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.startDate) > new Date(formData.endDate)) {
        newErrors.endDate = 'End Date must be after Start Date';
      }
    }

    if (!formData.billingType) newErrors.billingType = 'Billing Type is required';
    if (!formData.projectType) newErrors.projectType = 'Type is required';
    if (!formData.status) newErrors.status = 'Status is required';
    if (!formData.managerId) newErrors.managerId = 'Manager is required';
    if (formData.billingType === 'Billable' && (!formData.salesOrderNumber || !formData.salesOrderNumber.trim())) {
      newErrors.salesOrderNumber = 'Sales Order (SO) Number is required for Billable projects';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fill all the required fields.', 'error');
      return;
    }

    setErrors({});

    try {
      const payload = {
        ...formData,
        managerId: formData.managerId ? parseInt(formData.managerId, 10) : null,
        actingManagerId: formData.actingManagerId ? parseInt(formData.actingManagerId, 10) : null,
        plannedEffortHours: formData.plannedEffortHours ? parseFloat(formData.plannedEffortHours) : null,
        overheadPerPersonMonth: formData.overheadPerPersonMonth ? parseFloat(formData.overheadPerPersonMonth) : 0
      };
      delete payload.id;

      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to add project', 'error');
        return;
      }
      showToast('Project added successfully!');
      onSuccess();
    } catch (e) {
      console.error(e);
      showToast('Network error adding project', 'error');
    }
  };

  const handleInputChange = (field, val) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      if (field === 'billingType' && val === 'Non-Billable') {
        updated.salesOrderNumber = '';
      }
      return updated;
    });
    if (val) {
      setErrors(prev => {
        const updated = { ...prev, [field]: '' };
        if (field === 'billingType' && val === 'Non-Billable') {
          updated.salesOrderNumber = '';
        }
        return updated;
      });
    } else {
      let label = '';
      if (field === 'customerId') label = 'Customer is required';
      else if (field === 'name') label = 'Project Name is required';
      else if (field === 'startDate') label = 'Start Date is required';
      else if (field === 'endDate') label = 'End Date is required';
      else if (field === 'billingType') label = 'Billing Type is required';
      else if (field === 'projectType') label = 'Type is required';
      else if (field === 'status') label = 'Status is required';
      else if (field === 'managerId') label = 'Manager is required';
      else if (field === 'salesOrderNumber' && formData.billingType === 'Billable') label = 'Sales Order (SO) Number is required';

      if (label) {
        setErrors(prev => ({ ...prev, [field]: label }));
      }
    }
  };

  return html`
    <div class="space-y-6 select-none animate-fade-in">
      <h2 class="text-3xl font-bold text-slate-800 font-outfit">Add Project</h2>
      
      <form onSubmit=${handleSubmit} class="space-y-6">
        
        <!-- Customer Details Box -->
        <div>
          <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
            <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
              Customer Details
            </div>
          </div>

          <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
            <div class="flex flex-col w-full">
              <label class="text-sm font-bold text-slate-800 mb-1">Customer<span class="text-red-500">*</span></label>
              <select 
                key="add-proj-customer"
                value=${formData.customerId} 
                onChange=${(e) => handleInputChange('customerId', e.target.value)} 
                class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
              >
                <option value="">Select Customer</option>
                ${allCustomers.map(cust => html`<option key=${cust.id} value=${cust.id}>${cust.name}</option>`)}
              </select>
              ${errors.customerId && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.customerId}</span>`}
            </div>
          </div>
        </div>

        <!-- Project Details Box -->
        <div>
          <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
            <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
              Project Details
            </div>
          </div>

          <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              
              <!-- Project ID -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Project ID</label>
                <input 
                  key="add-proj-id"
                  type="text" 
                  disabled
                  readOnly
                  value="(Auto-generated by system)" 
                  class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded text-sm font-semibold cursor-not-allowed focus:outline-none" 
                />
              </div>

              <!-- Project Name -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Project Name<span class="text-red-500">*</span></label>
                <input 
                  key="add-proj-name"
                  type="text" 
                  value=${formData.name} 
                  onInput=${(e) => handleInputChange('name', e.target.value)} 
                  placeholder="Enter Project Name" 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold" 
                />
                ${errors.name && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.name}</span>`}
              </div>

              <!-- Start Date -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Start Date<span class="text-red-500">*</span></label>
                <${DatePicker} 
                  value=${formData.startDate} 
                  onChange=${(val) => handleInputChange('startDate', val)} 
                />
                ${errors.startDate && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.startDate}</span>`}
              </div>

              <!-- End Date -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">End Date<span class="text-red-500">*</span></label>
                <${DatePicker} 
                  value=${formData.endDate} 
                  onChange=${(val) => handleInputChange('endDate', val)} 
                />
                ${errors.endDate && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.endDate}</span>`}
              </div>

              <!-- Billing Type -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Billing Type<span class="text-red-500">*</span></label>
                <select 
                  key="add-proj-billing"
                  value=${formData.billingType} 
                  onChange=${(e) => handleInputChange('billingType', e.target.value)} 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Billing Type</option>
                  <option value="Billable">Billable</option>
                  <option value="Non-Billable">Non-Billable</option>
                  <option value="Support">Support</option>
                  <option value="Overhead">Overhead</option>
                </select>
                ${errors.billingType && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.billingType}</span>`}
              </div>

              <!-- Type -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Type<span class="text-red-500">*</span></label>
                <select 
                  key="add-proj-type"
                  value=${formData.projectType} 
                  onChange=${(e) => handleInputChange('projectType', e.target.value)} 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Type</option>
                  <option value="CSMP">CSMP</option>
                  <option value="Fixed Price">Fixed Price</option>
                  <option value="T&M">T&M</option>
                </select>
                ${errors.projectType && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.projectType}</span>`}
              </div>

              <!-- Acting Manager -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Acting Manager</label>
                <select 
                  key="add-proj-acting"
                  value=${formData.actingManagerId} 
                  onChange=${(e) => handleInputChange('actingManagerId', e.target.value)} 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Acting Manager</option>
                  ${allConsultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
                </select>
              </div>

              <!-- Status -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
                <select 
                  key="add-proj-status"
                  value=${formData.status} 
                  onChange=${(e) => handleInputChange('status', e.target.value)} 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="Active">ACTIVE</option>
                  <option value="Inactive">INACTIVE</option>
                  <option value="Closed">CLOSED</option>
                  <option value="Deleted">DELETED</option>
                </select>
                ${errors.status && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.status}</span>`}
              </div>

              <!-- Manager -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Manager<span class="text-red-500">*</span></label>
                <select 
                  key="add-proj-manager"
                  value=${formData.managerId} 
                  onChange=${(e) => handleInputChange('managerId', e.target.value)} 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Manager</option>
                  ${allConsultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
                </select>
                ${errors.managerId && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.managerId}</span>`}
              </div>

              <!-- Planned Project Effort -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Planned Project Effort</label>
                <input 
                  key="add-proj-planned"
                  type="number" 
                  value=${formData.plannedEffortHours} 
                  onInput=${(e) => handleInputChange('plannedEffortHours', e.target.value)} 
                  placeholder="Enter Planned Project Effort" 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold" 
                />
              </div>

              <!-- Sales Order (SO) Number -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">
                  Sales Order (SO) Number${formData.billingType === 'Billable' ? html`<span class="text-red-500">*</span>` : ''}
                </label>
                <input 
                  key="add-proj-so"
                  type="text" 
                  disabled=${formData.billingType === 'Non-Billable'}
                  readOnly=${formData.billingType === 'Non-Billable'}
                  value=${formData.billingType === 'Non-Billable' ? '(Auto-generated: Non-Billable+counter)' : (formData.salesOrderNumber || '')} 
                  onInput=${(e) => handleInputChange('salesOrderNumber', e.target.value)} 
                  placeholder=${formData.billingType === 'Non-Billable' ? '(Auto-generated: Non-Billable+counter)' : 'Enter Sales Order (SO) Number'} 
                  class=${formData.billingType === 'Non-Billable' 
                    ? "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded text-sm font-semibold cursor-not-allowed focus:outline-none" 
                    : "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold"} 
                />
                ${errors.salesOrderNumber && html`<span class="text-red-500 text-xs mt-1 font-semibold">${errors.salesOrderNumber}</span>`}
              </div>

              <!-- Overhead Per Person Per Month(INR) -->
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Overhead Per Person Per Month(INR)</label>
                <input 
                  key="add-proj-overhead"
                  type="number" 
                  value=${formData.overheadPerPersonMonth} 
                  onInput=${(e) => handleInputChange('overheadPerPersonMonth', e.target.value)} 
                  placeholder="0" 
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 text-sm font-semibold" 
                />
              </div>

              <!-- Description -->
              <div class="flex flex-col md:col-span-2">
                <label class="text-sm font-bold text-slate-800 mb-1">Description</label>
                <textarea 
                  key="add-proj-desc"
                  value=${formData.description} 
                  onInput=${(e) => handleInputChange('description', e.target.value)} 
                  placeholder="Enter Description" 
                  class="w-full px-4 py-3 bg-white border border-slate-200 text-slate-800 rounded text-sm h-24 focus:outline-none resize-none focus:ring-2 focus:ring-blue-600/20"
                ></textarea>
              </div>

            </div>

            <!-- Buttons -->
            <div class="mt-8 flex justify-end space-x-3">
              <button type="submit" class="px-5 py-2.5 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                <span>✓ Save</span>
              </button>
              <button type="button" onClick=${onBack} class="px-5 py-2.5 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                <span>✖ Cancel</span>
              </button>
            </div>
          </div>
        </div>

      </form>
    </div>
  `;
}

// --- MODULE: PROJECTS LIST VIEW ---
function ProjectsListView({ token, activeRole, onViewDetail, showToast }) {
  const [list, setList] = useState([]);
  const [status, setStatus] = useState('ACTIVE');
  const [searchBy, setSearchBy] = useState('All');
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const fetchProjects = () => {
    fetch(`${API_BASE}/projects?status=${status}&searchBy=${searchBy}&query=${encodeURIComponent(query)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setList(data);
        } else {
          setList([]);
        }
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchProjects();
  }, [token, status]);

  if (isAdding) {
    return html`
      <${AddProjectForm} 
        token=${token} 
        onBack=${() => setIsAdding(false)} 
        onSuccess=${() => { setIsAdding(false); fetchProjects(); }} 
        showToast=${showToast} 
      />
    `;
  }

  return html`
    <div class="space-y-6 select-none">
      
      <!-- Search Filter Panel (Section 4) -->
      <div class="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap gap-4 items-end select-none">
        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Status Filter</label>
          <select value=${status} onChange=${(e) => setStatus(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="CLOSED">CLOSED</option>
            <option value="DELETED">DELETED</option>
            <option value="ALL">ALL</option>
          </select>
        </div>

        <div class="flex flex-col">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search By</label>
          <select value=${searchBy} onChange=${(e) => setSearchBy(e.target.value)} class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20">
            <option value="All">All</option>
            <option value="Project ID">Project ID</option>
            <option value="Project Name">Project Name</option>
            <option value="Customer Name">Customer Name</option>
          </select>
        </div>

        <div class="flex flex-col flex-1 min-w-[200px]">
          <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Search Text</label>
          <input
            type="text"
            value=${query}
            onChange=${(e) => setQuery(e.target.value)}
            placeholder="Search keywords..."
            class="bg-slate-50 border border-slate-200 text-slate-800 font-medium text-xs px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-crimson/20"
          />
        </div>

        <div class="flex space-x-2">
          <button onClick=${fetchProjects} class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="search" class="w-3.5 h-3.5"></i>
            <span>Search</span>
          </button>
          <button onClick=${() => {
            setStatus('ACTIVE');
            setSearchBy('All');
            setQuery('');
            fetch(`${API_BASE}/projects?status=ACTIVE&searchBy=All&query=`, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
              .then(res => res.json())
              .then(data => {
                if (Array.isArray(data)) {
                  setList(data);
                } else {
                  setList([]);
                }
              })
              .catch(e => console.error(e));
          }} class="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg shadow text-xs flex items-center space-x-1 active:scale-[0.98]">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>Reset</span>
          </button>
        </div>
      </div>

      <!-- Add Project Button (PMO Only) -->
      ${activeRole === 'PMO' && html`
        <div class="flex justify-start">
          <button 
            onClick=${() => setIsAdding(true)} 
            class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]"
          >
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            <span>Add Project</span>
          </button>
        </div>
      `}

      <!-- Project List Table -->
      <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wide">
                <th class="px-6 py-4">Project ID</th>
                <th class="px-6 py-4">Project Name</th>
                <th class="px-6 py-4">Customer</th>
                <th class="px-6 py-4">Timeline</th>
                <th class="px-6 py-4">Billing Type</th>
                <th class="px-6 py-4">Project Type</th>
                <th class="px-6 py-4">Status</th>
                <th class="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${list.length === 0 ? html`
                <tr>
                  <td colSpan="8" class="p-8 text-center text-sm text-slate-400 font-medium">No projects found</td>
                </tr>
              ` : list.map((p, index) => {
                const statusUpper = p.status.toUpperCase();
                const badgeClass = statusUpper === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' :
                                   statusUpper === 'INACTIVE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                   statusUpper === 'CLOSED' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                                   statusUpper === 'DELETED' ? 'bg-red-100 text-red-700 border-red-200' :
                                   'bg-slate-100 text-slate-700 border-slate-200';
                return html`
                  <tr key=${p.id} class="text-sm font-medium hover:bg-slate-50 transition-all ${index % 2 === 0 ? 'bg-slate-50/20' : 'bg-white'}">
                    <td class="px-6 py-4 font-bold text-slate-800 break-all">${p.id}</td>
                    <td class="px-6 py-4 font-semibold text-slate-700 whitespace-normal leading-relaxed max-w-[200px]">${p.name}</td>
                    <td class="px-6 py-4 text-slate-600 font-semibold">${p.customer.name}</td>
                    <td class="px-6 py-4 text-xs font-bold text-slate-500">
                      ${p.startDate ? globalFormatDate(p.startDate) : 'N/A'} - ${p.endDate ? globalFormatDate(p.endDate) : 'N/A'}
                    </td>
                    <td class="px-6 py-4">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 uppercase tracking-wider">${p.billingType}</span>
                    </td>
                    <td class="px-6 py-4 font-semibold text-slate-600 uppercase text-xs tracking-wider">${p.projectType}</td>
                    <td class="px-6 py-4">
                      <span class="px-2.5 py-1 rounded-full text-[10px] font-bold border ${badgeClass}">
                        ${p.status.toUpperCase()}
                      </span>
                    </td>
                    <td class="px-6 py-4 text-center">
                      <button onClick=${() => onViewDetail('project', p.id)} class="p-1.5 rounded-full hover:bg-green-50 text-green-600 hover:scale-110 active:scale-95 transition-all inline-flex items-center justify-center border border-green-200" title="View Details">
                        <i data-lucide="eye" class="w-4 h-4"></i>
                      </button>
                    </td>
                  </tr>
                `;
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// --- MODULE: PROJECT DETAIL VIEW (TABBED) ---
function ProjectDetailView({ id, token, activeRole, activeTab, setActiveTab, onBack, onViewDetail, showToast }) {
  const [p, setP] = useState(null);
  const [sprints, setSprints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [allCustomers, setAllCustomers] = useState([]);
  const [allConsultants, setAllConsultants] = useState([]);
  const [selectedUnallocatedId, setSelectedUnallocatedId] = useState('');
  const [editData, setEditData] = useState({
    name: '',
    customerId: '',
    startDate: '',
    endDate: '',
    billingType: '',
    projectType: '',
    status: '',
    managerId: '',
    actingManagerId: '',
    plannedEffortHours: '',
    salesOrderNumber: '',
    overheadPerPersonMonth: '',
    description: ''
  });

  // Sprints Pagination
  const [currentSprintPage, setCurrentSprintPage] = useState(1);
  const sprintsPerPage = 5;

  const paginatedSprints = useMemo(() => {
    const start = (currentSprintPage - 1) * sprintsPerPage;
    return sprints.slice(start, start + sprintsPerPage);
  }, [sprints, currentSprintPage]);

  const totalSprintPages = Math.ceil(sprints.length / sprintsPerPage) || 1;

  // Staff Pagination
  const [currentStaffPage, setCurrentStaffPage] = useState(1);
  const staffPerPage = 5;

  const paginatedStaff = useMemo(() => {
    const start = (currentStaffPage - 1) * staffPerPage;
    return staff.slice(start, start + staffPerPage);
  }, [staff, currentStaffPage]);

  const totalStaffPages = Math.ceil(staff.length / staffPerPage) || 1;

  // Date Formatting Helpers
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const normalizeSprintStatus = (status) => {
    if (!status) return 'NEW';
    const s = status.trim().toUpperCase().replace(/\s+/g, '');
    if (s === 'OPEN' || s === 'INPROGRESS' || s === 'IN PROGRESS') return 'INPROGRESS';
    if (s === 'CLOSED') return 'CLOSED';
    if (s === 'NEW') return 'NEW';
    if (s === 'CANCELLED') return 'CANCELLED';
    if (s === 'DELETED') return 'DELETED';
    return s;
  };

  const getSprintStatusBadgeClass = (status) => {
    const norm = normalizeSprintStatus(status);
    switch (norm) {
      case 'NEW': return 'bg-blue-600 text-white';
      case 'INPROGRESS': return 'bg-[#fd7e14] text-white';
      case 'CLOSED': return 'bg-[#28a745] text-white';
      case 'CANCELLED': return 'bg-[#6c757d] text-white';
      case 'DELETED': return 'bg-[#dc3545] text-white';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const fetchProjectDetails = () => {
    fetch(`${API_BASE}/projects/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setP(data);
        setEditData({
          name: data.name || '',
          customerId: data.customerId || '',
          startDate: data.startDate ? data.startDate.split('T')[0] : '',
          endDate: data.endDate ? data.endDate.split('T')[0] : '',
          billingType: data.billingType || '',
          projectType: data.projectType || '',
          status: data.status || '',
          managerId: data.managerId || '',
          actingManagerId: data.actingManagerId || '',
          plannedEffortHours: data.plannedEffortHours || '',
          salesOrderNumber: data.salesOrderNumber || '',
          overheadPerPersonMonth: data.overheadPerPersonMonth || '',
          description: data.description || ''
        });
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchProjectDetails();

    fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/sprints`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setSprints(data))
      .catch(e => console.error(e));

    fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/consultants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setStaff(data))
      .catch(e => console.error(e));

    fetch(`${API_BASE}/customers`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAllCustomers(data))
      .catch(e => console.error(e));

    fetch(`${API_BASE}/consultants`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setAllConsultants(data))
      .catch(e => console.error(e));
  }, [id, token]);

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!editData.name || !editData.customerId || !editData.managerId) {
      showToast('Project Name, Customer and Manager are required.', 'error');
      return;
    }
    if (editData.startDate && editData.endDate) {
      if (new Date(editData.startDate) > new Date(editData.endDate)) {
        showToast('Start Date must be before or equal to End Date.', 'error');
        return;
      }
    }
    if ((editData.billingType || p.billingType) === 'Billable' && (!editData.salesOrderNumber || !editData.salesOrderNumber.trim())) {
      showToast('Sales Order (SO) Number is required for Billable projects.', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/projects/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editData.name,
          customerId: editData.customerId,
          startDate: editData.startDate || null,
          endDate: editData.endDate || null,
          billingType: editData.billingType,
          projectType: editData.projectType,
          status: editData.status,
          managerId: editData.managerId ? parseInt(editData.managerId) : null,
          actingManagerId: editData.actingManagerId ? parseInt(editData.actingManagerId) : null,
          plannedEffortHours: editData.plannedEffortHours ? parseFloat(editData.plannedEffortHours) : null,
          salesOrderNumber: editData.salesOrderNumber || null,
          overheadPerPersonMonth: editData.overheadPerPersonMonth ? parseFloat(editData.overheadPerPersonMonth) : null,
          description: editData.description || null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update project', 'error');
        return;
      }
      showToast('Project details updated successfully!');
      setIsEditing(false);
      fetchProjectDetails();
    } catch (e) {
      console.error(e);
      showToast('Network error updating project', 'error');
    }
  };

  const handleAddStaff = async () => {
    if (!selectedUnallocatedId) {
      showToast('Please select a consultant first', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/consultants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ consultantId: parseInt(selectedUnallocatedId) })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to staff consultant', 'error');
        return;
      }
      showToast('Consultant staffed successfully');
      setSelectedUnallocatedId('');
      // Refresh staff list
      fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/consultants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setStaff(data))
        .catch(e => console.error(e));
    } catch (e) {
      console.error(e);
      showToast('Network error staffing consultant', 'error');
    }
  };

  const handleRemoveStaff = async (consultantId) => {
    if (!confirm('Are you sure you want to unstaff this consultant from the project?')) return;
    try {
      const res = await fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/consultants/${encodeURIComponent(consultantId)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to unstaff consultant', 'error');
        return;
      }
      showToast('Consultant unstaffed successfully');
      // Refresh staff list
      fetch(`${API_BASE}/projects/${encodeURIComponent(id)}/consultants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setStaff(data))
        .catch(e => console.error(e));
    } catch (e) {
      console.error(e);
      showToast('Network error unstaffing consultant', 'error');
    }
  };

  if (!p) return html`<div class="p-12 text-center text-slate-400">Loading details...</div>`;

  return html`
    <div class="space-y-0">
      <h2 class="text-3xl font-bold text-slate-800 mb-6 font-outfit">View Project</h2>
      
      <!-- Top Customer Details Tab Bar (Visual match refinement) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <button class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800 focus:outline-none">
          Customer Details
        </button>
      </div>

      <!-- Customer Details Content Card -->
      <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm mb-6 flex flex-col select-none">
        <div class="flex flex-col max-w-full">
          <label class="text-sm font-bold text-slate-800 mb-2">Customer<span class="text-red-500">*</span></label>
          <select
            disabled=${!!p.customer && !isEditing}
            value=${isEditing ? editData.customerId : p.customerId}
            onChange=${(e) => setEditData({...editData, customerId: e.target.value})}
            class="w-full px-4 py-2.5 border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-700 cursor-not-allowed' : 'bg-white'}"
            style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
          >
            <option value="">Select Customer</option>
            ${allCustomers.map(cust => html`<option key=${cust.id} value=${cust.id}>${cust.name}</option>`)}
          </select>
        </div>
      </div>

      <!-- Tab Select Switcher (Visual match refinement) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <button
          onClick=${() => setActiveTab('details')}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'details' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'}"
        >
          Project Details
        </button>
        <button
          onClick=${() => setActiveTab('sprints')}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'sprints' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'}"
        >
          Sprints List
        </button>
        <button
          onClick=${() => setActiveTab('consultants')}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'consultants' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'}"
        >
          Consultant List
        </button>
      </div>

      ${activeTab === 'details' ? html`
        
        <!-- Project details fields (Section 5 - Screenshot 2 visual match) -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
          <form onSubmit=${handleSaveProject}>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 select-none">
              
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Project ID<span class="text-red-500">*</span></label>
                <input type="text" readOnly disabled value=${p.id} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Project Name<span class="text-red-500">*</span></label>
                <input 
                  type="text" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.name : p.name} 
                  onChange=${(e) => setEditData({...editData, name: e.target.value})}
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Start Date<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <${DatePicker}
                    value=${editData.startDate}
                    onChange=${(val) => setEditData({...editData, startDate: val})}
                  />
                ` : html`
                  <input type="text" readOnly disabled value=${formatDate(p.startDate)} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">End Date<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <${DatePicker}
                    value=${editData.endDate}
                    onChange=${(val) => setEditData({...editData, endDate: val})}
                  />
                ` : html`
                  <input type="text" readOnly disabled value=${formatDate(p.endDate)} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Billing Type<span class="text-red-500">*</span></label>
                <select 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.billingType : p.billingType} 
                  onChange=${(e) => {
                    const newType = e.target.value;
                    const updated = { ...editData, billingType: newType };
                    if (newType === 'Non-Billable') {
                      updated.salesOrderNumber = '';
                    }
                    setEditData(updated);
                  }}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-700 cursor-not-allowed' : 'bg-white text-slate-800'}"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="Billable">Billable</option>
                  <option value="Non-Billable">Non-Billable</option>
                </select>
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Type<span class="text-red-500">*</span></label>
                <select 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.projectType : p.projectType} 
                  onChange=${(e) => setEditData({...editData, projectType: e.target.value})}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-700 cursor-not-allowed' : 'bg-white text-slate-800'}"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="External">External</option>
                  <option value="Internal">Internal</option>
                  <option value="CSMP">CSMP</option>
                </select>
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Acting Manager</label>
                <select 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.actingManagerId : (p.actingManagerId || '')} 
                  onChange=${(e) => setEditData({...editData, actingManagerId: e.target.value})}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-700 cursor-not-allowed' : 'bg-white text-slate-800'}"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">N/A</option>
                  ${allConsultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
                </select>
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
                <div class="relative">
                  ${isEditing ? html`
                    <select 
                      value=${editData.status} 
                      onChange=${(e) => setEditData({...editData, status: e.target.value})}
                      class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-semibold bg-white text-slate-800"
                      style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                    >
                      <option value="Active">ACTIVE</option>
                      <option value="Inactive">INACTIVE</option>
                      <option value="Closed">CLOSED</option>
                      <option value="Deleted">DELETED</option>
                    </select>
                  ` : html`
                    <div class=${`w-full px-4 py-2.5 rounded text-sm font-bold border ${p.status ? (p.status.toUpperCase() === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : p.status.toUpperCase() === 'INACTIVE' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : p.status.toUpperCase() === 'CLOSED' ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-red-100 text-red-700 border-red-200') : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      ${p.status ? p.status.toUpperCase() : 'ACTIVE'}
                    </div>
                  `}
                  ${isEditing ? html`
                    <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                      <i data-lucide="chevron-down" class="w-4 h-4"></i>
                    </div>
                  ` : null}
                </div>
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Manager <span class="text-red-500">*</span></label>
                <select 
                  disabled=${!isEditing}
                  value=${isEditing ? editData.managerId : (p.managerId || '')} 
                  onChange=${(e) => setEditData({...editData, managerId: e.target.value})}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-700 cursor-not-allowed' : 'bg-white text-slate-800'}"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Manager</option>
                  ${allConsultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
                </select>
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Planned Project Effort (Hours)</label>
                <input 
                  type="number" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  placeholder="Enter Planned Project Effort" 
                  value=${isEditing ? editData.plannedEffortHours : (p.plannedEffortHours || '')} 
                  onChange=${(e) => setEditData({...editData, plannedEffortHours: e.target.value})}
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">
                  Sales Order (SO) Number${(isEditing ? editData.billingType : p.billingType) === 'Billable' ? html`<span class="text-red-500">*</span>` : ''}
                </label>
                <input 
                  type="text" 
                  readOnly=${!isEditing || (isEditing && editData.billingType === 'Non-Billable')} 
                  disabled=${!isEditing || (isEditing && editData.billingType === 'Non-Billable')}
                  placeholder=${(isEditing ? editData.billingType : p.billingType) === 'Non-Billable' ? '(Auto-generated: Non-Billable+counter)' : 'Enter Sales Order (SO) Number'} 
                  value=${(isEditing ? editData.billingType : p.billingType) === 'Non-Billable' ? (isEditing ? '(Auto-generated: Non-Billable+counter)' : (p.salesOrderNumber || '')) : (isEditing ? editData.salesOrderNumber : (p.salesOrderNumber || ''))} 
                  onChange=${(e) => setEditData({...editData, salesOrderNumber: e.target.value})}
                  class=${(!isEditing || (isEditing && editData.billingType === 'Non-Billable')) ? "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" : "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"} 
                />
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Overhead Per Person Per Month(INR)</label>
                <input 
                  type="number" 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  placeholder="Enter Overhead Per Person Per Month(INR)" 
                  value=${isEditing ? editData.overheadPerPersonMonth : (p.overheadPerPersonMonth || '')} 
                  onChange=${(e) => setEditData({...editData, overheadPerPersonMonth: e.target.value})}
                  class=${isEditing ? "w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none"} 
                />
              </div>

              <div class="flex flex-col md:col-span-2">
                <label class="text-sm font-bold text-slate-800 mb-1">Description</label>
                <textarea 
                  readOnly=${!isEditing} 
                  disabled=${!isEditing}
                  placeholder="Enter Description" 
                  value=${isEditing ? editData.description : (p.description || '')}
                  onChange=${(e) => setEditData({...editData, description: e.target.value})}
                  class=${isEditing ? "w-full px-4 py-3 bg-white border border-slate-200 text-slate-800 rounded text-sm h-24 focus:outline-none resize-none focus:ring-2 focus:ring-[#007bff]/20" : "w-full px-4 py-3 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm h-24 focus:outline-none resize-none cursor-not-allowed"}
                ></textarea>
              </div>
            </div>

            <!-- Action buttons bottom right -->
            <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end space-x-3">
              ${isEditing ? html`
                <div key="edit-actions" class="flex space-x-3">
                  <button type="submit" class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✓ Save</span>
                  </button>
                  <button type="button" onClick=${() => setIsEditing(false)} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✗ Cancel</span>
                  </button>
                </div>
              ` : html`
                <div key="view-actions" class="flex space-x-3">
                  ${(activeRole === 'PMO' || activeRole === 'Manager') && html`
                    <button type="button" onClick=${() => setIsEditing(true)} class="px-5 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <i data-lucide="edit" class="w-4 h-4"></i>
                      <span>Edit</span>
                    </button>
                  `}
                  <button type="button" onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✖ Cancel</span>
                  </button>
                </div>
              `}
            </div>
          </form>
        </div>

      ` : activeTab === 'sprints' ? html`
        
        <!-- Project Sprints table (Section 6 - Screenshot 1 visual match) -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm flex flex-col overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-center border-collapse select-none">
              <thead>
                <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Sprint ID</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Customer ID</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Sprint Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Start Date</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">End Date</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Status</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${paginatedSprints.length === 0 ? html`
                  <tr>
                    <td colSpan="7" class="p-8 text-center text-sm text-slate-400 font-medium">No sprints defined for this project</td>
                  </tr>
                ` : paginatedSprints.map((s, index) => html`
                  <tr key=${s.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[120px] mx-auto leading-relaxed font-semibold">${s.sprintCode}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${p.customer.id}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[200px] mx-auto leading-relaxed">${s.name}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(s.startDate)}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(s.endDate)}</td>
                    <td class="px-6 py-5 text-center align-middle">
                      <span class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm inline-block ${getSprintStatusBadgeClass(s.status)}">
                        ${normalizeSprintStatus(s.status)}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-center align-middle">
                      <button onClick=${() => onViewDetail('sprint', s.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm">
                        <i data-lucide="eye" class="w-4 h-4"></i>
                      </button>
                    </td>
                  </tr>
                `)}
              </tbody>
            </table>
          </div>

          <!-- Pagination (Screenshot 1 bottom right) -->
          <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center select-none text-sm font-semibold text-slate-500 space-x-3">
            <button
              onClick=${() => setCurrentSprintPage(pg => Math.max(pg - 1, 1))}
              disabled=${currentSprintPage === 1}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Previous
            </button>
            <span class="text-slate-800 font-medium">Page ${currentSprintPage} of ${totalSprintPages}</span>
            <button
              onClick=${() => setCurrentSprintPage(pg => Math.min(pg + 1, totalSprintPages))}
              disabled=${currentSprintPage === totalSprintPages}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Next
            </button>
          </div>

          <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end">
            <button onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✖ Cancel</span>
            </button>
          </div>

        </div>

      ` : html`
        
        <!-- Project staffing consultants (Section 7 - Screenshot 3 visual match) -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm flex flex-col overflow-hidden">
          ${isEditing && activeRole === 'PMO' && html`
            <!-- Search dropdown selector and + Add Staff button -->
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 flex gap-4 items-end select-none">
              <div class="flex flex-col flex-1">
                <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Select Unallocated Consultant</label>
                <select
                  value=${selectedUnallocatedId}
                  onChange=${(e) => setSelectedUnallocatedId(e.target.value)}
                  class="bg-white border border-slate-200 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-lg focus:outline-none appearance-none w-full"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Consultant to Staff...</option>
                  ${allConsultants
                    .filter(c => !staff.some(s => s.id === c.id))
                    .map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName} (${c.designation})</option>`)
                  }
                </select>
              </div>
              <button type="button" onClick=${handleAddStaff} class="px-6 py-2.5 bg-[#007bff] hover:bg-blue-700 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all text-xs flex items-center space-x-1 active:scale-[0.98]">
                <span>+ Add Staff</span>
              </button>
            </div>
          `}

          <div class="overflow-x-auto">
            <table class="w-full text-center border-collapse select-none">
              <thead>
                <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Email ID</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">First Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Last Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Designation</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Department</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Status</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${paginatedStaff.length === 0 ? html`
                  <tr>
                    <td colSpan="7" class="p-8 text-center text-sm text-slate-400 font-medium">No staffing allocated to this project</td>
                  </tr>
                ` : paginatedStaff.map((c, index) => html`
                  <tr key=${c.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                    <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${c.email}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.firstName}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.lastName}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[120px] mx-auto leading-relaxed">${c.designation}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.department}</td>
                    <td class="px-6 py-5 text-center align-middle">
                      <span class="bg-[#28a745] text-white text-[10px] font-bold px-3 py-1 rounded tracking-wide uppercase">
                        ${c.status.toUpperCase()}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-center align-middle space-x-2">
                      <button onClick=${() => onViewDetail('consultant', c.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm">
                        <i data-lucide="eye" class="w-4 h-4"></i>
                      </button>
                      ${isEditing && activeRole === 'PMO' && html`
                        <button onClick=${() => handleRemoveStaff(c.id)} class="bg-[#dc3545] hover:bg-red-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm">
                          <i data-lucide="trash" class="w-4 h-4"></i>
                        </button>
                      `}
                    </td>
                  </tr>
                `)}
              </tbody>
            </table>
          </div>

          <!-- Pagination (Screenshot 3 bottom right) -->
          <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center select-none text-sm font-semibold text-slate-500 space-x-3">
            <button
              onClick=${() => setCurrentStaffPage(pg => Math.max(pg - 1, 1))}
              disabled=${currentStaffPage === 1}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Previous
            </button>
            <span class="text-slate-800 font-medium">Page ${currentStaffPage} of ${totalStaffPages}</span>
            <button
              onClick=${() => setCurrentStaffPage(pg => Math.min(pg + 1, totalStaffPages))}
              disabled=${currentStaffPage === totalStaffPages}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Next
            </button>
          </div>

          <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end">
            <button onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✖ Cancel</span>
            </button>
          </div>

        </div>
      `}
    </div>
  `;
}

// --- MODULE: SPRINT DETAIL VIEW (TABBED - VISUAL MATCH) ---
function SprintDetailView({ id, token, activeRole, activeTab, setActiveTab, onBack, onViewDetail, showToast }) {
  const [sprint, setSprint] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    sprintCode: '',
    name: '',
    startDate: '',
    endDate: '',
    status: '',
    description: '',
    plannedEffort: '',
    ownerId: ''
  });
  const [consultants, setConsultants] = useState([]);

  // Pagination for Sprint Tasks
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchSprintDetails = () => {
    fetch(`${API_BASE}/sprints/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setSprint(data);
        setEditData({
          sprintCode: data.sprintCode || '',
          name: data.name || '',
          startDate: data.startDate ? data.startDate.split('T')[0] : '',
          endDate: data.endDate ? data.endDate.split('T')[0] : '',
          status: data.status || 'Open',
          description: data.description || '',
          plannedEffort: data.plannedEffort !== null && data.plannedEffort !== undefined ? data.plannedEffort : '',
          ownerId: data.ownerId || ''
        });
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchSprintDetails();

    // Fetch tasks mapping
    fetch(`${API_BASE}/sprints/${encodeURIComponent(id)}/tasks`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setTasks(data))
      .catch(e => console.error(e));

    // Fetch consultants for owner dropdown
    fetch(API_BASE + '/consultants', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(res => res.json())
      .then(data => setConsultants(data))
      .catch(e => console.error(e));
  }, [id, token]);

  const handleSaveSprint = async () => {
    if (!editData.name || !editData.sprintCode) {
      showToast('Sprint Name and Sprint ID are required', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/sprints/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          sprintCode: editData.sprintCode,
          name: editData.name,
          startDate: editData.startDate || null,
          endDate: editData.endDate || null,
          status: editData.status,
          description: editData.description,
          plannedEffort: editData.plannedEffort,
          ownerId: editData.ownerId
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update sprint', 'error');
        return;
      }
      showToast('Sprint updated successfully');
      setIsEditing(false);
      fetchSprintDetails();
    } catch (e) {
      console.error(e);
      showToast('Network error updating sprint', 'error');
    }
  };

  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return tasks.slice(start, start + itemsPerPage);
  }, [tasks, currentPage]);

  const totalPages = Math.ceil(tasks.length / itemsPerPage) || 1;

  // Date Formatting Helpers
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const normalizeSprintStatus = (status) => {
    if (!status) return 'NEW';
    const s = status.trim().toUpperCase().replace(/\s+/g, '');
    if (s === 'OPEN' || s === 'INPROGRESS' || s === 'IN PROGRESS') return 'INPROGRESS';
    if (s === 'CLOSED') return 'CLOSED';
    if (s === 'NEW') return 'NEW';
    if (s === 'CANCELLED') return 'CANCELLED';
    if (s === 'DELETED') return 'DELETED';
    return s;
  };

  if (!sprint) return html`<div class="p-12 text-center text-slate-400">Loading details...</div>`;

  const ownerName = sprint.project.manager ? `${sprint.project.manager.firstName} ${sprint.project.manager.lastName}` : 'N/A';

  return html`
    <div class="space-y-0">
      <h2 class="text-3xl font-bold text-slate-800 mb-6 font-outfit">View Sprint</h2>
      
      <!-- Top Project Details Tab Bar (Visual match refinement) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <button class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800 focus:outline-none">
          Project Details
        </button>
      </div>

      <!-- Project Details Content Card -->
      <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm mb-6 select-none">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <div class="flex flex-col">
            <label class="text-sm font-bold text-slate-800 mb-2">Customer Name<span class="text-red-500">*</span></label>
            <select disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
              <option>${sprint.project.customer.name}</option>
            </select>
          </div>
          <div class="flex flex-col">
            <label class="text-sm font-bold text-slate-800 mb-2">Project Name<span class="text-red-500">*</span></label>
            <select disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
              <option>${sprint.project.name}</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Tab Select Switcher (Visual match refinement) -->
      <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none rounded-t-2xl shadow-sm">
        <button
          onClick=${() => setActiveTab('details')}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'details' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'}"
        >
          Sprint Details
        </button>
        <button
          onClick=${() => setActiveTab('sprints')}
          class="px-6 py-3 font-semibold text-sm rounded-t-lg transition-all focus:outline-none ${activeTab === 'sprints' ? 'bg-white text-slate-800' : 'bg-transparent text-white hover:bg-white/10'}"
        >
          Tasks List
        </button>
      </div>

      ${activeTab === 'details' ? html`
        
        <!-- Sprint Details Tab content card -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-8 shadow-sm flex flex-col">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 select-none">
              
              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Sprint ID<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <input 
                    key="sprint-code-edit"
                    type="text" 
                    value=${editData.sprintCode} 
                    onInput=${(e) => setEditData({...editData, sprintCode: e.target.value})}
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
                  />
                ` : html`
                  <input key="sprint-code-view" type="text" readOnly disabled value=${sprint.sprintCode} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Sprint Name<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <input 
                    key="sprint-name-edit"
                    type="text" 
                    value=${editData.name} 
                    onInput=${(e) => setEditData({...editData, name: e.target.value})}
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" 
                  />
                ` : html`
                  <input key="sprint-name-view" type="text" readOnly disabled value=${sprint.name} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Start Date<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <${DatePicker}
                    value=${editData.startDate}
                    onChange=${(val) => setEditData({...editData, startDate: val})}
                  />
                ` : html`
                  <input key="sprint-startdate-view" type="text" readOnly disabled value=${formatDate(sprint.startDate)} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">End Date<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <${DatePicker}
                    value=${editData.endDate}
                    onChange=${(val) => setEditData({...editData, endDate: val})}
                  />
                ` : html`
                  <input key="sprint-enddate-view" type="text" readOnly disabled value=${formatDate(sprint.endDate)} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Owner</label>
                ${isEditing ? html`
                  <select 
                    key="sprint-owner-edit"
                    value=${editData.ownerId} 
                    onChange=${(e) => setEditData({...editData, ownerId: e.target.value})}
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-semibold"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%234a5568%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="">Select Owner</option>
                    ${consultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
                  </select>
                ` : html`
                  <input key="sprint-owner-view" type="text" readOnly disabled value=${sprint.owner ? sprint.owner.firstName + ' ' + sprint.owner.lastName : ownerName} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
                ${isEditing ? html`
                  <select 
                    key="sprint-status-edit"
                    value=${editData.status} 
                    onChange=${(e) => setEditData({...editData, status: e.target.value})}
                    class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-semibold"
                    style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%234a5568%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                  >
                    <option value="NEW">NEW</option>
                    <option value="INPROGRESS">INPROGRESS</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="DELETED">DELETED</option>
                  </select>
                ` : html`
                  <select key="sprint-status-view" disabled class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none appearance-none font-semibold text-slate-700" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%234a5568%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}>
                    <option>${normalizeSprintStatus(sprint.status)}</option>
                  </select>
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Planned Effort</label>
                ${isEditing ? html`
                  <input key="sprint-pe-edit" type="number" step="0.1" value=${editData.plannedEffort} onInput=${(e) => setEditData({...editData, plannedEffort: e.target.value})} placeholder="Enter Planned Effort" class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" />
                ` : html`
                  <input key="sprint-pe-view" type="text" readOnly disabled value=${sprint.plannedEffort ? sprint.plannedEffort + ' Hours' : ''} placeholder="Enter Planned Effort" class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
                `}
              </div>

              <div class="flex flex-col">
                <label class="text-sm font-bold text-slate-800 mb-1">Actual Effort</label>
                <input type="text" readOnly disabled placeholder="Enter Actual Effort" value=${sprint.actualEffortHours ? sprint.actualEffortHours + ' Hours' : ''} class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
              </div>

              <div class="flex flex-col md:col-span-2">
                <label class="text-sm font-bold text-slate-800 mb-1">Description</label>
                ${isEditing ? html`
                  <textarea key="sprint-desc-edit" value=${editData.description} onInput=${(e) => setEditData({...editData, description: e.target.value})} placeholder="Enter Description" class="w-full px-4 py-3 bg-white border border-slate-200 text-slate-800 rounded text-sm h-24 focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 resize-none"></textarea>
                ` : html`
                  <textarea key="sprint-desc-view" readOnly disabled placeholder="Enter Description" value=${sprint.description || ''} class="w-full px-4 py-3 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm h-24 focus:outline-none resize-none cursor-not-allowed"></textarea>
                `}
              </div>
            </div>

            <!-- Action buttons bottom right -->
            <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end space-x-3">
              ${isEditing ? html`
                <div key="sprint-edit-actions" class="flex space-x-3">
                  <button type="button" onClick=${handleSaveSprint} class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✓ Save</span>
                  </button>
                  <button type="button" onClick=${() => { setIsEditing(false); fetchSprintDetails(); }} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✗ Cancel</span>
                  </button>
                </div>
              ` : html`
                <div key="sprint-view-actions" class="flex space-x-3">
                  ${(activeRole === 'PMO' || activeRole === 'Manager') && html`
                    <button type="button" onClick=${() => setIsEditing(true)} class="px-5 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 5 4 4"></path></svg>
                      <span>Edit</span>
                    </button>
                  `}
                  <button type="button" onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✖ Cancel</span>
                  </button>
                </div>
              `}
            </div>
        </div>

      ` : html`
        
        <!-- Sprint Tasks list table -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm flex flex-col overflow-hidden">
          ${isAddingTask ? html`
            <${AddTaskForm} 
              token=${token} 
              onBack=${() => setIsAddingTask(false)} 
              onSuccess=${() => { 
                setIsAddingTask(false); 
                fetch(API_BASE + '/sprints/' + encodeURIComponent(id) + '/tasks', { headers: { 'Authorization': 'Bearer ' + token } })
                  .then(res => res.json())
                  .then(data => setTasks(data));
              }} 
              showToast=${showToast}
              prefilledCustomer=${sprint.project.customer}
              prefilledProject=${sprint.project}
              prefilledSprint=${sprint}
            />
          ` : html`
          <div class="flex justify-end mb-4">
            ${(activeRole === 'PMO' || activeRole === 'Manager') && html`
              <button onClick=${() => setIsAddingTask(true)} class="px-4 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-xs rounded shadow flex items-center space-x-1.5 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                <span>Add Task</span>
              </button>
            `}
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-center border-collapse select-none">
              <thead>
                <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Task ID</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Sprint</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Task Name</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Start Date</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">End Date</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Task Status</th>
                  <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${paginatedTasks.length === 0 ? html`
                  <tr>
                    <td colSpan="7" class="p-8 text-center text-sm text-slate-400 font-medium">No tasks defined for this sprint</td>
                  </tr>
                ` : paginatedTasks.map((t, index) => html`
                  <tr key=${t.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                    <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${t.taskCode || `T${t.id}`}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[200px] mx-auto leading-relaxed font-semibold">${sprint.name}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[200px] mx-auto leading-relaxed">${t.name}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(t.startDate)}</td>
                    <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(t.endDate)}</td>
                    <td class="px-6 py-5 text-center align-middle">
                      <span class="${t.status.toUpperCase() === 'IN PROGRESS' ? 'bg-[#ff9f00]' : t.status.toUpperCase() === 'TO DO' ? 'bg-[#007bff]' : 'bg-[#28a745]'} text-white text-[10px] font-bold px-3 py-1 rounded tracking-wide uppercase leading-relaxed inline-block">
                        ${t.status.toUpperCase()}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-center align-middle">
                      <button onClick=${() => onViewDetail('task', t.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                      </button>
                    </td>
                  </tr>
                `)}
              </tbody>
            </table>
          </div>
          `}

          <!-- Pagination -->
          <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center select-none text-sm font-semibold text-slate-500 space-x-3">
            <button
              onClick=${() => setCurrentPage(pg => Math.max(pg - 1, 1))}
              disabled=${currentPage === 1}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Previous
            </button>
            <span class="text-slate-800 font-medium">Page ${currentPage} of ${totalPages}</span>
            <button
              onClick=${() => setCurrentPage(pg => Math.min(pg + 1, totalPages))}
              disabled=${currentPage === totalPages}
              class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
            >
              Next
            </button>
          </div>

          <div class="mt-6 border-t border-slate-100 pt-5 flex justify-end">
            <button onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
              <span>✖ Cancel</span>
            </button>
          </div>

        </div>
      `}
    </div>
  `;
}

// --- MODULE: SPRINTS LIST VIEW ---
function SprintsListView({ token, activeRole, onViewDetail, openAddSprintModal }) {
  const [list, setList] = useState([]);
  
  // Filter States
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchFilterBy, setSearchFilterBy] = useState('Search All');
  const [searchQuery, setSearchQuery] = useState('');

  // Applied Filter States
  const [appliedStatus, setAppliedStatus] = useState('ALL');
  const [appliedSearchBy, setAppliedSearchBy] = useState('Search All');
  const [appliedQuery, setAppliedQuery] = useState('');

  // Pagination States
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [goToPageInput, setGoToPageInput] = useState('');

  const fetchSprints = () => {
    fetch(`${API_BASE}/sprints`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setList(data))
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchSprints();
  }, [token]);

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const normalizeSprintStatus = (status) => {
    if (!status) return 'NEW';
    const s = status.trim().toUpperCase().replace(/\s+/g, '');
    if (s === 'OPEN' || s === 'INPROGRESS' || s === 'IN PROGRESS') return 'INPROGRESS';
    if (s === 'CLOSED') return 'CLOSED';
    if (s === 'NEW') return 'NEW';
    if (s === 'CANCELLED') return 'CANCELLED';
    if (s === 'DELETED') return 'DELETED';
    return s;
  };

  const handleSearch = () => {
    setAppliedStatus(statusFilter);
    setAppliedSearchBy(searchFilterBy);
    setAppliedQuery(searchQuery);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setStatusFilter('ALL');
    setSearchFilterBy('Search All');
    setSearchQuery('');
    setAppliedStatus('ALL');
    setAppliedSearchBy('Search All');
    setAppliedQuery('');
    setCurrentPage(1);
    setGoToPageInput('');
  };

  const filteredList = useMemo(() => {
    return list.filter(s => {
      // 1. Status Filter Match
      if (appliedStatus !== 'ALL') {
        const norm = normalizeSprintStatus(s.status);
        if (norm !== appliedStatus) return false;
      }

      // 2. Query Match
      if (appliedQuery.trim() !== '') {
        const query = appliedQuery.toLowerCase().trim();
        const sprintIdVal = (s.sprintCode || ('S' + s.id)).toLowerCase();
        const projectNameVal = (s.project?.id || '').toLowerCase(); // project.id represents project code/name
        const sprintNameVal = (s.name || '').toLowerCase();
        const startDateVal = formatDateDMY(s.startDate).toLowerCase();
        const endDateVal = formatDateDMY(s.endDate).toLowerCase();
        const statusVal = normalizeSprintStatus(s.status).toLowerCase();

        switch (appliedSearchBy) {
          case 'Sprint ID':
            return sprintIdVal.includes(query);
          case 'Project Name':
            return projectNameVal.includes(query);
          case 'Sprint Name':
            return sprintNameVal.includes(query);
          case 'Start Date':
            return startDateVal.includes(query);
          case 'End Date':
            return endDateVal.includes(query);
          case 'Status':
            return statusVal.includes(query);
          case 'Search All':
          default:
            return sprintIdVal.includes(query) ||
                   projectNameVal.includes(query) ||
                   sprintNameVal.includes(query) ||
                   startDateVal.includes(query) ||
                   endDateVal.includes(query) ||
                   statusVal.includes(query);
        }
      }
      return true;
    });
  }, [list, appliedStatus, appliedSearchBy, appliedQuery]);

  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const paginatedList = useMemo(() => {
    const start = (activePage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, activePage, itemsPerPage]);

  const renderStatusBadge = (status) => {
    const norm = normalizeSprintStatus(status);
    let classes = '';
    switch (norm) {
      case 'NEW':
        classes = 'bg-blue-600 text-white';
        break;
      case 'INPROGRESS':
        classes = 'bg-[#fd7e14] text-white';
        break;
      case 'CLOSED':
        classes = 'bg-[#28a745] text-white';
        break;
      case 'CANCELLED':
        classes = 'bg-[#6c757d] text-white';
        break;
      case 'DELETED':
        classes = 'bg-[#dc3545] text-white';
        break;
      default:
        classes = 'bg-slate-100 text-slate-600';
    }
    return html`
      <span class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm inline-block ${classes}">
        ${norm}
      </span>
    `;
  };

  return html`
    <div class="space-y-4 select-none">
      
      <!-- Top header + Add button -->
      <div class="flex justify-between items-center mb-2">
        <h1 class="text-2xl font-bold text-slate-800 font-outfit">List of Sprints</h1>
        ${activeRole === 'Manager' && html`
          <button onClick=${openAddSprintModal} class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>Add Sprint</span>
          </button>
        `}
      </div>

      <!-- Filters Bar -->
      <div class="bg-[#f8f9fa] border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700 select-none">
        <div class="flex items-center space-x-2">
          <span>Status</span>
          <select value=${statusFilter} onChange=${e => setStatusFilter(e.target.value)} class="bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-semibold appearance-none pr-8 relative" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}>
            <option value="ALL">ALL</option>
            <option value="NEW">NEW</option>
            <option value="INPROGRESS">INPROGRESS</option>
            <option value="CLOSED">CLOSED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="DELETED">DELETED</option>
          </select>
        </div>

        <div class="flex items-center space-x-2">
          <span>Search Filter By</span>
          <select value=${searchFilterBy} onChange=${e => setSearchFilterBy(e.target.value)} class="bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-semibold appearance-none pr-8" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}>
            <option value="Search All">Search All</option>
            <option value="Sprint ID">Sprint ID</option>
            <option value="Project Name">Project Name</option>
            <option value="Sprint Name">Sprint Name</option>
            <option value="Start Date">Start Date</option>
            <option value="End Date">End Date</option>
            <option value="Status">Status</option>
          </select>
        </div>

        <div class="flex-1 min-w-[150px]">
          <input type="text" value=${searchQuery} onChange=${e => setSearchQuery(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') handleSearch(); }} placeholder="Search" class="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium" />
        </div>

        <div class="flex items-center space-x-2">
          <button onClick=${handleSearch} class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
            <span>Search</span>
          </button>
          <button onClick=${handleReset} class="px-4 py-2.5 bg-[#ffc107] hover:bg-yellow-500 text-white font-bold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M3 21v-5h5"></path></svg>
            <span>Reset</span>
          </button>
        </div>
      </div>

      <!-- Table View -->
      <div class="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider">
                <th class="px-6 py-4">Sprint ID</th>
                <th class="px-6 py-4">Project Name</th>
                <th class="px-6 py-4">Sprint Name</th>
                <th class="px-6 py-4">Start Date</th>
                <th class="px-6 py-4">End Date</th>
                <th class="px-6 py-4">Status</th>
                <th class="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${paginatedList.length === 0 ? html`
                <tr>
                  <td colSpan="7" class="p-8 text-center text-sm text-slate-400 font-medium bg-white">No sprints match the criteria</td>
                </tr>
              ` : paginatedList.map((s, index) => html`
                <tr key=${s.id} class="text-slate-700 hover:bg-slate-50 transition-all font-semibold ${index % 2 === 0 ? 'bg-[#f8f9fa]' : 'bg-white'}">
                  <td class="px-6 py-4 font-bold text-slate-800">${s.sprintCode || 'S' + s.id}</td>
                  <td class="px-6 py-4 text-slate-800">${s.project?.id || 'N/A'}</td>
                  <td class="px-6 py-4 font-medium text-slate-600">${s.name}</td>
                  <td class="px-6 py-4 text-slate-500">${formatDateDMY(s.startDate)}</td>
                  <td class="px-6 py-4 text-slate-500">${formatDateDMY(s.endDate)}</td>
                  <td class="px-6 py-4">${renderStatusBadge(s.status)}</td>
                  <td class="px-6 py-4">
                    <button onClick=${() => onViewDetail('sprint', s.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm" title="View Sprint">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        <div class="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 select-none text-[11px] font-semibold text-slate-500">
          <div></div>
          <div class="flex items-center space-x-4">
            <div class="flex items-center space-x-1.5">
              <span>Show rows:</span>
              <select value=${itemsPerPage} onChange=${e => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }} class="bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none">
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
            <div class="flex items-center space-x-1.5">
              <span>Go to:</span>
              <input type="number" min="1" max=${totalPages} value=${goToPageInput} onInput=${e => setGoToPageInput(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { const p = parseInt(goToPageInput); if (p >= 1 && p <= totalPages) setCurrentPage(p); } }} class="w-12 bg-white border border-slate-300 rounded px-2 py-1 text-center focus:outline-none font-bold" />
            </div>
            <div>
              Showing ${filteredList.length === 0 ? 0 : (activePage - 1) * itemsPerPage + 1} - ${Math.min(activePage * itemsPerPage, filteredList.length)} of ${filteredList.length}
            </div>
            <div class="flex items-center space-x-1 font-bold">
              <button onClick=${() => setCurrentPage(1)} disabled=${activePage === 1} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">First</button>
              <button onClick=${() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled=${activePage === 1} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Previous</button>
              
              <!-- Page Buttons -->
              ${Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = activePage;
                if (activePage <= 3) {
                  pageNum = i + 1;
                } else if (activePage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = activePage - 2 + i;
                }
                if (pageNum < 1 || pageNum > totalPages) return null;
                return pageNum;
              }).filter(Boolean).map(pageNum => html`
                <button key=${pageNum} onClick=${() => setCurrentPage(pageNum)} class="px-3 py-1.5 border rounded ${activePage === pageNum ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}">
                  ${pageNum}
                </button>
              `)}

              <button onClick=${() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled=${activePage === totalPages} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Next</button>
              <button onClick=${() => setCurrentPage(totalPages)} disabled=${activePage === totalPages} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Last</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// --- MODULE: ADD TASK FORM (FULL VIEW) ---
function AddTaskForm({ token, onBack, onSuccess, showToast, prefilledCustomer, prefilledProject, prefilledSprint }) {
  const [formData, setFormData] = useState({
    name: '',
    taskType: 'External',
    billingType: 'Billable',
    startDate: '',
    endDate: '',
    actualStartDate: '',
    actualEndDate: '',
    plannedStartDate: '',
    plannedEndDate: '',
    plannedEffort: '',
    actualEffort: '',
    totalEffort: '',
    completedEffort: '',
    priority: '',
    status: 'TO DO',
    description: '',
    category: '',
    customerId: prefilledCustomer?.id || '',
    projectId: prefilledProject?.id || '',
    sprintId: prefilledSprint?.id || ''
  });

  const [customers, setCustomers] = useState(prefilledCustomer ? [prefilledCustomer] : []);
  const [projects, setProjects] = useState(prefilledProject ? [prefilledProject] : []);
  const [sprints, setSprints] = useState(prefilledSprint ? [prefilledSprint] : []);

  useEffect(() => {
    if (!prefilledCustomer) {
      fetch(`${API_BASE}/customers`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => setCustomers(data));
    }
    if (!prefilledProject) {
      fetch(`${API_BASE}/projects`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => setProjects(data));
    }
  }, [token, prefilledCustomer, prefilledProject]);

  useEffect(() => {
    if (!prefilledSprint && formData.projectId) {
      fetch(`${API_BASE}/projects/${encodeURIComponent(formData.projectId)}/sprints`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => setSprints(data));
    } else if (!prefilledSprint) {
      setSprints([]);
    }
  }, [formData.projectId, token, prefilledSprint]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.projectId) {
      showToast('Task Name and Project are required', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name,
          projectId: formData.projectId,
          sprintId: formData.sprintId ? parseInt(formData.sprintId) : null,
          startDate: formData.startDate || null,
          endDate: formData.endDate || null,
          taskType: formData.taskType,
          billingType: formData.billingType,
          actualStartDate: formData.actualStartDate || null,
          actualEndDate: formData.actualEndDate || null,
          plannedStartDate: formData.plannedStartDate || null,
          plannedEndDate: formData.plannedEndDate || null,
          plannedEffort: formData.plannedEffort ? parseFloat(formData.plannedEffort) : 0,
          actualEffort: formData.actualEffort ? parseFloat(formData.actualEffort) : 0,
          totalEffort: formData.totalEffort ? parseFloat(formData.totalEffort) : 0,
          completedEffort: formData.completedEffort ? parseFloat(formData.completedEffort) : 0,
          priority: formData.priority,
          status: formData.status,
          description: formData.description,
          category: formData.category
        })
      });
      if (res.ok) {
        showToast('Task created successfully');
        onSuccess();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to create task', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    }
  };

  const CSS_INPUT = "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20";
  const CSS_SELECT_CHEVRON = { backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%234a5568%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' };

  return html`
    <div class="space-y-6 select-none">
      <div class="flex justify-between items-center border-b border-slate-100 pb-4">
        <h2 class="text-3xl font-bold font-outfit text-slate-800">Add Task</h2>
      </div>

      <div class="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div class="bg-[#007bff] text-white px-6 py-3 font-bold text-base tracking-wide flex items-center">
          Project Details
        </div>
        <div class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Customer<span class="text-red-500">*</span></label>
              <select disabled=${!!prefilledCustomer} value=${formData.customerId} onChange=${e => setFormData({...formData, customerId: e.target.value})} class="${CSS_INPUT} appearance-none ${prefilledCustomer ? 'bg-[#eef2f6] cursor-not-allowed' : ''}" style=${CSS_SELECT_CHEVRON}>
                <option value="">Select Customer</option>
                ${customers.map(c => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}
              </select>
            </div>
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Project<span class="text-red-500">*</span></label>
              <select disabled=${!!prefilledProject} value=${formData.projectId} onChange=${e => setFormData({...formData, projectId: e.target.value})} class="${CSS_INPUT} appearance-none ${prefilledProject ? 'bg-[#eef2f6] cursor-not-allowed' : ''}" style=${CSS_SELECT_CHEVRON}>
                <option value="">Select Project</option>
                ${projects.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
              </select>
            </div>
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Sprint</label>
              <select disabled=${!!prefilledSprint} value=${formData.sprintId} onChange=${e => setFormData({...formData, sprintId: e.target.value})} class="${CSS_INPUT} appearance-none ${prefilledSprint ? 'bg-[#eef2f6] cursor-not-allowed' : ''}" style=${CSS_SELECT_CHEVRON}>
                <option value="">No Sprint</option>
                ${sprints.map(s => html`<option key=${s.id} value=${s.id}>${s.name}</option>`)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white border border-slate-200 rounded-lg shadow-sm">
        <div class="bg-[#007bff] text-white px-6 py-3 font-bold text-base tracking-wide flex items-center rounded-t-lg">
          Task Details
        </div>
        <div class="p-6">
          <form onSubmit=${handleSubmit}>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task ID</label>
                <input type="text" readOnly disabled placeholder="Auto-generated" class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Name<span class="text-red-500">*</span></label>
                <input type="text" required value=${formData.name} onChange=${e => setFormData({...formData, name: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Type<span class="text-red-500">*</span></label>
                <select value=${formData.taskType} onChange=${e => setFormData({...formData, taskType: e.target.value})} class="${CSS_INPUT} appearance-none" style=${CSS_SELECT_CHEVRON}>
                  <option value="External">External</option>
                  <option value="Internal">Internal</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Billing Type<span class="text-red-500">*</span></label>
                <select value=${formData.billingType} onChange=${e => setFormData({...formData, billingType: e.target.value})} class="${CSS_INPUT} appearance-none" style=${CSS_SELECT_CHEVRON}>
                  <option value="Billable">Billable</option>
                  <option value="Non-Billable">Non-Billable</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Start Date</label>
                <${DatePicker} value=${formData.startDate} onChange=${val => setFormData({...formData, startDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">End Date</label>
                <${DatePicker} value=${formData.endDate} onChange=${val => setFormData({...formData, endDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual Start Date</label>
                <${DatePicker} value=${formData.actualStartDate} onChange=${val => setFormData({...formData, actualStartDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual End Date</label>
                <${DatePicker} value=${formData.actualEndDate} onChange=${val => setFormData({...formData, actualEndDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned Start Date</label>
                <${DatePicker} value=${formData.plannedStartDate} onChange=${val => setFormData({...formData, plannedStartDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned End Date</label>
                <${DatePicker} value=${formData.plannedEndDate} onChange=${val => setFormData({...formData, plannedEndDate: val})} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned Effort</label>
                <input type="number" step="0.1" value=${formData.plannedEffort} onChange=${e => setFormData({...formData, plannedEffort: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual Effort</label>
                <input type="number" step="0.1" value=${formData.actualEffort} onChange=${e => setFormData({...formData, actualEffort: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Total Effort</label>
                <input type="number" step="0.1" value=${formData.totalEffort} onChange=${e => setFormData({...formData, totalEffort: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Completed Effort</label>
                <input type="number" step="0.1" value=${formData.completedEffort} onChange=${e => setFormData({...formData, completedEffort: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Priority</label>
                <input type="text" value=${formData.priority} onChange=${e => setFormData({...formData, priority: e.target.value})} class=${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Status<span class="text-red-500">*</span></label>
                <select value=${formData.status} onChange=${e => setFormData({...formData, status: e.target.value})} class="${CSS_INPUT} appearance-none" style=${CSS_SELECT_CHEVRON}>
                  <option value="TO DO">TO DO</option>
                  <option value="IN PROGRESS">IN PROGRESS</option>
                  <option value="DONE">DONE</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="HOLD">HOLD</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Description</label>
                <textarea value=${formData.description} onChange=${e => setFormData({...formData, description: e.target.value})} class="${CSS_INPUT} h-24 resize-none"></textarea>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Category</label>
                <input type="text" value=${formData.category} onChange=${e => setFormData({...formData, category: e.target.value})} class=${CSS_INPUT} />
              </div>
            </div>
            
            <div class="mt-8 border-t border-slate-100 pt-5 flex justify-end space-x-3">
              <button type="submit" class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all">
                <span>✓ Save</span>
              </button>
              <button type="button" onClick=${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all">
                <span>✗ Cancel</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

// --- MODULE: TASKS LIST VIEW ---
function TasksListView({ token, activeRole, onViewDetail, openAddTaskModal, showToast }) {
  const [list, setList] = useState([]);
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Filter States
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchFilterBy, setSearchFilterBy] = useState('Search All');
  const [searchQuery, setSearchQuery] = useState('');

  // Applied Filter States
  const [appliedStatus, setAppliedStatus] = useState('ALL');
  const [appliedSearchBy, setAppliedSearchBy] = useState('Search All');
  const [appliedQuery, setAppliedQuery] = useState('');

  // Pagination States
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [goToPageInput, setGoToPageInput] = useState('');

  const fetchTasks = () => {
    fetch(`${API_BASE}/tasks`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setList(data))
      .catch(e => console.error(e));
  };

  useEffect(() => {
    fetchTasks();
  }, [token]);

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const normalizeTaskStatus = (status) => {
    if (!status) return 'TO DO';
    return status.trim().toUpperCase();
  };

  const handleSearch = () => {
    setAppliedStatus(statusFilter);
    setAppliedSearchBy(searchFilterBy);
    setAppliedQuery(searchQuery);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setStatusFilter('ALL');
    setSearchFilterBy('Search All');
    setSearchQuery('');
    setAppliedStatus('ALL');
    setAppliedSearchBy('Search All');
    setAppliedQuery('');
    setCurrentPage(1);
    setGoToPageInput('');
  };

  const filteredList = useMemo(() => {
    return list.filter(t => {
      // 1. Status Filter Match
      if (appliedStatus !== 'ALL') {
        const norm = normalizeTaskStatus(t.status);
        if (norm !== appliedStatus) return false;
      }

      // 2. Query Match
      if (appliedQuery.trim() !== '') {
        const query = appliedQuery.toLowerCase().trim();
        const taskIdVal = (t.taskCode || ('P' + t.id)).toLowerCase();
        const projectNameVal = (t.projectName || '').toLowerCase(); // Project ID/code
        const sprintNameVal = (t.sprintName || '').toLowerCase();
        const taskNameVal = (t.name || '').toLowerCase();
        const startDateVal = formatDateDMY(t.startDate).toLowerCase();
        const endDateVal = formatDateDMY(t.endDate).toLowerCase();
        const statusVal = normalizeTaskStatus(t.status).toLowerCase();

        switch (appliedSearchBy) {
          case 'Task ID':
            return taskIdVal.includes(query);
          case 'Project Name':
            return projectNameVal.includes(query);
          case 'Sprint':
            return sprintNameVal.includes(query);
          case 'Task Name':
            return taskNameVal.includes(query);
          case 'Start Date':
            return startDateVal.includes(query);
          case 'End Date':
            return endDateVal.includes(query);
          case 'Task Status':
            return statusVal.includes(query);
          case 'Search All':
          default:
            return taskIdVal.includes(query) ||
                   projectNameVal.includes(query) ||
                   sprintNameVal.includes(query) ||
                   taskNameVal.includes(query) ||
                   startDateVal.includes(query) ||
                   endDateVal.includes(query) ||
                   statusVal.includes(query);
        }
      }
      return true;
    });
  }, [list, appliedStatus, appliedSearchBy, appliedQuery]);

  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const paginatedList = useMemo(() => {
    const start = (activePage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, activePage, itemsPerPage]);

  const renderStatusBadge = (status) => {
    const norm = normalizeTaskStatus(status);
    let classes = '';
    switch (norm) {
      case 'TO DO':
        classes = 'bg-blue-600 text-white';
        break;
      case 'IN PROGRESS':
        classes = 'bg-[#ff9f00] text-white';
        break;
      case 'DONE':
        classes = 'bg-[#28a745] text-white';
        break;
      case 'CANCELLED':
        classes = 'bg-[#dc3545] text-white';
        break;
      case 'HOLD':
        classes = 'bg-[#ffc107] text-slate-800';
        break;
      case 'DELETE':
        classes = 'bg-[#bd2130] text-white';
        break;
      default:
        classes = 'bg-slate-100 text-slate-600';
    }
    return html`
      <span class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm inline-block ${classes}">
        ${norm}
      </span>
    `;
  };

  if (isAddingTask) {
    return html`<${AddTaskForm} token=${token} onBack=${() => setIsAddingTask(false)} onSuccess=${() => { setIsAddingTask(false); fetchTasks(); }} showToast=${showToast} />`;
  }

  return html`
    <div class="space-y-4 select-none">
      
      <!-- Top header -->
      <div class="flex justify-between items-center mb-2">
        <h1 class="text-2xl font-bold text-slate-800 font-outfit">List of Tasks</h1>
      </div>

      <!-- Filters Bar -->
      <div class="bg-[#f8f9fa] border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs font-bold text-slate-700 select-none shadow-sm">
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center space-x-2">
            <span>Status</span>
            <select value=${statusFilter} onChange=${e => setStatusFilter(e.target.value)} class="bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-semibold appearance-none pr-8 relative" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}>
              <option value="ALL">All</option>
              <option value="TO DO">TO DO</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="DONE">DONE</option>
              <option value="CANCELLED">CANCELLED</option>
              <option value="HOLD">HOLD</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>

          <div class="flex items-center space-x-2">
            <span>Search Filter By</span>
            <select value=${searchFilterBy} onChange=${e => setSearchFilterBy(e.target.value)} class="bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-semibold appearance-none pr-8" style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}>
              <option value="Search All">Search All</option>
              <option value="Task ID">Task ID</option>
              <option value="Project Name">Project Name</option>
              <option value="Sprint">Sprint</option>
              <option value="Task Name">Task Name</option>
              <option value="Start Date">Start Date</option>
              <option value="End Date">End Date</option>
              <option value="Task Status">Task Status</option>
            </select>
          </div>

          <div class="w-48">
            <input type="text" value=${searchQuery} onChange=${e => setSearchQuery(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') handleSearch(); }} placeholder="Search" class="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium" />
          </div>

          <div class="flex items-center space-x-2">
            <button onClick=${handleSearch} class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
              <span>Search</span>
            </button>
            <button onClick=${handleReset} class="px-4 py-2.5 bg-[#ffc107] hover:bg-yellow-500 text-white font-bold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M3 21v-5h5"></path></svg>
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div>
          ${(activeRole === 'Manager' || activeRole === 'PMO') && html`
            <button onClick=${() => setIsAddingTask(true)} class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow text-xs flex items-center space-x-1.5 active:scale-[0.98]">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" x2="19" y1="8" y2="14"></line><line x1="22" x2="16" y1="11" y2="11"></line></svg>
              <span>Add Task</span>
            </button>
          `}
        </div>
      </div>

      <!-- Table View -->
      <div class="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-slate-800 font-bold uppercase tracking-wider">
                <th class="px-6 py-4">Task ID</th>
                <th class="px-6 py-4">Project Name</th>
                <th class="px-6 py-4">Sprint</th>
                <th class="px-6 py-4">Task Name</th>
                <th class="px-6 py-4">Start Date</th>
                <th class="px-6 py-4">End Date</th>
                <th class="px-6 py-4">Task Status</th>
                <th class="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${paginatedList.length === 0 ? html`
                <tr>
                  <td colSpan="8" class="p-8 text-center text-sm text-slate-400 font-medium bg-white">No tasks match the criteria</td>
                </tr>
              ` : paginatedList.map((t, index) => html`
                <tr key=${t.id} class="text-slate-700 hover:bg-slate-50 transition-all font-semibold ${index % 2 === 0 ? 'bg-[#f8f9fa]' : 'bg-white'}">
                  <td class="px-6 py-4 font-bold text-slate-800">${t.taskCode || 'P' + t.id}</td>
                  <td class="px-6 py-4 text-slate-800">${t.projectName}</td>
                  <td class="px-6 py-4 text-slate-600">${t.sprintName}</td>
                  <td class="px-6 py-4 font-medium text-slate-800">${t.name}</td>
                  <td class="px-6 py-4 text-slate-500">${formatDateDMY(t.startDate)}</td>
                  <td class="px-6 py-4 text-slate-500">${formatDateDMY(t.endDate)}</td>
                  <td class="px-6 py-4">${renderStatusBadge(t.status)}</td>
                  <td class="px-6 py-4">
                    <button onClick=${() => onViewDetail('task', t.id)} class="bg-[#28a745] hover:bg-green-700 text-white p-2 rounded transition-all inline-flex items-center justify-center shadow-sm" title="View Task">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    </button>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        <div class="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 select-none text-[11px] font-semibold text-slate-500">
          <div></div>
          <div class="flex items-center space-x-4">
            <div class="flex items-center space-x-1.5">
              <span>Show rows:</span>
              <select value=${itemsPerPage} onChange=${e => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }} class="bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none">
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
            <div class="flex items-center space-x-1.5">
              <span>Go to:</span>
              <input type="number" min="1" max=${totalPages} value=${goToPageInput} onInput=${e => setGoToPageInput(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') { const p = parseInt(goToPageInput); if (p >= 1 && p <= totalPages) setCurrentPage(p); } }} class="w-12 bg-white border border-slate-300 rounded px-2 py-1 text-center focus:outline-none font-bold" />
            </div>
            <div>
              Showing ${filteredList.length === 0 ? 0 : (activePage - 1) * itemsPerPage + 1} - ${Math.min(activePage * itemsPerPage, filteredList.length)} of ${filteredList.length}
            </div>
            <div class="flex items-center space-x-1 font-bold">
              <button onClick=${() => setCurrentPage(1)} disabled=${activePage === 1} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">First</button>
              <button onClick=${() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled=${activePage === 1} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Previous</button>
              
              <!-- Page Buttons -->
              ${Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = activePage;
                if (activePage <= 3) {
                  pageNum = i + 1;
                } else if (activePage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = activePage - 2 + i;
                }
                if (pageNum < 1 || pageNum > totalPages) return null;
                return pageNum;
              }).filter(Boolean).map(pageNum => html`
                <button key=${pageNum} onClick=${() => setCurrentPage(pageNum)} class="px-3 py-1.5 border rounded ${activePage === pageNum ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}">
                  ${pageNum}
                </button>
              `)}

              <button onClick=${() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled=${activePage === totalPages} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Next</button>
              <button onClick=${() => setCurrentPage(totalPages)} disabled=${activePage === totalPages} class="px-3 py-1.5 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent">Last</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `;
}

// --- MODULE: TASK DETAIL VIEW (WITH HISTORY AUDIT & LOGGING) ---
function TaskDetailView({ id, token, activeRole, onBack, showToast, setShowLogTimeModal, onViewDetail }) {
  const [task, setTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('details'); // 'details', 'logs', 'consultants'
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: '',
    status: '',
    assignedConsultantId: '',
    description: '',
    startDate: '',
    endDate: '',
    taskType: '',
    billingType: '',
    actualStartDate: '',
    actualEndDate: '',
    plannedStartDate: '',
    plannedEndDate: '',
    plannedEffort: '',
    actualEffort: '',
    totalEffort: '',
    completedEffort: '',
    priority: '',
    category: ''
  });

  // Pagination states
  const [currentLogPage, setCurrentLogPage] = useState(1);
  const [currentConsultantPage, setCurrentConsultantPage] = useState(1);
  const itemsPerPage = 5;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'dd/mm/yyyy';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'dd/mm/yyyy';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const fetchTaskDetails = () => {
    setIsLoading(true);
    setError(null);
    fetch(`${API_BASE}/tasks/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) {
          if (res.status === 403) throw new Error('Access denied. You are not staffed on this project/task.');
          throw new Error('Failed to load task details.');
        }
        return res.json();
      })
      .then(data => {
        setTask(data);
        setEditData({
          name: data.name || '',
          status: data.status || '',
          assignedConsultantId: data.assignedConsultantId || '',
          description: data.description || '',
          startDate: data.startDate ? data.startDate.split('T')[0] : '',
          endDate: data.endDate ? data.endDate.split('T')[0] : '',
          taskType: data.taskType || 'External',
          billingType: data.billingType || 'Billable',
          actualStartDate: data.actualStartDate ? data.actualStartDate.split('T')[0] : '',
          actualEndDate: data.actualEndDate ? data.actualEndDate.split('T')[0] : '',
          plannedStartDate: data.plannedStartDate ? data.plannedStartDate.split('T')[0] : '',
          plannedEndDate: data.plannedEndDate ? data.plannedEndDate.split('T')[0] : '',
          plannedEffort: data.plannedEffort || '0',
          actualEffort: data.actualEffort || '0',
          totalEffort: data.totalEffort || '0',
          completedEffort: data.completedEffort || '0',
          priority: data.priority || '',
          category: data.category || ''
        });
        setIsLoading(false);
        setTimeout(() => {
          if (window.lucide) window.lucide.createIcons();
        }, 100);
      })
      .catch(e => {
        console.error(e);
        setError(e.message);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchTaskDetails();
  }, [id, token]);

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!editData.name) {
      showToast('Task Name is required', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tasks/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: editData.status,
          name: editData.name,
          assignedConsultantId: editData.assignedConsultantId ? parseInt(editData.assignedConsultantId) : null,
          description: editData.description,
          startDate: editData.startDate || null,
          endDate: editData.endDate || null,
          taskType: editData.taskType,
          billingType: editData.billingType,
          actualStartDate: editData.actualStartDate || null,
          actualEndDate: editData.actualEndDate || null,
          plannedStartDate: editData.plannedStartDate || null,
          plannedEndDate: editData.plannedEndDate || null,
          plannedEffort: editData.plannedEffort ? parseFloat(editData.plannedEffort) : 0,
          actualEffort: editData.actualEffort ? parseFloat(editData.actualEffort) : 0,
          totalEffort: editData.totalEffort ? parseFloat(editData.totalEffort) : 0,
          completedEffort: editData.completedEffort ? parseFloat(editData.completedEffort) : 0,
          priority: editData.priority,
          category: editData.category
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update task', 'error');
        return;
      }
      showToast('Task updated successfully');
      setIsEditing(false);
      fetchTaskDetails();
    } catch (e) {
      console.error(e);
      showToast('Network error updating task', 'error');
    }
  };

  const mappedConsultants = useMemo(() => {
    if (!task) return [];
    const list = [];
    const seenIds = new Set();

    if (task.assignedConsultant) {
      list.push(task.assignedConsultant);
      seenIds.add(task.assignedConsultant.id);
    }

    if (task.project?.consultants) {
      task.project.consultants.forEach(pc => {
        if (pc.consultant && !seenIds.has(pc.consultant.id)) {
          list.push(pc.consultant);
          seenIds.add(pc.consultant.id);
        }
      });
    }
    return list;
  }, [task]);

  const paginatedConsultants = useMemo(() => {
    const start = (currentConsultantPage - 1) * itemsPerPage;
    return mappedConsultants.slice(start, start + itemsPerPage);
  }, [mappedConsultants, currentConsultantPage]);

  const totalConsultantPages = Math.ceil(mappedConsultants.length / itemsPerPage) || 1;

  const paginatedLogs = useMemo(() => {
    if (!task || !task.timeLogs) return [];
    const start = (currentLogPage - 1) * itemsPerPage;
    return task.timeLogs.slice(start, start + itemsPerPage);
  }, [task, currentLogPage]);

  const totalLogPages = Math.ceil((task?.timeLogs?.length || 0) / itemsPerPage) || 1;

  useEffect(() => {
    if (window.lucide) window.lucide.createIcons();
  }, [activeTab, isLoading]);

  if (isLoading) {
    return html`
      <div class="space-y-6 select-none animate-pulse">
        <div class="flex justify-between items-center pb-4 mb-4">
          <div class="h-8 w-48 bg-slate-200 rounded"></div>
          <div class="h-10 w-32 bg-slate-200 rounded"></div>
        </div>
        <div class="bg-white border border-slate-200 rounded-lg shadow-sm">
          <div class="bg-[#007bff] h-12 rounded-t-lg"></div>
          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-6">
              <div class="space-y-2">
                <div class="h-4 w-20 bg-slate-200 rounded"></div>
                <div class="h-10 bg-slate-200 rounded"></div>
              </div>
              <div class="space-y-2">
                <div class="h-4 w-20 bg-slate-200 rounded"></div>
                <div class="h-10 bg-slate-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (error) {
    return html`
      <div class="space-y-6 select-none max-w-2xl mx-auto mt-12">
        <div class="bg-white border border-red-200 rounded-lg shadow-sm overflow-hidden animate-fadeIn">
          <div class="bg-red-500 text-white p-4 font-bold flex items-center space-x-2">
            <i data-lucide="alert-triangle" class="w-5 h-5"></i>
            <span>Access Restriction / System Error</span>
          </div>
          <div class="p-6 text-center space-y-4">
            <p class="text-sm font-semibold text-slate-600">${error}</p>
            <div class="flex justify-center space-x-4">
              <button onClick=${onBack} class="px-4 py-2 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-semibold text-sm transition-all">
                Back to list
              </button>
              <button onClick=${fetchTaskDetails} class=${CSS_BTN_PRIMARY}>
                Retry Loading
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return html`
    <div class="space-y-6 select-none">
      
      <!-- Top Title and Action Row -->
      <div class="flex justify-between items-center border-b border-slate-100 pb-4">
        <h2 class="text-3xl font-bold font-outfit text-slate-800">View Task</h2>
        <button onClick=${() => setShowLogTimeModal(task.id)} class=${CSS_BTN_PRIMARY}>
          Add Effort
        </button>
      </div>

      <!-- Card 1: Project Details (Upper Card) -->
      <div class="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div class="bg-[#007bff] text-white px-6 py-3 font-bold text-base tracking-wide flex items-center">
          Project Details
        </div>
        <div class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Customer -->
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Customer<span class="text-red-500">*</span></label>
              <div class="relative">
                <select disabled class=${CSS_SELECT_DISABLED}>
                  <option selected>${task.project?.customer?.name || ''}</option>
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                  <i data-lucide="chevron-down" class="w-4 h-4"></i>
                </div>
              </div>
            </div>

            <!-- Project -->
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Project<span class="text-red-500">*</span></label>
              <div class="relative">
                <select disabled class=${CSS_SELECT_DISABLED}>
                  <option selected>${task.project?.name || ''}</option>
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                  <i data-lucide="chevron-down" class="w-4 h-4"></i>
                </div>
              </div>
            </div>

            <!-- Sprint -->
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Sprint<span class="text-red-500">*</span></label>
              <div class="relative">
                <select disabled class=${CSS_SELECT_DISABLED}>
                  <option selected>${task.sprint ? task.sprint.name : 'No Sprint'}</option>
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                  <i data-lucide="chevron-down" class="w-4 h-4"></i>
                </div>
              </div>
            </div>
            
            <!-- Empty col to keep Sprint at 50% width -->
            <div class="hidden md:block"></div>
          </div>
        </div>
      </div>

      <!-- Card 2: Lower Tabbed Layout -->
      <div class="flex flex-col">
        <!-- Blue Tab Switcher Bar -->
        <div class="bg-[#007bff] rounded-t-lg p-1.5 flex space-x-1.5 shadow-sm">
          <button
            onClick=${() => setActiveTab('details')}
            class=${`px-5 py-2.5 rounded text-sm font-bold transition-all focus:outline-none ${activeTab === 'details' ? 'bg-white text-slate-800 shadow-sm' : 'text-white hover:bg-blue-600/40'}`}
          >
            Task Details
          </button>
          <button
            onClick=${() => setActiveTab('logs')}
            class=${`px-5 py-2.5 rounded text-sm font-bold transition-all focus:outline-none ${activeTab === 'logs' ? 'bg-white text-slate-800 shadow-sm' : 'text-white hover:bg-blue-600/40'}`}
          >
            Effort Log
          </button>
          <button
            onClick=${() => setActiveTab('consultants')}
            class=${`px-5 py-2.5 rounded text-sm font-bold transition-all focus:outline-none ${activeTab === 'consultants' ? 'bg-white text-slate-800 shadow-sm' : 'text-white hover:bg-blue-600/40'}`}
          >
            Consultant List
          </button>
        </div>

        <!-- Tab Body Cards -->
        ${activeTab === 'details' ? html`
          <div class="bg-white border-x border-b border-slate-200 rounded-b-lg p-6 shadow-sm">
            <form onSubmit=${handleSaveTask}>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <!-- Task ID -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Task ID</label>
                  <input type="text" readOnly disabled value=${task.taskCode || `T${task.id}`} class=${CSS_INPUT_DISABLED} />
                </div>
                <!-- Task Name -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Task Name<span class="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.name : (task.name || '')} 
                    onChange=${(e) => setEditData({...editData, name: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>

                <!-- Task Type -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Task Type<span class="text-red-500">*</span></label>
                  ${isEditing ? html`
                    <div class="relative">
                      <select 
                        value=${editData.taskType} 
                        onChange=${(e) => setEditData({...editData, taskType: e.target.value})}
                        class="bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                        style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                      >
                        <option value="External">External</option>
                        <option value="Internal">Internal</option>
                      </select>
                    </div>
                  ` : html`
                    <div class="relative">
                      <select disabled class=${CSS_SELECT_DISABLED}>
                        <option selected>${task.taskType || 'External'}</option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <i data-lucide="chevron-down" class="w-4 h-4"></i>
                      </div>
                    </div>
                  `}
                </div>
                <!-- Billing Type -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Billing Type<span class="text-red-500">*</span></label>
                  ${isEditing ? html`
                    <div class="relative">
                      <select 
                        value=${editData.billingType} 
                        onChange=${(e) => setEditData({...editData, billingType: e.target.value})}
                        class="bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                        style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                      >
                        <option value="Billable">Billable</option>
                        <option value="Non-Billable">Non-Billable</option>
                      </select>
                    </div>
                  ` : html`
                    <div class="relative">
                      <select disabled class=${CSS_SELECT_DISABLED}>
                        <option selected>${task.billingType || 'Billable'}</option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <i data-lucide="chevron-down" class="w-4 h-4"></i>
                      </div>
                    </div>
                  `}
                </div>

                <!-- Start Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Start Date<span class="text-red-500">*</span></label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.startDate}
                        onChange=${(val) => setEditData({...editData, startDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.startDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>
                <!-- End Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">End Date</label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.endDate}
                        onChange=${(val) => setEditData({...editData, endDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.endDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>

                <!-- Actual Start Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Actual Start Date</label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.actualStartDate}
                        onChange=${(val) => setEditData({...editData, actualStartDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.actualStartDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>
                <!-- Actual End Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Actual End Date</label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.actualEndDate}
                        onChange=${(val) => setEditData({...editData, actualEndDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.actualEndDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>

                <!-- Planned Start Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Planned Start Date</label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.plannedStartDate}
                        onChange=${(val) => setEditData({...editData, plannedStartDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.plannedStartDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>
                <!-- Planned End Date -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Planned End Date</label>
                  ${isEditing ? html`
                      <${DatePicker}
                        value=${editData.plannedEndDate}
                        onChange=${(val) => setEditData({...editData, plannedEndDate: val})}
                      />
                  ` : html`
                    <input type="text" readOnly disabled value=${formatDate(task.plannedEndDate)} class=${CSS_INPUT_DISABLED} />
                  `}
                </div>

                <!-- Planned Effort -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Planned Effort (Hours)</label>
                  <input 
                    type="number" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.plannedEffort : (task.plannedEffort || '0')} 
                    onChange=${(e) => setEditData({...editData, plannedEffort: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>
                <!-- Actual Effort -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Actual Effort (Hours)</label>
                  <input 
                    type="number" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.actualEffort : (task.actualEffort || '0')} 
                    onChange=${(e) => setEditData({...editData, actualEffort: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>

                <!-- Total Effort -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Total Effort (Hours)</label>
                  <input 
                    type="number" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.totalEffort : (task.totalEffort || '0')} 
                    onChange=${(e) => setEditData({...editData, totalEffort: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>
                <!-- Completed Effort -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Completed Effort (Hours)</label>
                  <input 
                    type="number" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.completedEffort : (task.completedEffort || '0')} 
                    onChange=${(e) => setEditData({...editData, completedEffort: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>

                <!-- Priority -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Priority</label>
                  <input 
                    type="text" 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    placeholder="Enter Priority" 
                    value=${isEditing ? editData.priority : (task.priority || '')} 
                    onChange=${(e) => setEditData({...editData, priority: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                  />
                </div>
                <!-- Task Status -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Task Status<span class="text-red-500">*</span></label>
                  ${isEditing ? html`
                    <div class="relative">
                      <select 
                        value=${editData.status} 
                        onChange=${(e) => setEditData({...editData, status: e.target.value})}
                        class="bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none font-bold"
                        style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                      >
                        <option value="TO DO">TO DO</option>
                        <option value="IN PROGRESS">IN PROGRESS</option>
                        <option value="DONE">DONE</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="HOLD">HOLD</option>
                        <option value="DELETE">DELETE</option>
                      </select>
                    </div>
                  ` : html`
                    <div class="relative">
                      <select disabled class=${CSS_SELECT_DISABLED}>
                        <option selected>${task.status || TASK_STATUS.TODO}</option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                        <i data-lucide="chevron-down" class="w-4 h-4"></i>
                      </div>
                    </div>
                  `}
                </div>

                <!-- Description -->
                <div>
                  <label class="block text-slate-800 text-sm font-bold mb-2">Description</label>
                  <textarea 
                    readOnly=${!isEditing} 
                    disabled=${!isEditing} 
                    value=${isEditing ? editData.description : (task.description || '')} 
                    onChange=${(e) => setEditData({...editData, description: e.target.value})}
                    class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium h-32 resize-none focus:outline-none text-sm leading-relaxed focus:ring-2 focus:ring-[#007bff]/20" : "bg-[#eef2f6] border border-slate-300 text-slate-700 rounded p-2.5 w-full cursor-not-allowed font-medium h-32 resize-none focus:outline-none text-sm leading-relaxed"}
                  ></textarea>
                </div>
                
                <!-- Category and Assigned Consultant -->
                <div class="space-y-4">
                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Category</label>
                    <input 
                      type="text" 
                      readOnly=${!isEditing} 
                      disabled=${!isEditing} 
                      placeholder="Enter Category" 
                      value=${isEditing ? editData.category : (task.category || '')} 
                      onChange=${(e) => setEditData({...editData, category: e.target.value})}
                      class=${isEditing ? "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20" : CSS_INPUT_DISABLED} 
                    />
                  </div>

                  <div>
                    <label class="block text-slate-800 text-sm font-bold mb-2">Assigned Consultant</label>
                    ${isEditing ? html`
                      <div class="relative">
                        <select 
                          value=${editData.assignedConsultantId} 
                          onChange=${(e) => setEditData({...editData, assignedConsultantId: e.target.value})}
                          class="bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
                          style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                        >
                          <option value="">Unassigned</option>
                          ${mappedConsultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName} (${c.designation})</option>`)}
                        </select>
                      </div>
                    ` : html`
                      <input type="text" readOnly disabled value=${task.assignedConsultant ? `${task.assignedConsultant.firstName} ${task.assignedConsultant.lastName}` : 'Unassigned'} class=${CSS_INPUT_DISABLED} />
                    `}
                  </div>
                </div>
              </div>

              <!-- Action buttons Row -->
              <div class="mt-8 flex justify-end space-x-3">
                ${isEditing ? html`
                  <button type="submit" class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✓ Save</span>
                  </button>
                  <button type="button" onClick=${() => setIsEditing(false)} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all active:scale-[0.98]">
                    <span>✗ Cancel</span>
                  </button>
                ` : html`
                  ${activeRole === 'PMO' && html`
                    <button type="button" onClick=${() => setIsEditing(true)} class="px-5 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1.5 hover:shadow-md transition-all active:scale-[0.98]">
                      <i data-lucide="edit" class="w-4 h-4"></i>
                      <span>Edit</span>
                    </button>
                  `}
                  <button type="button" onClick=${onBack} class=${CSS_BTN_CANCEL}>
                    <span>✖ Cancel</span>
                  </button>
                `}
              </div>
            </form>
          </div>
        ` : activeTab === 'logs' ? html`
          <div class="bg-white border-x border-b border-slate-200 rounded-b-lg p-6 shadow-sm flex flex-col overflow-hidden">
            ${task.timeLogs.length === 0 ? html`
              <div class="p-16 text-center text-6xl font-bold text-slate-800 leading-normal">
                No Records Found
              </div>
            ` : html`
              <div class="overflow-x-auto">
                <table class="w-full text-center border-collapse select-none">
                  <thead>
                    <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Task ID</th>
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Consultant</th>
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Date</th>
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Effort</th>
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Description</th>
                      <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${paginatedLogs.map(l => html`
                      <tr key=${l.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                        <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${task.taskCode || `T${task.id}`}</td>
                        <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${l.consultant.firstName} ${l.consultant.lastName}</td>
                        <td class="px-6 py-5 text-slate-700 text-center align-middle">${formatDateDMY(l.logDate)}</td>
                        <td class="px-6 py-5 text-slate-700 text-center align-middle font-bold">${l.hours} Hrs</td>
                        <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[200px] leading-relaxed">${l.description || 'No description provided.'}</td>
                        <td class="px-6 py-5 text-center align-middle">
                          <button class=${CSS_BTN_EYE} disabled>
                            <i data-lucide="eye" class="w-4 h-4"></i>
                          </button>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>

              <!-- Pagination -->
              ${totalLogPages > 1 ? html`
                <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center text-sm font-semibold text-slate-500 space-x-3">
                  <button
                    onClick=${() => setCurrentLogPage(pg => Math.max(pg - 1, 1))}
                    disabled=${currentLogPage === 1}
                    class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
                  >
                    Previous
                  </button>
                  <span class="text-slate-800 font-medium">Page ${currentLogPage} of ${totalLogPages}</span>
                  <button
                    onClick=${() => setCurrentLogPage(pg => Math.min(pg + 1, totalLogPages))}
                    disabled=${currentLogPage === totalLogPages}
                    class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
                  >
                    Next
                  </button>
                </div>
              ` : null}
            `}

            <div class="mt-8 flex justify-end">
              <button onClick=${onBack} class=${CSS_BTN_CANCEL}>
                <span>✖ Cancel</span>
              </button>
            </div>
          </div>
        ` : html`
          <div class="bg-white border-x border-b border-slate-200 rounded-b-lg p-6 shadow-sm flex flex-col overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-center border-collapse select-none">
                <thead>
                  <tr class="bg-white border-b border-slate-200 text-sm font-bold text-slate-800 tracking-wide text-center">
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Email ID</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">First Name</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Last Name</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Designation</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Department</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Status</th>
                    <th class="px-6 py-4 text-center align-middle font-bold text-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${paginatedConsultants.map(c => html`
                    <tr key=${c.id} class="text-sm font-medium hover:bg-slate-50 transition-all bg-[#f8f9fa]">
                      <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${c.user?.email || ''}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${c.firstName}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle font-semibold">${c.lastName}</td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle whitespace-normal max-w-[120px] font-semibold leading-tight">
                        ${c.designation ? c.designation.split(' ').map((word, i) => html`<div key=${i}>${word}</div>`) : 'N/A'}
                      </td>
                      <td class="px-6 py-5 text-slate-700 text-center align-middle">${c.department || 'N/A'}</td>
                      <td class="px-6 py-5 text-center align-middle">
                        <span class="bg-[#28a745] text-white text-[10px] font-bold px-3 py-1 rounded-full tracking-wide uppercase leading-relaxed inline-block">
                          ${c.status.toUpperCase()}
                        </span>
                      </td>
                      <td class="px-6 py-5 text-center align-middle">
                        <button onClick=${() => onViewDetail('consultant', c.id)} class=${CSS_BTN_EYE}>
                          <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                      </td>
                    </tr>
                  `)}
                </tbody>
              </table>
            </div>

            <!-- Pagination -->
            <div class="mt-6 border-t border-slate-100 pt-4 flex justify-end items-center text-sm font-semibold text-slate-500 space-x-3">
              <button
                onClick=${() => setCurrentConsultantPage(pg => Math.max(pg - 1, 1))}
                disabled=${currentConsultantPage === 1}
                class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
              >
                Previous
              </button>
              <span class="text-slate-800 font-medium">Page ${currentConsultantPage} of ${totalConsultantPages}</span>
              <button
                onClick=${() => setCurrentConsultantPage(pg => Math.min(pg + 1, totalConsultantPages))}
                disabled=${currentConsultantPage === totalConsultantPages}
                class="px-4 py-2 border border-[#007bff] rounded text-[#007bff] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-transparent font-medium"
              >
                Next
              </button>
            </div>

            <div class="mt-8 flex justify-end">
              <button onClick=${onBack} class=${CSS_BTN_CANCEL}>
                <span>✖ Cancel</span>
              </button>
            </div>
          </div>
        `}
      </div>

    </div>
  `;
}

// --- MODULE: MY PROFILE VIEW ---
function ProfileView({ token, onUpdateUser, showToast }) {
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Profile fields state
  const [editData, setEditData] = useState({
    firstName: '',
    lastName: '',
    department: '',
    designation: '',
    mobile: '',
    profileImage: '',
    roles: []
  });

  // Password change state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });

  const fileInputRef = useRef(null);

  const fetchProfile = () => {
    const user = JSON.parse(localStorage.getItem('pp_user'));
    if (user) {
      setProfile(user);
      const consultant = user.consultant || {};
      setEditData({
        firstName: consultant.firstName || '',
        lastName: consultant.lastName || '',
        department: consultant.department || '',
        designation: consultant.designation || '',
        mobile: consultant.mobile || '',
        profileImage: consultant.profileImage || '',
        roles: user.roles || []
      });
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [token]);

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [isEditing, isChangingPassword, profile, editData.profileImage, editData.roles]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const MAX_SIZE = 2 * 1024 * 1024; // 2MB
      if (file.size > MAX_SIZE) {
        showToast('Profile picture size must be less than 2MB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData(prev => ({ ...prev, profileImage: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const availableRoles = ['PMO', 'Manager', 'Consultant'];
  const remainingRoles = availableRoles.filter(r => editData.roles && !editData.roles.includes(r));

  const handleRemoveRole = (roleToRemove) => {
    setEditData(prev => ({
      ...prev,
      roles: (prev.roles || []).filter(r => r !== roleToRemove)
    }));
  };

  const handleAddRole = (roleToAdd) => {
    if (roleToAdd && !(editData.roles || []).includes(roleToAdd)) {
      setEditData(prev => ({
        ...prev,
        roles: [...(prev.roles || []), roleToAdd]
      }));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: editData.firstName,
          lastName: editData.lastName,
          department: editData.department,
          designation: editData.designation,
          mobile: editData.mobile,
          profileImage: editData.profileImage,
          roles: editData.roles
        })
      });

      if (res.ok) {
        const updatedConsultant = await res.json();
        const updatedUser = {
          ...profile,
          roles: updatedConsultant.user.roles,
          consultant: {
            id: updatedConsultant.id,
            firstName: updatedConsultant.firstName,
            lastName: updatedConsultant.lastName,
            mobile: updatedConsultant.mobile,
            department: updatedConsultant.department,
            designation: updatedConsultant.designation,
            ratePerMonth: updatedConsultant.ratePerMonth,
            profileImage: updatedConsultant.profileImage,
          }
        };
        setProfile(updatedUser);
        localStorage.setItem('pp_user', JSON.stringify(updatedUser));
        if (onUpdateUser) {
          onUpdateUser(updatedUser);
        }
        setIsEditing(false);
        showToast('Profile updated successfully!');
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to update profile', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Network error updating profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/profile/password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });

      if (res.ok) {
        showToast('Password changed successfully!');
        setIsChangingPassword(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to change password', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Network error changing password', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!profile) return html`<div class="p-12 text-center text-slate-400">Loading profile...</div>`;

  return html`
    <div class="space-y-6 max-w-4xl mx-auto">
      <h2 class="text-3xl font-bold text-slate-800 font-outfit">My Profile</h2>

      ${isChangingPassword ? html`
        <!-- Change Password View -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col select-none">
          <div class="bg-[#007bff] px-6 py-4 text-white font-bold text-sm tracking-wide font-outfit uppercase">
            Change Password
          </div>
          
          <form onSubmit=${handleSavePassword} class="p-8 space-y-6">
            <div class="grid grid-cols-1 gap-6 max-w-xl">
              <!-- Email -->
              <div class="flex flex-col">
                <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email<span class="text-red-500">*</span></label>
                <input
                  type="email"
                  disabled
                  value=${profile.email}
                  class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded-lg text-sm cursor-not-allowed focus:outline-none"
                />
              </div>

              <!-- Current Password -->
              <div class="flex flex-col">
                <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Current Password <span class="text-red-500">*</span></label>
                <input
                  type="password"
                  required
                  placeholder="Enter Current Password"
                  value=${passwordData.currentPassword}
                  onChange=${(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
                />
              </div>

              <!-- New Password -->
              <div class="flex flex-col">
                <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">New Password <span class="text-red-500">*</span></label>
                <input
                  type="password"
                  required
                  placeholder="Enter New Password"
                  value=${passwordData.newPassword}
                  onChange=${(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
                />
              </div>

              <!-- Confirm New Password -->
              <div class="flex flex-col">
                <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Confirm New Password <span class="text-red-500">*</span></label>
                <input
                  type="password"
                  required
                  placeholder="Confirm New Password"
                  value=${passwordData.confirmNewPassword}
                  onChange=${(e) => setPasswordData({ ...passwordData, confirmNewPassword: e.target.value })}
                  class="w-full px-4 py-2.5 bg-white border border-slate-200 text-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
                />
              </div>
            </div>

            <!-- Form Actions -->
            <div class="flex items-center justify-end space-x-4 border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick=${() => {
                  setIsChangingPassword(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
                }}
                class="px-5 py-2.5 bg-[#dc3545] hover:bg-[#c82333] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit"
              >
                <i data-lucide="x" class="w-4 h-4"></i>
                <span>Cancel</span>
              </button>

              <button
                type="submit"
                disabled=${loading}
                class="px-5 py-2.5 bg-[#28a745] hover:bg-[#218838] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit disabled:opacity-50"
              >
                <i data-lucide="check" class="w-4 h-4"></i>
                <span>Save</span>
              </button>
            </div>
          </form>
        </div>
      ` : html`
        <!-- View / Edit Profile View -->
        <div class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col select-none">
          <!-- Tab Header -->
          <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none">
            <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
              View Profile
            </div>
          </div>

          <form onSubmit=${handleSaveProfile} class="p-8 space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <!-- Email -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Email ID<span class="text-red-500">*</span></label>
                <input
                  type="email"
                  disabled
                  value=${profile.email}
                  class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded text-sm cursor-not-allowed focus:outline-none"
                />
              </div>

              <!-- Roles -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Role <span class="text-red-500">*</span></label>
                ${(isEditing && profile.roles.includes('PMO')) ? html`
                  <div class="bg-white border border-slate-200 rounded p-1.5 w-full flex flex-wrap gap-1.5 min-h-[42px] items-center focus-within:ring-2 focus-within:ring-[#007bff]/20">
                    ${(editData.roles || []).map(role => html`
                      <span key=${role} class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded text-xs font-semibold flex items-center space-x-1.5 uppercase select-none">
                        <span>${role}</span>
                        <button type="button" onClick=${() => handleRemoveRole(role)} class="text-blue-500 font-bold hover:text-blue-700 cursor-pointer text-xs">×</button>
                      </span>
                    `)}
                    ${remainingRoles.length > 0 ? html`
                      <select 
                        onChange=${(e) => {
                          handleAddRole(e.target.value);
                          e.target.value = '';
                        }}
                        class="bg-transparent border-none text-slate-700 text-xs font-semibold focus:outline-none cursor-pointer py-1 px-2 appearance-none"
                      >
                        <option value="">+ Add Role</option>
                        ${remainingRoles.map(r => html`
                          <option value=${r}>${r}</option>
                        `)}
                      </select>
                    ` : null}
                  </div>
                ` : html`
                  <div class="flex flex-wrap gap-2 items-center w-full px-4 py-2 bg-[#eef2f6] border border-slate-200 text-slate-800 rounded text-sm select-none min-h-[42px] cursor-not-allowed">
                    ${(profile.roles || []).map(r => html`
                      <span key=${r} class="inline-flex items-center space-x-1 px-2.5 py-1 bg-[#007bff] text-white rounded text-xs font-bold uppercase select-none">
                        <span>${r}</span>
                        <span class="hover:opacity-85 text-[10px] font-bold ml-1.5 cursor-not-allowed">x</span>
                      </span>
                    `)}
                  </div>
                `}
              </div>

              <!-- First Name -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">First Name<span class="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  disabled=${!isEditing}
                  value=${isEditing ? editData.firstName : (profile.consultant ? profile.consultant.firstName : '')}
                  onChange=${(e) => setEditData({ ...editData, firstName: e.target.value })}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 ${!isEditing ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                />
              </div>

              <!-- Last Name -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Last Name<span class="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  disabled=${!isEditing}
                  value=${isEditing ? editData.lastName : (profile.consultant ? profile.consultant.lastName : '')}
                  onChange=${(e) => setEditData({ ...editData, lastName: e.target.value })}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 ${!isEditing ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                />
              </div>

              <!-- Department -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Department</label>
                <select
                  disabled=${!isEditing}
                  value=${isEditing ? editData.department : (profile.consultant ? profile.consultant.department : '')}
                  onChange=${(e) => setEditData({ ...editData, department: e.target.value })}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none ${!isEditing ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="">Select Department</option>
                  <option value="Consulting">Consulting</option>
                  <option value="IT">IT</option>
                  <option value="HR">HR</option>
                  <option value="Sales">Sales</option>
                  <option value="Finance">Finance</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <!-- Designation -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Designation</label>
                <input
                  type="text"
                  disabled=${!isEditing}
                  value=${isEditing ? editData.designation : (profile.consultant ? profile.consultant.designation : '')}
                  onChange=${(e) => setEditData({ ...editData, designation: e.target.value })}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 ${!isEditing ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                />
              </div>

              <!-- Mobile -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Mobile</label>
                <input
                  type="text"
                  placeholder="Contact Mobile"
                  disabled=${!isEditing}
                  value=${isEditing ? editData.mobile : (profile.consultant ? profile.consultant.mobile : '')}
                  onChange=${(e) => setEditData({ ...editData, mobile: e.target.value })}
                  class="w-full px-4 py-2.5 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 ${!isEditing ? 'bg-[#eef2f6] text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}"
                />
              </div>

              <!-- Status -->
              <div class="flex flex-col">
                <label class="text-sm font-semibold text-slate-800 mb-1">Status<span class="text-red-500">*</span></label>
                <select
                  disabled
                  value=${(profile.consultant ? profile.consultant.status : '') || 'ACTIVE'}
                  class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-500 rounded text-sm cursor-not-allowed focus:outline-none appearance-none"
                  style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>

            <!-- Profile Image Selector -->
            <div class="flex flex-col mt-4">
              <label class="text-sm font-semibold text-slate-800 mb-2">User Profile Image</label>
              
              <div class="flex items-center space-x-6">
                <!-- Circular Avatar -->
                <div class="relative w-28 h-28 rounded-full border-4 border-slate-100 shadow-md overflow-hidden bg-slate-50 flex items-center justify-center">
                  ${(isEditing ? editData.profileImage : (profile.consultant ? profile.consultant.profileImage : '')) ? html`
                    <img src=${isEditing ? editData.profileImage : (profile.consultant ? profile.consultant.profileImage : '')} class="w-full h-full object-cover" />
                  ` : html`
                    <!-- Checkerboard transparent avatar style -->
                    <div class="w-full h-full bg-[#007bff]/10 flex items-center justify-center text-[#007bff]">
                      <i data-lucide="user" class="w-12 h-12"></i>
                    </div>
                  `}
                  
                  <!-- Hover camera button overlay for editing -->
                  ${isEditing && html`
                    <button
                      type="button"
                      onClick=${() => fileInputRef.current && fileInputRef.current.click()}
                      class="absolute inset-0 bg-slate-900/60 flex flex-col items-center justify-center text-white hover:bg-slate-900/75 transition-all"
                    >
                      <i data-lucide="camera" class="w-5 h-5 mb-1 animate-pulse"></i>
                      <span class="text-[9px] font-bold uppercase tracking-wider">Upload</span>
                    </button>
                  `}
                </div>

                <!-- Hidden Input Selector -->
                <input
                  type="file"
                  ref=${fileInputRef}
                  onChange=${handleFileChange}
                  accept="image/*"
                  class="hidden"
                />
              </div>
            </div>

            <!-- View / Edit Form Action Buttons -->
            <div class="flex items-center justify-end space-x-4 border-t border-slate-100 pt-6">
              ${isEditing ? html`
                <!-- Cancel -->
                <button
                  type="button"
                  key="profile-btn-cancel"
                  onClick=${() => {
                    setIsEditing(false);
                    fetchProfile();
                  }}
                  class="px-5 py-2.5 bg-[#dc3545] hover:bg-[#c82333] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit"
                >
                  <i data-lucide="x" class="w-4 h-4"></i>
                  <span>Cancel</span>
                </button>

                <!-- Save -->
                <button
                  type="submit"
                  key="profile-btn-save"
                  disabled=${loading}
                  class="px-5 py-2.5 bg-[#28a745] hover:bg-[#218838] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit disabled:opacity-50"
                >
                  <i data-lucide="check" class="w-4 h-4"></i>
                  <span>Save</span>
                </button>
              ` : html`
                <!-- Change Password -->
                <button
                  type="button"
                  key="profile-btn-password"
                  onClick=${() => setIsChangingPassword(true)}
                  class="px-5 py-2.5 bg-[#28a745] hover:bg-[#218838] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit"
                >
                  <i data-lucide="key" class="w-4 h-4"></i>
                  <span>Change Password</span>
                </button>

                <!-- Edit Details -->
                <button
                  type="button"
                  key="profile-btn-edit"
                  onClick=${() => setIsEditing(true)}
                  class="px-5 py-2.5 bg-[#007bff] hover:bg-[#0069d9] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit"
                >
                  <i data-lucide="edit" class="w-4 h-4"></i>
                  <span>Edit</span>
                </button>
              `}
            </div>
          </form>
        </div>
      `}
    </div>
  `;
}

// --- MODULE: REPORTS GENERATION VIEW WITH EXCEL VIEWER & PDF EXPORT ---
function ReportsView({ token, activeRole, user }) {
  const allReportOptions = [
    { value: '101 - Sprint Plan Report', label: '101 - Sprint Plan Report', roles: ['PMO', 'Manager', 'Consultant'] },
    { value: '102 - Project Wise Time Report', label: '102 - Project Wise Time Report', roles: ['PMO', 'Manager'] },
    { value: '103 - Consultant Project Wise Time Report', label: '103 - Consultant Project Wise Time Report', roles: ['PMO', 'Manager', 'Consultant'] },
    { value: '104 - Sprint Status Report', label: '104 - Sprint Status Report', roles: ['PMO', 'Manager'] },
    { value: '105 - Consultant Wise Weekly Time Report', label: '105 - Consultant Wise Weekly Time Report', roles: ['PMO'] },
    { value: '106 - Project Status Report', label: '106 - Project Status Report', roles: ['PMO'] }
  ];

  const visibleReports = allReportOptions.filter(r => r.roles.includes(activeRole));
  const [reportType, setReportType] = useState(visibleReports.length > 0 ? visibleReports[0].value : '101 - Sprint Plan Report');
  
  // Dynamic Select Data
  const [projects, setProjects] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [sprints, setSprints] = useState([]);

  // Form Fields
  const [taskType, setTaskType] = useState('Internal+External');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedSprintId, setSelectedSprintId] = useState('');
  const [selectedConsultantId, setSelectedConsultantId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // UI States
  const [isDetailsCollapsed, setIsDetailsCollapsed] = useState(false);
  const [isGenerated, setIsGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState({ headers: [], rows: [], meta: null });

  // Auto-switch report type if role changes and current type is not accessible
  useEffect(() => {
    const visible = allReportOptions.filter(r => r.roles.includes(activeRole));
    if (visible.length > 0 && !visible.some(r => r.value === reportType)) {
      setReportType(visible[0].value);
      setIsGenerated(false);
      setPreviewData({ headers: [], rows: [], meta: null });
    }
  }, [activeRole]);

  // Fetch projects and consultants on mount
  useEffect(() => {
    fetch(`${API_BASE}/projects`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        setProjects(data);
        if (data.length > 0) {
          if (reportType.startsWith('102')) {
            setSelectedProjectId('All');
          } else {
            setSelectedProjectId(data[0].id);
          }
        }
      })
      .catch(e => console.error(e));

    fetch(`${API_BASE}/consultants`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        setConsultants(data);
        if (data.length > 0) {
          if (reportType.startsWith('105') && activeRole !== 'Consultant') {
            setSelectedConsultantId('All');
          } else {
            setSelectedConsultantId(data[0].id);
          }
        }
      })
      .catch(e => console.error(e));
  }, [token]);

  // Fetch sprints whenever selectedProjectId changes
  useEffect(() => {
    if (selectedProjectId && selectedProjectId !== 'All') {
      fetch(`${API_BASE}/projects/${encodeURIComponent(selectedProjectId)}/sprints`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => {
          setSprints(data);
          if (data.length > 0) {
            if (reportType.startsWith('104')) {
              setSelectedSprintId('All');
            } else {
              setSelectedSprintId(data[0].id);
            }
          } else {
            setSelectedSprintId(reportType.startsWith('104') ? 'All' : '');
          }
        })
        .catch(e => console.error(e));
    } else {
      setSprints([]);
      setSelectedSprintId(reportType.startsWith('104') ? 'All' : '');
    }
  }, [selectedProjectId, token, reportType]);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();

    let reportCode = '';
    if (reportType.startsWith('101')) reportCode = '101';
    else if (reportType.startsWith('102')) reportCode = '102';
    else if (reportType.startsWith('103')) reportCode = '103';
    else if (reportType.startsWith('104')) reportCode = '104';
    else if (reportType.startsWith('105')) reportCode = '105';
    else if (reportType.startsWith('106')) reportCode = '106';

    if (['101', '104', '106'].includes(reportCode)) {
      if (!selectedProjectId || selectedProjectId === 'All') {
        alert('Please select a project');
        return;
      }
      if (reportCode === '101' && !selectedSprintId) {
        alert('Please select a sprint');
        return;
      }
    }
    if (['102', '103', '105', '106'].includes(reportCode)) {
      if (!startDate || !endDate) {
        alert('Please select a start date and an end date');
        return;
      }
    }

    setLoading(true);
    try {
      let url = `${API_BASE}/reports/preview?reportType=${encodeURIComponent(reportType)}`;
      url += `&taskType=${encodeURIComponent(taskType)}`;
      url += `&projectId=${encodeURIComponent(selectedProjectId || 'All')}`;
      url += `&sprintId=${encodeURIComponent(selectedSprintId || 'All')}`;
      url += `&consultantId=${encodeURIComponent(selectedConsultantId || 'All')}`;
      url += `&startDate=${encodeURIComponent(startDate)}`;
      url += `&endDate=${encodeURIComponent(endDate)}`;

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPreviewData(data);
        setIsGenerated(true);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to generate report');
      }
    } catch (err) {
      console.error(err);
      alert('Error fetching report preview');
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = async () => {
    try {
      let url = `${API_BASE}/reports?reportType=${encodeURIComponent(reportType)}`;
      url += `&taskType=${encodeURIComponent(taskType)}`;
      url += `&projectId=${encodeURIComponent(selectedProjectId || 'All')}`;
      url += `&sprintId=${encodeURIComponent(selectedSprintId || 'All')}`;
      url += `&consultantId=${encodeURIComponent(selectedConsultantId || 'All')}`;
      url += `&startDate=${encodeURIComponent(startDate)}`;
      url += `&endDate=${encodeURIComponent(endDate)}`;

      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        alert('Failed to generate report');
        return;
      }
      const blob = await res.blob();
      const filename = `${reportType.replace(/\s+/g, '_')}_Report.csv`;
      const dlUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = dlUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(dlUrl);
    } catch (e) {
      console.error(e);
      alert('Error exporting CSV');
    }
  };

  const downloadPDF = () => {
    if (!previewData.headers || previewData.headers.length === 0) {
      alert('No data available to export to PDF');
      return;
    }

    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('PDF Export Library loading... Please try again in a few seconds');
        return;
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const meta = previewData.meta;

      let reportCode = '';
      if (reportType.startsWith('101')) reportCode = '101';
      else if (reportType.startsWith('102')) reportCode = '102';
      else if (reportType.startsWith('103')) reportCode = '103';
      else if (reportType.startsWith('104')) reportCode = '104';
      else if (reportType.startsWith('105')) reportCode = '105';
      else if (reportType.startsWith('106')) reportCode = '106';

      if (reportCode === '101') {
        // Cover Page
        doc.setDrawColor(0, 123, 255);
        doc.setLineWidth(1.5);
        doc.rect(5, 5, 200, 287);

        // Logo
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(220, 20, 60); // brand crimson
        doc.text('RiskQuotient', 20, 25);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(100, 110, 120);
        doc.text('A Cygeniq Company', 49, 25);
        
        doc.setFont('Helvetica', 'italic');
        doc.setFontSize(8);
        doc.text('THINK. LEARN. INNOVATE.', 20, 30);

        // Banner representation
        doc.setFillColor(240, 244, 250);
        doc.rect(20, 45, 170, 60, 'F');
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(28);
        doc.setTextColor(220, 20, 60);
        doc.text('SPRINT PLAN', 30, 75);
        doc.text('REPORT', 30, 88);

        // Info Card
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 225, 230);
        doc.setLineWidth(0.5);
        doc.rect(20, 120, 170, 55);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(80, 90, 100);
        doc.text('Customer Name:', 30, 135);
        doc.text('Project Name:', 30, 147);
        doc.text('Sprint Name:', 30, 159);

        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(33, 37, 41);
        doc.text(meta.customerName || 'N/A', 65, 135);
        doc.text(meta.projectName || 'N/A', 65, 147);
        doc.text(meta.sprintName || 'N/A', 65, 159);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(150, 155, 160);
        doc.text('Generated via ProjectPulse Portal', 20, 275);
        doc.text(new Date().toLocaleDateString('en-GB'), 160, 275);

        // Page 2: Table
        doc.addPage();
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(33, 37, 41);
        doc.text('Sprint Tasks List', 14, 15);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(120, 125, 130);
        doc.text(`Sprint: ${meta.sprintName} | Task Type: ${meta.taskType}`, 14, 20);

        doc.autoTable({
          head: [previewData.headers],
          body: previewData.rows,
          startY: 25,
          theme: 'striped',
          headStyles: { fillColor: [0, 123, 255], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
          bodyStyles: { fontSize: 8 },
          margin: { left: 14, right: 14 }
        });

      } else if (reportCode === '102' || reportCode === '103') {
        // Project or Consultant Wise Time Report
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text(reportCode === '102' ? 'Project Wise Time Report' : 'Consultant Project Wise Time Report', 14, 20);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(50, 60, 70);
        doc.text(`Total Time Spent: ${meta.totalTimeSpent.toFixed(2)} Hours`, 14, 28);
        doc.text(`Report Period: ${meta.startDate.split('-').reverse().join('-')} To ${meta.endDate.split('-').reverse().join('-')}`, 14, 34);
        doc.text(`Task Type: ${meta.taskType === 'Internal+External' ? 'External & Internal Tasks' : meta.taskType + ' Tasks'}`, 14, 40);

        if (reportCode === '103') {
          doc.text(`Consultant: ${meta.consultantName} (${meta.consultantEmail})`, 14, 46);
        }

        doc.autoTable({
          head: [previewData.headers],
          body: previewData.rows,
          startY: reportCode === '103' ? 52 : 48,
          theme: 'grid',
          headStyles: { fillColor: [0, 123, 255], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.5 },
          margin: { left: 14, right: 14 },
          didParseCell: function(data) {
            if (data.row.cells[0].text === 'Subtotal') {
              data.cell.styles.fontStyle = 'bold';
              data.cell.styles.fillColor = [240, 243, 246];
            }
          }
        });

        const finalY = doc.lastAutoTable.finalY + 15;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(33, 37, 41);
        doc.text('Project Summaries:', 14, finalY);

        let sumY = finalY + 6;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(60, 65, 70);
        meta.projectSummary.forEach(p => {
          doc.text(`• ${p.projectName}: ${p.totalHours.toFixed(2)} Hours`, 16, sumY);
          sumY += 6;
        });

        // Native PDF Bar Chart
        const chartY = sumY + 15;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(33, 37, 41);
        doc.text('Project - Wise Work Hours', 14, chartY);

        doc.setDrawColor(200, 205, 210);
        doc.setLineWidth(0.5);
        doc.line(25, chartY + 10, 25, chartY + 70);
        doc.line(25, chartY + 70, 185, chartY + 70);

        doc.setFontSize(7.5);
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(120, 125, 130);
        
        const yLabels = [0, 20, 40, 60, 80];
        yLabels.forEach(val => {
          const yPos = chartY + 70 - (val / 80) * 60;
          doc.text(String(val), 18, yPos + 2.5, { align: 'right' });
          doc.setDrawColor(240, 242, 244);
          doc.line(25, yPos, 185, yPos);
        });

        const barColors = [
          [255, 107, 139],
          [75, 163, 227],
          [255, 209, 102],
          [6, 214, 160],
          [247, 140, 108],
          [49, 151, 149]
        ];

        const summary = meta.projectSummary;
        const totalBars = summary.length;
        const totalWidth = 140;
        const barWidth = Math.min(18, (totalWidth / totalBars) * 0.5);
        const gap = (totalWidth - (barWidth * totalBars)) / (totalBars + 1);

        summary.forEach((p, idx) => {
          const barHeight = Math.min(60, (p.totalHours / 80) * 60);
          const xPos = 25 + gap + idx * (barWidth + gap);
          const yPos = chartY + 70 - barHeight;

          const color = barColors[idx % barColors.length];
          doc.setFillColor(color[0], color[1], color[2]);
          doc.rect(xPos, yPos, barWidth, barHeight, 'F');

          const shortName = p.projectName.length > 20 ? p.projectName.substring(0, 17) + '...' : p.projectName;
          doc.setFontSize(6.5);
          doc.text(shortName, xPos + (barWidth / 2), chartY + 73, { angle: -25, align: 'right' });
        });

      } else if (reportCode === '104') {
        // Sprint Status Report
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text('Sprint Status Report', 14, 20);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(50, 60, 70);
        doc.text(`Sprint Name: ${meta.sprintName}`, 14, 28);
        doc.text(`Project Name: ${meta.projectName}`, 14, 34);
        doc.text(`Customer Name: ${meta.customerName}`, 14, 40);

        if (meta.totalPlanned !== undefined) {
          doc.text(`Planned Effort: ${meta.totalPlanned} Hours | Actual Effort: ${meta.totalActual} Hours`, 14, 46);
        }

        doc.autoTable({
          head: [previewData.headers],
          body: previewData.rows,
          startY: meta.totalPlanned !== undefined ? 52 : 46,
          theme: 'striped',
          headStyles: { fillColor: [0, 123, 255], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.5 },
          margin: { left: 14, right: 14 }
        });

        // Status Breakdown Chart if available
        if (meta.statusCounts) {
          const finalY = doc.lastAutoTable.finalY + 15;
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(33, 37, 41);
          doc.text('Task Status Distribution:', 14, finalY);

          let statY = finalY + 8;
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(9);
          Object.entries(meta.statusCounts).forEach(([status, count]) => {
            doc.text(`${status}: ${count} Tasks`, 16, statY);
            statY += 6;
          });
        }

      } else if (reportCode === '105') {
        // Consultant Wise Weekly Time Report
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text('Consultant Wise Weekly Time Report', 14, 20);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(50, 60, 70);
        doc.text(`Total Time Spent: ${meta.totalTimeSpent.toFixed(2)} Hours`, 14, 28);
        doc.text(`Report Period: ${meta.startDate.split('-').reverse().join('-')} To ${meta.endDate.split('-').reverse().join('-')}`, 14, 34);

        doc.autoTable({
          head: [previewData.headers],
          body: previewData.rows,
          startY: 40,
          theme: 'grid',
          headStyles: { fillColor: [0, 123, 255], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.5 },
          margin: { left: 14, right: 14 },
          didParseCell: function(data) {
            if (data.row.cells[0].text === 'Subtotal') {
              data.cell.styles.fontStyle = 'bold';
              data.cell.styles.fillColor = [240, 243, 246];
            }
          }
        });

        if (meta.consultantSummary && meta.consultantSummary.length > 0) {
          const finalY = doc.lastAutoTable.finalY + 15;
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(33, 37, 41);
          doc.text('Consultant Summary:', 14, finalY);

          let sumY = finalY + 6;
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(9.5);
          meta.consultantSummary.forEach(c => {
            doc.text(`• ${c.consultantName}: ${c.totalHours.toFixed(2)} Hours`, 16, sumY);
            sumY += 6;
          });

          // Draw Consultant Chart
          const chartY = sumY + 15;
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(33, 37, 41);
          doc.text('Consultant - Wise Work Hours', 14, chartY);

          doc.setDrawColor(200, 205, 210);
          doc.setLineWidth(0.5);
          doc.line(25, chartY + 10, 25, chartY + 70);
          doc.line(25, chartY + 70, 185, chartY + 70);

          doc.setFontSize(7.5);
          doc.setFont('Helvetica', 'normal');
          doc.setTextColor(120, 125, 130);

          const maxHours = Math.max(80, ...meta.consultantSummary.map(c => c.totalHours));
          const yLabels = [0, Math.floor(maxHours * 0.25), Math.floor(maxHours * 0.5), Math.floor(maxHours * 0.75), Math.floor(maxHours)];
          
          yLabels.forEach(val => {
            const yPos = chartY + 70 - (val / maxHours) * 60;
            doc.text(String(val), 18, yPos + 2.5, { align: 'right' });
            doc.setDrawColor(240, 242, 244);
            doc.line(25, yPos, 185, yPos);
          });

          const totalC = meta.consultantSummary.length;
          const barWidth = Math.min(18, (140 / totalC) * 0.5);
          const gap = (140 - (barWidth * totalC)) / (totalC + 1);

          meta.consultantSummary.forEach((c, idx) => {
            const barHeight = (c.totalHours / maxHours) * 60;
            const xPos = 25 + gap + idx * (barWidth + gap);
            const yPos = chartY + 70 - barHeight;

            doc.setFillColor(75, 163, 227);
            doc.rect(xPos, yPos, barWidth, barHeight, 'F');

            const shortName = c.consultantName.length > 20 ? c.consultantName.substring(0, 17) + '...' : c.consultantName;
            doc.setFontSize(6.5);
            doc.text(shortName, xPos + (barWidth / 2), chartY + 73, { angle: -25, align: 'right' });
          });
        }

      } else if (reportCode === '106') {
        // Project Status Report
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(0, 123, 255);
        doc.text('Project Status Report', 14, 20);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(50, 60, 70);
        doc.text(`Total Time Spent: ${meta.actualHours.toFixed(2)} Hrs`, 14, 28);
        doc.text(`Report Period: ${meta.reportStartDate} To ${meta.reportEndDate}`, 14, 34);

        // Project Metadata Table
        doc.autoTable({
          head: [['Project Name', 'Start Date', 'End Date']],
          body: [[meta.projectName, meta.projectStartDate, meta.projectEndDate]],
          startY: 40,
          theme: 'grid',
          headStyles: { fillColor: [0, 123, 255], textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
          bodyStyles: { fontSize: 8, fontStyle: 'bold' },
          margin: { left: 14, right: 14 }
        });

        // Sprint Metrics Table
        doc.autoTable({
          body: [
            [`Total Sprints: ${meta.totalSprints}`, `Total Estimated Project Hrs : ${meta.plannedHours || ''}`],
            [`Completed Sprints: ${meta.completedSprints}`, `Total Consumed Hrs : ${meta.actualHours.toFixed(2)}`],
            [`Remaining Sprints: ${meta.remainingSprints}`, `Balance Remaining Hrs : ${meta.balanceHours !== '' ? Number(meta.balanceHours).toFixed(2) : ''}`]
          ],
          startY: doc.lastAutoTable.finalY + 6,
          theme: 'grid',
          bodyStyles: { fontSize: 8, fontStyle: 'bold' },
          margin: { left: 14, right: 14 }
        });

        let currentY = doc.lastAutoTable.finalY + 10;

        // Loop over sprints
        meta.sprints.forEach((s) => {
          if (currentY > 250) {
            doc.addPage();
            currentY = 20;
          }

          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(33, 37, 41);
          doc.text(`Sprint-${s.sprintNumber}: ${s.name}`, 14, currentY);

          const sprintBody = s.consultants.map(c => [c.name, c.hours.toFixed(2)]);
          sprintBody.push(['Total', s.totalHours.toFixed(2)]);

          doc.autoTable({
            head: [['Consultant Name', 'Total Efforts']],
            body: sprintBody,
            startY: currentY + 3,
            theme: 'grid',
            headStyles: { fillColor: [240, 240, 240], textColor: [50, 50, 50], fontSize: 8, fontStyle: 'bold' },
            bodyStyles: { fontSize: 7.5 },
            margin: { left: 14, right: 14 },
            didParseCell: function(data) {
              if (data.row.index === sprintBody.length - 1) {
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.fillColor = [245, 245, 245];
              }
            }
          });

          currentY = doc.lastAutoTable.finalY + 8;
        });

        // General logs if any
        if (meta.generalSprint) {
          if (currentY > 250) {
            doc.addPage();
            currentY = 20;
          }

          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(33, 37, 41);
          doc.text('Other Tasks (No Sprint)', 14, currentY);

          const generalBody = meta.generalSprint.consultants.map(c => [c.name, c.hours.toFixed(2)]);
          generalBody.push(['Total', meta.generalSprint.totalHours.toFixed(2)]);

          doc.autoTable({
            head: [['Consultant Name', 'Total Efforts']],
            body: generalBody,
            startY: currentY + 3,
            theme: 'grid',
            headStyles: { fillColor: [240, 240, 240], textColor: [50, 50, 50], fontSize: 8, fontStyle: 'bold' },
            bodyStyles: { fontSize: 7.5 },
            margin: { left: 14, right: 14 },
            didParseCell: function(data) {
              if (data.row.index === generalBody.length - 1) {
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.fillColor = [245, 245, 245];
              }
            }
          });

          currentY = doc.lastAutoTable.finalY + 8;
        }

        // Grand Total Project Time Spent
        if (currentY > 250) {
          doc.addPage();
          currentY = 20;
        }

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(33, 37, 41);
        doc.text('Total Project Time Spent', 14, currentY);

        const totalBody = meta.totalProjectTimeSpent.map(c => [c.name, c.hours.toFixed(2)]);
        totalBody.push(['Total', meta.grandTotalHours.toFixed(2)]);

        doc.autoTable({
          head: [['Consultant Name', 'Total Efforts']],
          body: totalBody,
          startY: currentY + 3,
          theme: 'grid',
          headStyles: { fillColor: [230, 235, 245], textColor: [40, 50, 80], fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fontSize: 7.5 },
          margin: { left: 14, right: 14 },
          didParseCell: function(data) {
            if (data.row.index === totalBody.length - 1) {
              data.cell.styles.fontStyle = 'bold';
              data.cell.styles.fillColor = [230, 235, 245];
            }
          }
        });
      }

      doc.save(`${reportType.replace(/\s+/g, '_')}_Report.pdf`);
    } catch (e) {
      console.error('PDF generation failed:', e);
      alert('Failed to generate PDF.');
    }
  };

  const renderSVGChart = (projectSummary) => {
    if (!projectSummary || projectSummary.length === 0) return null;
    
    const height = 300;
    const width = 600;
    const paddingLeft = 60;
    const paddingRight = 30;
    const paddingTop = 40;
    const paddingBottom = 60;
    
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxVal = Math.max(80, ...projectSummary.map(p => p.totalHours));
    
    const yGridValues = [0, Math.floor(maxVal * 0.25), Math.floor(maxVal * 0.5), Math.floor(maxVal * 0.75), Math.floor(maxVal)];
    const barColors = [
      '#ff6b8b', '#4ba3e3', '#ffd166', '#06d6a0', '#f78c6c', '#319795'
    ];
    
    const totalBars = projectSummary.length;
    const barWidth = Math.min(30, (chartWidth / totalBars) * 0.4);
    const gap = (chartWidth - (barWidth * totalBars)) / (totalBars + 1);
    
    return html`
      <div class="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm mt-8">
        <h4 class="font-bold text-slate-800 text-sm font-outfit mb-4">Project - Wise Work Hours</h4>
        
        <div class="flex items-center space-x-2 mb-6">
          <div class="w-4 h-4 rounded-sm bg-[#ff6b8b]"></div>
          <span class="text-xs text-slate-600 font-semibold">Hours Spent</span>
        </div>
        
        <svg width="100%" height=${height} viewBox="0 0 ${width} ${height}" class="overflow-visible select-none font-sans">
          ${yGridValues.map(val => {
            const y = paddingTop + chartHeight - (val / maxVal) * chartHeight;
            return html`
              <line x1=${paddingLeft} y1=${y} x2=${width - paddingRight} y2=${y} stroke="#f1f5f9" stroke-width="1.5" />
              <text x=${paddingLeft - 10} y=${y + 4} text-anchor="end" class="text-[10px] fill-slate-400 font-medium font-mono">${val}</text>
            `;
          })}
          
          <line x1=${paddingLeft} y1=${paddingTop} x2=${paddingLeft} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          <line x1=${paddingLeft} y1=${paddingTop + chartHeight} x2=${width - paddingRight} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          
          ${projectSummary.map((p, idx) => {
            const barHeight = (p.totalHours / maxVal) * chartHeight;
            const x = paddingLeft + gap + idx * (barWidth + gap);
            const y = paddingTop + chartHeight - barHeight;
            const color = barColors[idx % barColors.length];
            const shortName = p.projectName.length > 22 ? p.projectName.substring(0, 19) + '...' : p.projectName;
            
            return html`
              <rect x=${x} y=${y} width=${barWidth} height=${barHeight} fill=${color} rx="3" class="transition-all duration-300 hover:opacity-90" />
              <g transform="translate(${x + barWidth / 2}, ${paddingTop + chartHeight + 15}) rotate(-25)">
                <text x="0" y="0" text-anchor="end" class="text-[9px] fill-slate-500 font-medium font-outfit select-none uppercase truncate">
                  ${shortName}
                </text>
              </g>
            `;
          })}
        </svg>
      </div>
    `;
  };

  const renderConsultantChart = (consultantSummary) => {
    if (!consultantSummary || consultantSummary.length === 0) return null;
    
    const height = 300;
    const width = 600;
    const paddingLeft = 60;
    const paddingRight = 30;
    const paddingTop = 40;
    const paddingBottom = 60;
    
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxVal = Math.max(80, ...consultantSummary.map(c => c.totalHours));
    
    const yGridValues = [0, Math.floor(maxVal * 0.25), Math.floor(maxVal * 0.5), Math.floor(maxVal * 0.75), Math.floor(maxVal)];
    const totalBars = consultantSummary.length;
    const barWidth = Math.min(30, (chartWidth / totalBars) * 0.4);
    const gap = (chartWidth - (barWidth * totalBars)) / (totalBars + 1);
    
    return html`
      <div class="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm mt-8">
        <h4 class="font-bold text-slate-800 text-sm font-outfit mb-4">Consultant - Wise Work Hours</h4>
        <svg width="100%" height=${height} viewBox="0 0 ${width} ${height}" class="overflow-visible select-none font-sans">
          ${yGridValues.map(val => {
            const y = paddingTop + chartHeight - (val / maxVal) * chartHeight;
            return html`
              <line x1=${paddingLeft} y1=${y} x2=${width - paddingRight} y2=${y} stroke="#f1f5f9" stroke-width="1.5" />
              <text x=${paddingLeft - 10} y=${y + 4} text-anchor="end" class="text-[10px] fill-slate-400 font-medium font-mono">${val}</text>
            `;
          })}
          <line x1=${paddingLeft} y1=${paddingTop} x2=${paddingLeft} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          <line x1=${paddingLeft} y1=${paddingTop + chartHeight} x2=${width - paddingRight} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          ${consultantSummary.map((c, idx) => {
            const barHeight = (c.totalHours / maxVal) * chartHeight;
            const x = paddingLeft + gap + idx * (barWidth + gap);
            const y = paddingTop + chartHeight - barHeight;
            const shortName = c.consultantName.length > 22 ? c.consultantName.substring(0, 19) + '...' : c.consultantName;
            
            return html`
              <rect x=${x} y=${y} width=${barWidth} height=${barHeight} fill="#4ba3e3" rx="3" class="transition-all duration-300 hover:opacity-90" />
              <g transform="translate(${x + barWidth / 2}, ${paddingTop + chartHeight + 15}) rotate(-25)">
                <text x="0" y="0" text-anchor="end" class="text-[9px] fill-slate-500 font-medium font-outfit uppercase truncate">${shortName}</text>
              </g>
            `;
          })}
        </svg>
      </div>
    `;
  };

  const renderPlannedVsActualChart = (projectSummary) => {
    if (!projectSummary || projectSummary.length === 0) return null;
    
    const height = 320;
    const width = 600;
    const paddingLeft = 60;
    const paddingRight = 30;
    const paddingTop = 40;
    const paddingBottom = 60;
    
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxVal = Math.max(80, ...projectSummary.flatMap(p => [p.planned, p.actual]));
    
    const yGridValues = [0, Math.floor(maxVal * 0.25), Math.floor(maxVal * 0.5), Math.floor(maxVal * 0.75), Math.floor(maxVal)];
    const totalGroups = projectSummary.length;
    const groupWidth = Math.min(60, (chartWidth / totalGroups) * 0.7);
    const barWidth = groupWidth * 0.4;
    const gap = (chartWidth - (groupWidth * totalGroups)) / (totalGroups + 1);
    
    return html`
      <div class="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm mt-8">
        <h4 class="font-bold text-slate-800 text-sm font-outfit mb-4">Planned vs Actual Hours</h4>
        <div class="flex items-center space-x-6 mb-4 text-xs font-semibold text-slate-600">
          <div class="flex items-center space-x-1.5">
            <div class="w-3.5 h-3.5 bg-slate-400 rounded-sm"></div>
            <span>Planned Effort</span>
          </div>
          <div class="flex items-center space-x-1.5">
            <div class="w-3.5 h-3.5 bg-[#ff6b8b] rounded-sm"></div>
            <span>Actual Effort</span>
          </div>
        </div>
        <svg width="100%" height=${height} viewBox="0 0 ${width} ${height}" class="overflow-visible select-none font-sans">
          ${yGridValues.map(val => {
            const y = paddingTop + chartHeight - (val / maxVal) * chartHeight;
            return html`
              <line x1=${paddingLeft} y1=${y} x2=${width - paddingRight} y2=${y} stroke="#f1f5f9" stroke-width="1.5" />
              <text x=${paddingLeft - 10} y=${y + 4} text-anchor="end" class="text-[10px] fill-slate-400 font-medium font-mono">${val}</text>
            `;
          })}
          <line x1=${paddingLeft} y1=${paddingTop} x2=${paddingLeft} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          <line x1=${paddingLeft} y1=${paddingTop + chartHeight} x2=${width - paddingRight} y2=${paddingTop + chartHeight} stroke="#cbd5e1" stroke-width="1" />
          ${projectSummary.map((p, idx) => {
            const plannedHeight = (p.planned / maxVal) * chartHeight;
            const actualHeight = (p.actual / maxVal) * chartHeight;
            const xGroup = paddingLeft + gap + idx * (groupWidth + gap);
            
            const xPlanned = xGroup;
            const xActual = xGroup + barWidth + 2;
            const yPlanned = paddingTop + chartHeight - plannedHeight;
            const yActual = paddingTop + chartHeight - actualHeight;
            const shortName = p.projectName.length > 20 ? p.projectName.substring(0, 17) + '...' : p.projectName;
            
            return html`
              <!-- Planned Bar -->
              <rect x=${xPlanned} y=${yPlanned} width=${barWidth} height=${plannedHeight} fill="#cbd5e1" rx="2" class="transition-all duration-300 hover:opacity-90" />
              <!-- Actual Bar -->
              <rect x=${xActual} y=${yActual} width=${barWidth} height=${actualHeight} fill="#ff6b8b" rx="2" class="transition-all duration-300 hover:opacity-90" />
              <g transform="translate(${xGroup + groupWidth / 2}, ${paddingTop + chartHeight + 15}) rotate(-25)">
                <text x="0" y="0" text-anchor="end" class="text-[9px] fill-slate-500 font-medium font-outfit uppercase truncate">${shortName}</text>
              </g>
            `;
          })}
        </svg>
      </div>
    `;
  };

  const renderFilters = () => {
    let reportCode = '';
    if (reportType.startsWith('101')) reportCode = '101';
    else if (reportType.startsWith('102')) reportCode = '102';
    else if (reportType.startsWith('103')) reportCode = '103';
    else if (reportType.startsWith('104')) reportCode = '104';
    else if (reportType.startsWith('105')) reportCode = '105';
    else if (reportType.startsWith('106')) reportCode = '106';

    const showTaskType = ['101', '102', '103', '104', '105'].includes(reportCode);
    const showProject = ['101', '102', '103', '104', '106'].includes(reportCode);
    const showSprint = ['101', '104'].includes(reportCode);
    const showConsultant = ['103', '105'].includes(reportCode);
    const showDates = ['102', '103', '105', '106'].includes(reportCode);

    return html`
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <!-- Filter: Task Type -->
        ${showTaskType && html`
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Task Type</label>
            <select
              value=${taskType}
              onChange=${(e) => setTaskType(e.target.value)}
              class="bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
            >
              <option value="Internal+External">Internal+External</option>
              <option value="Internal">Internal</option>
              <option value="External">External</option>
            </select>
          </div>
        `}

        <!-- Filter: Project Name -->
        ${showProject && html`
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Project Name<span class="text-red-500">*</span></label>
            <select
              value=${selectedProjectId}
              onChange=${(e) => setSelectedProjectId(e.target.value)}
              required
              class="bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
            >
              ${['102', '103'].includes(reportCode) && html`<option value="All">All Projects</option>`}
              ${['101', '104', '106'].includes(reportCode) && html`<option value="">Select Project</option>`}
              ${projects.map(p => html`<option key=${p.id} value=${p.id}>${p.id} - ${p.name}</option>`)}
            </select>
          </div>
        `}

        <!-- Filter: Sprint Name -->
        ${showSprint && html`
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Sprint Name<span class="text-red-500">*</span></label>
            <select
              value=${selectedSprintId}
              onChange=${(e) => setSelectedSprintId(e.target.value)}
              required
              class="bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007bff]/20"
            >
              ${reportCode === '104' && html`<option value="All">All Sprints</option>`}
              ${reportCode === '101' && html`<option value="">Select Sprint</option>`}
              ${sprints.map(s => html`<option key=${s.id} value=${s.id}>${s.name}</option>`)}
            </select>
          </div>
        `}

        <!-- Filter: Consultant -->
        ${showConsultant && html`
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Consultant<span class="text-red-500">*</span></label>
            <select
              value=${selectedConsultantId}
              onChange=${(e) => setSelectedConsultantId(e.target.value)}
              disabled=${activeRole === 'Consultant'}
              required
              class="bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              ${reportCode === '105' && activeRole !== 'Consultant' && html`<option value="All">All Consultants</option>`}
              ${consultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName}</option>`)}
            </select>
          </div>
        `}

        <!-- Filter: Dates -->
        ${showDates && html`
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Start Date<span class="text-red-500">*</span></label>
            <${DatePicker}
              value=${startDate}
              onChange=${setStartDate}
            />
          </div>
          <div class="flex flex-col">
            <label class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">End Date<span class="text-red-500">*</span></label>
            <${DatePicker}
              value=${endDate}
              onChange=${setEndDate}
            />
          </div>
        `}
      </div>
    `;
  };

  const renderPreviewContent = () => {
    let reportCode = '';
    if (reportType.startsWith('101')) reportCode = '101';
    else if (reportType.startsWith('102')) reportCode = '102';
    else if (reportType.startsWith('103')) reportCode = '103';
    else if (reportType.startsWith('104')) reportCode = '104';
    else if (reportType.startsWith('105')) reportCode = '105';
    else if (reportType.startsWith('106')) reportCode = '106';

    switch (reportCode) {
      case '101':
        return html`
          <div class="flex flex-col space-y-6">
            <!-- Cover Banner and Logo Row -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center border-b border-slate-100 pb-8">
              <!-- RiskQuotient Logo box -->
              <div class="flex flex-col items-start pr-0 lg:pr-8 border-b lg:border-b-0 lg:border-r border-slate-200 pb-6 lg:pb-0">
                <div class="flex items-baseline mb-1">
                  <span class="text-3xl font-black text-[#c53030] tracking-tight font-outfit">RiskQuotient</span>
                  <span class="text-xs text-slate-400 font-medium ml-2">A Cygeniq Company</span>
                </div>
                <span class="text-[10px] font-bold text-slate-400 tracking-[0.2em] font-mono mb-6 uppercase">THINK. LEARN. INNOVATE.</span>
              </div>

              <!-- Banner Image -->
              <div class="w-full">
                <img
                  src="/sprint_banner.png"
                  alt="Sprint Plan Report banner"
                  class="w-full max-h-56 object-cover rounded-xl shadow-sm border border-slate-100"
                />
              </div>
            </div>

            <!-- Titles Block -->
            <div class="flex flex-col space-y-6 pt-4">
              <h3 class="text-4xl font-extrabold text-[#c53030] tracking-tight font-outfit uppercase leading-none">
                Sprint Plan Report
              </h3>

              <!-- Metadata List Card -->
              <div class="bg-slate-50 border border-slate-200 rounded-xl p-6 max-w-2xl font-outfit space-y-3">
                <div class="grid grid-cols-3 gap-2">
                  <span class="text-sm font-bold text-slate-500 uppercase">Customer Name</span>
                  <span class="text-sm font-bold text-slate-800 col-span-2">${previewData.meta.customerName}</span>
                </div>
                <div class="grid grid-cols-3 gap-2 border-t border-slate-200/60 pt-3">
                  <span class="text-sm font-bold text-slate-500 uppercase">Project Name</span>
                  <span class="text-sm font-bold text-slate-800 col-span-2">${previewData.meta.projectName}</span>
                </div>
                <div class="grid grid-cols-3 gap-2 border-t border-slate-200/60 pt-3">
                  <span class="text-sm font-bold text-slate-500 uppercase">Sprint Name</span>
                  <span class="text-sm font-bold text-slate-800 col-span-2">${previewData.meta.sprintName}</span>
                </div>
              </div>
            </div>

            <!-- Sprint Tasks Data Table -->
            <div class="pt-8 space-y-4">
              <h4 class="font-extrabold text-slate-800 text-lg font-outfit">Sprint Tasks List</h4>
              <div class="overflow-x-auto border border-slate-200 rounded-xl">
                <table class="w-full text-left border-collapse font-sans text-xs">
                  <thead>
                    <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200 select-none">
                      <th class="px-4 py-3">Task Code</th>
                      <th class="px-4 py-3">Task Name</th>
                      <th class="px-4 py-3">Task Type</th>
                      <th class="px-4 py-3">Billing Type</th>
                      <th class="px-4 py-3 text-right">Planned Effort (Hrs)</th>
                      <th class="px-4 py-3 text-right">Actual Effort (Hrs)</th>
                      <th class="px-4 py-3">Status</th>
                      <th class="px-4 py-3">Assignee</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${previewData.rows.length === 0 ? html`
                      <tr>
                        <td colSpan="8" class="text-center py-12 text-slate-400 font-medium">No tasks found for this sprint</td>
                      </tr>
                    ` : previewData.rows.map(row => html`
                      <tr class="hover:bg-slate-50/60 transition-all text-slate-800 font-medium">
                        <td class="px-4 py-3 font-semibold font-mono text-slate-500">${row[0]}</td>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[1]}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${row[2] === 'Internal' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200'}">${row[2]}</span></td>
                        <td class="px-4 py-3">${row[3]}</td>
                        <td class="px-4 py-3 text-right font-mono font-semibold">${row[4]}</td>
                        <td class="px-4 py-3 text-right font-mono font-semibold text-[#c53030]">${row[5]}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">${row[6]}</span></td>
                        <td class="px-4 py-3 text-slate-600 font-semibold">${row[7]}</td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      case '102':
        return html`
          <div class="flex flex-col space-y-8">
            <div class="flex flex-col items-center justify-center text-center space-y-3 pb-8 border-b border-slate-100">
              <h3 class="text-3xl font-black text-slate-800 font-outfit uppercase">Project Wise Time Report</h3>
              <h4 class="text-xl font-bold text-slate-600 font-outfit">
                Total Time Logged: <span class="text-[#007bff]">${previewData.meta.totalTimeSpent.toFixed(2)} Hours</span>
              </h4>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Period: ${startDate.split('-').reverse().join('-')} To ${endDate.split('-').reverse().join('-')}
              </p>
              <span class="px-3 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                Task Type: ${taskType === 'Internal+External' ? 'External & Internal Tasks' : taskType + ' Tasks'}
              </span>
            </div>

            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200">
                    <th class="px-4 py-3">Project Name</th>
                    <th class="px-4 py-3">Consultant Email</th>
                    <th class="px-4 py-3">Task Name</th>
                    <th class="px-4 py-3">Task Type</th>
                    <th class="px-4 py-3 text-right">Time Spent (Hrs)</th>
                    <th class="px-4 py-3">Log Date</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${previewData.rows.length === 0 ? html`
                    <tr><td colSpan="6" class="text-center py-12 text-slate-400 font-medium">No time logs found</td></tr>
                  ` : previewData.rows.map(row => {
                    const isSub = row[0] === 'Subtotal';
                    return html`
                      <tr class=${isSub ? 'bg-slate-50 text-slate-800 font-extrabold border-y border-slate-200' : 'hover:bg-slate-50/40 text-slate-600 font-semibold'}>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[0]}</td>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[1]}</td>
                        <td class="px-4 py-3">${row[2]}</td>
                        <td class="px-4 py-3">${row[3] ? html`<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${row[3] === 'Internal' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">${row[3]}</span>` : ''}</td>
                        <td class="px-4 py-3 text-right font-mono font-bold text-[#c53030]">${row[4] ? parseFloat(row[4]).toFixed(2) : '0.00'}</td>
                        <td class="px-4 py-3 font-mono text-slate-400">${row[5]}</td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>

            <!-- Chart Row -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-100">
              <div class="lg:col-span-1 space-y-4">
                <h4 class="font-extrabold text-slate-800 text-sm font-outfit uppercase tracking-wider">Project Hours Summary</h4>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6 font-outfit space-y-3">
                  ${previewData.meta.projectSummary.map(p => html`
                    <div class="flex justify-between items-center text-xs font-semibold">
                      <span class="text-slate-500 uppercase truncate max-w-[150px] mr-2" title=${p.projectName}>${p.projectName}</span>
                      <span class="text-slate-800 font-bold font-mono">${p.totalHours.toFixed(2)} Hours</span>
                    </div>
                  `)}
                </div>
              </div>
              <div class="lg:col-span-2">
                ${renderSVGChart(previewData.meta.projectSummary)}
              </div>
            </div>
          </div>
        `;
      case '103':
        return html`
          <div class="flex flex-col space-y-8">
            <!-- Titles header block -->
            <div class="flex flex-col items-center justify-center text-center space-y-3 pb-8 border-b border-slate-100">
              <h3 class="text-3xl font-black text-slate-800 font-outfit uppercase">
                Consultant Project Wise Time Report
              </h3>
              <h4 class="text-xl font-bold text-slate-600 font-outfit">
                Total Time Spent: <span class="text-[#007bff]">${previewData.meta.totalTimeSpent.toFixed(2)} Hours</span>
              </h4>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Report Period: ${startDate.split('-').reverse().join('-')} To ${endDate.split('-').reverse().join('-')}
              </p>
              <span class="px-3 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                Task Type: ${previewData.meta.taskType === 'Internal+External' ? 'External & Internal Tasks' : previewData.meta.taskType + ' Tasks'}
              </span>
            </div>

            <!-- Main Data Table -->
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200 select-none">
                    <th class="px-4 py-3">Consultant Email</th>
                    <th class="px-4 py-3">Project Name</th>
                    <th class="px-4 py-3">Task Name</th>
                    <th class="px-4 py-3">Task Type</th>
                    <th class="px-4 py-3 text-right">Time Spent (In Hours)</th>
                    <th class="px-4 py-3">Log Date</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${previewData.rows.length === 0 ? html`
                    <tr>
                      <td colSpan="6" class="text-center py-12 text-slate-400 font-medium">No time logs logged for this period</td>
                    </tr>
                  ` : previewData.rows.map(row => {
                    const isSub = row[0] === 'Subtotal';
                    return html`
                      <tr class=${isSub ? 'bg-slate-50 text-slate-800 font-extrabold border-y border-slate-200' : 'hover:bg-slate-50/40 text-slate-600 font-semibold'}>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[0]}</td>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[1]}</td>
                        <td class="px-4 py-3">${row[2]}</td>
                        <td class="px-4 py-3">${row[3] ? html`<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${row[3] === 'Internal' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">${row[3]}</span>` : ''}</td>
                        <td class="px-4 py-3 text-right font-mono font-bold text-[#c53030]">${row[4] ? parseFloat(row[4]).toFixed(2) : '0.00'}</td>
                        <td class="px-4 py-3 font-mono text-slate-400">${row[5]}</td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>

            <!-- Projects Bullet List & Chart Row -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-100">
              <!-- Summaries Bullets -->
              <div class="lg:col-span-1 space-y-4">
                <h4 class="font-extrabold text-slate-800 text-sm font-outfit uppercase tracking-wider">Project Hours Summary</h4>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6 font-outfit space-y-3">
                  ${previewData.meta.projectSummary.length === 0 ? html`
                    <span class="text-xs text-slate-400 font-medium">No summaries available</span>
                  ` : previewData.meta.projectSummary.map(p => html`
                    <div class="flex justify-between items-center text-xs font-semibold">
                      <span class="text-slate-500 uppercase truncate max-w-[150px] mr-2" title=${p.projectName}>${p.projectName}</span>
                      <span class="text-slate-800 font-bold font-mono">${p.totalHours.toFixed(2)} Hours</span>
                    </div>
                  `)}
                </div>
              </div>

              <!-- SVG Bar Chart -->
              <div class="lg:col-span-2">
                ${renderSVGChart(previewData.meta.projectSummary)}
              </div>
            </div>
          </div>
        `;
      case '104':
        return html`
          <div class="flex flex-col space-y-8">
            <div class="flex flex-col items-center justify-center text-center space-y-3 pb-8 border-b border-slate-100">
              <h3 class="text-3xl font-black text-slate-800 font-outfit uppercase">Sprint Status Report</h3>
              <h4 class="text-xl font-bold text-slate-600 font-outfit">
                Sprint: <span class="text-[#007bff]">${previewData.meta.sprintName}</span>
              </h4>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Project: ${previewData.meta.projectName} | Customer: ${previewData.meta.customerName}
              </p>
              ${previewData.meta.startDate && html`
                <span class="px-3 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  Timeline: ${previewData.meta.startDate} To ${previewData.meta.endDate} (${previewData.meta.status})
                </span>
              `}
            </div>

            ${previewData.meta.totalPlanned !== undefined && html`
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 font-outfit">
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6">
                  <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Planned Effort</span>
                  <div class="text-2xl font-extrabold text-slate-800 mt-1">${previewData.meta.totalPlanned} Hrs</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6">
                  <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Actual Effort</span>
                  <div class="text-2xl font-extrabold text-[#c53030] mt-1">${previewData.meta.totalActual} Hrs</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6">
                  <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tasks Count</span>
                  <div class="text-2xl font-extrabold text-slate-800 mt-1">${previewData.rows.length}</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-6">
                  <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Effort Variance</span>
                  <div class="text-2xl font-extrabold text-slate-800 mt-1">${(previewData.meta.totalPlanned - previewData.meta.totalActual).toFixed(1)} Hrs</div>
                </div>
              </div>
            `}

            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200">
                    ${previewData.headers.map(h => html`<th class="px-4 py-3">${h}</th>`)}
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${previewData.rows.length === 0 ? html`
                    <tr><td colSpan=${previewData.headers.length} class="text-center py-12 text-slate-400 font-medium">No records found</td></tr>
                  ` : previewData.rows.map(row => html`
                    <tr class="hover:bg-slate-50/40 text-slate-600 font-semibold">
                      ${row.map((cell, idx) => {
                        if (idx === 5) {
                          return html`
                            <td class="px-4 py-3">
                              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">${cell}</span>
                            </td>
                          `;
                        }
                        return html`<td class="px-4 py-3">${cell}</td>`;
                      })}
                    </tr>
                  `)}
                </tbody>
              </table>
            </div>

            ${previewData.meta.statusCounts && html`
              <div class="flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-2xl shadow-sm mt-8 max-w-xl mx-auto">
                <h4 class="font-bold text-slate-800 text-sm font-outfit mb-4">Task Status Distribution</h4>
                <div class="w-full space-y-3 font-outfit">
                  ${Object.entries(previewData.meta.statusCounts).map(([status, count]) => {
                    const max = Math.max(...Object.values(previewData.meta.statusCounts));
                    const percentage = (count / max) * 100;
                    return html`
                      <div class="space-y-1">
                        <div class="flex justify-between text-xs font-semibold text-slate-700">
                          <span>${status}</span>
                          <span>${count} Tasks</span>
                        </div>
                        <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div class="h-full bg-[#007bff]" style=${{ width: `${percentage}%` }}></div>
                        </div>
                      </div>
                    `;
                  })}
                </div>
              </div>
            `}
          </div>
        `;
      case '105':
        return html`
          <div class="flex flex-col space-y-8">
            <div class="flex flex-col items-center justify-center text-center space-y-3 pb-8 border-b border-slate-100">
              <h3 class="text-3xl font-black text-slate-800 font-outfit uppercase">Consultant Wise Weekly Time Report</h3>
              <h4 class="text-xl font-bold text-slate-600 font-outfit">
                Total Time Logged: <span class="text-[#007bff]">${previewData.meta.totalTimeSpent.toFixed(2)} Hours</span>
              </h4>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Period: ${startDate.split('-').reverse().join('-')} To ${endDate.split('-').reverse().join('-')}
              </p>
            </div>

            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200">
                    <th class="px-4 py-3">Consultant Name</th>
                    <th class="px-4 py-3">Week Period</th>
                    <th class="px-4 py-3 text-right">Total Hours</th>
                    <th class="px-4 py-3">Projects Worked On</th>
                    <th class="px-4 py-3 text-right">Logs Count</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${previewData.rows.length === 0 ? html`
                    <tr><td colSpan="5" class="text-center py-12 text-slate-400 font-medium">No records found</td></tr>
                  ` : previewData.rows.map(row => {
                    const isSub = row[0] === 'Subtotal';
                    return html`
                      <tr class=${isSub ? 'bg-slate-50 text-slate-800 font-extrabold border-y border-slate-200' : 'hover:bg-slate-50/40 text-slate-600 font-semibold'}>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[0]}</td>
                        <td class="px-4 py-3 font-semibold text-slate-800">${row[1]}</td>
                        <td class="px-4 py-3 text-right font-mono font-bold text-[#c53030]">${parseFloat(row[2]).toFixed(2)}</td>
                        <td class="px-4 py-3">${row[3]}</td>
                        <td class="px-4 py-3 text-right font-mono text-slate-400">${row[4]}</td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>

            ${previewData.meta.consultantSummary && previewData.meta.consultantSummary.length > 0 && html`
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-100">
                <div class="lg:col-span-1 space-y-4">
                  <h4 class="font-extrabold text-slate-800 text-sm font-outfit uppercase tracking-wider">Consultant Summaries</h4>
                  <div class="bg-slate-50 border border-slate-200 rounded-xl p-6 font-outfit space-y-3">
                    ${previewData.meta.consultantSummary.map(c => html`
                      <div class="flex justify-between items-center text-xs font-semibold">
                        <span class="text-slate-500 uppercase truncate max-w-[150px] mr-2">${c.consultantName}</span>
                        <span class="text-slate-800 font-bold font-mono">${c.totalHours.toFixed(2)} Hours</span>
                      </div>
                    `)}
                  </div>
                </div>
                <div class="lg:col-span-2">
                  ${renderConsultantChart(previewData.meta.consultantSummary)}
                </div>
              </div>
            `}
          </div>
        `;
      case '106':
        return html`
          <div class="flex flex-col space-y-6">
            <div class="flex flex-col items-center justify-center text-center space-y-2 pb-6 border-b border-slate-100">
              <h3 class="text-3xl font-black text-slate-800 font-outfit uppercase">Project Status Report</h3>
              <div class="text-sm font-bold text-slate-700 font-outfit">
                Total Time Spent: <span class="text-[#007bff]">${previewData.meta.actualHours.toFixed(2)} Hrs</span>
              </div>
              <p class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Report Period: ${previewData.meta.reportStartDate} To ${previewData.meta.reportEndDate} <span class="text-slate-400">(Generated On: ${previewData.meta.generatedAt})</span>
              </p>
            </div>

            <!-- Table 1: Project metadata -->
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200">
                    <th class="px-4 py-2.5 w-1/2">Project Name</th>
                    <th class="px-4 py-2.5">Start Date</th>
                    <th class="px-4 py-2.5">End Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="text-slate-700 font-bold border-b border-slate-100">
                    <td class="px-4 py-3 text-slate-800 font-black">${previewData.meta.projectName}</td>
                    <td class="px-4 py-3">${previewData.meta.projectStartDate}</td>
                    <td class="px-4 py-3">${previewData.meta.projectEndDate}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Table 2: Sprint Metrics -->
            <div class="overflow-x-auto border border-slate-200 rounded-xl">
              <table class="w-full text-left border-collapse font-sans text-xs">
                <tbody>
                  <tr class="border-b border-slate-100">
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Total Sprints: <span class="text-slate-800 font-bold">${previewData.meta.totalSprints}</span></td>
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Total Estimated Project Hrs : <span class="text-slate-800 font-bold">${previewData.meta.plannedHours || ''}</span></td>
                  </tr>
                  <tr class="border-b border-slate-100">
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Completed Sprints: <span class="text-slate-800 font-bold">${previewData.meta.completedSprints}</span></td>
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Total Consumed Hrs : <span class="text-slate-800 font-bold">${previewData.meta.actualHours.toFixed(2)}</span></td>
                  </tr>
                  <tr>
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Remaining Sprints: <span class="text-slate-800 font-bold">${previewData.meta.remainingSprints}</span></td>
                    <td class="px-4 py-2.5 font-semibold text-slate-600 w-1/2">Balance Remaining Hrs : <span class="text-slate-800 font-bold">${previewData.meta.balanceHours !== '' ? Number(previewData.meta.balanceHours).toFixed(2) : ''}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Loop over Sprints -->
            ${previewData.meta.sprints.map(s => html`
              <div class="space-y-2">
                <h4 class="text-xs font-extrabold text-slate-700 font-outfit uppercase tracking-wider">Sprint-${s.sprintNumber}: ${s.name}</h4>
                <div class="overflow-x-auto border border-slate-200 rounded-xl">
                  <table class="w-full text-left border-collapse font-sans text-xs">
                    <thead>
                      <tr class="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                        <th class="px-4 py-2 w-2/3">Consultant Name</th>
                        <th class="px-4 py-2">Total Efforts</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      ${s.consultants.length === 0 ? html`
                        <tr><td colspan="2" class="px-4 py-3 text-center text-slate-400 italic">No efforts logged in this sprint during the selected period</td></tr>
                      ` : s.consultants.map(c => html`
                        <tr class="text-slate-600 font-semibold">
                          <td class="px-4 py-2">${c.name}</td>
                          <td class="px-4 py-2 font-mono">${c.hours.toFixed(2)}</td>
                        </tr>
                      `)}
                      <tr class="bg-slate-50/50 font-bold text-slate-800">
                        <td class="px-4 py-2 text-slate-900">Total</td>
                        <td class="px-4 py-2 font-mono">${s.totalHours.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `)}

            <!-- General logs -->
            ${previewData.meta.generalSprint && html`
              <div class="space-y-2">
                <h4 class="text-xs font-extrabold text-slate-700 font-outfit uppercase tracking-wider">Other Tasks (No Sprint)</h4>
                <div class="overflow-x-auto border border-slate-200 rounded-xl">
                  <table class="w-full text-left border-collapse font-sans text-xs">
                    <thead>
                      <tr class="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                        <th class="px-4 py-2 w-2/3">Consultant Name</th>
                        <th class="px-4 py-2">Total Efforts</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      ${previewData.meta.generalSprint.consultants.map(c => html`
                        <tr class="text-slate-600 font-semibold">
                          <td class="px-4 py-2">${c.name}</td>
                          <td class="px-4 py-2 font-mono">${c.hours.toFixed(2)}</td>
                        </tr>
                      `)}
                      <tr class="bg-slate-50/50 font-bold text-slate-800">
                        <td class="px-4 py-2 text-slate-900">Total</td>
                        <td class="px-4 py-2 font-mono">${previewData.meta.generalSprint.totalHours.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            `}

            <!-- Table 3: Grand Total Project Time Spent -->
            <div class="space-y-2">
              <h4 class="text-xs font-extrabold text-slate-800 font-outfit uppercase tracking-wider">Total Project Time Spent</h4>
              <div class="overflow-x-auto border border-slate-200 rounded-xl">
                <table class="w-full text-left border-collapse font-sans text-xs">
                  <thead>
                    <tr class="bg-slate-50 text-slate-700 font-bold uppercase border-b border-slate-200">
                      <th class="px-4 py-2 w-2/3">Consultant Name</th>
                      <th class="px-4 py-2">Total Efforts</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${previewData.meta.totalProjectTimeSpent.length === 0 ? html`
                      <tr><td colspan="2" class="px-4 py-3 text-center text-slate-400 italic">No efforts logged on this project during the selected period</td></tr>
                    ` : previewData.meta.totalProjectTimeSpent.map(c => html`
                      <tr class="text-slate-600 font-semibold">
                        <td class="px-4 py-2">${c.name}</td>
                        <td class="px-4 py-2 font-mono">${c.hours.toFixed(2)}</td>
                      </tr>
                    `)}
                    <tr class="bg-slate-100 font-bold text-slate-800">
                      <td class="px-4 py-2.5 text-slate-900">Total</td>
                      <td class="px-4 py-2.5 font-mono">${previewData.meta.grandTotalHours.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      default:
        return null;
    }
  };

  return html`
    <div class="space-y-6">
      <div>
        <h2 class="text-3xl font-bold text-slate-800 font-outfit">Report</h2>
        <p class="text-sm text-slate-500 mt-1">Select and generate custom delivery and staffing reports</p>
      </div>

      <!-- Tab Select Box Panel -->
      <div class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <!-- Tab Blue Header Bar -->
        <div class="bg-[#007bff] flex items-end pt-3 px-4 select-none">
          <div class="px-6 py-3 font-semibold text-sm rounded-t-lg bg-white text-slate-800">
            Generate a Report
          </div>
        </div>

        <div class="p-8 space-y-6">
          <div class="flex flex-col max-w-sm">
            <label class="text-sm font-semibold text-slate-800 mb-1">Select a Report <span class="text-red-500">*</span></label>
            <select
              value=${reportType}
              onChange=${(e) => {
                const val = e.target.value;
                setReportType(val);
                setIsGenerated(false);
                setPreviewData({ headers: [], rows: [], meta: null });
                if (val.startsWith('102')) {
                  setSelectedProjectId('All');
                } else if (val.startsWith('106')) {
                  if (projects.length > 0) {
                    setSelectedProjectId(projects[0].id);
                  } else {
                    setSelectedProjectId('');
                  }
                } else if (projects.length > 0) {
                  setSelectedProjectId(projects[0].id);
                }
                if (val.startsWith('105')) {
                  setSelectedConsultantId('All');
                } else if (consultants.length > 0) {
                  setSelectedConsultantId(consultants[0].id);
                }
              }}
              class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#007bff]/20 appearance-none"
              style=${{ backgroundImage: 'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%234a5568\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E")', backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.25em' }}
            >
              ${visibleReports.map(r => html`<option key=${r.value} value=${r.value}>${r.label}</option>`)}
            </select>
          </div>
        </div>
      </div>

      <!-- Collapsible Report Details Box -->
      <div class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <!-- Collapsible Blue Header -->
        <button
          onClick=${() => setIsDetailsCollapsed(!isDetailsCollapsed)}
          class="w-full px-6 py-4 bg-[#007bff] hover:bg-[#0069d9] text-white flex justify-between items-center transition-all select-none focus:outline-none font-bold text-sm tracking-wide font-outfit uppercase rounded-t-2xl"
        >
          <span>${reportType} Details</span>
          <i data-lucide=${isDetailsCollapsed ? 'chevron-down' : 'chevron-up'} class="w-5 h-5 transition-all"></i>
        </button>

        <!-- Collapsible Content -->
        <div class=${isDetailsCollapsed ? 'hidden' : 'p-6 space-y-6 flex flex-col'}>
          ${renderFilters()}

          <!-- Buttons Group -->
          <div class="flex flex-wrap gap-4 items-center justify-end border-t border-slate-100 pt-6">
            <!-- Generate -->
            <button
              onClick=${handleGenerate}
              disabled=${loading}
              class="px-5 py-2.5 bg-[#28a745] hover:bg-[#218838] text-white font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit disabled:opacity-50"
            >
              <i data-lucide="check" class="w-4 h-4"></i>
              <span>Generate</span>
            </button>

            <!-- Export Excel -->
            <button
              onClick=${downloadCSV}
              disabled=${loading || !isGenerated}
              class="px-5 py-2.5 bg-[#ffc107] hover:bg-[#e0a800] text-slate-900 font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>Export to Excel</span>
            </button>

            <!-- Export PDF -->
            <button
              onClick=${downloadPDF}
              disabled=${loading || !isGenerated}
              class="px-5 py-2.5 bg-[#ffc107] hover:bg-[#e0a800] text-slate-900 font-bold text-xs rounded shadow transition-all flex items-center space-x-1.5 uppercase font-outfit disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i data-lucide="file-text" class="w-4 h-4"></i>
              <span>Export to PDF</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Generated Report Visual Viewport -->
      ${isGenerated && previewData.meta && html`
        <div class="bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden flex flex-col">
          <!-- Report Header Banner -->
          <div class="bg-[#007bff] px-6 py-4 text-white font-bold text-sm tracking-wide font-outfit uppercase select-none flex items-center justify-between">
            <span>${reportType}</span>
            <i data-lucide="award" class="w-5 h-5"></i>
          </div>

          <div class="p-8 space-y-8 select-text">
            ${renderPreviewContent()}
          </div>
        </div>
      `}
    </div>
  `;
}

// --- DIALOG MODALS ---

function AddTaskModal({ token, onClose, showToast }) {
  const [projects, setProjects] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/projects`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        setProjects(data);
        if (data.length > 0) {
          setSelectedProjectId(data[0].id);
        }
      });

    fetch(`${API_BASE}/consultants`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => setConsultants(data));
  }, [token]);

  useEffect(() => {
    if (selectedProjectId) {
      fetch(`${API_BASE}/projects/${encodeURIComponent(selectedProjectId)}/sprints`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => setSprints(data));
    } else {
      setSprints([]);
    }
  }, [selectedProjectId, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = {
      name: e.target.name.value,
      projectId: e.target.projectId.value,
      sprintId: e.target.sprintId.value ? parseInt(e.target.sprintId.value) : null,
      assignedConsultantId: e.target.assignedConsultantId.value ? parseInt(e.target.assignedConsultantId.value) : null,
      startDate: startDate || null,
      endDate: endDate || null,
      description: e.target.description.value
    };

    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        showToast('New Task created successfully!');
        onClose();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to create task', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    }
  };

  return html`
    <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div class="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-slide-in select-none">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center font-bold font-outfit text-slate-800 text-sm tracking-wide uppercase">
          <span>Create Task</span>
          <button onClick=${onClose} class="text-slate-400 hover:text-slate-600"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>
        
        <form onSubmit=${handleSubmit} class="p-6 space-y-4 text-xs font-semibold text-slate-500">
          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Task Name*</label>
            <input type="text" name="name" required placeholder="Enter Task Name" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Project*</label>
              <select name="projectId" value=${selectedProjectId} onChange=${(e) => setSelectedProjectId(e.target.value)} required class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none">
                ${projects.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
              </select>
            </div>

            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Sprint</label>
              <select name="sprintId" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none">
                <option value="">No Sprint / Backlog</option>
                ${sprints.map(s => html`<option key=${s.id} value=${s.id}>${s.name}</option>`)}
              </select>
            </div>
          </div>

          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Assign Consultant</label>
            <select name="assignedConsultantId" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none">
              <option value="">Unassigned</option>
              ${consultants.map(c => html`<option key=${c.id} value=${c.id}>${c.firstName} ${c.lastName} (${c.designation})</option>`)}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
              <${DatePicker} value=${startDate} onChange=${setStartDate} />
            </div>

            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
              <${DatePicker} value=${endDate} onChange=${setEndDate} />
            </div>
          </div>

          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Description</label>
            <textarea name="description" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg h-20 focus:outline-none resize-none"></textarea>
          </div>

          <div class="border-t border-slate-100 pt-4 flex justify-end space-x-2">
            <button type="button" onClick=${onClose} class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg">Cancel</button>
            <button type="submit" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow">Create</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function AddSprintModal({ token, onClose, showToast }) {
  const [projects, setProjects] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/projects`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => setProjects(data));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = {
      projectId: e.target.projectId.value,
      startDate: startDate || null,
      endDate: endDate || null,
      status: e.target.status.value
    };

    try {
      const res = await fetch(`${API_BASE}/sprints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        showToast('Sprint created successfully!');
        onClose();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to create sprint', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    }
  };

  return html`
    <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-slide-in select-none">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center font-bold font-outfit text-slate-800 text-sm tracking-wide uppercase">
          <span>Create Sprint</span>
          <button onClick=${onClose} class="text-slate-400 hover:text-slate-600"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>
        
        <form onSubmit=${handleSubmit} class="p-6 space-y-4 text-xs font-semibold text-slate-500">
          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Project*</label>
            <select name="projectId" required class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none">
              ${projects.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
              <${DatePicker} value=${startDate} onChange=${setStartDate} />
            </div>

            <div class="flex flex-col">
              <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
              <${DatePicker} value=${endDate} onChange=${setEndDate} />
            </div>
          </div>

          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Status*</label>
            <select name="status" required class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none">
              <option value="NEW">NEW</option>
              <option value="INPROGRESS">INPROGRESS</option>
              <option value="CLOSED">CLOSED</option>
              <option value="CANCELLED">CANCELLED</option>
              <option value="DELETED">DELETED</option>
            </select>
          </div>

          <div class="border-t border-slate-100 pt-4 flex justify-end space-x-2">
            <button type="button" onClick=${onClose} class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg font-outfit text-[11px] uppercase tracking-wider">Cancel</button>
            <button type="submit" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow font-outfit text-[11px] uppercase tracking-wider">Create</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function LogTimeModal({ taskId, token, onClose, showToast }) {
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = {
      hours: parseFloat(e.target.hours.value),
      logDate: logDate || null,
      description: e.target.description.value
    };

    try {
      const res = await fetch(`${API_BASE}/tasks/${encodeURIComponent(taskId)}/logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        showToast('Work hours logged successfully!');
        onClose();
        // Refresh details
        onViewDetail('task', taskId);
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to log hours', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    }
  };

  return html`
    <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div class="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-slide-in select-none">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center font-bold font-outfit text-slate-800 text-sm tracking-wide uppercase">
          <span>Log Work Hours</span>
          <button onClick=${onClose} class="text-slate-400 hover:text-slate-600"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>
        
        <form onSubmit=${handleSubmit} class="p-6 space-y-4 text-xs font-semibold text-slate-500">
          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Hours Logged*</label>
            <input type="number" step="0.5" name="hours" required placeholder="e.g. 7.5" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg focus:outline-none" />
          </div>

          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Work Date*</label>
            <${DatePicker} value=${logDate} onChange=${setLogDate} />
          </div>

          <div class="flex flex-col">
            <label class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Work Description / Notes</label>
            <textarea name="description" placeholder="Describe the activity performed" class="bg-slate-50 border border-slate-200 text-slate-800 font-medium px-3 py-2.5 rounded-lg h-20 focus:outline-none resize-none"></textarea>
          </div>

          <div class="border-t border-slate-100 pt-4 flex justify-end space-x-2">
            <button type="button" onClick=${onClose} class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg font-outfit text-xs uppercase">Cancel</button>
            <button type="submit" class="px-5 py-2.5 bg-brand-crimson hover:bg-brand-crimson-dark text-white font-semibold rounded-lg shadow font-outfit text-xs uppercase">Record Logs</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// Mount the App to the #root element
const rootElement = document.getElementById('root');
const root = ReactDOM.createRoot(rootElement);
root.render(React.createElement(App));
