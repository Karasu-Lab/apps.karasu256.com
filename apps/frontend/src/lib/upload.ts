import { AppError, ErrorCode } from 'contract';

export async function describeFile(file: File) {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return { size: file.size, sha256 };
}

export async function putFile(upload: { url: string; headers: Record<string, string> }, file: File) {
  const { 'content-length': _, ...headers } = upload.headers;
  const response = await fetch(upload.url, { method: 'PUT', headers, body: file });
  if (!response.ok) throw new AppError(ErrorCode.UPLOAD_FAILED, { cause: `${response.status} ${await response.text()}` });
}
