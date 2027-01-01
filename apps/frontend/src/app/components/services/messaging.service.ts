
"use client";

import { io, type Socket } from "socket.io-client";

// ==========================================
// 1. SERVER CONFIGURATION
// ==========================================

const SOCKET_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// ==========================================
// 2. INTERFACES
// ==========================================

export interface ConversationUser {
  id: number;
  username: string;
}

export interface SearchEmployee {
  id: number;
  username: string;
  designation?: string | null;
  department?: string | null;
}

export interface ConversationMember {
  userId: number;
  role?: string;
  user: ConversationUser;
}

export interface MessageAttachment {
  id: number;
  messageId: number;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  url: string;
  type: "IMAGE" | "VIDEO" | "DOCUMENT";
}

export interface MessageRead {
  id: number;
  messageId: number;
  userId: number;
  readAt: string;
}

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  createdAt: string;
  sender: ConversationUser;
  attachments: MessageAttachment[];
  reads: MessageRead[];
}

export interface Conversation {
  id: number;
  type: "DIRECT" | "GROUP";
  name?: string | null;
  directKey?: string | null;
  members: ConversationMember[];
  messages?: Message[];
  updatedAt: string;
}

export interface MessagesResponse {
  messages: Message[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ==========================================
// 3. CUSTOM ERROR
// ==========================================

export class MessagingApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "MessagingApiError";
  }
}

// ==========================================
// 4. SOCKET CONNECTION
// ==========================================

let messagingSocket: Socket | null = null;
let currentToken: string | null = null;

export function getMessagingSocket(): Socket {
  if (typeof window === "undefined") {
    throw new Error("Messaging requires a browser.");
  }

  const token = sessionStorage.getItem("access_token");

  if (!token) {
    throw new MessagingApiError(
      "Please log in to access messaging.",
      401,
    );
  }

  // Recreate the socket if the authenticated user/token changes.
  if (messagingSocket && currentToken !== token) {
    messagingSocket.disconnect();
    messagingSocket = null;
  }

  if (!messagingSocket) {
    currentToken = token;

    messagingSocket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ["websocket", "polling"],
      auth: {
        token,
      },
    });
  }

  return messagingSocket;
}

// ==========================================
// 5. CONNECT SOCKET
// ==========================================

export async function connectMessagingSocket(): Promise<Socket> {
  const socket = getMessagingSocket();

  if (socket.connected) {
    return socket;
  }

  await new Promise<void>((resolve, reject) => {
    const onConnect = () => {
      cleanup();
      resolve();
    };

    const onError = (error: Error) => {
      cleanup();

      reject(
        new MessagingApiError(
          error.message || "Unable to connect to messaging server.",
          0,
        ),
      );
    };

    const cleanup = () => {
      socket.off("connect", onConnect);
      socket.off("connect_error", onError);
    };

    socket.once("connect", onConnect);
    socket.once("connect_error", onError);

    if (!socket.connected) {
      socket.connect();
    }
  });

  return socket;
}

// ==========================================
// 6. COMMON SOCKET ACKNOWLEDGEMENT
// ==========================================

interface SocketResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function socketRequest<T>(
  event: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const socket = await connectMessagingSocket();

  try {
    const response =
      (await socket.timeout(30000).emitWithAck(
        event,
        payload,
      )) as SocketResponse<T>;

    if (!response || !response.success) {
      throw new MessagingApiError(
        response?.message || "Messaging operation failed.",
        400,
      );
    }

    return response.data as T;
  } catch (error) {
    if (error instanceof MessagingApiError) {
      throw error;
    }

    throw new MessagingApiError(
      error instanceof Error
        ? error.message
        : "Unable to communicate with messaging server.",
      0,
    );
  }
}

// ==========================================
// 7. CREATE DIRECT CONVERSATION
// ==========================================

export async function createDirectConversation(
  otherUserId: number,
): Promise<Conversation> {
  return socketRequest<Conversation>(
    "conversation:create-direct",
    {
      userId: otherUserId,
    },
  );
}

// ==========================================
// 8. CREATE GROUP CONVERSATION
// ==========================================

export async function createGroupConversation(
  name: string,
  memberIds: number[],
): Promise<Conversation> {
  return socketRequest<Conversation>(
    "conversation:create-group",
    {
      name,
      memberIds,
    },
  );
}

// ==========================================
// 9. GET ALL CONVERSATIONS
// ==========================================

export async function getMyConversations(): Promise<Conversation[]> {
  return socketRequest<Conversation[]>(
    "conversation:list",
  );
}

// ==========================================
// 10. SEARCH EMPLOYEES
// ==========================================

export async function searchEmployees(
  query: string,
): Promise<SearchEmployee[]> {
  return socketRequest<SearchEmployee[]>(
    "users:search",
    {
      query,
    },
  );
}

// ==========================================
// 11. GET CONVERSATION MESSAGES
// ==========================================

export async function getMessages(
  conversationId: number,
  page = 1,
  limit = 30,
): Promise<MessagesResponse> {
  return socketRequest<MessagesResponse>(
    "conversation:messages",
    {
      conversationId,
      page,
      limit,
    },
  );
}

// ==========================================
// 12. JOIN CONVERSATION ROOM
// ==========================================

export async function joinConversation(
  conversationId: number,
): Promise<void> {
  await socketRequest<void>(
    "conversation:join",
    {
      conversationId,
    },
  );
}

// ==========================================
// 13. LEAVE CONVERSATION ROOM
// ==========================================

export async function leaveConversation(
  conversationId: number,
): Promise<void> {
  await socketRequest<void>(
    "conversation:leave",
    {
      conversationId,
    },
  );
}

// ==========================================
// 14. SEND MESSAGE WITH ATTACHMENTS
// ==========================================

export async function sendMessage(
  conversationId: number,
  content: string,
  files: File[] = [],
): Promise<Message> {
  const socketFiles = await Promise.all(
    files.map(async (file) => ({
      name: file.name,
      mimeType: file.type,
      size: file.size,
      data: new Uint8Array(await file.arrayBuffer()),
    })),
  );

  return socketRequest<Message>(
    "message:send",
    {
      conversationId,
      content: content.trim(),
      files: socketFiles,
    },
  );
}

// ==========================================
// 15. DOWNLOAD ATTACHMENT
// ==========================================

interface DownloadResponse {
  file: Uint8Array | ArrayBuffer;
  originalName: string;
  mimeType: string;
}

export async function fetchAttachment(
  storedName: string,
): Promise<Blob> {
  const response =
    await socketRequest<DownloadResponse>(
      "attachment:download",
      {
        storedName,
      },
    );

  const fileData = response.file;

  const bytes =
    fileData instanceof ArrayBuffer
      ? new Uint8Array(fileData)
      : new Uint8Array(fileData);

  return new Blob(
    [bytes.buffer as ArrayBuffer],
    {
      type: response.mimeType,
    },
  );
}

// ==========================================
// 16. DISCONNECT SOCKET
// ==========================================

export function disconnectMessagingSocket(): void {
  if (messagingSocket) {
    messagingSocket.disconnect();
    messagingSocket = null;
    currentToken = null;
  }
}
