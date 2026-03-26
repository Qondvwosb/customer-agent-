import Sidebar from '../components/dashboard/Sidebar';
import ChatPanel from '../components/dashboard/ChatPanel';

export default function AgentDashboard() {
  return (
    <div className="dashboard">
      <Sidebar />
      <ChatPanel />
    </div>
  );
}
