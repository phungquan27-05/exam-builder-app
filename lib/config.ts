const coreOrigin = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.soandethi.com').replace(/\/+$/, '');
const mobileOrigin = process.env.EXPO_PUBLIC_MOBILE_API_BASE_URL?.trim().replace(/\/+$/, '');
export const MOBILE_API_ENABLED = Boolean(mobileOrigin);
export const API_ROOT = mobileOrigin ? `${mobileOrigin}/api/mobile/v1` : `${coreOrigin}/api`;
const isUat = coreOrigin.includes('api-uat.');
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || (isUat ? 'https://uat.soandethi.com' : 'https://soandethi.com')).replace(/\/+$/, '');
export const STUDENT_ORIGIN = (process.env.EXPO_PUBLIC_STUDENT_ORIGIN || (isUat ? 'https://hocsinh-uat.soandethi.com' : 'https://hocsinh.soandethi.com')).replace(/\/+$/, '');
