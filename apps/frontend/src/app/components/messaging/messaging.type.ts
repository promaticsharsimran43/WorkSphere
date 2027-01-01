
export type AttachmentType =
  | 'IMAGE'
  | 'VIDEO'
  | 'DOCUMENT';

export interface MessageAttachment {
  id: number;
  messageId: number;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  url: string;
  type: AttachmentType;
  createdAt: string;
}

export interface MessageSender {
  id: number;
  username: string;
}

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;

  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  deletedAt: string | null;

  sender: MessageSender;
  attachments: MessageAttachment[];
}
