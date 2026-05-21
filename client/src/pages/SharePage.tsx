import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Lock } from 'lucide-react';

export default function SharePage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');

  const { data: info, isLoading } = useQuery({
    queryKey: ['share-info', token],
    queryFn: () => api.get(`/share/public/${token}`).then((r) => r.data.data),
    enabled: !!token,
  });

  const accessMutation = useMutation({
    mutationFn: () => api.post(`/share/public/${token}/access`, { password: password || undefined }),
    onSuccess: (res) => {
      window.open(res.data.data.file.url, '_blank');
    },
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  const blocked =
    info?.expired ||
    info?.revoked ||
    info?.limitReached ||
    info?.canAccess === false;

  const statusMessage =
    info?.expired
      ? 'This link has expired'
      : info?.revoked
        ? 'This link has been revoked'
        : info?.limitReached
          ? 'Download limit reached'
          : null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{info?.fileName || 'Shared File'}</CardTitle>
          {statusMessage && (
            <p className="text-sm text-destructive">{statusMessage}</p>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {info?.requiresPassword && !blocked && (
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
          <Button
            variant="gradient"
            className="w-full"
            onClick={() => accessMutation.mutate()}
            disabled={accessMutation.isPending || blocked}
          >
            <Download className="h-4 w-4 mr-2" />
            {blocked ? statusMessage ?? 'Unavailable' : 'Download File'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
