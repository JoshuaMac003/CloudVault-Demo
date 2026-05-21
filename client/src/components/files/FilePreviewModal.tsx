import { motion } from 'framer-motion';
import { Download, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileItem } from '@/services/fileService';
import { formatBytes, formatDate } from '@/lib/utils';

interface Props {
  file: FileItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDownload?: (file: FileItem) => void;
}

export default function FilePreviewModal({ file, open, onOpenChange, onDownload }: Props) {
  if (!file) return null;

  const isImage = file.mimeType.startsWith('image/');
  const isVideo = file.mimeType.startsWith('video/');
  const isPdf = file.mimeType.includes('pdf');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{file.name}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {formatBytes(file.size)} · {formatDate(file.createdAt)}
          </p>
        </DialogHeader>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl overflow-hidden bg-secondary/30 min-h-[240px] flex items-center justify-center"
        >
          {isImage && (
            <img src={file.thumbnailUrl || file.url} alt={file.name} className="max-h-[50vh] w-full object-contain" />
          )}
          {isVideo && (
            <video src={file.url} controls className="max-h-[50vh] w-full" />
          )}
          {isPdf && (
            <iframe title={file.name} src={file.url} className="w-full h-[50vh] rounded-lg bg-white" />
          )}
          {!isImage && !isVideo && !isPdf && (
            <div className="text-center p-12 text-muted-foreground">
              <p>Preview not available for this file type.</p>
              <p className="text-sm mt-2">Download to open locally.</p>
            </div>
          )}
        </motion.div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => onDownload?.(file)}>
            <Download className="h-4 w-4 mr-2" /> Download
          </Button>
          {file.url && file.url !== '#' && (
            <Button variant="gradient" onClick={() => window.open(file.url, '_blank')}>
              <ExternalLink className="h-4 w-4 mr-2" /> Open
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
