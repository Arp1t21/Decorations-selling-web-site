// Заголовок, строки которого по очереди выезжают снизу из-под невидимой линии.
// lines — массив строк (строка может быть JSX, например <em>…</em>).
// Анимацию запускает общий наблюдатель data-reveal (utils/reveal.js) — класс is-visible.
function LineReveal({ as: Tag = 'h2', lines, className = '', delay = 0, ...rest }) {
  return (
    <Tag className={className} data-reveal="lines" {...rest}>
      {lines.map((line, i) => (
        <span className="rl" key={i}>
          <span className="rl-i" style={{ '--i': i, '--rl-delay': `${delay}ms` }}>
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}

export default LineReveal;
