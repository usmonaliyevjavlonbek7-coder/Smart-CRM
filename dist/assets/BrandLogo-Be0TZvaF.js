var e=`import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  collapsed?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark', collapsed = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <div
        className={\`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 \${
          variant === 'light'
            ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/30'
            : 'bg-[#0B1A33] text-white shadow-sm'
        }\`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 7.5L12 3.5L20 7.5L12 11.5L4 7.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 11.5V16.5C6.5 17.8 9 19.5 12 19.5C15 19.5 17.5 17.8 17.5 16.5V11.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="13" r="1.5" fill="#60A5FA" />
        </svg>
      </div>
      {!collapsed && (
        <span
          className={\`text-lg font-bold tracking-tight \${
            variant === 'light' ? 'text-white' : 'text-slate-900'
          }\`}
        >
          SMART<span className={variant === 'light' ? 'text-blue-400' : 'text-blue-600'}>MIZ</span>
        </span>
      )}
    </div>
  );
};
`;export{e as default};