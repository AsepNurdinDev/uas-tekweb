import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { Button, Label } from '@/components/common/ui';
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_SIZE_BYTES } from '@/utils/api';
import { cn } from '@/utils/formatDate';

export function FormField({ id, label, required, error, hint, children, className }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function ImageUploadField({
  id,
  label,
  value,
  existingImageUrl,
  error,
  hint = 'Format JPG, PNG, atau WEBP. Maksimal 5 MB.',
  disabled = false,
  onChange,
}) {
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(existingImageUrl ?? null);

  useEffect(() => {
    if (value instanceof File) {
      const objectUrl = URL.createObjectURL(value);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setPreviewUrl(existingImageUrl ?? null);
    return undefined;
  }, [value, existingImageUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    setLocalError(null);

    if (!file) {
      onChange(null);
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setLocalError('Format gambar harus JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setLocalError('Ukuran gambar tidak boleh lebih dari 5 MB.');
      e.target.value = '';
      return;
    }

    onChange(file);
  };

  const handleRemove = () => {
    setLocalError(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const displayedError = localError || error;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleFileChange}
        className="sr-only"
      />

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={previewUrl}
            alt="Pratinjau gambar"
            className="max-h-64 w-full bg-slate-100 object-contain"
          />
          <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2">
            <span className="truncate text-xs text-slate-600">
              {value ? value.name : 'Gambar tersimpan'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Ganti
              </Button>
              {value && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={handleRemove}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
            displayedError && 'border-red-300 bg-red-50/30',
          )}
        >
          <UploadCloud className="mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
          <span className="text-sm font-medium text-slate-700">Klik untuk memilih gambar</span>
          <span className="mt-1 text-xs text-slate-500">{hint}</span>
        </button>
      )}

      {displayedError && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {displayedError}
        </p>
      )}
    </div>
  );
}
