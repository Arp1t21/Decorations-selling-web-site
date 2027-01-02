import {
  hiddenCategories,
  products as initialProducts,
  categories as defaultCategories,
  collections as defaultCollections,
} from '../data/products';

const API_BASE = '/api';

export const getAuthHeaders = () => {
  const token =
    localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function extractErrorMessage(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload.detail === 'string') return payload.detail;
  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => item?.msg || item?.message || '')
      .filter(Boolean)
      .join('. ') || fallback;
  }
  return payload.message || fallback;
}

async function apiRequest(path, options = {}, fallbackError = 'Ошибка запроса к серверу') {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (res.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (res.status === 401 && path !== '/auth/login') {
    try {
      localStorage.removeItem('aru_auth_token');
      localStorage.removeItem('aru_admin_token');
      window.dispatchEvent(new CustomEvent('aru-auth-expired'));
    } catch {
      // ignore storage errors
    }
  }

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, fallbackError));
  }
  return data;
}

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2500) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchProducts(params = {}, options = {}) {
  const { storefront = false } = options;
  const list = await fetchProductsRaw(params, options);
  if (!storefront || !Array.isArray(list)) return list;
  return list.filter((p) => !hiddenCategories.includes(p.category));
}

async function fetchProductsRaw(params = {}, options = {}) {
  const { fallbackOnError = false } = options;
  const searchParams = new URLSearchParams();
  if (params.category && params.category !== 'Все') {
    searchParams.set('category', params.category);
  }
  if (params.collection) searchParams.set('collection', params.collection);
  if (params.search) searchParams.set('search', params.search);
  if (typeof params.in_stock === 'boolean') {
    searchParams.set('in_stock', String(params.in_stock));
  }
  if (params.sort) searchParams.set('sort', params.sort);
  searchParams.set('limit', String(params.limit ?? 500));
  if (params.offset) searchParams.set('offset', String(params.offset));

  const query = searchParams.toString();
  const url = `${API_BASE}/products${query ? `?${query}` : ''}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        return data;
      }
    }
    if (!fallbackOnError) {
      const errData = await res.json().catch(() => null);
      throw new Error(extractErrorMessage(errData, 'Не удалось загрузить каталог товаров'));
    }
  } catch (err) {
    if (!fallbackOnError) {
      throw err;
    }
  }

  return initialProducts;
}

// Изделие по адресу на сайте (/jewelry/<название>) или по старому номеру
export async function fetchProductByKey(key) {
  const res = await fetch(`${API_BASE}/products/resolve/${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(5000) });
  if (res.ok) return res.json();
  if (res.status === 404) return null;
  throw new Error('Не удалось загрузить изделие');
}

export async function fetchProductById(id) {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      return await res.json();
    }
    if (res.status === 404) {
      return null;
    }
    const err = await res.json().catch(() => null);
    throw new Error(extractErrorMessage(err, 'Не удалось загрузить изделие'));
  } catch (err) {
    if (err?.name === 'AbortError' || err?.name === 'TypeError') {
      return initialProducts.find((p) => p.id === Number(id)) || null;
    }
    throw err;
  }
}

// Товар изменили в админке — меню и разделы витрины перечитывают список сразу, без ожидания
const productsChanged = (result) => {
  window.dispatchEvent(new Event('aru-products-changed'));
  return result;
};

export async function createProduct(productData) {
  return apiRequest(
    '/products',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(productData),
    },
    'Не удалось создать товар'
  ).then(productsChanged);
}

export async function updateProduct(id, productData) {
  return apiRequest(
    `/products/${id}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(productData),
    },
    'Не удалось обновить товар'
  ).then(productsChanged);
}

export async function deleteProduct(id) {
  await apiRequest(
    `/products/${id}`,
    {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    },
    'Не удалось удалить товар'
  );
  return productsChanged(true);
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  const data = await apiRequest(
    '/upload',
    {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    },
    'Не удалось загрузить изображение'
  );
  return data.url;
}

export async function uploadAvatar(file) {
  const formData = new FormData();
  formData.append('file', file);
  const data = await apiRequest(
    '/upload/avatar',
    {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    },
    'Не удалось загрузить аватар'
  );
  return data.url;
}

export async function updateUserProfile(profileData) {
  return apiRequest(
    '/auth/profile',
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(profileData),
    },
    'Не удалось обновить профиль'
  );
}

export async function createOrder(orderData) {
  return apiRequest(
    '/orders',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(orderData),
    },
    'Не удалось оформить заказ'
  );
}

// ── Оплата ──────────────────────────────────────────
export async function getPaymentConfig() {
  return apiRequest('/payments/config', {}, 'Не удалось получить способы оплаты');
}

export async function initCardPayment(orderNumber) {
  return apiRequest(
    '/payments/epay/init',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_number: orderNumber }),
    },
    'Не удалось открыть оплату картой'
  );
}

export async function getPaymentStatus(orderNumber) {
  return apiRequest(`/payments/status/${encodeURIComponent(orderNumber)}`, {}, 'Не удалось проверить оплату');
}

export async function fetchMyOrders() {
  return apiRequest(
    '/orders/my',
    {
      headers: {
        ...getAuthHeaders(),
      },
    },
    'Не удалось загрузить историю заказов'
  );
}

export async function fetchOrders(statusFilter = null, search = '', limit = 500) {
  const params = new URLSearchParams();
  if (statusFilter) params.set('status_filter', statusFilter);
  if (search && search.trim()) params.set('search', search.trim());
  if (limit) params.set('limit', String(limit));
  const query = params.toString();

  return apiRequest(
    `/orders${query ? `?${query}` : ''}`,
    {
      headers: {
        ...getAuthHeaders(),
      },
    },
    'Не удалось загрузить список заказов'
  );
}

export async function updateOrderStatus(orderNumber, status) {
  return apiRequest(
    `/orders/${orderNumber}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status }),
    },
    'Не удалось изменить статус заказа'
  );
}

export { defaultCategories as categories, defaultCollections as collections, hiddenCategories };

// ── Админка: уведомления о заказах ──────────────────
const adminJson = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
  body: body ? JSON.stringify(body) : undefined,
});

export async function getNotificationSettings() {
  return apiRequest('/admin/notifications', { headers: getAuthHeaders() }, 'Не удалось загрузить настройки');
}

export async function connectTelegram(body) {
  return apiRequest('/admin/notifications/telegram', adminJson('POST', body), 'Не удалось подключить Telegram');
}

export async function saveEmailSettings(body) {
  return apiRequest('/admin/notifications/email', adminJson('POST', body), 'Не удалось сохранить почту');
}

export async function sendTestNotification() {
  return apiRequest('/admin/notifications/test', adminJson('POST'), 'Не удалось отправить проверку');
}
