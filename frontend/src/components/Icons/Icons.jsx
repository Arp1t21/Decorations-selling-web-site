// Собственные значки магазина: тонкая линия одной толщины, мотивы из украшений —
// бусины на нити, подвеска на пакете, блик на линзе. Параметры как у lucide-react.
const Icon = ({ size = 22, strokeWidth = 1.15, fill = 'none', className, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

export const Search = (props) => (
  <Icon {...props}>
    <circle cx="10.5" cy="10.5" r="7" />
    <path d="M15.6 15.6 21 21" />
    <path d="M6.7 10.5a3.8 3.8 0 0 1 3.8-3.8" />
  </Icon>
);

export const Heart = (props) => (
  <Icon {...props}>
    <path d="M12 20.75C8.1 17.6 2.75 13.7 2.75 8.75c0-2.9 2.05-4.95 4.65-4.95 2.05 0 3.75 1.2 4.6 3.2.85-2 2.55-3.2 4.6-3.2 2.6 0 4.65 2.05 4.65 4.95 0 4.95-5.35 8.85-9.25 12Z" />
  </Icon>
);

export const User = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="7.6" r="4.1" />
    <path d="M3.75 21c.55-4.35 3.85-6.6 8.25-6.6s7.7 2.25 8.25 6.6" />
  </Icon>
);

export const ShoppingBag = (props) => (
  <Icon {...props}>
    <path d="M6.6 3h10.8l2.85 4.4V21H3.75V7.4L6.6 3Z" />
    <path d="M3.75 7.4h16.5" />
    <path d="M8.3 11a3.7 3.7 0 0 0 7.4 0" />
  </Icon>
);

// Фильтр: бусины на нитях
export const SlidersHorizontal = (props) => (
  <Icon {...props}>
    <path d="M2.75 7.5H12M17 7.5h4.25M2.75 16.5H7M12 16.5h9.25" />
    <circle cx="14.5" cy="7.5" r="2.5" />
    <circle cx="9.5" cy="16.5" r="2.5" />
  </Icon>
);

export const X = (props) => (
  <Icon {...props}>
    <path d="m5 5 14 14M19 5 5 19" />
  </Icon>
);

export const ShieldCheck = (props) => (
  <Icon {...props}>
    <path d="M12 2.75c2.3 1.75 5 2.65 8 2.75v6.1c0 4.6-3.1 7.9-8 9.65-4.9-1.75-8-5.05-8-9.65V5.5c3-.1 5.7-1 8-2.75Z" />
    <path d="m8.4 11.9 2.6 2.6 4.7-5" />
  </Icon>
);
