'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { adminService } from '@/services/admin.service'
import { User, CreateUserData, UpdateUserData } from '@/types'
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Key,
  ToggleLeft,
  ToggleRight,
  Shield,
  Database,
  AlertTriangle,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'

type ModalType = 'none' | 'addUser' | 'editUser' | 'changePassword'

export default function AdminPage() {
  const router = useRouter()
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [modalType, setModalType] = useState<ModalType>('none')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isClearingCalls, setIsClearingCalls] = useState(false)
  const [clearDays, setClearDays] = useState<number>(30)

  // Form state
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    role: 'operator',
    sip_extension: '',
    sip_password: '',
  })
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin') {
      router.push('/dashboard')
      return
    }
    fetchUsers()
  }, [currentUser, router])

  const fetchUsers = async () => {
    setIsLoading(true)
    try {
      const data = await adminService.getUsers()
      setUsers(Array.isArray(data) ? data : [])
    } catch (error: any) {
      toast.error('Failed to load users')
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      full_name: '',
      email: '',
      role: 'operator',
      sip_extension: '',
      sip_password: '',
    })
    setNewPassword('')
    setSelectedUser(null)
    setModalType('none')
  }

  const openAddModal = () => {
    resetForm()
    setModalType('addUser')
  }

  const openEditModal = (user: User) => {
    setSelectedUser(user)
    setFormData({
      username: user.username,
      password: '',
      full_name: user.full_name,
      email: user.email || '',
      role: user.role,
      sip_extension: user.sip_extension || '',
      sip_password: '',
    })
    setModalType('editUser')
  }

  const openPasswordModal = (user: User) => {
    setSelectedUser(user)
    setNewPassword('')
    setModalType('changePassword')
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload: any = {
        username: formData.username,
        password: formData.password,
        full_name: formData.full_name,
        email: formData.email,
        role: formData.role,
        sip_extension: formData.sip_extension,
      }
      if (formData.sip_password) {
        payload.sip_password = formData.sip_password
      }
      await adminService.createUser(payload)
      toast.success('User created successfully')
      resetForm()
      fetchUsers()
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Failed to create user'
      toast.error(Array.isArray(msg) ? msg[0] : msg)
    }
  }

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return
    try {
      const payload: UpdateUserData = {
        username: formData.username,
        full_name: formData.full_name,
        email: formData.email,
        role: formData.role,
        sip_extension: formData.sip_extension,
      }
      await adminService.updateUser(selectedUser.id, payload)
      toast.success('User updated successfully')
      resetForm()
      fetchUsers()
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Failed to update user'
      toast.error(Array.isArray(msg) ? msg[0] : msg)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return
    if (newPassword.length < 4) {
      toast.error('Password must be at least 4 characters')
      return
    }
    try {
      await adminService.changePassword(selectedUser.id, newPassword)
      toast.success('Password changed successfully')
      resetForm()
    } catch (error: any) {
      toast.error('Failed to change password')
    }
  }

  const handleToggleActive = async (user: User) => {
    try {
      await adminService.toggleUserActive(user.id)
      toast.success(
        `User ${user.is_active === false ? 'activated' : 'deactivated'}`
      )
      fetchUsers()
    } catch (error: any) {
      toast.error('Failed to toggle user status')
    }
  }

  const handleDeleteUser = async (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error('You cannot delete yourself')
      return
    }
    if (!confirm(`Are you sure you want to delete user "${user.username}"? This action cannot be undone.`)) {
      return
    }
    try {
      await adminService.deleteUser(user.id)
      toast.success('User deleted successfully')
      fetchUsers()
    } catch (error: any) {
      toast.error('Failed to delete user')
    }
  }

  const clearOptions = [
    { days: 15, label: '15 kundan eski', color: 'text-yellow-700' },
    { days: 30, label: '30 kundan eski', color: 'text-yellow-700' },
    { days: 90, label: '90 kundan eski', color: 'text-orange-700' },
    { days: 365, label: '1 yildan eski', color: 'text-orange-700' },
    { days: 1095, label: '3 yildan eski', color: 'text-red-700' },
    { days: 0, label: 'HAMMASI', color: 'text-red-700 font-bold' },
  ]

  const handleClearOldCalls = async () => {
    const selected = clearOptions.find(o => o.days === clearDays)
    const label = selected?.label || `${clearDays} kundan eski`
    const isAll = clearDays === 0

    const message = isAll
      ? 'DIQQAT! BARCHA qo\'ng\'iroq yozuvlari va recordinglar O\'CHIRILADI!\n\nBu amalni QAYTARIB BO\'LMAYDI!\n\nDavom etasizmi?'
      : `${label} qo'ng'iroq yozuvlari o'chiriladi.\n\nBu amalni qaytarib bo'lmaydi. Davom etasizmi?`

    if (!confirm(message)) return
    if (isAll && !confirm('OXIRGI OGOHLANTIRISH!\n\nHAQIQATAN HAM BARCHA MA\'LUMOTLARNI O\'CHIRMOQCHIMISIZ?')) return

    setIsClearingCalls(true)
    try {
      const result = await adminService.clearOldCalls(clearDays || undefined)
      toast.success(`${result.deleted || 0} ta yozuv o'chirildi`)
    } catch (error: any) {
      toast.error('O\'chirishda xatolik')
    } finally {
      setIsClearingCalls(false)
    }
  }

  if (currentUser?.role !== 'admin') {
    return null
  }

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'admin':
        return 'badge badge-danger'
      case 'supervisor':
        return 'badge badge-warning'
      default:
        return 'badge badge-default'
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Panel</h1>
        <p className="text-gray-600">Manage users, calls, and system settings</p>
      </div>

      {/* User Management Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-primary-600" />
            <h2 className="text-xl font-semibold text-gray-900">User Management</h2>
          </div>
          <button onClick={openAddModal} className="button-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="loading-spinner mx-auto mb-4"></div>
              <p className="text-gray-600">Loading users...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Username</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Full Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Extension</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Role</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Status</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">{user.username}</td>
                      <td className="px-6 py-4 text-gray-700">{user.full_name}</td>
                      <td className="px-6 py-4 text-gray-600 text-sm">{user.email || '-'}</td>
                      <td className="px-6 py-4 text-gray-600 font-mono text-sm">{user.sip_extension || '-'}</td>
                      <td className="px-6 py-4">
                        <span className={getRoleBadgeClass(user.role)}>{user.role}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={user.is_active === false ? 'badge badge-danger' : 'badge badge-success'}>
                          {user.is_active === false ? 'Inactive' : 'Active'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(user)}
                            className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit user"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openPasswordModal(user)}
                            className="p-2 text-gray-500 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                            title="Change password"
                          >
                            <Key className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(user)}
                            className={`p-2 rounded-lg transition-colors ${
                              user.is_active === false
                                ? 'text-gray-500 hover:text-green-600 hover:bg-green-50'
                                : 'text-gray-500 hover:text-orange-600 hover:bg-orange-50'
                            }`}
                            title={user.is_active === false ? 'Activate user' : 'Deactivate user'}
                          >
                            {user.is_active === false ? (
                              <ToggleLeft className="w-4 h-4" />
                            ) : (
                              <ToggleRight className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user)}
                            disabled={user.id === currentUser?.id}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                        No users found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Call Management Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Database className="w-6 h-6 text-primary-600" />
          <h2 className="text-xl font-semibold text-gray-900">Call Management</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-50 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">Qo'ng'iroq tarixini tozalash</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Tanlangan muddatdan eski qo'ng'iroq yozuvlari va recordinglar o'chiriladi.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {clearOptions.map((opt) => (
                    <button
                      key={opt.days}
                      onClick={() => setClearDays(opt.days)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        clearDays === opt.days
                          ? opt.days === 0
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-primary-600 text-white border-primary-600'
                          : opt.days === 0
                            ? 'border-red-300 text-red-700 hover:bg-red-50'
                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {clearDays === 0 && (
                  <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800 font-semibold">
                      DIQQAT: Barcha qo'ng'iroq yozuvlari va audio recordinglar qaytarilmas tarzda o'chiriladi!
                    </p>
                  </div>
                )}
                <button
                  onClick={handleClearOldCalls}
                  disabled={isClearingCalls}
                  className={`px-4 py-2 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50 ${
                    clearDays === 0
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {isClearingCalls ? 'O\'chirilmoqda...' : 'Tozalash'}
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-yellow-50 rounded-xl">
                <Database className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">System Info</h3>
                <p className="text-sm text-gray-600 mb-2">
                  Total users: <span className="font-semibold">{users.length}</span>
                </p>
                <p className="text-sm text-gray-600">
                  Active users: <span className="font-semibold text-green-600">
                    {users.filter((u) => u.is_active !== false).length}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Overlay */}
      {modalType !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={resetForm} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {modalType === 'addUser' && 'Add New User'}
                {modalType === 'editUser' && 'Edit User'}
                {modalType === 'changePassword' && 'Change Password'}
              </h3>
              <button
                onClick={resetForm}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Add / Edit User Form */}
            {(modalType === 'addUser' || modalType === 'editUser') && (
              <form onSubmit={modalType === 'addUser' ? handleCreateUser : handleUpdateUser}>
                <div className="px-6 py-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      required
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="input-field"
                      placeholder="Enter username"
                    />
                  </div>
                  {modalType === 'addUser' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                      <input
                        type="password"
                        required
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="input-field"
                        placeholder="Enter password"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="input-field"
                      placeholder="Enter full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="input-field"
                      placeholder="Enter email"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SIP Extension</label>
                    <input
                      type="text"
                      value={formData.sip_extension}
                      onChange={(e) => setFormData({ ...formData, sip_extension: e.target.value })}
                      className="input-field"
                      placeholder="e.g. 1011"
                    />
                  </div>
                  {modalType === 'addUser' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        SIP Password <span className="text-gray-400">(ixtiyoriy)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.sip_password}
                        onChange={(e) => setFormData({ ...formData, sip_password: e.target.value })}
                        className="input-field"
                        placeholder={`Bo'sh qolsa: ext${formData.sip_extension || 'XXXX'}pass`}
                      />
                      <p className="text-xs text-gray-500 mt-1">MicroSIP/Zoiper da register uchun SIP parol</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="input-field"
                    >
                      <option value="operator">Operator</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                  <button type="button" onClick={resetForm} className="button-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="button-primary">
                    {modalType === 'addUser' ? 'Create User' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* Change Password Form */}
            {modalType === 'changePassword' && selectedUser && (
              <form onSubmit={handleChangePassword}>
                <div className="px-6 py-4 space-y-4">
                  <p className="text-sm text-gray-600">
                    Change password for <span className="font-semibold">{selectedUser.username}</span>
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field"
                      placeholder="Enter new password"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                  <button type="button" onClick={resetForm} className="button-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="button-primary">
                    Change Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
