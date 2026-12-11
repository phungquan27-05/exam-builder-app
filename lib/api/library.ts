import { requestJson } from './client';

export interface LibraryDocument {
  id: string;
  name: string;
  originalName: string;
  format: string;
  status: 'queued' | 'processing' | 'ready' | 'failed';
  pageCount: number;
  subject: string;
  grade: string;
  summary: string;
  errorMessage?: string;
  updatedAt: string;
}

export interface LibraryDetail extends LibraryDocument {
  content: string;
}

export const listLibrary = (signal: AbortSignal) =>
  requestJson<{ documents: LibraryDocument[]; total: number }>('GET', '/library?limit=500', undefined, { signal });

export const getLibraryDocument = (id: string, signal: AbortSignal) =>
  requestJson<{ document: LibraryDetail }>('GET', `/library/${encodeURIComponent(id)}`, undefined, { signal });
