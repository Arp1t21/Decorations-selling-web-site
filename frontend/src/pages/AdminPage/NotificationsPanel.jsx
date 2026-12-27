import { useEffect, useState } from 'react';
import { Check, Mail, Send } from 'lucide-react';
import {
  connectTelegram,
  getNotificationSettings,
  saveEmailSettings,
  sendTestNotification,
} from '../../services/api';
import styles from './NotificationsPanel.module.css';

// Уведомления о новых заказах: Telegram-бот и письма на Gmail.
// Ключи и пароли уходят только на сервер сайта; обратно браузер их не получает.
export default function NotificationsPanel() {
  const [status, setStatus] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [token, setToken] = useState('');
  const [tgBusy, setTgBusy] = useState(false);
  const [tgMsg, setTgMsg] = useState(null);
  const [mail, setMail] = useState({ user: '', password: '', to: '' });
  const [mailBusy, setMailBusy] = useState(false);
  const [mailMsg, setMailMsg] = useState(null);
  const [testBusy, setTestBusy] = useState(false);
  const [testMsg, setTestMsg] = useState(null);

  useEffect(() => {
    getNotificationSettings()
      .then((s) => {
        setStatus(s);
        setMail((m) => ({ ...m, user: s.email.user || '', to: s.email.to || '' }));
      })
      .catch((e) => setLoadError(e.message));
  }, []);

  const onTelegram = async (e) => {
    e.preventDefault();
    setTgBusy(true);
    setTgMsg(null);
    try {
      const s = await connectTelegram({ token: token.trim() || undefined });
      setStatus(s);
      setToken('');
      setTgMsg(
        s.telegram.ready
          ? {
              ok: true,
              text: `Готово: заказы будут приходить ${s.telegram.chat && s.telegram.chat !== 'личный чат' ? `в группу «${s.telegram.chat}»` : 'в личный чат с ботом'}. Нажмите «Проверить».`,
            }
          : { ok: false, text: s.telegram.hint || 'Ключ сохранён. Нажмите Start у бота и снова «Подключить».' }
      );
    } catch (err) {
      setTgMsg({ ok: false, text: err.message });
    } finally {
      setTgBusy(false);
    }
  };

  const onTelegramOff = async () => {
    setTgBusy(true);
    try {
      setStatus(await connectTelegram({ disconnect: true }));
      setTgMsg({ ok: true, text: 'Telegram отключён' });
    } catch (err) {
      setTgMsg({ ok: false, text: err.message });
    } finally {
      setTgBusy(false);
    }
  };

  const onMail = async (e) => {
    e.preventDefault();
    setMailBusy(true);
    setMailMsg(null);
    try {
      const s = await saveEmailSettings({
        user: mail.user.trim(),
        password: mail.password.trim() || undefined,
        to: mail.to.trim(),
      });
      setStatus(s);
      setMail((m) => ({ ...m, password: '' }));
      setMailMsg(
        s.email.ready
          ? { ok: true, text: 'Сохранено. Нажмите «Проверить», чтобы получить тестовое письмо.' }
          : { ok: false, text: 'Укажите адрес Gmail и пароль приложения.' }
      );
    } catch (err) {
      setMailMsg({ ok: false, text: err.message });
    } finally {
      setMailBusy(false);
    }
  };

  const onTest = async () => {
    setTestBusy(true);
    setTestMsg(null);
    try {
      const r = await sendTestNotification();
      const parts = [];
      if (r.telegram) parts.push(r.telegram.ok ? 'Telegram: сообщение отправлено' : `Telegram: ${r.telegram.error}`);
      if (r.email) parts.push(r.email.ok ? 'Почта: письмо отправлено (если нет — проверьте «Спам»)' : `Почта: ${r.email.error}`);
      if (!parts.length) parts.push('Сначала подключите Telegram или почту');
      setTestMsg({ ok: (r.telegram?.ok ?? true) && (r.email?.ok ?? true) && parts.length > 0, lines: parts });
    } catch (err) {
      setTestMsg({ ok: false, lines: [err.message] });
    } finally {
      setTestBusy(false);
    }
  };

  if (loadError) return <p className={styles.error}>{loadError}</p>;
  if (!status) return <p className={styles.muted}>Загружаем настройки…</p>;

  const tg = status.telegram;
  const em = status.email;

  return (
    <section className={styles.wrap} aria-labelledby="notif-title">
      <header className={styles.head}>
        <h2 id="notif-title" className={styles.title}>
          Уведомления о заказах
        </h2>
        <p className={styles.lead}>
          Куда присылать новые заказы. Ключи и пароли хранятся только на сервере сайта и после сохранения здесь не
          показываются.
        </p>
      </header>

      <div className={styles.grid}>
        {/* ── Telegram ── */}
        <form className={styles.card} onSubmit={onTelegram}>
          <div className={styles.cardHead}>
            <Send size={18} strokeWidth={1.5} aria-hidden="true" />
            <h3 className={styles.cardTitle}>Telegram</h3>
            <span className={`${styles.badge} ${tg.ready ? styles.on : ''}`}>{tg.ready ? 'Подключён' : 'Не подключён'}</span>
          </div>

          {tg.from_server ? (
            <p className={styles.muted}>Бот задан в настройках сервера — менять здесь не нужно.</p>
          ) : (
            <>
              <ol className={styles.steps}>
                <li>
                  В Telegram откройте <b>@BotFather</b>, отправьте <code>/newbot</code>, придумайте название и имя бота
                  (оно должно заканчиваться на <code>bot</code>).
                </li>
                <li>Скопируйте ключ, который пришлёт BotFather, и вставьте ниже.</li>
                <li>
                  Чтобы заказы видели несколько человек: создайте группу в Telegram и добавьте туда
                  сотрудников и бота. Только для себя — откройте бота и нажмите <b>Start</b>.
                </li>
                <li>
                  Нажмите «Подключить». Если позже добавите бота в другую группу — нажмите «Подключить» ещё раз.
                </li>
              </ol>
              <label className={styles.label} htmlFor="tg-token">
                Ключ бота{tg.token_set && <span className={styles.muted}> — уже сохранён, можно оставить пустым</span>}
              </label>
              <input
                id="tg-token"
                className={styles.input}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="123456789:AA…"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <div className={styles.actions}>
                <button type="submit" className={styles.primary} disabled={tgBusy || (!token.trim() && !tg.token_set)}>
                  {tgBusy ? 'Подключаем…' : 'Подключить'}
                </button>
                {tg.token_set && (
                  <button type="button" className={styles.ghost} onClick={onTelegramOff} disabled={tgBusy}>
                    Отключить
                  </button>
                )}
              </div>
            </>
          )}
          {tgMsg && (
            <p className={tgMsg.ok ? styles.success : styles.error} role="status">
              {tgMsg.text}
            </p>
          )}
        </form>

        {/* ── Почта ── */}
        <form className={styles.card} onSubmit={onMail}>
          <div className={styles.cardHead}>
            <Mail size={18} strokeWidth={1.5} aria-hidden="true" />
            <h3 className={styles.cardTitle}>Почта</h3>
            <span className={`${styles.badge} ${em.ready ? styles.on : ''}`}>{em.ready ? 'Подключена' : 'Не подключена'}</span>
          </div>

          {em.from_server ? (
            <p className={styles.muted}>Почта задана в настройках сервера — менять здесь не нужно.</p>
          ) : (
            <>
              <ol className={styles.steps}>
                <li>
                  Включите двухэтапную проверку в аккаунте Google: <b>myaccount.google.com/security</b>.
                </li>
                <li>
                  Откройте <b>myaccount.google.com/apppasswords</b>, введите название «Aru Stone» и нажмите «Создать».
                </li>
                <li>Скопируйте пароль из 16 букв и вставьте ниже вместе с адресом Gmail.</li>
              </ol>
              <label className={styles.label} htmlFor="em-user">
                Адрес Gmail, с которого отправлять
              </label>
              <input
                id="em-user"
                className={styles.input}
                type="email"
                autoComplete="off"
                value={mail.user}
                onChange={(e) => setMail({ ...mail, user: e.target.value })}
                placeholder="chroma4ez@gmail.com"
              />
              <label className={styles.label} htmlFor="em-pass">
                Пароль приложения{em.password_set && <span className={styles.muted}> — уже сохранён</span>}
              </label>
              <input
                id="em-pass"
                className={styles.input}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                placeholder="xxxx xxxx xxxx xxxx"
                value={mail.password}
                onChange={(e) => setMail({ ...mail, password: e.target.value })}
              />
              <label className={styles.label} htmlFor="em-to">
                Куда присылать заказы <span className={styles.muted}>— можно несколько через запятую</span>
              </label>
              <input
                id="em-to"
                className={styles.input}
                type="text"
                value={mail.to}
                onChange={(e) => setMail({ ...mail, to: e.target.value })}
                placeholder="chroma4ez@gmail.com"
              />
              <div className={styles.actions}>
                <button type="submit" className={styles.primary} disabled={mailBusy}>
                  {mailBusy ? 'Сохраняем…' : 'Сохранить'}
                </button>
              </div>
            </>
          )}
          {mailMsg && (
            <p className={mailMsg.ok ? styles.success : styles.error} role="status">
              {mailMsg.text}
            </p>
          )}
        </form>
      </div>

      <div className={styles.testRow}>
        <button type="button" className={styles.primary} onClick={onTest} disabled={testBusy || (!tg.ready && !em.ready)}>
          {testBusy ? 'Отправляем…' : 'Проверить — отправить тестовое уведомление'}
        </button>
        {testMsg && (
          <div className={testMsg.ok ? styles.success : styles.error} role="status">
            {testMsg.ok && <Check size={14} aria-hidden="true" />}{' '}
            {testMsg.lines.map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
