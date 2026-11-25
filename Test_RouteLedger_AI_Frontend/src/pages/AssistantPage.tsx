import { DashboardLayout } from '../components/templates/DashboardLayout';
import { ChatPanel } from '../components/organisms/ChatPanel';

export function AssistantPage() {
  return (
    <DashboardLayout title="Asistente IA">
      <div className="h-[calc(100vh-8rem)] sm:h-[calc(100vh-10rem)]">
        <ChatPanel />
      </div>
    </DashboardLayout>
  );
}
