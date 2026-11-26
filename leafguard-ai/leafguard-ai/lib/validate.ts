export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_EXT = ["jpg", "jpeg", "png", "webp"];
export const ACCEPT_ATTR = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

/** Client-side validation. The server re-validates everything independently. */
export function validateImageFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeOk = (ALLOWED_MIME as readonly string[]).includes(file.type);
  const extOk = ALLOWED_EXT.includes(ext);
  if (!mimeOk && !(file.type === "" && extOk)) {
    return `Unsupported file type${file.type ? ` (${file.type})` : ""}. Please upload a JPG, JPEG, PNG or WEBP image.`;
  }
  if (file.size === 0) return "This file is empty. Please choose a different image.";
  if (file.size > MAX_FILE_BYTES) {
    return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). The maximum size is 8 MB.`;
  }
  return null;
}
