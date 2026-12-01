import { useState } from 'react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
}

function ChatInput({ onSendMessage }: ChatInputProps) {
  const [value, setValue] = useState('');

  return (
    <footer className="shrink-0 border-t p-3">
      <textarea
        rows={1}
        placeholder="Digite uma mensagem"
        className="min-h-10 max-h-24 min-w-0 w-full resize-none overflow-y-auto rounded-md border px-3 py-2 text-sm leading-5 outline-none [overflow-wrap:anywhere] focus:ring-2"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          event.currentTarget.style.height = 'auto';
          event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 96)}px`;
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            onSendMessage(value);
            setValue('');
            event.currentTarget.style.height = 'auto';
          }
        }}
      />
    </footer>
  );
}

export default ChatInput;
