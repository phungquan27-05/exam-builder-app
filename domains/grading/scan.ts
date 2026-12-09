import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';
import { scanSheet, type GradingPhoto } from '@/lib/api/grading';
import type { ExamData, GradingSheetRecord } from '@/lib/api/gradingTypes';
import { sheetConfigOf } from './exam';
import { gradeRecord } from './gradeRecord';
import { buildGradingTemplate } from './omr/layout';

export function makePhoto(asset: ImagePickerAsset): GradingPhoto {
  const binary = asset.file ?? new File(asset.uri);
  const mimeType = binary.type || asset.mimeType || 'image/jpeg';
  if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') {
    throw new Error('Chọn ảnh phiếu định dạng JPEG hoặc PNG.');
  }
  if (!binary.size || binary.size > 15 * 1024 * 1024) throw new Error('Chọn ảnh phiếu có dung lượng tối đa 15 MB.');
  return { uri: asset.uri, name: asset.fileName || (mimeType === 'image/png' ? 'phieu.png' : 'phieu.jpg'), mimeType, binary };
}

export async function readPhoto(data: ExamData, photo: GradingPhoto, signal?: AbortSignal): Promise<GradingSheetRecord> {
  const started = Date.now();
  const { scan } = await scanSheet(photo, buildGradingTemplate(sheetConfigOf(data)), signal);
  const ms = Date.now() - started;
  const draft: GradingSheetRecord = {
    id: randomUUID(),
    studentId: '',
    code: '',
    score: null,
    needsReview: false,
    data: { name: photo.name, at: started, fills: scan.fills, overrides: {}, layout: scan.layout, tier: 'server', ms },
    execution: { scanId: randomUUID(), tier: 'server', engine: scan.engine, ms, fallbackReason: 'forced_server', device: { kind: 'mobile', os: Platform.OS } },
  };
  return gradeRecord(data, draft).record;
}
