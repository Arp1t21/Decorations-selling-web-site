import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { uploadAvatar, updateUserProfile } from '../../services/api';
import { 
  User, 
  LogOut, 
  Heart, 
  ShoppingBag, 
  ShieldCheck, 
  ArrowRight, 
  Camera, 
  Save, 
  KeyRound, 
  UserCheck, 
  Settings, 
  Sparkles,
  Check,
  AlertCircle
} from 'lucide-react';
import styles from './AuthPage.module.css';

export default function AuthPage() {
  const { user, isAuthenticated, isAdmin, login, register, logout, updateUser } = useAuth();
  const { getCartCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const navigate = useNavigate();

  // Состояния для форм входа / регистрации
  const [isRegisterTab, setIsRegisterTab] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Состояния для редактирования профиля
  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'security'
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAddress, setEditAddress] = useState('');

  // Состояния для смены пароля
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Сообщения профиля
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const fileInputRef = useRef(null);

  // Инициализация полей профиля данными пользователя
  useEffect(() => {
    if (user) {
      setEditUsername(user.username || '');
      setEditEmail(user.email || '');
      setEditPhone(user.phone || '');
      setEditCity(user.city || '');
      setEditAddress(user.address || '');
    }
  }, [user]);

  // Обработка авторизации и регистрации
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (isRegisterTab) {
      if (password !== confirmPassword) {
        setAuthError('Пароли не совпадают');
        return;
      }
      if (password.length < 6) {
        setAuthError('Пароль должен содержать не менее 6 символов');
        return;
      }

      setAuthLoading(true);
      try {
        await register(username, email || undefined, password);
        // Требование 1: перекидывает на главную страницу и сверху выпадает зеленое окно
        navigate('/', {
          state: {
            showSuccessBanner: true,
            bannerMessage: 'Вы успешно зарегистрировались!',
          },
        });
      } catch (err) {
        setAuthError(err.message || 'Ошибка при регистрации');
      } finally {
        setAuthLoading(false);
      }
    } else {
      setAuthLoading(true);
      try {
        const res = await login(username, password);
        // Требование 3: при входе в админ аккаунт, не показывать профиль, а перекидывать на главную страницу
        if (res?.user?.is_admin) {
          navigate('/', {
            state: {
              showSuccessBanner: true,
              bannerMessage: 'Вы вошли как администратор. Теперь вы можете редактировать товары прямо на сайте!',
            },
          });
        } else {
          navigate('/', {
            state: {
              showSuccessBanner: true,
              bannerMessage: `Добро пожаловать, ${res?.user?.username || 'покупатель'}!`,
            },
          });
        }
      } catch (err) {
        setAuthError(err.message || 'Неверный логин или пароль');
      } finally {
        setAuthLoading(false);
      }
    }
  };

  // Загрузка аватарки
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setProfileError('');
    setProfileSuccess('');

    try {
      const avatarUrl = await uploadAvatar(file);
      const res = await updateUserProfile({ avatar_url: avatarUrl });
      updateUser({ avatar_url: avatarUrl }, res.access_token);
      setProfileSuccess('Фотография профиля успешно обновлена!');
    } catch (err) {
      setProfileError(err.message || 'Не удалось загрузить фото');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Сохранение личных данных (юзернейм, email, телефон, адрес)
  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);

    try {
      const res = await updateUserProfile({
        username: editUsername,
        email: editEmail || undefined,
        phone: editPhone || undefined,
        city: editCity || undefined,
        address: editAddress || undefined,
      });

      updateUser(res.user, res.access_token);
      setProfileSuccess('Личные данные успешно сохранены!');
    } catch (err) {
      setProfileError(err.message || 'Ошибка при сохранении данных');
    } finally {
      setSavingProfile(false);
    }
  };

  // Смена пароля
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (newPassword.length < 4) {
      setProfileError('Новый пароль должен содержать от 4 символов');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setProfileError('Новые пароли не совпадают');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateUserProfile({
        current_password: currentPassword || undefined,
        new_password: newPassword,
      });

      updateUser(res.user, res.access_token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setProfileSuccess('Пароль успешно изменён!');
    } catch (err) {
      setProfileError(err.message || 'Не удалось обновить пароль');
    } finally {
      setSavingProfile(false);
    }
  };

  // ==========================================
  // ВИД ПРОФИЛЯ (ЕСЛИ ПОЛЬЗОВАТЕЛЬ АВТОРИЗОВАН)
  // ==========================================
  if (isAuthenticated && user) {
    const cartCount = getCartCount();
    const favCount = getFavoritesCount();

    return (
      <div className={styles.profileContainer}>
        {/* Карточка заголовка с аватаром */}
        <div className={styles.profileHeaderCard}>
          <div className={styles.avatarSection}>
            <div className={styles.avatarCircleWrapper}>
              {user.avatar_url ? (
                <img src={user.avatar_url} alt={user.username} className={styles.avatarImg} />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  <User size={44} />
                </div>
              )}

              {/* Кнопка смены фотографии */}
              <button
                type="button"
                className={styles.uploadAvatarBtn}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Загрузить новое фото"
                aria-label="Загрузить фото"
              >
                <Camera size={16} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept="image/*"
                onChange={handleAvatarUpload}
              />
            </div>

            <div className={styles.userMainInfo}>
              <div className={styles.userNameRow}>
                <h1 className={styles.profileUsername}>{user.username}</h1>
                <span className={isAdmin ? styles.adminBadge : styles.userBadge}>
                  {isAdmin ? 'Администратор' : 'Покупатель'}
                </span>
              </div>
              <p className={styles.profileEmail}>{user.email || 'Email не указан'}</p>
              {uploadingAvatar && (
                <span className={styles.uploadingNote}>Загрузка фотографии...</span>
              )}
            </div>
          </div>

          {/* Быстрая статистика */}
          <div className={styles.statsRow}>
            <Link to="/favorites" className={styles.statBox}>
              <Heart size={20} className={styles.statIcon} />
              <div className={styles.statVal}>{favCount}</div>
              <div className={styles.statLabel}>Избранное</div>
            </Link>
            <Link to="/cart" className={styles.statBox}>
              <ShoppingBag size={20} className={styles.statIcon} />
              <div className={styles.statVal}>{cartCount}</div>
              <div className={styles.statLabel}>Корзина</div>
            </Link>
          </div>
        </div>

        {/* Уведомления об успехе или ошибке */}
        {profileSuccess && (
          <div className={styles.alertSuccess}>
            <Check size={18} />
            <span>{profileSuccess}</span>
          </div>
        )}
        {profileError && (
          <div className={styles.alertError}>
            <AlertCircle size={18} />
            <span>{profileError}</span>
          </div>
        )}

        {/* Кнопка для администратора: переход в старую страницу управления (Требование 6) */}
        {isAdmin && (
          <div className={styles.adminSpecialCard}>
            <div className={styles.adminCardInfo}>
              <div className={styles.adminCardHeader}>
                <ShieldCheck size={22} className={styles.adminShieldIcon} />
                <h3>Панель управления товарами</h3>
              </div>
              <p>
                Классическая таблица для создания новых украшений, загрузки фото, редактирования категорий и управления складом.
              </p>
            </div>
            <Link to="/admin" className={styles.adminToOldPageBtn}>
              Открыть панель администратора <ArrowRight size={16} />
            </Link>
          </div>
        )}

        {/* Основной блок настроек профиля */}
        <div className={styles.settingsCard}>
          <div className={styles.settingsTabs}>
            <button
              type="button"
              className={`${styles.settingsTabBtn} ${activeTab === 'info' ? styles.settingsTabActive : ''}`}
              onClick={() => setActiveTab('info')}
            >
              <UserCheck size={17} />
              <span>Личные данные</span>
            </button>
            <button
              type="button"
              className={`${styles.settingsTabBtn} ${activeTab === 'security' ? styles.settingsTabActive : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <KeyRound size={17} />
              <span>Безопасность</span>
            </button>
          </div>

          {/* Вкладка 1: Личные данные (Имя, Email, Телефон, Адрес) */}
          {activeTab === 'info' && (
            <form onSubmit={handleSaveInfo} className={styles.formSection}>
              <div className={styles.formGrid}>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Имя пользователя (Юзернейм) *</label>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className={styles.textInput}
                    placeholder="Ваш юзернейм"
                  />
                  <span className={styles.inputHint}>Отображается в шапке и в ваших отзывах</span>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Электронная почта (e-mail)</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={styles.textInput}
                    placeholder="example@mail.kz"
                  />
                  <span className={styles.inputHint}>Для чеков и уведомлений о статусе заказа</span>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Номер телефона</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className={styles.textInput}
                    placeholder="+7 (700) 123-45-67"
                  />
                  <span className={styles.inputHint}>Для связи курьера при доставке</span>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Город доставки</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className={styles.textInput}
                    placeholder="Например: Алматы"
                  />
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label className={styles.inputLabel}>Адрес доставки (улица, дом, квартира)</label>
                  <textarea
                    rows={2}
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className={styles.textArea}
                    placeholder="Например: пр. Абая 52, кв. 14, подъезд 2"
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.saveBtn} disabled={savingProfile}>
                  <Save size={16} />
                  <span>{savingProfile ? 'Сохранение...' : 'Сохранить изменения'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Вкладка 2: Безопасность (Пароль) */}
          {activeTab === 'security' && (
            <form onSubmit={handleChangePassword} className={styles.formSection}>
              <div className={styles.formGrid}>
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label className={styles.inputLabel}>Текущий пароль</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={styles.textInput}
                    placeholder="Введите текущий пароль для подтверждения"
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Новый пароль *</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={styles.textInput}
                    placeholder="Минимум 4 символа"
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Подтверждение нового пароля *</label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className={styles.textInput}
                    placeholder="Повторите новый пароль"
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.saveBtn} disabled={savingProfile}>
                  <KeyRound size={16} />
                  <span>{savingProfile ? 'Обновление...' : 'Обновить пароль'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Нижняя панель действий */}
        <div className={styles.bottomBarActions}>
          <Link to="/catalog" className={styles.returnCatalogBtn}>
            <Sparkles size={16} />
            <span>Перейти к покупкам в каталог</span>
          </Link>

          <button onClick={logout} className={styles.logoutBtn}>
            <LogOut size={16} />
            <span>Выйти из аккаунта</span>
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // ВИД ФОРМЫ (ВХОД / РЕГИСТРАЦИЯ)
  // ==========================================
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.brandTitle}>ARU STONE</h1>

        {/* Переключатель табов: Вход / Регистрация */}
        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tabBtn} ${!isRegisterTab ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setIsRegisterTab(false);
              setAuthError('');
            }}
          >
            Вход
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${isRegisterTab ? styles.tabBtnActive : ''}`}
            onClick={() => {
              setIsRegisterTab(true);
              setAuthError('');
            }}
          >
            Регистрация
          </button>
        </div>

        {authError && <div className={styles.errorAlert}>{authError}</div>}

        <form onSubmit={handleAuthSubmit} className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>Логин (Имя пользователя) *</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Например: aizhan"
              className={styles.input}
              autoComplete="username"
            />
          </div>

          {isRegisterTab && (
            <div className={styles.field}>
              <label className={styles.label}>Электронная почта (e-mail)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aizhan@mail.kz"
                className={styles.input}
                autoComplete="email"
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label}>Пароль *</label>
            <input
              type="password"
              required
              minLength={isRegisterTab ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegisterTab ? "Придумайте надежный пароль (от 6 символов)" : "Введите пароль"}
              className={styles.input}
              autoComplete={isRegisterTab ? 'new-password' : 'current-password'}
            />
            {isRegisterTab && (
              <span className={styles.inputHint}>
                Используйте уникальный пароль, чтобы браузер не выдавал предупреждений об общеизвестных утечках.
              </span>
            )}
          </div>

          {isRegisterTab && (
            <div className={styles.field}>
              <label className={styles.label}>Подтвердите пароль *</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Повторите пароль"
                className={styles.input}
                autoComplete="new-password"
              />
            </div>
          )}

          <button type="submit" className={styles.submitBtn} disabled={authLoading}>
            {authLoading ? 'Обработка...' : isRegisterTab ? 'Создать аккаунт' : 'Войти в магазин'}
          </button>
        </form>
      </div>
    </div>
  );
}
