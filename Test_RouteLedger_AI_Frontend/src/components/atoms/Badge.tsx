type BadgeVariant = 'info' | 'success' | 'warning' | 'error' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  error: 'bg-red-100 text-red-800',
  neutral: 'bg-gray-100 text-gray-800',
};

const statusMap: Record<string, BadgeVariant> = {
  CREADA: 'neutral',
  ASIGNADA: 'info',
  RECOGIDA: 'info',
  EN_RUTA: 'warning',
  ENTREGADA: 'success',
  FALLIDA: 'error',
};

export function Badge({ children, variant, className = '' }: BadgeProps) {
  const resolved = variant ?? statusMap[String(children)] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[resolved]} ${className}`}
    >
      {children}
    </span>
  );
}
