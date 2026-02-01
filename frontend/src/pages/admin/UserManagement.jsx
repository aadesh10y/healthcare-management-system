import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Edit,
  Lock,
  Unlock,
  CheckCircle,
  XCircle,
  Search,
  Shield,
  Key,
  UserCog,
} from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const createUserSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(passwordRegex, 'Must include uppercase, lowercase, number, and special character'),
  fullName: z.string().min(2, 'Full name is required'),
  phoneNumber: z.string().optional(),
  roles: z.array(z.string()).min(1, 'At least one role is required'),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  fullName: z.string().min(2).optional(),
  phoneNumber: z.string().optional(),
  roles: z.array(z.string()).min(1, 'At least one role is required'),
});

const UserManagement = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search],
    queryFn: async () => {
      const response = await apiClient.get('/admin/users', {
        params: { page, limit: 10, search },
      });
      return response.data.data;
    },
  });

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/roles');
      return response.data.data;
    },
  });

  const createUserMutation = useMutation({
    mutationFn: (data) => apiClient.post('/admin/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      setShowCreateModal(false);
      toast.success('User created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create user');
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }) => apiClient.put(`/admin/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      setShowEditModal(false);
      setSelectedUser(null);
      toast.success('User updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update user');
    },
  });

  const unlockUserMutation = useMutation({
    mutationFn: (id) => apiClient.post(`/admin/users/${id}/unlock`),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('User unlocked successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to unlock user');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (id) => apiClient.post(`/admin/users/${id}/toggle-status`),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('User status updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update user status');
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ id, newPassword }) =>
      apiClient.post(`/admin/users/${id}/reset-password`, { newPassword }),
    onSuccess: () => {
      setShowResetPasswordModal(false);
      setSelectedUser(null);
      toast.success('Password reset successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to reset password');
    },
  });

  const handleUnlock = (user) => {
    if (window.confirm(`Unlock account for ${user.username}?`)) {
      unlockUserMutation.mutate(user._id);
    }
  };

  const handleToggleStatus = (user) => {
    if (
      window.confirm(
        `${user.isActive ? 'Deactivate' : 'Activate'} account for ${user.username}?`
      )
    ) {
      toggleStatusMutation.mutate(user._id);
    }
  };

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <Link to="/admin" className="hover:text-indigo-600">Admin</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Users</span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <UserCog className="w-7 h-7" />
          User Management
        </h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition"
        >
          <Plus className="w-5 h-5" />
          Create User
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search by username, email, first name, or last name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search
          </button>
        </div>
      </div>

      {/* All Users Section */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold text-gray-900">All Users ({data?.pagination?.total || 0} users)</h2>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading users...</p>
          </div>
        ) : data?.users?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No users found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Username</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Name</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Email</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Roles</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Department</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Status</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Created</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.users?.map((user) => {
                    const isLocked =
                      user.accountLockedUntil && new Date(user.accountLockedUntil) > new Date();
                    return (
                      <tr key={user._id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                        <td className="py-4 px-6">
                          <div className="font-medium text-gray-900">{user.username}</div>
                          {isLocked && (
                            <span className="text-xs text-red-600 flex items-center gap-1 mt-1">
                              <Lock className="w-3 h-3" />
                              Locked
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-gray-900">{user.fullName}</span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-gray-700">{user.email}</span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex flex-wrap gap-1">
                            {user.roles?.map((role) => (
                              <span
                                key={role._id}
                                className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium"
                              >
                                {role.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-gray-700">{user.department || 'General'}</span>
                        </td>
                        <td className="py-4 px-6">
                          {user.isActive ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-gray-700">
                            {new Date(user.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowEditModal(true);
                              }}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition border border-gray-200"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            {isLocked && (
                              <button
                                onClick={() => handleUnlock(user)}
                                className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition border border-gray-200"
                                title="Unlock"
                              >
                                <Unlock className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data?.pagination && data.pagination.pages > 1 && (
              <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-t border-gray-200">
                <div className="text-sm text-gray-600">
                  Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, data.pagination.total)} of {data.pagination.total} users
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <div className="flex items-center px-4 py-2 text-gray-700 font-medium">
                    Page {page} of {data.pagination.pages}
                  </div>
                  <button
                    disabled={page === data.pagination.pages}
                    onClick={() => setPage(page + 1)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={(data) => createUserMutation.mutate(data)}
          roles={roles}
          isLoading={createUserMutation.isPending}
        />
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <EditUserModal
          user={selectedUser}
          onClose={() => {
            setShowEditModal(false);
            setSelectedUser(null);
          }}
          onSubmit={(data) => updateUserMutation.mutate({ id: selectedUser._id, data })}
          roles={roles}
          isLoading={updateUserMutation.isPending}
        />
      )}

      {/* Reset Password Modal */}
      {showResetPasswordModal && selectedUser && (
        <ResetPasswordModal
          user={selectedUser}
          onClose={() => {
            setShowResetPasswordModal(false);
            setSelectedUser(null);
          }}
          onSubmit={(newPassword) =>
            resetPasswordMutation.mutate({ id: selectedUser._id, newPassword })
          }
          isLoading={resetPasswordMutation.isPending}
        />
      )}
    </div>
  );
};

const CreateUserModal = ({ onClose, onSubmit, roles, isLoading }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({
    resolver: zodResolver(createUserSchema),
  });

  const selectedRoles = watch('roles') || [];

  return (
    <Modal onClose={onClose} title="Create New User">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Username"
          {...register('username')}
          error={errors.username?.message}
        />
        <Input
          label="Full Name"
          {...register('fullName')}
          error={errors.fullName?.message}
        />
        <Input
          label="Email"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Phone Number (optional)"
          {...register('phoneNumber')}
          error={errors.phoneNumber?.message}
        />
        <Input
          label="Password"
          type="password"
          {...register('password')}
          error={errors.password?.message}
        />

        {/* Roles */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Roles <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 rounded-lg p-3">
            {roles?.map((role) => (
              <label key={role._id} className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  value={role._id}
                  {...register('roles')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-gray-900">{role.name}</div>
                  <div className="text-xs text-gray-600">{role.description}</div>
                </div>
              </label>
            ))}
          </div>
          {errors.roles && <p className="text-sm text-red-600 mt-1">{errors.roles.message}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create User'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const EditUserModal = ({ user, onClose, onSubmit, roles, isLoading }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber || '',
      roles: user.roles?.map((r) => r._id) || [],
    },
  });

  return (
    <Modal onClose={onClose} title={`Edit User: ${user.username}`}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Name"
          {...register('fullName')}
          error={errors.fullName?.message}
        />
        <Input
          label="Email"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Phone Number"
          {...register('phoneNumber')}
          error={errors.phoneNumber?.message}
        />

        {/* Roles */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Roles <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 rounded-lg p-3">
            {roles?.map((role) => (
              <label key={role._id} className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  value={role._id}
                  {...register('roles')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-gray-900">{role.name}</div>
                  <div className="text-xs text-gray-600">{role.description}</div>
                </div>
              </label>
            ))}
          </div>
          {errors.roles && <p className="text-sm text-red-600 mt-1">{errors.roles.message}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Updating...' : 'Update User'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const ResetPasswordModal = ({ user, onClose, onSubmit, isLoading }) => {
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!passwordRegex.test(newPassword)) {
      setError('Must include uppercase, lowercase, number, and special character');
      return;
    }

    onSubmit(newPassword);
  };

  return (
    <Modal onClose={onClose} title={`Reset Password: ${user.username}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-gray-600">
          User will be required to change their password on next login.
        </p>
        <Input
          label="New Password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          error={error}
          placeholder="Enter new password"
        />
        <div className="text-xs text-gray-500 space-y-1">
          <p>Password must contain:</p>
          <ul className="list-disc list-inside ml-2">
            <li>At least 8 characters</li>
            <li>At least one uppercase letter</li>
            <li>At least one lowercase letter</li>
            <li>At least one number</li>
            <li>At least one special character (@$!%*?&)</li>
          </ul>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Resetting...' : 'Reset Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default UserManagement;
