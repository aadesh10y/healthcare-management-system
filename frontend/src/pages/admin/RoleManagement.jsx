import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Shield, Users, ChevronDown, ChevronUp } from 'lucide-react';
import apiClient from '../../api/client';

const RoleManagement = () => {
  const [expandedRole, setExpandedRole] = useState(null);

  const { data: roles, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/roles');
      return response.data.data;
    },
  });

  const { data: roleDetails } = useQuery({
    queryKey: ['role-details', expandedRole],
    queryFn: async () => {
      const response = await apiClient.get(`/admin/roles/${expandedRole}`);
      return response.data.data;
    },
    enabled: !!expandedRole,
  });

  const toggleRole = (roleId) => {
    setExpandedRole(expandedRole === roleId ? null : roleId);
  };

  const getPermissionBadges = (permissions) => {
    if (!permissions || permissions.length === 0) return [];

    // Group related permissions
    const badges = [];
    const permMap = permissions.reduce((acc, perm) => {
      const key = perm.split('_')[1] || perm.split('_')[0];
      if (!acc[key]) acc[key] = [];
      acc[key].push(perm);
      return acc;
    }, {});

    // Create readable badges
    Object.keys(permMap).forEach(key => {
      const perms = permMap[key];
      if (perms.some(p => p.includes('manage'))) {
        badges.push(`Manage ${key.charAt(0).toUpperCase() + key.slice(1)}`);
      } else {
        perms.forEach(p => {
          const action = p.split('_')[0];
          const target = p.split('_')[1] || key;
          badges.push(`${action.charAt(0).toUpperCase() + action.slice(1)} ${target.charAt(0).toUpperCase() + target.slice(1)}`);
        });
      }
    });

    return badges.slice(0, 6); // Limit to 6 for display
  };

  const getRoleInfo = (roleName) => {
    const roleInfoMap = {
      'Admin': { description: 'System administrator with full access', color: 'blue' },
      'Doctor': { description: 'Medical doctor with patient care access', color: 'purple' },
      'Nurse': { description: 'Nursing staff with limited patient access', color: 'green' },
      'Receptionist': { description: 'Front desk staff for patient registration', color: 'yellow' },
      'Lab Technician': { description: 'Laboratory staff for test results', color: 'indigo' },
    };

    return roleInfoMap[roleName] || { description: roleName, color: 'gray' };
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <p className="mt-2 text-gray-600">Loading roles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <Link to="/admin" className="hover:text-indigo-600">Admin</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Roles</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Shield className="w-7 h-7" />
          Roles & Permissions
        </h1>
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {roles?.map((role) => {
          const roleInfo = getRoleInfo(role.name);
          const permissionBadges = getPermissionBadges(role.permissions);
          const isExpanded = expandedRole === role._id;

          return (
            <div key={role._id} className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
              <div className="p-6">
                {/* Role Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Shield className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">{role.name}</h3>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-700">
                    {roleDetails?._id === role._id ? roleDetails.userCount : 0} users
                  </span>
                </div>

                {/* Description */}
                <p className="text-sm text-gray-600 mb-4">{roleInfo.description}</p>

                {/* Permissions */}
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Permissions:</h4>
                  <div className="flex flex-wrap gap-2">
                    {permissionBadges.map((badge, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-green-100 text-green-700"
                      >
                        {badge}
                      </span>
                    ))}
                    {role.permissions && role.permissions.length > 6 && (
                      <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                        +{role.permissions.length - 6} more
                      </span>
                    )}
                  </div>
                </div>

                {/* View Details Button */}
                <button
                  onClick={() => toggleRole(role._id)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold rounded-lg transition"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      Hide Details
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      View Details
                    </>
                  )}
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    {roleDetails && roleDetails._id === role._id && (
                      <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
                        <Users className="w-4 h-4" />
                        <span>
                          {roleDetails.userCount}{' '}
                          {roleDetails.userCount === 1 ? 'user has' : 'users have'} this role
                        </span>
                      </div>
                    )}

                    <h4 className="font-semibold text-gray-900 mb-3">All Permissions:</h4>

                    {role.permissions && role.permissions.length > 0 ? (
                      <div className="grid grid-cols-1 gap-2">
                        {role.permissions.map((permission) => (
                          <div
                            key={permission}
                            className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg"
                          >
                            <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0"></div>
                            <span className="text-sm text-gray-700 font-mono">
                              {permission}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">No permissions assigned</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RoleManagement;
