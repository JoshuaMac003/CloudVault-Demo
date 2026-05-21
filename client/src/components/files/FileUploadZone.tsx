import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, FileIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { fileService } from '@/services/fileService';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { isDemoMode } from '@/lib/demoMode';
import { getUserById, getSessionUserId } from '@/mock/mockStore';
import { useAuthStore } from '@/store/authStore';

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: 'uploading' | 'done' | 'error';
}

export default function FileUploadZone({ folderId }: { folderId?: string }) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((s) => s.updateUser);

  const uploadFile = async (file: File) => {
    const id = `${file.name}-${Date.now()}`;
    setUploads((prev) => [...prev, { id, file, progress: 0, status: 'uploading' }]);

    try {
      await fileService.upload(file, folderId, (progress) => {
        setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, progress } : u)));
      });
      setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, progress: 100, status: 'done' } : u)));
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (isDemoMode) {
        const uid = getSessionUserId();
        if (uid) {
          const u = getUserById(uid);
          if (u) updateUser({ storageUsed: u.storageUsed });
        }
      }
      toast.success(`${file.name} uploaded`);
    } catch {
      setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, status: 'error' } : u)));
      toast.error(`Failed to upload ${file.name}`);
    }
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      acceptedFiles.forEach(uploadFile);
    },
    [folderId]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true });
  const removeUpload = (id: string) => setUploads((prev) => prev.filter((u) => u.id !== id));

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          'glass rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all',
          isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
        )}
      >
        <input {...getInputProps()} />
        <Upload className="h-10 w-10 mx-auto text-primary mb-3" />
        <p className="font-medium">{isDragActive ? 'Drop files here' : 'Drag & drop files or click to browse'}</p>
        <p className="text-sm text-muted-foreground mt-1">Supports multiple files up to 100MB each</p>
      </div>

      <AnimatePresence>
        {uploads.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3"
          >
            <FileIcon className="h-5 w-5 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate">{item.file.name}</p>
              <Progress value={item.progress} className="mt-1 h-1" />
            </div>
            <Button variant="ghost" size="icon" onClick={() => removeUpload(item.id)}>
              <X className="h-4 w-4" />
            </Button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
