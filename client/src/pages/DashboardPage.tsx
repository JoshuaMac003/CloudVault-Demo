import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FileText, FolderOpen, Star, Download, Share2, HardDrive, Upload, Clock, TrendingUp,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import AnimatedCounter from '@/components/ui/AnimatedCounter';
import { dashboardService } from '@/services/dashboardService';
import { formatBytes, formatDate } from '@/lib/utils';

const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#ec4899', '#64748b'];

const StatCard = ({
  title,
  value,
  icon: Icon,
  delay,
  numeric = true,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  delay: number;
  numeric?: boolean;
}) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
    <Card className="overflow-hidden hover:border-primary/30 transition-colors">
      <CardContent className="flex items-center gap-4 p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">
            {numeric && typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
          </p>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

const actionLabels: Record<string, string> = {
  upload: 'Uploaded a file',
  share: 'Shared a file',
  download: 'Downloaded a file',
  star: 'Starred a file',
  delete: 'Moved to trash',
  login: 'Signed in',
};

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardService.getStats().then((r) => r.data.data),
  });

  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
      </div>
    );
  }

  const stats = data?.stats;
  const chartData = data?.uploadsByDay?.map((d) => ({ date: d._id.slice(5), uploads: d.count })) || [];
  const pieData = data?.typeBreakdown?.map((t) => ({ name: t._id, value: t.count })) || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your cloud storage</p>
        </div>
        <div className="flex gap-2">
          <Button variant="gradient" asChild>
            <Link to="/files"><Upload className="h-4 w-4 mr-2" /> Upload files</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/files?starred=true"><Star className="h-4 w-4 mr-2" /> Starred</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Files" value={stats?.totalFiles ?? 0} icon={FileText} delay={0} />
        <StatCard title="Folders" value={stats?.totalFolders ?? 0} icon={FolderOpen} delay={0.08} />
        <StatCard title="Starred" value={stats?.starredFiles ?? 0} icon={Star} delay={0.16} />
        <StatCard title="Downloads" value={stats?.totalDownloads ?? 0} icon={Download} delay={0.24} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <CardTitle>Upload Activity (14 days)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorUploads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Area type="monotone" dataKey="uploads" stroke="#6366f1" fill="url(#colorUploads)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Storage</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 mb-4">
              <HardDrive className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">
                  <AnimatedCounter value={stats?.storagePercent ?? 0} />%
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatBytes(stats?.storageUsed ?? 0)} of {formatBytes(stats?.storageLimit ?? 0)}
                </p>
              </div>
            </div>
            <div className="h-3 rounded-full bg-secondary overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(stats?.storagePercent ?? 0, 100)}%` }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-4 flex items-center gap-2">
              <Share2 className="h-4 w-4" /> {stats?.activeShares ?? 0} active shares
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>File Types</CardTitle></CardHeader>
          <CardContent className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.recentActivity?.length ? (
              <ul className="space-y-3">
                {data.recentActivity.map((item, i) => (
                  <motion.li
                    key={`${item.action}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3 text-sm border-b border-border/30 pb-3 last:border-0"
                  >
                    <span className="mt-1 h-2 w-2 rounded-full bg-primary shrink-0" />
                    <div>
                      <p>{actionLabels[item.action] || item.action}</p>
                      {(item.metadata as { name?: string })?.name && (
                        <p className="text-muted-foreground text-xs">{(item.metadata as { name: string }).name}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(item.createdAt)}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">No recent activity</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Files</CardTitle></CardHeader>
        <CardContent>
          {data?.recentFiles?.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.recentFiles.map((file) => (
                <li key={file._id} className="flex items-center justify-between text-sm glass rounded-lg px-4 py-3">
                  <span className="truncate font-medium">{file.name}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">{formatDate(file.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">Upload your first file to see it here.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
