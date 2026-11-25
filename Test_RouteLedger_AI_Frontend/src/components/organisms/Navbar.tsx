import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Badge } from '../atoms/Badge';
import { Button } from '../atoms/Button';

export function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
    }`;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14 items-center">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold text-indigo-600">RouteLedger</span>
            <div className="hidden sm:flex items-center gap-1">
              <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
              <NavLink to="/deliveries" end className={linkClass}>Entregas</NavLink>
              <NavLink to="/deliveries/create" className={linkClass}>Crear Entrega</NavLink>
              <NavLink to="/assistant" className={linkClass}>Asistente</NavLink>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm text-gray-600">{user.email}</span>
            <Badge variant={user.role === 'admin' ? 'warning' : 'info'}>{user.role}</Badge>
            <Button variant="ghost" size="sm" onClick={logout}>
              Salir
            </Button>
          </div>
        </div>

        <div className="sm:hidden flex gap-1 pb-2">
          <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
          <NavLink to="/deliveries" end className={linkClass}>Entregas</NavLink>
          <NavLink to="/deliveries/create" className={linkClass}>Crear Entrega</NavLink>
          <NavLink to="/assistant" className={linkClass}>Asistente</NavLink>
        </div>
      </div>
    </nav>
  );
}
