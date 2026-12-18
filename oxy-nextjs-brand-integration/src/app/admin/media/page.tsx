"use client";

import { AdminLayout } from "@/app/admin/layout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { getMedia, deleteMedia } from "@/lib/services";
import type { MediaItem, PaginatedResponse } from "@/lib/types";
import { Plus, Image, Video, FileText, Music, Trash2, ChevronLeft, ChevronRight, Download, Search, Filter, MoreVertical } from "lucide-react";
import { useState, useEffect } from "react";
import { formatDate, formatRelativeTime } from "@/lib/utils";

function getMediaIcon(type: string) {
  switch (type) {
    case "image": return <Image className="h-5 w-5 text-oxy-blue-400" />;
    case "video": return <Video className="h-5 w-5 text-oxy-violet-400" />;
    case "document": return <FileText className="h-5 w-5 text-yellow-400" />;
    case "audio": return <Music className="h-5 w-5 text-green-400" />;
    default: return <FileText className="h-5 w-5 text-oxy-muted" />;
  }
}

export default function AdminMediaPage() {
  const [media, setMedia] = useState<PaginatedResponse<MediaItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [articleId, setArticleId] = useState("");

  useEffect(() => {
    async function fetchMedia() {
      try {
        setLoading(true);
        const data = await getMedia();
        setMedia(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load media");
      } finally {
        setLoading(false);
      }
    }
    fetchMedia();
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadError("");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a file");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (altText) formData.append("alt_text", altText);
      if (caption) formData.append("caption", caption);
      if (articleId) formData.append("article_id", articleId);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/media/upload`, {
        method: "POST",
        headers: {
          "X-Site-Key": process.env.NEXT_PUBLIC_SITE_KEY ?? "ai-tech",
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(errorData.detail ?? `HTTP ${response.status}`);
      }

      setShowUpload(false);
      setSelectedFile(null);
      setAltText("");
      setCaption("");
      setArticleId("");
      const data = await getMedia();
      setMedia(data);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this media file? This cannot be undone.")) return;
    try {
      await deleteMedia(id);
      const data = await getMedia();
      setMedia(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Media Library</h1>
              <p className="text-oxy-muted mt-1">Loading...</p>
            </div>
          </div>
          <Card>
            <div className="py-12 text-center">
              <div className="animate-spin h-8 w-8 border-4 border-oxy-border border-t-oxy-cyan-400 rounded-full mx-auto" />
            </div>
          </Card>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300" role="alert">
            {error}
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!media) {
    return <AdminLayout><div>No data</div></AdminLayout>;
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadError("");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a file");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (altText) formData.append("alt_text", altText);
      if (caption) formData.append("caption", caption);
      if (articleId) formData.append("article_id", articleId);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/media/upload`, {
        method: "POST",
        headers: {
          "X-Site-Key": process.env.NEXT_PUBLIC_SITE_KEY ?? "ai-tech",
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(errorData.detail ?? `HTTP ${response.status}`);
      }

      setShowUpload(false);
      setSelectedFile(null);
      setAltText("");
      setCaption("");
      setArticleId("");
      const data = await getMedia();
      setMedia(data);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this media file? This cannot be undone.")) return;
    try {
      await deleteMedia(id);
      const data = await getMedia();
      setMedia(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Media Library</h1>
            <p className="text-oxy-muted mt-1">
              {media.total} file{media.total !== 1 ? "s" : ""} total
            </p>
          </div>
          <Button onClick={() => setShowUpload(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Upload
          </Button>
        </div>

        {uploadError && (
          <div className="p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300" role="alert">
            {uploadError}
          </div>
        )}

        {showUpload && (
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Upload Media</h2>
              <Button variant="ghost" size="sm" onClick={() => { setShowUpload(false); setSelectedFile(null); }}>
                Cancel
              </Button>
            </div>

            <form onSubmit={handleUpload} className="space-y-6 max-w-2xl">
              <div>
                <label className="label">Select File</label>
                <input
                  type="file"
                  onChange={handleFileSelect}
                  className="input file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-oxy-blue-600/20 file:text-oxy-blue-400 hover:file:bg-oxy-blue-600/30"
                  required
                  disabled={uploading}
                />
                {selectedFile && (
                  <p className="mt-2 text-sm text-oxy-muted">
                    {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <Input
                label="Alt Text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Accessibility description"
              />

              <Input
                label="Caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Optional caption"
              />

              <Input
                label="Article ID (optional)"
                type="number"
                value={articleId}
                onChange={(e) => setArticleId(e.target.value)}
                placeholder="Associate with article"
              />

              {uploadProgress > 0 && (
                <div className="w-full bg-oxy-navy-800 rounded-full h-2">
                  <div
                    className="bg-oxy-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-oxy-border">
                <Button variant="secondary" type="button" onClick={() => { setShowUpload(false); setSelectedFile(null); }} disabled={uploading}>
                  Cancel
                </Button>
                <Button type="submit" loading={uploading} disabled={uploading || !selectedFile}>
                  {uploading ? "Uploading..." : "Upload"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-oxy-muted" />
              <input type="search" placeholder="Search media..." className="input pl-10" />
            </div>
            <Select
              options={[
                { value: "", label: "All Types" },
                { value: "image", label: "Images" },
                { value: "video", label: "Videos" },
                { value: "document", label: "Documents" },
                { value: "audio", label: "Audio" },
              ]}
              placeholder="Filter by type"
            />
          </div>

          {media.items.length === 0 && !showUpload && (
            <div className="text-center py-16">
              <Image className="h-16 w-16 mx-auto text-oxy-muted mb-4" />
              <h3 className="font-semibold mb-2">No media files</h3>
              <p className="text-oxy-muted mb-4">Upload your first image, video, or document</p>
              <Button onClick={() => setShowUpload(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Upload Files
              </Button>
            </div>
          )}

          {media.items.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {media.items.map((item) => (
                <div key={item.id} className="group relative card overflow-hidden">
                  <div className="aspect-video relative overflow-hidden">
                    {item.media_type === "image" && item.width && item.height ? (
                      <img
                        src={`/api/media/${item.storage_key}`}
                        alt={item.alt_text || item.original_filename}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-oxy-navy-800">
                        {getMediaIcon(item.media_type)}
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <Badge variant="outline" size="sm">{item.media_type}</Badge>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <h4 className="font-medium text-oxy-text truncate">{item.original_filename}</h4>
                    <div className="flex items-center justify-between text-xs text-oxy-muted">
                      <span>{(item.file_size / 1024).toFixed(1)} KB</span>
                      {item.width && item.height && <span>{item.width}×{item.height}</span>}
                    </div>
                    {item.alt_text && <p className="text-xs text-oxy-muted line-clamp-1">{item.alt_text}</p>}
                    <div className="flex items-center justify-between pt-2 border-t border-oxy-border">
                      <span className="text-xs text-oxy-muted">{formatRelativeTime(item.created_at)}</span>
                      <div className="flex gap-1">
                        <a
                          href={`/api/media/${item.storage_key}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-800 transition-colors"
                          aria-label="Open"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded text-oxy-muted hover:text-red-400 hover:bg-oxy-navy-800 transition-colors"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {media.pages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-oxy-border">
              <p className="text-sm text-oxy-muted">
                Page 1 of {media.pages} — {media.total} total
              </p>
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}