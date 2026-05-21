import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sun, Moon, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { authService } from '@/services/authService';
import { isDemoMode } from '@/lib/demoMode';
import { setSessionUserId } from '@/mock/mockStore';
import NotificationBell from '@/components/layout/NotificationBell';
import { toast } from 'sonner';
import { cn, formatBytes } from '@/lib/utils';

export default function Header() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useUIStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } finally {
      if (isDemoMode) setSessionUserId(null);
      logout();
      navigate('/login');
      toast.success('Logged out successfully');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) navigate(`/files?search=${encodeURIComponent(search)}`);
  };

  const storagePercent = user
    ? Math.round((user.storageUsed / user.storageLimit) * 100)
    : 0;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border/50 bg-background/80 px-4 backdrop-blur-xl md:px-6">
      <form onSubmit={handleSearch} className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-secondary/50"
          />
        </div>
      </form>

      <div className="flex items-center gap-2">
        {user && (
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground mr-2">
            <div className="w-24 h-1.5 rounded-full bg-secondary overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', storagePercent > 90 ? 'bg-destructive' : 'bg-primary')}
                style={{ width: `${Math.min(storagePercent, 100)}%` }}
              />
            </div>
            <span>{formatBytes(user.storageUsed)} / {formatBytes(user.storageLimit)}</span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>

        <NotificationBell />

        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate('/settings')}>
            <User className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
