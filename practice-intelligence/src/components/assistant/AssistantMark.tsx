import { Bot } from 'lucide-react';

/** The assistant's sign. Violet belongs to it alone, so its words are never mistaken for the product's. */
export const AssistantMark = ({ size = 28 }: { size?: number }) => (
  <span aria-hidden style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-md bg-ai/20 text-ai-text">
    <Bot size={size * 0.6} />
  </span>
);
