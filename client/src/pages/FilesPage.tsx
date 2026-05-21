import { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Grid, List, Star, Trash2, Download, MoreVertical, FileImage, FileVideo, FileText, File,
  ChevronRight, Eye, Filter, ArrowUpDown,
} from 'lucide-react';
import { fileService, FileItem } from '@/services/fileService';
import { folderService } from '@/services/folderService';
import FileUploadZone from '@/components/files/FileUploadZone';
import FilePreviewModal from '@/components/files/FilePreviewModal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useUIStore } from '@/store/uiStore';
import { cn, formatBytes, formatDate } from '@/lib/utils';
import { toast } from 'sonner';

const FileIconMap = {
  image: FileImage,
  video: FileVideo,
  pdf: FileText,
  file: File,
};

function getIcon(mime: string) {
  if (mime.startsWith('image/')) return FileIconMap.image;
  if (mime.startsWith('video/')) return FileIconMap.video;
  if (mime.includes('pdf')) return FileIconMap.pdf;
  return FileIconMap.file;
}

export default function FilesPage() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { viewMode, setViewMode, selectedFiles, toggleFileSelection, clearSelection } = useUIStore();
  const [page] = useState(1);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [sort, setSort] = useState('createdAt');
  const [typeFilter, setTypeFilter] = useState('');

  const search = params.get('search') || '';
  const starred = params.get('starred') === 'true';
  const sharedView = window.location.pathname.includes('shared');
  const trashed = window.location.pathname.includes('trash');
  const folderId = params.get('folder') || 'root';

  const { data: foldersData } = useQuery({
    queryKey: ['folders'],
    queryFn: () => folderService.list().then((r) => r.data.data.folders),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['files', { page, search, starred, trashed, folderId, sort, typeFilter }],
    queryFn: () =>
      fileService
        .getFiles({
          page,
          limit: 50,
          search: search || undefined,
          starred: starred && !trashed ? true : undefined,
          trashed,
          sort,
          order: 'desc',
          folderId: trashed || search ? undefined : folderId,
          type: typeFilter || undefined,
        })
        .then((r) => r.data.data),
  });

  const starMutation = useMutation({
    mutationFn: (id: string) => fileService.toggleStar(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => (trashed ? fileService.permanentDelete(id) : fileService.delete(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      toast.success(trashed ? 'Permanently deleted' : 'Moved to trash');
    },
  });

  const files = data?.files || [];
  const currentFolder = foldersData?.find((f) => f._id === folderId);

  const breadcrumbs = useMemo(() => {
    const crumbs = [{ id: 'root', name: 'My Files' }];
    if (currentFolder) crumbs.push({ id: currentFolder._id, name: currentFolder.name });
    return crumbs;
  }, [currentFolder]);

  const handleDownload = async (file: FileItem) => {
    const res = await fileService.download(file._id);
    const url = res.data.data.url;
    if (url && url !== '#') window.open(url, '_blank');
    else toast.info('Demo file — preview only');
  };

  const title = trashed ? 'Trash' : sharedView ? 'Shared with me' : starred ? 'Starred' : currentFolder?.name || 'My Files';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-2 flex-wrap">
            {breadcrumbs.map((c, i) => (
              <span key={c.id} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3 w-3" />}
                <Link
                  to={c.id === 'root' ? '/files' : `/files?folder=${c.id}`}
                  className={cn('hover:text-primary', i === breadcrumbs.length - 1 && 'text-foreground font-medium')}
                >
                  {c.name}
                </Link>
              </span>
            ))}
          </nav>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{data?.total ?? 0} files</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" /> Type
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {['', 'image', 'video', 'pdf'].map((t) => (
                <DropdownMenuItem key={t || 'all'} onClick={() => setTypeFilter(t)}>
                  {t || 'All types'}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <ArrowUpDown className="h-4 w-4 mr-2" /> Sort
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {[
                { v: 'createdAt', l: 'Date' },
                { v: 'name', l: 'Name' },
                { v: 'size', l: 'Size' },
              ].map(({ v, l }) => (
                <DropdownMenuItem key={v} onClick={() => setSort(v)}>
                  {l}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('grid')}>
            <Grid className="h-4 w-4" />
          </Button>
          <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('list')}>
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!trashed && (
        <>
          {foldersData && !search && folderId === 'root' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {foldersData.filter((f) => !f.parentId).map((folder) => (
                <button
                  key={folder._id}
                  type="button"
                  onClick={() => setParams({ folder: folder._id })}
                  className="glass rounded-xl p-4 text-left hover:border-primary/40 transition-all"
                >
                  <p className="font-medium">{folder.name}</p>
                  <p className="text-xs text-muted-foreground">Folder</p>
                </button>
              ))}
            </div>
          )}
          <FileUploadZone folderId={folderId === 'root' ? undefined : folderId} />
        </>
      )}

      {selectedFiles.length > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20">
          <span className="text-sm">{selectedFiles.length} selected</span>
          <Button size="sm" variant="destructive" onClick={() => {
            selectedFiles.forEach((id) => deleteMutation.mutate(id));
            clearSelection();
          }}>
            <Trash2 className="h-4 w-4 mr-1" /> Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={clearSelection}>Clear</Button>
        </div>
      )}

      {isLoading ? (
        <div className={cn('grid gap-4', viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-1')}>
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-16 glass rounded-xl">
          <File className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No files here</h3>
          <p className="text-muted-foreground">Upload or adjust filters</p>
        </div>
      ) : (
        <div className={cn('grid gap-4', viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1')}>
          {files.map((file, i) => {
            const Icon = getIcon(file.mimeType);
            const selected = selectedFiles.includes(file._id);
            return (
              <motion.div
                key={file._id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => toggleFileSelection(file._id)}
                onDoubleClick={(e) => { e.stopPropagation(); setPreviewFile(file); }}
                className={cn(
                  'glass rounded-xl p-4 cursor-pointer transition-all hover:border-primary/30 group relative',
                  selected && 'ring-2 ring-primary',
                  viewMode === 'list' && 'flex items-center gap-4'
                )}
              >
                {file.thumbnailUrl && file.mimeType.startsWith('image/') ? (
                  <img src={file.thumbnailUrl} alt={file.name} className="w-full h-24 object-cover rounded-lg mb-3" />
                ) : (
                  <div className="flex h-24 items-center justify-center rounded-lg bg-secondary/50 mb-3">
                    <Icon className="h-10 w-10 text-primary" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatBytes(file.size)} · {formatDate(file.createdAt)}</p>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-2">
                  <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); setPreviewFile(file); }}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); starMutation.mutate(file._id); }}>
                    <Star className={cn('h-4 w-4', file.isStarred && 'fill-yellow-400 text-yellow-400')} />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); handleDownload(file); }}>
                    <Download className="h-4 w-4" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost"><MoreVertical className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPreviewFile(file)}>Preview</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDownload(file)}>Download</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => deleteMutation.mutate(file._id)}>
                        {trashed ? 'Delete forever' : 'Move to trash'}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <FilePreviewModal
        file={previewFile}
        open={!!previewFile}
        onOpenChange={(o) => !o && setPreviewFile(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}
