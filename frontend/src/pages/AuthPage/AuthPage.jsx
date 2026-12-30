import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut, Upload, Check, AlertCircle, ArrowRight, Package, Lock } from 'lucide-react';
import { ShieldCheck, Heart, User as UserIcon } from '../../components/Icons/Icons';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { uploadAvatar, updateUserProfile, fetchMyOrders } from '../../services/api';
import { formatPrice, formatDateTime, formatDateShort, getOrderStatusLabel } from '../../utils/format';
import styles from './AuthPage.module.css';

function parseOrderItems(itemsJson) {
  if (!itemsJson) return [];
  try {
    const parsed = JSON.parse(itemsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AuthPage() {
  const { user, isAuthenticated, isAdmin, loading, login, register, logout, updateUser } = useAuth();
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const navigate = useNavigate();

  // Auth form state
  const [authMode, setAuthMode] = useState('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Cabinet navigation & feedback
  const [activeTab, setActiveTab] = useState('profile');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Profile form state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  // Security / password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Orders history state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    document.title = isAuthenticated
      ? `Личный кабинет — ${user?.username || 'Aru Stone'}`
      : 'Вход и регистрация — Aru Stone';
    return () => {
      document.title = 'Украшения ручной работы в Астане — Aru Stone';
    };
  }, [isAuthenticated, user?.username]);

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setCity(user.city || '');
      setAddress(user.address || '');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      return;
    }
    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    fetchMyOrders()
      .then((list) => {
        if (active) setOrders(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (active) setOrdersError(err.message || 'Не удалось загрузить историю заказов');
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const showStatus = (type, text) => {
    setStatusMessage({ type, text });
    if (type === 'success') {
      setTimeout(() => {
        setStatusMessage((prev) => (prev.text === text ? { type: '', text: '' } : prev));
      }, 4500);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    const cleanUser = authUsername.trim();
    if (cleanUser.length < 3) {
      setAuthError('Логин должен содержать не менее 3 символов');
      return;
    }
    if (authMode === 'register' && authPassword.length < 6) {
      setAuthError('Пароль должен содержать не менее 6 символов');
      return;
    }
    if (!authPassword) {
      setAuthError('Введите пароль');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        await login(cleanUser, authPassword);
      } else {
        await register(cleanUser, authEmail.trim(), authPassword);
      }
      setAuthPassword('');
      navigate('/profile', { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Ошибка авторизации');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setStatusMessage({ type: '', text: '' });
    try {
      const uploadedUrl = await uploadAvatar(file);
      const res = await updateUserProfile({ avatar_url: uploadedUrl });
      setAvatarUrl(uploadedUrl);
      updateUser(res.user, res.access_token);
      showStatus('success', 'Фотография профиля обновлена');
    } catch (err) {
      showStatus('error', err.message || 'Не удалось загрузить фотографию');
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      showStatus('error', 'Имя пользователя должно содержать минимум 3 символа');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        username: cleanUsername,
        email: email.trim() || null,
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        avatar_url: avatarUrl || null,
      };
      const res = await updateUserProfile(payload);
      updateUser(res.user, res.access_token);
      showStatus('success', 'Личные данные сохранены');
    } catch (err) {
      showStatus('error', err.message || 'Не удалось сохранить изменения');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (!currentPassword) {
      showStatus('error', 'Укажите текущий пароль');
      return;
    }
    if (newPassword.length < 6) {
      showStatus('error', 'Новый пароль должен содержать минимум 6 символов');
      return;
    }
    if (newPassword !== confirmPassword) {
      showStatus('error', 'Новый пароль и подтверждение не совпадают');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updateUserProfile({
        current_password: currentPassword,
        new_password: newPassword,
      });
      updateUser(res.user, res.access_token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showStatus('success', 'Пароль обновлён. Ранее выданные сессии завершены.');
    } catch (err) {
      showStatus('error', err.message || 'Не удалось обновить пароль');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) {
    return <div className={styles.loadingState}>Загрузка кабинета...</div>;
  }

  if (!isAuthenticated) {
    return (
      <section className={styles.authPage}>
        <div className={styles.authSpread}>
          <aside className={styles.authEditorialPane}>
            <span className={`${styles.eyebrow} ${styles.eyebrowBrand}`}>Aru Stone Atelier</span>
            <h1 className={styles.editorialHeading}>
              Украшения из природных камней с личной историей
            </h1>
            <p className={styles.editorialCopy}>
              Авторизация в личном кабинете позволяет отслеживать статус ваших заказов,
              хранить адрес доставки для быстрого оформления и сохранять подборки изделий.
            </p>
            <dl className={styles.atelierFacts}>
              <div className={styles.atelierFactRow}>
                <dt>История покупок</dt>
                <dd>Все оформленные заказы и их актуальные статусы в одном разделе</dd>
              </div>
              <div className={styles.atelierFactRow}>
                <dt>Быстрый заказ</dt>
                <dd>Сохранённые телефон и адрес подставляются автоматически при оплате</dd>
              </div>
              <div className={styles.atelierFactRow}>
                <dt>Ручная работа</dt>
                <dd>Каждое украшение собирается и проверяется вручную мастерами ателье</dd>
              </div>
            </dl>
          </aside>

          <div className={styles.authFormPane}>
            <div className={styles.authTabRow} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                className={`${styles.authTab} ${authMode === 'login' ? styles.authTabActive : ''}`}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
              >
                Вход
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                className={`${styles.authTab} ${authMode === 'register' ? styles.authTabActive : ''}`}
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
              >
                Регистрация
              </button>
            </div>

            <h2 className={styles.formHeading}>
              {authMode === 'login' ? 'Добро пожаловать' : 'Создание профиля'}
            </h2>
            <p className={styles.formSubheading}>
              {authMode === 'login'
                ? 'Введите логин и пароль вашего аккаунта'
                : 'Заполните данные для доступа к личному кабинету'}
            </p>

            {authError && (
              <div className={styles.feedbackError} role="alert">
                <AlertCircle size={16} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="auth-username">
                  Логин *
                </label>
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  className={styles.input}
                  placeholder="Например: aigerim"
                  required
                />
              </div>

              {authMode === 'register' && (
                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="auth-email">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={styles.input}
                    placeholder="name@example.com"
                  />
                </div>
              )}

              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="auth-password">
                  Пароль *
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="auth-password"
                    type={showAuthPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className={styles.input}
                    placeholder={authMode === 'register' ? 'Минимум 6 символов' : 'Введите пароль'}
                    required
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowAuthPassword((prev) => !prev)}
                    aria-label={showAuthPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  >
                    {showAuthPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {authMode === 'register' && (
                  <span className={styles.fieldHint}>Минимум 6 символов</span>
                )}
              </div>

              <button type="submit" className={styles.primaryBtn} disabled={authLoading}>
                {authLoading
                  ? 'Подождите...'
                  : authMode === 'login'
                    ? 'Войти в кабинет'
                    : 'Создать аккаунт'}
              </button>
            </form>

            <div className={styles.authFooterNote}>
              <span>Продолжая, вы даёте согласие на сбор и обработку персональных данных согласно</span>{' '}
              <Link to="/privacy">политике конфиденциальности</Link>.
            </div>
          </div>
        </div>
      </section>
    );
  }

  const userInitial = (user?.username || 'A').slice(0, 1).toUpperCase();
  const favCount = getFavoritesCount();
  const cartCount = getCartCount();

  return (
    <section className={styles.cabinetPage}>
      <div className={styles.cabinetContainer}>
        <header className={styles.cabinetHeader}>
          <div>
            <span className={styles.eyebrow}>ЛИЧНЫЙ КАБИНЕТ</span>
            <h1 className={styles.cabinetTitle}>Здравствуйте, {user?.username}</h1>
            <p className={styles.cabinetMeta}>
              {user?.created_at ? `В клубе Aru Stone с ${formatDateShort(user.created_at)}` : 'Профиль покупателя'}
              {isAdmin ? ' · Администратор' : ''}
            </p>
          </div>
          <div className={styles.headerActions}>
            {isAdmin && (
              <Link to="/admin" className={styles.studioOutlineLink}>
                <ShieldCheck size={15} />
                <span>Студия управления</span>
              </Link>
            )}
            <button type="button" onClick={handleLogout} className={styles.logoutOutlineBtn}>
              <LogOut size={15} />
              <span>Выйти</span>
            </button>
          </div>
        </header>

        <div className={styles.cabinetGrid}>
          <aside className={styles.sidebar}>
            <div className={styles.identityBlock}>
              <div className={styles.avatarFrame}>
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.username}
                    className={styles.avatarImg}
                    onError={() => setAvatarUrl('')}
                  />
                ) : (
                  <span className={styles.avatarMonogram}>{userInitial}</span>
                )}
              </div>
              <div className={styles.identityInfo}>
                <div className={styles.identityName}>{user?.username}</div>
                <div className={styles.identityContact}>{user?.email || 'E-mail не указан'}</div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className={styles.hiddenFileInput}
                />
                <button
                  type="button"
                  className={styles.uploadAvatarTextBtn}
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                >
                  <Upload size={13} />
                  <span>{uploadingAvatar ? 'Загрузка...' : 'Обновить фото'}</span>
                </button>
              </div>
            </div>

            <nav className={styles.sideNav} aria-label="Разделы кабинета">
              <button
                type="button"
                className={`${styles.sideNavItem} ${activeTab === 'profile' ? styles.sideNavItemActive : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                <UserIcon size={16} />
                <span>Личные данные</span>
              </button>
              <button
                type="button"
                className={`${styles.sideNavItem} ${activeTab === 'orders' ? styles.sideNavItemActive : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <Package size={16} />
                <span>Мои заказы</span>
                <span className={styles.navCount}>{orders.length}</span>
              </button>
              <button
                type="button"
                className={`${styles.sideNavItem} ${activeTab === 'security' ? styles.sideNavItemActive : ''}`}
                onClick={() => setActiveTab('security')}
              >
                <Lock size={16} />
                <span>Безопасность</span>
              </button>
            </nav>

            <div className={styles.quickSummaryList}>
              <Link to="/favorites" className={styles.quickSummaryRow}>
                <span className={styles.quickSummaryLabel}>
                  <Heart size={14} /> Избранное
                </span>
                <span className={styles.quickSummaryVal}>{favCount}</span>
              </Link>
              <Link to="/cart" className={styles.quickSummaryRow}>
                <span>Корзина</span>
                <span className={styles.quickSummaryVal}>{cartCount}</span>
              </Link>
            </div>
          </aside>

          <div className={styles.workspace}>
            {statusMessage.text && (
              <div
                className={
                  statusMessage.type === 'error'
                    ? styles.feedbackError
                    : styles.feedbackSuccess
                }
                role="status"
              >
                {statusMessage.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {activeTab === 'profile' && (
              <section className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Личные данные и доставка</h2>
                  <p className={styles.sectionDesc}>
                    Контактные данные используются для связи и автоматически подставляются при оформлении заказа.
                  </p>
                </div>

                <form onSubmit={handleProfileSave} className={styles.form}>
                  <div className={styles.twoColFields}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label} htmlFor="prof-username">
                        Имя пользователя *
                      </label>
                      <input
                        id="prof-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={styles.input}
                        required
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.label} htmlFor="prof-email">
                        E-mail
                      </label>
                      <input
                        id="prof-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={styles.input}
                        placeholder="name@example.com"
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.label} htmlFor="prof-phone">
                        Телефон
                      </label>
                      <input
                        id="prof-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={styles.input}
                        placeholder="+7 (700) 000-00-00"
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label className={styles.label} htmlFor="prof-city">
                        Город
                      </label>
                      <input
                        id="prof-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className={styles.input}
                        placeholder="Астана"
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label} htmlFor="prof-address">
                      Адрес доставки
                    </label>
                    <textarea
                      id="prof-address"
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={styles.textarea}
                      placeholder="Улица, дом, квартира или ориентир для курьера"
                    />
                  </div>

                  <div className={styles.formActionsRow}>
                    <button type="submit" className={styles.primaryBtn} disabled={savingProfile}>
                      {savingProfile ? 'Сохранение...' : 'Сохранить изменения'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'orders' && (
              <section className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Мои заказы</h2>
                  <p className={styles.sectionDesc}>
                    История оформленных заказов, привязанных к вашему аккаунту.
                  </p>
                </div>

                {ordersLoading ? (
                  <div className={styles.mutedPlaceholder}>Загрузка истории заказов...</div>
                ) : ordersError ? (
                  <div className={styles.feedbackError}>
                    <AlertCircle size={16} />
                    <span>{ordersError}</span>
                  </div>
                ) : orders.length === 0 ? (
                  <div className={styles.emptyOrdersBox}>
                    <p className={styles.emptyOrdersTitle}>У вас пока нет оформленных заказов</p>
                    <p className={styles.emptyOrdersSub}>
                      Выберите украшения в каталоге — после оформления они появятся в этом разделе.
                    </p>
                    <Link to="/catalog" className={styles.inlineActionLink}>
                      <span>Перейти в каталог</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                ) : (
                  <div className={styles.ordersLedger}>
                    {orders.map((order) => {
                      const items = parseOrderItems(order.items_json);
                      return (
                        <article key={order.id} className={styles.orderEntry}>
                          <div className={styles.orderEntryTop}>
                            <div>
                              <div className={styles.orderNum}>{order.order_number}</div>
                              <div className={styles.orderDate}>{formatDateTime(order.created_at)}</div>
                            </div>
                            <div className={styles.orderRightMeta}>
                              <span className={styles.orderTotal}>
                                {formatPrice(order.total_amount)}
                              </span>
                              <span
                                className={`${styles.orderStatusTag} ${styles[`status_${order.status}`] || ''}`}
                              >
                                <span className={styles.statusDot} />
                                {getOrderStatusLabel(order.status)}
                              </span>
                            </div>
                          </div>

                          <ul className={styles.orderItemsList}>
                            {items.map((item, idx) => (
                              <li key={idx} className={styles.orderItemLine}>
                                <span>
                                  {item.name} × {item.quantity}
                                </span>
                                <span>{formatPrice((item.price || 0) * (item.quantity || 1))}</span>
                              </li>
                            ))}
                          </ul>

                          {order.delivery_address && (
                            <div className={styles.orderAddressLine}>
                              Доставка: {order.delivery_address}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'security' && (
              <section className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Смена пароля</h2>
                  <p className={styles.sectionDesc}>
                    После обновления пароля все прежние сеансы на других устройствах будут завершены.
                  </p>
                </div>

                <form onSubmit={handlePasswordSave} className={styles.securityForm}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.label} htmlFor="sec-current">
                      Текущий пароль *
                    </label>
                    <div className={styles.passwordWrap}>
                      <input
                        id="sec-current"
                        type={showCurrentPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={styles.input}
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                        aria-label="Показать или скрыть текущий пароль"
                      >
                        {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label} htmlFor="sec-new">
                      Новый пароль *
                    </label>
                    <div className={styles.passwordWrap}>
                      <input
                        id="sec-new"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={styles.input}
                        placeholder="Минимум 6 символов"
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label="Показать или скрыть новый пароль"
                      >
                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.label} htmlFor="sec-confirm">
                      Повторите новый пароль *
                    </label>
                    <input
                      id="sec-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={styles.input}
                      required
                    />
                  </div>

                  <div className={styles.formActionsRow}>
                    <button type="submit" className={styles.primaryBtn} disabled={savingPassword}>
                      {savingPassword ? 'Обновление...' : 'Обновить пароль'}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
