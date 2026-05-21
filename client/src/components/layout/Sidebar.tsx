import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cloud, LayoutDashboard, FolderOpen, Star, Trash2, Share2,
  Settings, Shield, ChevronLeft, Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/files', icon: FolderOpen, label: 'My Files' },
  { to: '/files?starred=true', icon: Star, label: 'Starred' },
  { to: '/shared', icon: Share2, label: 'Shared' },
  { to: '/trash', icon: Trash2, label: 'Trash' },
];

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const user = useAuthStore((s) => s.user);

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border/50 bg-card/80 backdrop-blur-xl transition-all duration-300',
        sidebarCollapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-border/50 px-4">
        <NavLink to="/dashboard" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          {!sidebarCollapsed && (
            <span className="text-lg font-bold gradient-text">CloudVault</span>
          )}
        </NavLink>
        <Button variant="ghost" size="icon" onClick={toggleSidebar} className="hidden lg:flex">
          <ChevronLeft className={cn('h-4 w-4 transition-transform', sidebarCollapsed && 'rotate-180')} />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground hover:bg-accent/10 hover:text-foreground'
              )
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>{label}</span>}
          </NavLink>
        ))}
        {user?.role === 'admin' && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-accent/10'
              )
            }
          >
            <Shield className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>Admin</span>}
          </NavLink>
        )}
      </nav>

      <div className="border-t border-border/50 p-3 space-y-1">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent/10"
        >
          <Settings className="h-5 w-5" />
          {!sidebarCollapsed && <span>Settings</span>}
        </NavLink>
        {!sidebarCollapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-4 border border-primary/20">
            <Upload className="h-8 w-8 text-primary mb-2" />
            <p className="text-xs text-muted-foreground mb-2">Upgrade for unlimited storage</p>
            <Button variant="gradient" size="sm" className="w-full">Upgrade Pro</Button>
          </motion.div>
        )}
      </div>
    </aside>
  );
}
