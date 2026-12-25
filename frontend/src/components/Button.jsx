import { forwardRef } from 'react';

const VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  error: 'btn-error',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', type = 'button', children, ...props },
  ref,
) {
  // Tous les boutons restent au moins 44 px hauts pour être actionnables au doigt.
  const sizing = size === 'xs' ? 'btn-xs' : size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  return (
    <button
      ref={ref}
      type={type}
      className={`btn min-h-11 gap-2 whitespace-nowrap rounded-field disabled:cursor-not-allowed disabled:opacity-95 ${VARIANTS[variant] ?? ''} ${sizing} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
