export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || 'https://api.soandethi.com').replace(/\/+$/, '');
export const API_ROOT = `${API_ORIGIN}/api`;
const isUat = API_ORIGIN.includes('api-uat.');
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || (isUat ? 'https://uat.soandethi.com' : 'https://soandethi.com')).replace(/\/+$/, '');
export const STUDENT_ORIGIN = (process.env.EXPO_PUBLIC_STUDENT_ORIGIN || (isUat ? 'https://hocsinh-uat.soandethi.com' : 'https://hocsinh.soandethi.com')).replace(/\/+$/, '');
