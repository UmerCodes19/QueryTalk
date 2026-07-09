function Svg({ size = 16, width, height, children, ...rest }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      width={width ?? size}
      height={height ?? size}
      xmlns="http://www.w3.org/2000/svg"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconCanvas = (props) => (
  <Svg {...props}>
    <path d="M3.5 5.5A2 2 0 0 1 5.5 3.5h9A2 2 0 0 1 16.5 5.5v6a2 2 0 0 1-2 2H8l-3.2 2.6a.4.4 0 0 1-.65-.31V13.5h-.65a2 2 0 0 1-2-2v-6Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    <path d="M6.5 7.5h7M6.5 10h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </Svg>
);

export const IconBookmark = (props) => (
  <Svg {...props}>
    <path d="M5.5 4.25c0-.69.56-1.25 1.25-1.25h6.5c.69 0 1.25.56 1.25 1.25v11.6a.4.4 0 0 1-.62.33L10 13.4l-3.88 2.78a.4.4 0 0 1-.62-.33V4.25Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
  </Svg>
);

export const IconDatabase = (props) => (
  <Svg {...props}>
    <ellipse cx="10" cy="5" rx="6" ry="2.25" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M4 5v10c0 1.24 2.69 2.25 6 2.25s6-1.01 6-2.25V5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <path d="M4 10c0 1.24 2.69 2.25 6 2.25s6-1.01 6-2.25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </Svg>
);

export const IconNodes = (props) => (
  <Svg {...props}>
    <circle cx="4.5" cy="5" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <circle cx="15.5" cy="5" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <circle cx="10" cy="15" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M6.3 5.9 9 13.3M13.7 5.9 11 13.3M6.5 5h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </Svg>
);

export const IconClock = (props) => (
  <Svg {...props}>
    <circle cx="10" cy="10.5" r="6.25" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M10 7v3.5l2.5 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.5 2.75h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </Svg>
);

export const IconTune = (props) => (
  <Svg {...props}>
    <path d="M4 6h7M14 6h2M4 14h2M9 14h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    <circle cx="12" cy="6" r="2" stroke="currentColor" strokeWidth="1.4"/>
    <circle cx="6" cy="14" r="2" stroke="currentColor" strokeWidth="1.4"/>
  </Svg>
);

export const IconPlus = (props) => (
  <Svg {...props}>
    <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
  </Svg>
);

// Small brand mark for the sidebar header — echoes the favicon's shape family
export const BrandMark = (props) => (
  <Svg {...props} fill="currentColor">
    <path d="M10.8 17.5c-.28.35-.85.16-.85-.29v-3.87a.95.95 0 0 0-.95-.95H4.6c-.39 0-.61-.44-.39-.75l3.15-4.4a.95.95 0 0 0-.78-1.5H2.6c-.39 0-.61-.44-.39-.75L6.13 2.5c.09-.12.23-.2.39-.2h9.6c.39 0 .61.44.39.75L13.5 7.36a.95.95 0 0 0 .78 1.5h3.32c.4 0 .62.46.38.77z"/>
  </Svg>
);

// docked collapse/expand handle — bracket-style, not a generic panel icon
export const ToggleHandle = ({ collapsed, ...props }) => (
  <Svg {...props} viewBox="0 0 16 16">
    <path
      d={collapsed ? 'M6 4.5 9.5 8 6 11.5' : 'M10 4.5 6.5 8 10 11.5'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);