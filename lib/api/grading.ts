import { fetch as nativeFetch } from 'expo/fetch';
import { Platform } from 'react-native';
import { ApiError, postForm, requestJson } from './client';
import type { ExamData, GradingExam, GradingSheetRecord } from './gradingTypes';

const examPath = (id: string) => `/grading/exams/${encodeURIComponent(id)}`;

export const listGradingExams = (signal?: AbortSignal) =>
  requestJson<{ exams: GradingExam[]; total: number }>('GET', '/grading/exams?limit=100', undefined, { signal });
export const getGradingExam = (id: string, signal?: AbortSignal) =>
  requestJson<{ exam: GradingExam }>('GET', examPath(id), undefined, { signal });
export const listGradingSheets = (id: string, signal?: AbortSignal) =>
  requestJson<{ sheets: GradingSheetRecord[] }>('GET', `${examPath(id)}/sheets`, undefined, { signal });
export const getGradingSettings = (signal?: AbortSignal) =>
  requestJson<{ settings: { sheetPoints: number }; billingEnabled: boolean }>('GET', '/grading/settings', undefined, { signal });
export const createGradingExam = (title: string, data: ExamData) =>
  requestJson<{ exam: GradingExam }>('POST', '/grading/exams', { title, data });
export const saveGradingSheet = (id: string, sheet: GradingSheetRecord) =>
  requestJson<{ written: number; chargedPoints: number }>('PUT', `${examPath(id)}/sheets`, { sheets: [sheet] });

export interface GradingPhoto {
  uri: string;
  name: string;
  mimeType: string;
  binary: Blob;
}

export function scanSheet(photo: GradingPhoto, template: object, signal?: AbortSignal) {
  const form = new FormData();
  if (Platform.OS === 'web') form.append('image', photo.binary, photo.name);
  else {
    // React Native's multipart bridge reads the local file when given a URI descriptor.
    const part = { uri: photo.uri, name: photo.name, type: photo.mimeType };
    form.append('image', part as unknown as Blob);
  }
  form.append('template', JSON.stringify(template));
  form.append('previewWidth', '0');
  return postForm<{ scan: { layout?: 'compact'; engine: string; fills: Record<string, number[]> } }>('/omr/scan', form, { signal });
}

interface UploadPlan {
  id: string;
  original: { url: string; headers: Record<string, string> };
  uploadExpiresAt: string;
  expiresAt: string;
}

export interface PendingUpload {
  plan?: UploadPlan;
  uploaded: boolean;
}

export async function saveSheetWithPhoto(id: string, sheet: GradingSheetRecord, photo: GradingPhoto, upload: PendingUpload) {
  const path = `${examPath(id)}/uploads`;
  if (!upload.plan || Date.parse(upload.plan.expiresAt) <= Date.now()
      || (!upload.uploaded && Date.parse(upload.plan.uploadExpiresAt) <= Date.now())) {
    const response = await requestJson<{ upload: UploadPlan }>('POST', path, {
      sheetId: sheet.id,
      scanId: sheet.execution?.scanId,
      original: { contentType: photo.mimeType, size: photo.binary.size },
    });
    upload.plan = response.upload;
    upload.uploaded = false;
  }
  if (!upload.uploaded) {
    try {
      const fetchFile = Platform.OS === 'web' ? fetch : nativeFetch;
      const response = await fetchFile(upload.plan.original.url, {
        method: 'PUT', headers: upload.plan.original.headers, body: photo.binary, credentials: 'omit',
      });
      if (!response.ok && response.status !== 412) throw new Error('Upload failed');
    } catch {
      throw new ApiError('Chưa tải được ảnh phiếu. Kiểm tra kết nối rồi lưu lại.', 0, 'grading_upload_failed');
    }
    upload.uploaded = true;
  }
  return requestJson<{ written: number; chargedPoints: number }>('POST', `${path}/${encodeURIComponent(upload.plan.id)}/complete`, sheet);
}
