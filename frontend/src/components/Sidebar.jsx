import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FiGrid, 
  FiUpload, 
  FiUsers, 
  FiSettings, 
  FiLogOut, 
  FiChevronLeft, 
  FiChevronRight, 
  FiMail,
  FiZap
} from 'react-icons/fi';

const Sidebar = ({ collapsed, toggleCollapsed }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: FiGrid },
    { name: 'Upload Leads', path: '/upload', icon: FiUpload },
    { name: 'Lead Directory', path: '/leads', icon: FiUsers },
    { name: 'AI Campaign', path: '/campaign', icon: FiZap },
    { name: 'Settings', path: '/settings', icon: FiSettings },
  ];

  return (
    <div 
      className={`h-screen bg-slate-900 text-slate-100 flex flex-col justify-between border-r border-slate-800 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Top Brand Area */}
      <div>
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <FiMail className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Outreach.AI
              </span>
            </div>
          )}
          {collapsed && (
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/30">
              <FiMail className="w-4 h-4 text-white" />
            </div>
          )}
          <button 
            onClick={toggleCollapsed} 
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 focus:outline-none hidden md:block"
          >
            {collapsed ? <FiChevronRight size={18} /> : <FiChevronLeft size={18} />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="mt-6 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative ${
                    isActive
                      ? 'bg-indigo-600/15 text-indigo-400 font-medium border-l-4 border-indigo-500 pl-2'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`
                }
              >
                <Icon size={20} className="shrink-0" />
                {!collapsed && <span>{item.name}</span>}
                
                {/* Tooltip for collapsed state */}
                {collapsed && (
                  <div className="absolute left-16 bg-slate-950 text-slate-100 text-xs rounded px-2 py-1.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-200 shadow-md whitespace-nowrap z-50">
                    {item.name}
                  </div>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Section / Footer */}
      <div className="p-4 border-t border-slate-800">
        {!collapsed && user && (
          <div className="flex items-center justify-between mb-4 bg-slate-800/40 p-2.5 rounded-xl">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-sm font-bold text-white shadow-inner shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout} 
              className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              title="Logout"
            >
              <FiLogOut size={16} />
            </button>
          </div>
        )}
        
        {collapsed && (
          <button 
            onClick={handleLogout} 
            className="w-full flex items-center justify-center p-3 text-slate-400 hover:text-red-400 rounded-xl hover:bg-slate-800/50 transition-colors"
            title="Logout"
          >
            <FiLogOut size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
