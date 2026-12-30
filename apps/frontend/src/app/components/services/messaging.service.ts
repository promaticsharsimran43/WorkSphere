
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// ==========================================
// 1. INTERFACES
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

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  createdAt: string;
  sender: ConversationUser;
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
export interface SearchEmployee {
  id: number;
  username: string;
  designation?: string | null;
  department?: string | null;
}

// ==========================================
// 2. CUSTOM API ERROR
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
// 3. AUTHENTICATION HEADERS
// ==========================================

function getAuthHeaders(): Headers {
  if (typeof window === "undefined") {
    throw new Error("Messaging API requires a browser.");
  }

  const token = sessionStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please log in to access messaging.");
  }

  const headers = new Headers();

  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  return headers;
}

// ==========================================
// 4. COMMON API REQUEST FUNCTION
// ==========================================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = getAuthHeaders();

  // Preserve any additional headers supplied by caller.
  new Headers(options.headers).forEach((value, key) => {
    headers.set(key, value);
  });

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new MessagingApiError(
      "Unable to connect to the messaging server.",
      0,
    );
  }

  if (!response.ok) {
    let message = response.statusText || "Request failed.";

    try {
      const errorData = await response.json();

      if (Array.isArray(errorData.message)) {
        message = errorData.message.join(", ");
      } else if (errorData.message) {
        message = errorData.message;
      } else if (errorData.error) {
        message = errorData.error;
      }
    } catch {
      // Keep the default error message.
    }

    throw new MessagingApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// ==========================================
// 5. CREATE DIRECT CONVERSATION
// ==========================================

export async function createDirectConversation(
  otherUserId: number,
): Promise<Conversation> {
  return apiRequest<Conversation>("/messaging/direct", {
    method: "POST",
    body: JSON.stringify({
      otherUserId,
    }),
  });
}

// ==========================================
// 6. CREATE GROUP CONVERSATION
// ==========================================

export async function createGroupConversation(
  name: string,
  memberIds: number[],
): Promise<Conversation> {
  return apiRequest<Conversation>("/messaging/groups", {
    method: "POST",
    body: JSON.stringify({
      name,
      memberIds,
    }),
  });
}

// ==========================================
// 7. GET ALL CONVERSATIONS
// ==========================================

export async function getMyConversations(): Promise<Conversation[]> {
  return apiRequest<Conversation[]>("/messaging/conversations", {
    method: "GET",
  });
}
// ==========================================
// SEARCH EMPLOYEES
// ==========================================

export async function searchEmployees(
  query: string,
): Promise<SearchEmployee[]> {
  return apiRequest<SearchEmployee[]>(
    `/messaging/users/search?q=${encodeURIComponent(query)}`,
    {
      method: "GET",
    },
  );
}

// ==========================================
// 8. SEND MESSAGE
// ==========================================

export async function sendMessage(
  conversationId: number,
  content: string,
): Promise<Message> {
  return apiRequest<Message>(
    `/messaging/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        content,
      }),
    },
  );
}

// ==========================================
// 9. GET CONVERSATION MESSAGES
// ==========================================

export async function getMessages(
  conversationId: number,
  page = 1,
  limit = 30,
): Promise<MessagesResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return apiRequest<MessagesResponse>(
    `/messaging/${conversationId}/messages?${params.toString()}`,
    {
      method: "GET",
    },
  );

  
}
