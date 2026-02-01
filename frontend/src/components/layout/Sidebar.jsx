import React from 'react';
import { NavLink } from 'react-router-dom';
import { Building2, LayoutDashboard, BarChart3, Users, Calendar, FileText, UserCog, Shield, ScrollText } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const Sidebar = () => {
  const { hasPermission } = useAuthStore();

  const navigation = [
    {
      section: null,
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, show: true },
        { name: 'Analytics', href: '/analytics', icon: BarChart3, show: true },
      ]
    },
    {
      section: 'PATIENT MANAGEMENT',
      items: [
        { name: 'Patients', href: '/patients', icon: Users, show: hasPermission('view_patients') },
        { name: 'Appointments', href: '/appointments', icon: Calendar, show: hasPermission('view_patients') },
      ]
    },
    {
      section: 'MEDICAL RECORDS',
      items: [
        { name: 'Records', href: '/records', icon: FileText, show: hasPermission('view_records') },
      ]
    },
    {
      section: 'ADMINISTRATION',
      items: [
        { name: 'Users', href: '/admin/users', icon: UserCog, show: hasPermission('manage_users') },
        { name: 'Roles', href: '/admin/roles', icon: Shield, show: hasPermission('manage_roles') },
        { name: 'Audit Logs', href: '/admin/audit-logs', icon: ScrollText, show: hasPermission('view_audit_logs') },
      ]
    },
  ];

  return (
    <aside className="fixed left-0 top-0 w-64 h-screen bg-gradient-to-b from-indigo-900 to-indigo-950 text-white">
      {/* Logo Section */}
      <div className="flex items-center gap-3 p-6 border-b border-indigo-800">
        <div className="flex items-center justify-center w-10 h-10 bg-indigo-800 rounded-lg">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold">HMS</h1>
          <p className="text-xs text-indigo-300">Healthcare Management</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-6 overflow-y-auto h-[calc(100vh-100px)]">
        {navigation.map((section, idx) => (
          <div key={idx}>
            {section.section && (
              <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-3 px-3">
                {section.section}
              </h3>
            )}
            <div className="space-y-1">
              {section.items.map((item) => item.show && (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                      isActive
                        ? 'bg-indigo-800 text-white font-medium shadow-lg'
                        : 'text-indigo-200 hover:bg-indigo-800/50 hover:text-white'
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-sm">{item.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
