/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { 
  Search, 
  UserCheck, 
  Activity, 
  Trash2, 
  Plus, 
  MoreVertical, 
  ChevronLeft, 
  ChevronRight, 
  GraduationCap, 
  ArrowRight,
  ShieldAlert,
  UserX,
  X
} from 'lucide-react';

interface UserManagementViewProps {
  users: User[];
  onAddUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
  onUpdateUserStatus: (id: string, status: 'ACTIVE' | 'OFFLINE') => void;
}

export default function UserManagementView({ 
  users, 
  onAddUser, 
  onDeleteUser, 
  onUpdateUserStatus 
}: UserManagementViewProps) {
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All Roles');
  const [statusFilter, setStatusFilter] = useState<string>('All Statuses');

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 4;

  // Actions Dropdown state
  const [activeActionsId, setActiveActionsId] = useState<string | null>(null);

  // Add User Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'ADMIN' | 'RESPONDER' | 'DISPATCHER'>('RESPONDER');
  const [newUserStatus, setNewUserStatus] = useState<'ACTIVE' | 'OFFLINE'>('ACTIVE');

  // Filter users based on Search query & Dropdown selections
  const filteredUsers = useMemo(() => {
    return users.filter(usr => {
      // Search Box Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = usr.name.toLowerCase().includes(query);
        const matchesEmail = usr.email.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail) return false;
      }

      // Role Filter
      if (roleFilter !== 'All Roles') {
        if (usr.role !== roleFilter.toUpperCase()) return false;
      }

      // Status Filter
      if (statusFilter !== 'All Statuses') {
        const uppercaseStatus = statusFilter === 'Active' ? 'ACTIVE' : 'OFFLINE';
        if (usr.status !== uppercaseStatus) return false;
      }

      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  // Handle Pagination indices
  const totalItems = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  
  // Ensure current page is in safe limits if user count drops
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return filteredUsers.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredUsers, safeCurrentPage, itemsPerPage]);

  const recordRangeText = useMemo(() => {
    if (totalItems === 0) return 'Showing 0 to 0 of 0 users';
    const start = (safeCurrentPage - 1) * itemsPerPage + 1;
    const end = Math.min(safeCurrentPage * itemsPerPage, totalItems);
    return `Showing ${start} to ${end} of ${totalItems} users`;
  }, [totalItems, safeCurrentPage, itemsPerPage]);

  // Core metrics calculated dynamically from user list
  const activePersonnelStats = useMemo(() => {
    const active = users.filter(u => u.status === 'ACTIVE').length;
    const total = users.length;
    return `${active} / ${total}`;
  }, [users]);

  // Modal handlers
  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) {
      alert('Kindly fill in all the details.');
      return;
    }

    const initials = newUserName
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'US';

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: newUserName,
      email: newUserEmail,
      role: newUserRole,
      status: newUserStatus,
      lastActivity: 'Just added',
      avatarInitials: initials
    };

    onAddUser(newUser);

    // Reset Form and close modal
    setNewUserName('');
    setNewUserEmail('');
    setNewUserRole('RESPONDER');
    setNewUserStatus('ACTIVE');
    setIsModalOpen(false);
    alert(`Personnel added successfully: ${newUserName}`);
  };

  return (
    <div className="space-y-6 md:space-y-8 max-w-7xl mx-auto w-full text-left">
      
      {/* Search and addition row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        {/* Dynamic filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          
          {/* Email / name filter */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777b] w-4 h-4" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Filter by name or email..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-[#c6c6ca] rounded-lg text-xs focus:outline-none focus:border-black placeholder-[#76777b] font-semibold text-black"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Roles selector */}
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
              className="bg-white border border-[#c6c6ca] rounded-lg text-xs font-semibold px-3 py-2 cursor-pointer focus:outline-none focus:border-black text-[#191c1e]"
            >
              <option value="All Roles">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Responder">Responder</option>
              <option value="Dispatcher">Dispatcher</option>
            </select>

            {/* Status selector */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="bg-white border border-[#c6c6ca] rounded-lg text-xs font-semibold px-3 py-2 cursor-pointer focus:outline-none focus:border-black text-[#191c1e]"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
        </div>

        {/* Add user CTA triggering modal */}
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-full md:w-auto bg-black text-white px-5 py-2.5 rounded-lg text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-2 hover:bg-[#45474a] transition-all duration-150 shadow-sm active:scale-95"
        >
          <Plus className="w-4 h-4" />
          ADD NEW USER
        </button>
      </div>

      {/* Main Table card bounding user records */}
      <div className="bg-white border border-[#c6c6ca] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#f2f4f6] border-b border-[#c6c6ca]">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#45474a]">Name & Contact</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#45474a]">Role</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#45474a]">Status</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#45474a]">Last Activity</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-[#45474a] text-right">Actions</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-[#eceef0] bg-white">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#76777b] text-xs">
                    No agency personnel matched the selected filter query criteria.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((usr) => {
                  const isActive = usr.status === 'ACTIVE';
                  
                  // Role label color assignment
                  const roleBadgeStyle = 
                    usr.role === 'ADMIN' ? 'bg-[#eceef0] text-black font-semibold' :
                    usr.role === 'RESPONDER' ? 'bg-[#ffdad6] text-[#bb0112] font-semibold' :
                    'bg-[#ffdbca] text-[#d95f00] font-semibold';

                  const isActionsOpen = activeActionsId === usr.id;

                  return (
                    <tr key={usr.id} className="hover:bg-[#f7f9fb] transition-colors group relative">
                      {/* Avatar initials, name, and email */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none ${
                            usr.role === 'ADMIN' ? 'bg-[#e2e2e6] text-black' :
                            usr.role === 'RESPONDER' ? 'bg-[#ffdad6] text-[#bb0112]' :
                            'bg-[#ffdbca] text-[#341100]'
                          }`}>
                            {usr.avatarInitials}
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-bold text-black">{usr.name}</p>
                            <p className="text-xs text-[#76777b] font-medium mt-0.5">{usr.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role badge */}
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-tight border border-transparent ${roleBadgeStyle}`}>
                          {usr.role}
                        </span>
                      </td>

                      {/* Status dot and label */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            isActive ? 'bg-[#ba1a1a] animate-pulse' : 'bg-[#76777b]'
                          }`} />
                          <span className="text-xs font-semibold text-black">
                            {isActive ? 'Active' : 'Offline'}
                          </span>
                        </div>
                      </td>

                      {/* Numerical representation of temporal activity log */}
                      <td className="text-xs font-mono font-medium text-[#45474a] px-6 py-4">
                        {usr.lastActivity}
                      </td>

                      {/* Actions drop menu block */}
                      <td className="px-6 py-4 text-right relative">
                        <div className="inline-block text-left">
                          <button 
                            type="button"
                            onClick={() => setActiveActionsId(isActionsOpen ? null : usr.id)}
                            className="p-1.5 hover:bg-[#eceef0] rounded-full transition-colors text-[#76777b] hover:text-black focus:outline-none"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Float visual context popup dropdown action */}
                          {isActionsOpen && (
                            <>
                              <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setActiveActionsId(null)} 
                              />
                              <div className="absolute right-0 mt-1 w-44 bg-white border border-[#c6c6ca] rounded-lg shadow-md z-50 text-left overflow-hidden py-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateUserStatus(usr.id, isActive ? 'OFFLINE' : 'ACTIVE');
                                    setActiveActionsId(null);
                                  }}
                                  className="w-full px-4 py-2 text-xs text-black hover:bg-[#eceef0] transition-colors flex items-center gap-2 font-semibold"
                                >
                                  {isActive ? <UserX className="w-3.5 h-3.5 text-[#d95f00]" /> : <UserCheck className="w-3.5 h-3.5 text-green-600" />}
                                  {isActive ? 'Set Offline' : 'Set Active'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if(confirm(`Are you sure you want to remove personnel: ${usr.name}?`)) {
                                      onDeleteUser(usr.id);
                                    }
                                    setActiveActionsId(null);
                                  }}
                                  className="w-full px-4 py-2 text-xs text-[#bb0112] hover:bg-[#ffdad6]/20 transition-colors flex items-center gap-2 border-t border-[#eceef0] font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-[#bb0112]" />
                                  Delete Profile
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Row */}
        <div className="px-6 py-4 bg-[#f2f4f6] flex items-center justify-between border-t border-[#c6c6ca]">
          <span className="text-xs font-semibold text-[#45474a]">{recordRangeText}</span>
          <div className="flex items-center gap-1.5">
            <button 
              type="button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className={`p-1.5 border border-[#c6c6ca] rounded bg-white text-[#76777b] transition-all ${
                safeCurrentPage === 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#eceef0]'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            
            {Array.from({ length: totalPages }, (_, idx) => {
              const p = idx + 1;
              const isActive = p === safeCurrentPage;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCurrentPage(p)}
                  className={`px-3 py-1 text-xs rounded font-bold transition-all ${
                    isActive 
                      ? 'bg-black text-white border border-black' 
                      : 'border border-[#c6c6ca] bg-white text-[#191c1e] hover:bg-[#eceef0]'
                  }`}
                >
                  {p}
                </button>
              );
            })}

            <button 
              type="button"
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className={`p-1.5 border border-[#c6c6ca] rounded bg-white text-[#76777b] transition-all ${
                safeCurrentPage === totalPages ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#eceef0]'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Widgets Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Active Personnel Widget */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex items-center gap-4 hover:shadow-sm transition-all text-left">
          <div className="w-12 h-12 rounded-full bg-black text-[#e2e2e6] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#45474a] uppercase tracking-wider">Active Personnel</p>
            <h3 className="text-xl font-bold text-black mt-1">{activePersonnelStats}</h3>
          </div>
        </div>

        {/* Avg response time */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex items-center gap-4 hover:shadow-sm transition-all text-left">
          <div className="w-12 h-12 rounded-full bg-[#ffdad6] text-[#bb0112] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-[#bb0112]" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#45474a] uppercase tracking-wider">Avg Response Time</p>
            <h3 className="text-xl font-bold text-black mt-1">4.2m</h3>
          </div>
        </div>

        {/* Pending resets */}
        <div className="bg-white border border-[#c6c6ca] p-5 rounded-xl flex items-center gap-4 hover:shadow-sm transition-all text-left">
          <div className="w-12 h-12 rounded-full bg-[#eceef0] text-black flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-black" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#45474a] uppercase tracking-wider">Pending Resets</p>
            <h3 className="text-xl font-bold text-black mt-1">2</h3>
          </div>
        </div>
      </div>

      {/* Promoband call to action */}
      <div 
        onClick={() => alert('Accessing SecuriKin Compliance Portal...\nVerification check complete. Security Key: APPROVED.')}
        className="relative w-full h-44 rounded-xl overflow-hidden cursor-pointer border border-[#c6c6ca] shadow hover:shadow-md transition-shadow group text-left"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent z-10" />
        <img 
          alt="Public safety center" 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAnqPrHqo40lb6y3GMvyD8CHEz06dSu9ubqvNhKkzH761oeVseGnJwA1-wVmerRAwa8I2gVJLbYE84BOqSHzKvVv0pVvqWhzQK9CIaIsk2tpqIre1hNeGy6nudD2EfJDDack4DeKUQsxYrIea5dIPM2awL-fmLwtgWSesw8qLBFtI-UJ2zDdv48ORucNdwJEaleYx1VEBy3o-AP5-2ak1CxaNsbAYT9122Q-DBTCMqD0yyAB8m4nqpc-jF_DHDdsQJux_edQV5j6jE"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-102 transition-transform duration-500" 
        />
        <div className="absolute inset-0 z-20 p-6 flex flex-col justify-center text-white">
          <h3 className="text-xl font-bold mb-1.5 flex items-center gap-2">
            <GraduationCap className="w-5.5 h-5.5 text-[#ffdbca]" />
            Training & Certification
          </h3>
          <p className="text-xs text-[#c6c6ca] max-w-md leading-relaxed">
            Manage mandatory certification cycles and safety training records for all active field responders.
          </p>
          <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#ffdbca] uppercase tracking-wider">
            <span>ACCESS COMPLIANCE PORTAL</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* ADD PERSONNEL MODAL PANEL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          {/* Glass Overlay background */}
          <div 
            className="fixed inset-0 bg-[#1a1c1f]/75 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />

          {/* Modal layout center */}
          <div className="bg-white border-2 border-black rounded-2xl w-full max-w-md p-6 overflow-hidden shadow-2xl relative z-50 text-left animate-scale-up">
            <div className="flex justify-between items-center pb-3 border-b border-[#eceef0] mb-5">
              <h3 className="text-base font-extrabold uppercase text-black tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#bb0112]" />
                Add New Personnel
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 hover:bg-[#eceef0] rounded-full transition-colors text-[#76777b] hover:text-black focus:outline-none"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} className="space-y-4">
              
              {/* Name */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Full Name</label>
                <input 
                  type="text" 
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Johnathan Doe"
                  required
                  className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-semibold"
                />
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Agency Email</label>
                <input 
                  type="email" 
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="name@securikin.gov"
                  required
                  className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-semibold"
                />
              </div>

              {/* Role */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider font-bold">Duty Role</label>
                <select 
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-semibold"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="RESPONDER">RESPONDER</option>
                  <option value="DISPATCHER">DISPATCHER</option>
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">Initial Status</label>
                <select 
                  value={newUserStatus}
                  onChange={(e) => setNewUserStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#f7f9fb] border border-[#c6c6ca] rounded-lg text-sm text-black focus:outline-none focus:border-black font-semibold"
                >
                  <option value="ACTIVE">ACTIVE (On-Duty)</option>
                  <option value="OFFLINE">OFFLINE (Off-Duty)</option>
                </select>
              </div>

              {/* CTA Action button */}
              <div className="pt-4 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-black text-white hover:bg-[#45474a] text-xs font-bold py-2.5 rounded-lg transition-colors shadow-sm text-center uppercase tracking-wider"
                >
                  Confirm Addition
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-[#eceef0] hover:bg-[#e0e3e5] rounded-lg text-xs font-bold text-black border border-[#c6c6ca] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
