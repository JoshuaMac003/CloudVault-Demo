import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import api from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import AnimatedCounter from '@/components/ui/AnimatedCounter';
import { Users, FileText, Activity, HardDrive, ShieldAlert, UserPlus } from 'lucide-react';
import { formatDate } from '@/lib/utils';

type AdminStats = {
  userCount: number;
  fileCount: number;
  totalStorage: number;
  activityCount24h: number;
  newUsers7d: number;
  uploadsToday: number;
  activeSessions: number;
  suspiciousEvents: Array<{ action: string; createdAt: string; metadata?: Record<string, unknown> }>;
  recentUsers: Array<{ _id: string; name: string; email: string; role: string; createdAt: string }>;
  userGrowth: Array<{ date: string; users: number }>;
  storageByTier: Array<{ tier: string; gb: number }>;
  uploadStats: Array<{ _id: string; count: number }>;
};

export default function AdminPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role !== 'admin') return <Navigate to="/dashboard" />;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get<{ data: AdminStats }>('/admin/stats').then((r) => r.data.data),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  const uploadChart = data?.uploadStats?.map((d) => ({ date: d._id.slice(5), uploads: d.count })) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Admin Panel</h1>
        <p className="text-muted-foreground">Platform analytics & security overview (simulated)</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Users', value: data?.userCount ?? 0, icon: Users },
          { label: 'Files', value: data?.fileCount ?? 0, icon: FileText },
          { label: 'Storage Used', value: `${((data?.totalStorage || 0) / 1e9).toFixed(1)} GB`, icon: HardDrive, numeric: false },
          { label: 'Activity (24h)', value: data?.activityCount24h ?? 0, icon: Activity },
        ].map(({ label, value, icon: Icon, numeric = true }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {numeric && typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <UserPlus className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">New users (7d)</p>
              <p className="text-xl font-bold"><AnimatedCounter value={data?.newUsers7d ?? 0} /></p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Uploads today</p>
              <p className="text-xl font-bold"><AnimatedCounter value={data?.uploadsToday ?? 0} /></p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Active sessions</p>
              <p className="text-xl font-bold"><AnimatedCounter value={data?.activeSessions ?? 0} /></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>User Growth</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.userGrowth || []}>
                <defs>
                  <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Area type="monotone" dataKey="users" stroke="#8b5cf6" fill="url(#userGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Storage by Tier</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.storageByTier || []}>
                <XAxis dataKey="tier" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Bar dataKey="gb" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Upload Statistics</CardTitle></CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={uploadChart}>
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Bar dataKey="uploads" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            <CardTitle>Suspicious Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {data?.suspiciousEvents?.length ? (
                data.suspiciousEvents.map((ev, i) => (
                  <li key={i} className="text-sm border-b border-border/30 pb-3 last:border-0">
                    <span className="font-medium text-destructive">{ev.action}</span>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(ev.createdAt)}</p>
                  </li>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No alerts</p>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Users</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border/50">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {data?.recentUsers?.map((u) => (
                  <tr key={u._id} className="border-b border-border/30 last:border-0">
                    <td className="py-3 pr-4 font-medium">{u.name}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{u.email}</td>
                    <td className="py-3 pr-4 capitalize">{u.role}</td>
                    <td className="py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
