import { Link } from 'react-router-dom';

export function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center space-y-4">
        <h1 className="text-6xl font-bold text-red-500">403</h1>
        <p className="text-xl text-gray-700">Acceso denegado</p>
        <p className="text-sm text-gray-500">
          No tiene permisos para acceder a este recurso.
        </p>
        <Link
          to="/dashboard"
          className="inline-block mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
