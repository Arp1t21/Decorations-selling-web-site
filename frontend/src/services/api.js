import { products as initialProducts, categories as defaultCategories, collections as defaultCollections } from '../data/products';

const API_BASE = '/api';

export const getAuthHeaders = () => {
  const token = localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Check if backend API is accessible
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

// Fetch all products (API with fallback to localStorage / static data)
export async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch {
    // API unavailable, fall back
  }

  // Fallback to localStorage or mock products
  try {
    const local = localStorage.getItem('aru_products_custom');
    if (local) {
      return JSON.parse(local);
    }
  } catch {
    // ignore
  }

  return initialProducts;
}

// Create new product
export async function createProduct(productData) {
  try {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(productData),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }

  // Local fallback: update localStorage
  const current = await fetchProducts();
  const newProduct = {
    ...productData,
    id: Date.now(),
    price: Number(productData.price),
  };
  const updated = [newProduct, ...current];
  localStorage.setItem('aru_products_custom', JSON.stringify(updated));
  return newProduct;
}

// Update existing product
export async function updateProduct(id, productData) {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(productData),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }

  // Local fallback
  const current = await fetchProducts();
  const updated = current.map((p) => (p.id === Number(id) ? { ...p, ...productData, price: Number(productData.price) } : p));
  localStorage.setItem('aru_products_custom', JSON.stringify(updated));
  return updated.find((p) => p.id === Number(id));
}

// Delete product
export async function deleteProduct(id) {
  try {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders(),
      },
    });
    if (res.ok) {
      return true;
    }
  } catch {
    // fallback
  }

  // Local fallback
  const current = await fetchProducts();
  const updated = current.filter((p) => p.id !== Number(id));
  localStorage.setItem('aru_products_custom', JSON.stringify(updated));
  return true;
}

// Upload image file
export async function uploadImage(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    });
    if (res.ok) {
      const data = await res.json();
      return data.url;
    }
  } catch {
    // fallback
  }

  // Fallback: convert to base64 Data URL for local preview/storage
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Upload user avatar
export async function uploadAvatar(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/upload/avatar`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    });
    if (res.ok) {
      const data = await res.json();
      return data.url;
    }
  } catch {
    // fallback
  }

  // Fallback to base64
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Update user profile
export async function updateUserProfile(profileData) {
  try {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(profileData),
    });
    if (res.ok) {
      return await res.json();
    }
    const err = await res.json().catch(() => ({ detail: 'Ошибка при сохранении' }));
    throw new Error(err.detail || 'Ошибка сохранения профиля');
  } catch (err) {
    // Offline / demo fallback
    const savedUser = JSON.parse(localStorage.getItem('aru_demo_user') || '{}');
    const updatedUser = { ...savedUser, ...profileData };
    delete updatedUser.new_password;
    delete updatedUser.current_password;
    localStorage.setItem('aru_demo_user', JSON.stringify(updatedUser));
    return { access_token: localStorage.getItem('aru_auth_token') || 'demo-token', user: updatedUser };
  }
}

// Create order
export async function createOrder(orderData) {
  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(orderData),
    });
    if (res.ok) {
      return await res.json();
    }
    const err = await res.json().catch(() => ({ detail: 'Ошибка создания заказа' }));
    throw new Error(err.detail || 'Не удалось создать заказ');
  } catch (err) {
    // Fallback: generate local order if API is temporarily unavailable
    const orderNumber = 'ARU-' + Date.now().toString().slice(-6);
    return {
      order_number: orderNumber,
      total_amount: orderData.items.reduce((acc, i) => acc + (i.price * i.quantity), 0),
      payment_url: `/payment/checkout/${orderNumber}`,
      status: 'pending'
    };
  }
}

// Fetch all orders for admin
export async function fetchOrders(statusFilter = null) {
  try {
    const url = statusFilter ? `${API_BASE}/orders?status_filter=${statusFilter}` : `${API_BASE}/orders`;
    const res = await fetch(url, {
      headers: {
        ...getAuthHeaders(),
      },
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // ignore
  }
  return [];
}

// Update order status
export async function updateOrderStatus(orderNumber, status) {
  try {
    const res = await fetch(`${API_BASE}/orders/${orderNumber}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // ignore
  }
  return null;
}

export { defaultCategories as categories, defaultCollections as collections };
