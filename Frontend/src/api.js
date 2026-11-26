import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const apiBaseUrl = configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:3000' : '');
const GET_RETRY_LIMIT = 1;
const GET_RETRY_DELAY_MS = 750;
const PUBLIC_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function safeHttpUrl(value) {
  if (typeof value !== 'string' || !value) {
    return '';
  }

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function safeImageUrl(value) {
  if (typeof value !== 'string' || !value) {
    return '';
  }

  if (value.startsWith('/') && !value.startsWith('//')) {
    return value;
  }

  return safeHttpUrl(value);
}

function safeProjectFontSize(value) {
  const fontSize = Number(value);
  return Number.isFinite(fontSize) && fontSize >= 0.5 && fontSize <= 72 ? fontSize : 1.2;
}

function safeProjectColor(value) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : '#0f172a';
}

const projectFonts = new Set([
  'Arial',
  'Georgia',
  'Verdana',
  'Trebuchet MS',
  'Courier New',
  'Times New Roman',
  'Garamond',
  'Tahoma',
  'Impact',
  'Lucida Console',
  'Palatino Linotype',
  'Brush Script MT',
]);

const publicDataSanitizers = {
  '/api/public/projects': (items) => items
    .filter((item) => item && typeof item === 'object' && typeof item._id === 'string')
    .map((item) => ({
      _id: item._id,
      projectname: typeof item.projectname === 'string' ? item.projectname : '',
      projectimage: safeImageUrl(item.projectimage),
      projectlink: safeHttpUrl(item.projectlink),
      projectnameColor: safeProjectColor(item.projectnameColor),
      projectnameFontFamily: projectFonts.has(item.projectnameFontFamily) ? item.projectnameFontFamily : 'Arial',
      projectnameFontSize: safeProjectFontSize(item.projectnameFontSize),
      projectnameBold: item.projectnameBold === true,
      projectnameItalic: item.projectnameItalic === true,
      projectnameUnderline: item.projectnameUnderline === true,
    })),
  '/api/public/internships': (items) => items
    .filter((item) => item && typeof item === 'object' && typeof item._id === 'string')
    .map((item) => ({
      _id: item._id,
      internshiptitle: typeof item.internshiptitle === 'string' ? item.internshiptitle : '',
      internshipdescription: typeof item.internshipdescription === 'string' ? item.internshipdescription : '',
      internshipduration: typeof item.internshipduration === 'string' ? item.internshipduration : '',
      internshipfees: Number.isFinite(Number(item.internshipfees)) ? Number(item.internshipfees) : 0,
      internshipimage: safeImageUrl(item.internshipimage),
      interstartdate: typeof item.interstartdate === 'string' ? item.interstartdate : '',
      status: ['upcoming', 'ongoing', 'completed'].includes(item.status) ? item.status : 'upcoming',
    })),
};

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30_000,
  withCredentials: true,
});

api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const method = config?.method?.toLowerCase();
  const status = error.response?.status;
  const retryable = !error.response || status === 408 || status === 429 || status >= 500;

  if (
    method !== 'get' ||
    !retryable ||
    axios.isCancel(error) ||
    (config.__getRetryCount || 0) >= GET_RETRY_LIMIT
  ) {
    return Promise.reject(error);
  }

  config.__getRetryCount = (config.__getRetryCount || 0) + 1;
  await new Promise((resolve) => setTimeout(resolve, GET_RETRY_DELAY_MS));
  return api.request(config);
});

function getPublicCacheKey(path, params) {
  const query = new URLSearchParams();
  Object.entries(params || {})
    .sort(([first], [second]) => first.localeCompare(second))
    .forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query.set(key, String(value));
      }
    });

  return `arohan:public-data:v1:${path}:${query.toString()}`;
}

function readPublicCache(key, sanitize) {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      return null;
    }

    const entry = JSON.parse(stored);
    if (
      !entry ||
      !Number.isFinite(entry.cachedAt) ||
      Date.now() - entry.cachedAt > PUBLIC_CACHE_MAX_AGE_MS ||
      !Array.isArray(entry.data)
    ) {
      window.localStorage.removeItem(key);
      return null;
    }

    return sanitize(entry.data);
  } catch (error) {
    console.warn('Unable to read cached public content:', error);
    return null;
  }
}

function writePublicCache(key, data) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify({ cachedAt: Date.now(), data }));
  } catch (error) {
    console.warn('Unable to save cached public content:', error);
  }
}

export async function getPublicData(path, { params } = {}) {
  const sanitize = publicDataSanitizers[path];
  if (!sanitize) {
    throw new TypeError('Caching is only available for approved public content endpoints.');
  }

  const cacheKey = getPublicCacheKey(path, params);
  const cachedData = readPublicCache(cacheKey, sanitize);

  try {
    const response = await api.get(path, { params });
    if (!response.data?.success || !Array.isArray(response.data.data)) {
      const error = new Error('The server returned an unexpected response.');
      error.isApiResponseError = true;
      throw error;
    }

    const data = sanitize(response.data.data);
    writePublicCache(cacheKey, data);
    return { data, stale: false };
  } catch (error) {
    const backendUnavailable = !error.isApiResponseError && (!error.response || error.response.status >= 500);
    if (backendUnavailable && cachedData) {
      return { data: cachedData, stale: true };
    }
    throw error;
  }
}
