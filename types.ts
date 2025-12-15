export type Tab = 'scripting' | 'assets' | 'ideas';

export type Role = 'user' | 'model' | 'system';

export interface ChatMessage {
  id: string;
  role: Role;
  text: string;
  image?: string; // Base64 string of the attached image
  isError?: boolean;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  preview: string;
  updatedAt: number;
}
