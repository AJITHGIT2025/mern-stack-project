import { useParams } from 'react-router-dom';
import ChatDashboardPage from './ChatDashboardPage';

export default function PrivateChatPage() {
  const { conversationId } = useParams();
  return <ChatDashboardPage defaultFilter="all" routeConversationId={conversationId} />;
}
