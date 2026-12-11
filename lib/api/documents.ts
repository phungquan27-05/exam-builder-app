import { requestJson } from './client';

export interface DocumentSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export const listExamDocuments = (signal: AbortSignal) =>
  requestJson<{ documents: DocumentSummary[]; total: number }>('GET', '/documents?limit=200&offset=0', undefined, { signal });
