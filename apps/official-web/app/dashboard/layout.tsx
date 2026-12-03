'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import {
  Droplets,
  LayoutDashboard,
  Waves,
  Users,
  ClipboardList,
  Satellite,
  CloudSun,
  Activity,
  CalendarClock,
  Gauge,
  HeartPulse,
  FileSpreadsheet,
  UserCog,
  Bot,
  Bell,
  LogOut,
  AlertTriangle,
  ChevronDown,
  Globe2,
  Menu,
  X,
  ShieldAlert,
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, switchRole, setLanguage } = useAuth();
  const { cycloneAlert, notifications, markNotificationRead } = useDataStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const role = user?.role || 'officer';
  const unreadNotifications = notifications.filter((n) => !n.read && (n.recipientRole === role || n.recipientRole === 'officer'));

  const navItems = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, roles: ['officer', 'operator', 'admin'] },
    { label: 'Lift Schemes', href: '/dashboard/schemes', icon: Waves, roles: ['officer', 'operator', 'admin'] },
    { label: 'Farmers Registry', href: '/dashboard/farmers', icon: Users, roles: ['officer', 'admin'] },
    { label: 'Irrigation Requests', href: '/dashboard/requests', icon: ClipboardList, roles: ['officer', 'admin'] },
    { label: 'Satellite Crop Intel', href: '/dashboard/satellite', icon: Satellite, roles: ['officer', 'admin'] },
    { label: 'Weather & Cyclone', href: '/dashboard/weather', icon: CloudSun, roles: ['officer', 'operator', 'admin'] },
    { label: 'Pump Telemetry & IoT', href: '/dashboard/pumps', icon: Activity, roles: ['officer', 'operator', 'admin'] },
    { label: 'Intelligent Scheduler', href: '/dashboard/scheduler', icon: CalendarClock, roles: ['officer', 'admin'] },
    { label: 'Water-Energy Audit', href: '/dashboard/audit', icon: Gauge, roles: ['officer', 'admin'] },
    { label: 'Scheme Health & Savings', href: '/dashboard/health', icon: HeartPulse, roles: ['officer', 'admin'] },
    { label: 'AI Copilot', href: '/dashboard/copilot', icon: Bot, roles: ['officer', 'operator', 'admin'] },
    { label: 'User Management', href: '/dashboard/users', icon: UserCog, roles: ['admin'] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(role));

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F8F4]">
      {/* Sidebar - Desktop */}
      <aside className="hidden w-64 flex-col border-r border-[#E3EAE5] bg-[#123D2C] text-white lg:flex">
        {/* Brand Header */}
        <div className="flex h-16 items-center gap-3 border-b border-[#1A533C] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#23865A] text-white shadow">
            <Droplets className="h-5 w-5 text-[#DCEFE3]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-white">JalSetu</span>
              <span className="rounded bg-[#23865A] px-1.5 py-0.5 text-[10px] font-semibold text-[#DCEFE3]">
                {role.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-[#8FD3B2]">Odisha Lift Irrigation</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 text-xs font-medium">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                  isActive
                    ? 'bg-[#23865A] font-semibold text-white shadow-sm'
                    : 'text-[#DCEFE3] hover:bg-[#1A533C] hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-[#8FD3B2]'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Profile Pill at Bottom */}
        <div className="border-t border-[#1A533C] p-3">
          <div className="rounded-xl bg-[#0A2319] p-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="truncate">
                <p className="font-semibold text-white truncate">{user?.fullName || 'Official User'}</p>
                <p className="text-[11px] text-[#8FD3B2] truncate">{user?.email || 'officer@jalsetu.odisha.gov.in'}</p>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
                title="Sign out"
                className="rounded-lg p-1.5 text-[#8FD3B2] hover:bg-[#1A533C] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between border-b border-[#E3EAE5] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg p-2 text-[#17251D] hover:bg-[#F6F8F4] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#17251D]">Govt. of Odisha</span>
              <span className="text-gray-300">•</span>
              <span className="text-xs text-[#718078]">Department of Water Resources</span>
            </div>
          </div>

          {/* Quick controls: Role switch, Notifications, Language */}
          <div className="flex items-center gap-3">
            {/* Quick Role Switcher for verification */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                className="flex items-center gap-1.5 rounded-lg border border-[#E3EAE5] bg-[#F6F8F4] px-2.5 py-1.5 text-xs font-medium text-[#17251D] hover:bg-gray-100"
              >
                <span className="font-semibold text-[#23865A]">Role:</span>
                <span className="capitalize">{role}</span>
                <ChevronDown className="h-3 w-3 text-[#718078]" />
              </button>

              {roleSwitcherOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[#E3EAE5] bg-white p-2 shadow-xl z-50 text-xs">
                  <div className="px-2 py-1 text-[11px] font-bold text-[#718078] uppercase">Switch Role Test</div>
                  <button
                    onClick={() => {
                      switchRole('officer');
                      setRoleSwitcherOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F1F8F4] text-[#17251D]"
                  >
                    Irrigation Officer
                  </button>
                  <button
                    onClick={() => {
                      switchRole('operator');
                      setRoleSwitcherOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F1F8F4] text-[#17251D]"
                  >
                    Pump Operator
                  </button>
                  <button
                    onClick={() => {
                      switchRole('admin');
                      setRoleSwitcherOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F1F8F4] text-[#17251D]"
                  >
                    Super Administrator
                  </button>
                </div>
              )}
            </div>

            {/* Language toggle */}
            <button
              onClick={() => setLanguage(user?.language === 'en' ? 'or' : 'en')}
              className="flex items-center gap-1.5 rounded-lg border border-[#E3EAE5] px-2.5 py-1.5 text-xs font-semibold text-[#123D2C] hover:bg-[#F1F8F4]"
            >
              <Globe2 className="h-3.5 w-3.5 text-[#23865A]" />
              <span>{user?.language === 'or' ? 'ଓଡ଼ିଆ' : 'English'}</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative rounded-lg p-2 text-[#718078] hover:bg-[#F6F8F4] hover:text-[#17251D]"
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D9534F] text-[10px] font-bold text-white">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E3EAE5] bg-white p-3 shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-2">
                    <span className="text-xs font-bold text-[#17251D]">System Alerts & Notifications</span>
                    <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold text-[#123D2C]">
                      {unreadNotifications.length} Unread
                    </span>
                  </div>
                  <div className="max-h-72 divide-y divide-[#E3EAE5] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#718078]">No new alerts.</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className={`cursor-pointer p-2.5 text-xs transition ${
                            !n.read ? 'bg-[#F1F8F4]' : 'hover:bg-gray-50'
                          }`}
                        >
                          <p className="font-semibold text-[#17251D]">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#718078]">{n.message}</p>
                          <span className="mt-1 block text-[10px] text-[#9CA3AF]">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Emergency Cyclone Warning Banner */}
        {cycloneAlert.status === 'active' && (
          <div className="flex items-center justify-between bg-[#FEF3C7] border-b border-[#FDE68A] px-4 py-2 text-xs text-[#92400E]">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#D97706] flex-shrink-0 animate-pulse" />
              <span className="font-bold uppercase tracking-wide">
                Cyclone / Heavy Rainfall Mode ({cycloneAlert.alertLevel.toUpperCase()} Alert):
              </span>
              <span>{cycloneAlert.title}</span>
            </div>
            <Link
              href="/dashboard/weather"
              className="rounded bg-[#D97706] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#B45309]"
            >
              Review Preparedness Checklist
            </Link>
          </div>
        )}

        {/* Scrollable Main Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
