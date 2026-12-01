import LoadingIndicator from '../components/LoadingIndicator';
import type { LoadedData } from '../../hooks/useChatData';
import type { Conversation } from '../../types/chat-contracts';
import HistoryItem from './HistoryItem';

interface HistoryPanelProps {
  data: LoadedData<Conversation>;
}

function HistoryPanel({ data }: HistoryPanelProps) {
  if (data.status === 'loading') {
    return (
      <aside
        aria-label="Carregando histórico"
        role="status"
        className="flex max-h-28 w-full shrink-0 items-center justify-center overflow-y-auto border-t p-2 sm:h-full sm:max-h-none sm:w-2/5 sm:max-w-48 sm:border-l sm:border-t-0 sm:p-3"
      >
        <LoadingIndicator />
      </aside>
    );
  }

  if (data.status === 'error') {
    return (
      <aside
        role="alert"
        className="max-h-28 w-full shrink-0 overflow-y-auto border-t p-2 sm:h-full sm:max-h-none sm:w-2/5 sm:max-w-48 sm:border-l sm:border-t-0 sm:p-3"
      >
        <p className="text-xs text-destructive">
          Não foi possível carregar o histórico.
        </p>
      </aside>
    );
  }

  if (data.items.length === 0) return null;

  return (
    <aside
      aria-label="Histórico de conversas"
      className="max-h-28 w-full shrink-0 overflow-y-auto border-t p-2 sm:h-full sm:max-h-none sm:w-2/5 sm:max-w-48 sm:border-l sm:border-t-0 sm:p-3"
    >
      <h3 className="mb-2 text-xs font-semibold">Histórico</h3>
      <ol className="flex flex-col gap-2">
        {data.items.map((conversation) => (
          <HistoryItem key={conversation.id} conversation={conversation} />
        ))}
      </ol>
    </aside>
  );
}

export default HistoryPanel;
