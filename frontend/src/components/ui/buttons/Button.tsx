import React from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'danger'
  | 'ghost'
  | 'delete'
  | 'save'
  | 'cancel'
  | 'add'
  | 'export'
  | 'details';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-ui-primary hover:bg-ui-primary-hover text-white shadow-xs',
  secondary: 'bg-ui-cancel hover:bg-ui-cancel-hover text-gray-900',
  outline: 'border border-gray-300 hover:bg-gray-100 text-gray-700 bg-white',
  danger: 'bg-ui-danger hover:bg-ui-danger-hover text-white shadow-xs',
  delete: 'bg-ui-danger hover:bg-ui-danger-hover text-white shadow-xs',
  save: 'bg-ui-save hover:bg-ui-save-hover text-white shadow-xs',
  cancel: 'bg-ui-cancel hover:bg-ui-cancel-hover text-gray-900',
  add: 'bg-ui-add hover:bg-ui-add-hover text-white shadow-xs',
  export: 'bg-ui-export hover:bg-ui-export-hover text-white shadow-xs',
  details: 'bg-white hover:bg-blue-50 text-ui-primary border border-ui-outline-border',
  ghost: 'hover:bg-gray-100 text-gray-700 border border-gray-300 bg-transparent',
};

const sizeStyles = {
  sm: 'px-4 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-base gap-2.5',
};

const defaultExportIcon = (
  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

  const resolvedIcon = icon !== undefined ? icon : variant === 'export' ? defaultExportIcon : null;

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant] || variantStyles.primary} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          <span>Yükleniyor...</span>
        </>
      ) : (
        <>
          {resolvedIcon}
          {children}
        </>
      )}
    </button>
  );
};
