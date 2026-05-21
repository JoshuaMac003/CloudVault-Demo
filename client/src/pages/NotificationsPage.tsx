import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Bell, Check, Upload, Share2, Shield, HardDrive } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { notificationService } from '@/services/notificationService';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

const iconMap: Record<string, React.ElementType> = {
  file_upload: Upload,
  file_shared: Share2,
  login: Shield,
  storage: HardDrive,
  admin: Shield,
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.list().then((r) => r.data.data.notifications),
  });

  const markAll = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (isLoading) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Stay updated on your cloud activity</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => markAll.mutate()}>
          <Check className="h-4 w-4 mr-2" /> Mark all read
        </Button>
      </div>

      <div className="space-y-3">
        {data?.map((n, i) => {
          const Icon = iconMap[n.type] || Bell;
          return (
            <motion.div key={n._id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={cn(!n.read && 'border-primary/30 bg-primary/5')}>
                <CardHeader className="flex flex-row items-start gap-4 pb-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base">{n.title}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-2">{formatDate(n.createdAt)}</p>
                  </div>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />}
                </CardHeader>
              </Card>
            </motion.div>
          );
        })}
        {!data?.length && (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              You&apos;re all caught up
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
