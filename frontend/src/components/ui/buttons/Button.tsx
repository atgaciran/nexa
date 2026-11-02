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
  primary: 'bg-[#0d428c] hover:bg-[#0a3570] text-white shadow-xs',
  secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-800',
  outline: 'border border-gray-300 hover:bg-gray-100 text-gray-700 bg-white',
  danger: 'bg-red-600 hover:bg-red-700 text-white shadow-xs',
  delete: 'bg-[#D00000] hover:bg-[#B60000] text-white shadow-xs',
  save: 'bg-[#78A081] hover:bg-[#618A6D] text-white shadow-xs',
  cancel: 'bg-[#DFDFDF] hover:bg-[#D2D2D2] text-black',
  add: 'bg-[#78A081] hover:bg-[#618A6D] text-white shadow-xs',
  export: 'bg-[#315685] hover:bg-[#264A71] text-white shadow-xs',
  details: 'bg-transparent hover:bg-gray-100 text-[#315685] border border-[#315685]',
  ghost: 'hover:bg-gray-100 text-gray-700 border border-gray-300 bg-transparent',
};

const sizeStyles = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-base gap-2.5',
};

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
    'inline-flex items-center justify-center font-medium rounded transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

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
          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" />
          <span>Yükleniyor...</span>
        </>
      ) : (
        <>
          {icon && <span className="mr-1.5">{icon}</span>}
          {children}
        </>
      )}
    </button>
  );
};
