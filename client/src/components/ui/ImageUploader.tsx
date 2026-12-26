"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, X, Image as ImageIcon } from "lucide-react";
import { uploadImageFile } from "@/lib/api";
import { useToast } from "./ToastProvider";

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  folder?: string;
  label?: string;
  required?: boolean;
  helperText?: string;
}

export function ImageUploader({
  value,
  onChange,
  folder = "ecopulse",
  label = "Upload Image",
  required = false,
  helperText = "PNG, JPG, WEBP or GIF up to 5MB",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await uploadImageFile(file, folder);
      onChange(result.url);
      showToast("Image uploaded successfully.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload image.",
        "error"
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>

      {value ? (
        <div className="relative inline-block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={value}
            alt="Uploaded preview"
            className="h-32 w-48 object-cover"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-2 right-2 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600 transition-colors"
            title="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <span className="text-xs font-medium text-emerald-700">
                Uploading image...
              </span>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Upload className="h-5 w-5" />
              </div>
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-emerald-700">Click to upload</span>{" "}
                from your device
              </div>
              <span className="text-[11px] text-slate-400">{helperText}</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center gap-2">
        <ImageIcon className="h-4 w-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste image URL (e.g. /images/categories/plastic.svg)"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-emerald-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
