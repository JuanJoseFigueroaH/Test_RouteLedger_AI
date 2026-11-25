import type { ReactNode } from 'react';
import { Navbar } from '../organisms/Navbar';

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
}

export function DashboardLayout({ children, title }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {title && (
          <h1 className="text-xl font-semibold text-gray-900 mb-6">{title}</h1>
        )}
        {children}
      </main>
    </div>
  );
}
