'use server';

import type { TokenPermissions } from 'access';
import type { AppMetadata } from 'contract';
import type { Reply } from '@/lib/reply';
import { callApi } from './api';

const appPath = (id: string, suffix = '') => `/api/apps/${encodeURIComponent(id)}${suffix}`;

export async function loadProfile() {
  return callApi('/api/me');
}

export async function loadIdentityConflicts() {
  return callApi('/api/identity');
}

export async function mergeIdentity(sourceId: string) {
  return callApi('/api/identity', { method: 'POST', body: { sourceId } });
}

export async function loadApps() {
  return callApi('/api/apps');
}

export async function createApp(packageName: string) {
  return callApi('/api/apps', { method: 'POST', body: { packageName } });
}

export async function loadApp(id: string) {
  return callApi(appPath(id));
}

export async function loadEditor(id: string): Promise<Reply> {
  const [app, files, variants] = await Promise.all([callApi(appPath(id)), callApi(appPath(id, '/files')), callApi(appPath(id, '/variants'))]);
  const failed = [app, files, variants].find((reply) => reply.status !== 200);
  return failed ?? { status: app.status, body: { app: app.body, files: files.body, variants: variants.body } };
}

export async function loadPublicApps() {
  return callApi('/api/published');
}

export async function loadPublicApp(packageName: string) {
  return callApi(`/api/published/${encodeURIComponent(packageName)}`);
}

export async function loadRepo() {
  return callApi('/api/repo');
}

export async function loadTokens() {
  return callApi('/api/tokens');
}

export async function loadFingerprints() {
  return callApi('/api/signing');
}

export async function loadFingerprint(packageName: string) {
  return callApi(`/api/signing/${encodeURIComponent(packageName)}`);
}

export async function setVisibility(id: string, published: boolean) {
  return callApi(appPath(id, published ? '/publish' : '/unpublish'), { method: 'POST' });
}

export async function deleteApp(id: string) {
  return callApi(appPath(id), { method: 'DELETE' });
}

export async function updateMetadata(id: string, metadata: AppMetadata) {
  return callApi(appPath(id), { method: 'PATCH', body: metadata });
}

export async function getFileUrl(id: string, fileId: string) {
  return callApi(appPath(id, `/files/${encodeURIComponent(fileId)}`));
}

export async function deleteFile(id: string, fileId: string) {
  return callApi(appPath(id, `/files/${encodeURIComponent(fileId)}`), { method: 'DELETE' });
}

export async function prepareIcon(id: string, file: { size: number; sha256: string }) {
  return callApi(appPath(id, '/icon'), { method: 'PUT', body: file });
}

export async function completeIcon(id: string) {
  return callApi(appPath(id, '/icon/complete'), { method: 'POST' });
}

export async function createToken(input: { name: string; permissions: TokenPermissions; expiresAt?: number }) {
  return callApi('/api/tokens', { method: 'POST', body: input });
}

export async function updateToken(id: string, input: { name: string; permissions: TokenPermissions }) {
  return callApi(`/api/tokens/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
}

export async function revokeToken(id: string) {
  return callApi(`/api/tokens/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addFingerprint(input: { packageName: string; sha1: string; sha256: string }) {
  return callApi('/api/signing', { method: 'POST', body: input });
}

export async function removeSigning(packageName: string) {
  return callApi(`/api/signing/${encodeURIComponent(packageName)}`, { method: 'DELETE' });
}

const fingerprintPath = (packageName: string, sha256: string) => `/api/signing/${encodeURIComponent(packageName)}/${encodeURIComponent(sha256)}`;

export async function updateFingerprint(packageName: string, sha256: string, input: { sha1: string; sha256: string }) {
  return callApi(fingerprintPath(packageName, sha256), { method: 'PUT', body: input });
}

export async function removeFingerprint(packageName: string, sha256: string) {
  return callApi(fingerprintPath(packageName, sha256), { method: 'DELETE' });
}
