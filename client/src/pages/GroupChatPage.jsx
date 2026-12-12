import { useParams } from 'react-router-dom';
import ChatDashboardPage from './ChatDashboardPage';

export default function GroupChatPage() {
  const { conversationId } = useParams();
  return <ChatDashboardPage defaultFilter="groups" routeConversationId={conversationId} />;
}
