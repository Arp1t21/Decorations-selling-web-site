import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
// Шрифты лежат вместе с сайтом (без запросов к Google Fonts).
// Браузер скачивает только нужные начертания и наборы символов (латиница/кириллица).
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import './aru-text.css';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
