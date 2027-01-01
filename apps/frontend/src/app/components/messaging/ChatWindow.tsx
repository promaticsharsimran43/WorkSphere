
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  connectMessagingSocket,
  getMessages,
  sendMessage,
  type Conversation,
  type Message,
} from "../services/messaging.service";

import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";

import styles from "../styles/chat-window.module.css";

interface ChatWindowProps {
  conversation: Conversation;
  currentUserId: number;
  conversationName: string;
}

export default function ChatWindow({
  conversation,
  currentUserId,
  conversationName,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // LOAD MESSAGES
  // ==========================================

  const loadMessages = useCallback(async () => {
    try {
      setError("");

      const response = await getMessages(conversation.id, 1, 30);

      setMessages(response.messages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load messages."
      );
    } finally {
      setLoading(false);
    }
  }, [conversation.id]);

  // ==========================================
// RECEIVE REAL-TIME MESSAGES
// ==========================================

// ==========================================
// RECEIVE REAL-TIME MESSAGES
// ==========================================

useEffect(() => {
  let active = true;

  const socket = getMessagingSocket();

  const handleIncomingMessage = (message: Message) => {
    if (message.conversationId !== conversation.id) {
      return;
    }

    setMessages((previous) => {
      if (previous.some((item) => item.id === message.id)) {
        return previous;
      }

      return [...previous, message];
    });
  };

  // Register this component's own listener.
  socket.on("message:new", handleIncomingMessage);

  async function connect() {
    try {
      await connectMessagingSocket();
    } catch (err) {
      if (active) {
        console.error("Chat socket connection failed:", err);
      }
    }
  }

  connect();

  return () => {
    active = false;
    socket.off("message:new", handleIncomingMessage);
  };
}, [conversation.id]);

  // ==========================================
  // FETCH WHEN CONVERSATION CHANGES
  // ==========================================

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const response = await getMessages(conversation.id, 1, 30);

        if (active) {
          setMessages(response.messages);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load messages."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [conversation.id]);

  // ==========================================
  // AUTO SCROLL
  // ==========================================

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  async function handleSend(content: string, files: File[]) {
    if (sending) return;

    if (!content.trim() && files.length === 0) return;

    try {
      setSending(true);
      setError("");

      const newMessage = await sendMessage(
        conversation.id,
        content,
        files
      );

      setMessages((previous) => {
        if (previous.some((message) => message.id === newMessage.id)) {
          return previous;
        }

        return [...previous, newMessage];
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send message."
      );
    } finally {
      setSending(false);
    }
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <section className={styles.chatContainer}>

      {/* Background lighting */}
      <div className={styles.glowRight} />
      <div className={styles.glowLeft} />

      {/* CHAT HEADER */}
      <header className={styles.header}>

        <div className={styles.headerInfo}>

          <div className={styles.avatar}>
            {conversationName.charAt(0).toUpperCase()}
          </div>

          <div className={styles.headerText}>

            <h2 className={styles.conversationName}>
              {conversationName}
            </h2>

            <p className={styles.conversationType}>
              {conversation.type === "GROUP"
                ? "Group conversation"
                : "Direct conversation"}
            </p>

          </div>
        </div>

        <div className={styles.headerIcon}>
          ✦
        </div>

      </header>

      {/* MESSAGES AREA */}
      <div className={styles.messagesArea}>

        {/* LOADING */}
        {loading && (
          <div className={styles.loadingState}>
            Loading conversation...
          </div>
        )}

        {/* ERROR WITH NO MESSAGES */}
        {!loading && error && messages.length === 0 && (
          <div className={styles.errorState}>

            <p>{error}</p>

            <button
              type="button"
              onClick={loadMessages}
              className={styles.retryButton}
            >
              Try again
            </button>

          </div>
        )}

        {/* EMPTY CONVERSATION */}
        {!loading && !error && messages.length === 0 && (
          <div className={styles.emptyState}>

            <div className={styles.emptyIcon}>
              ✉
            </div>

            <h3 className={styles.emptyTitle}>
              Start the conversation
            </h3>

            <p className={styles.emptyDescription}>
              Send your first message or share a file.
            </p>

          </div>
        )}

        {/* MESSAGE LIST */}
        {!loading && messages.length > 0 && (
          <div className={styles.messageList}>

            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                currentUserId={currentUserId}
              />
            ))}

            <div ref={messagesEndRef} />

          </div>
        )}

        {/* ERROR WITH EXISTING MESSAGES */}
        {!loading && error && messages.length > 0 && (
          <p className={styles.errorMessage}>
            {error}
          </p>
        )}

      </div>

      {/* MESSAGE COMPOSER */}
      <div className={styles.composerArea}>

        <MessageInput
          onSend={handleSend}
          disabled={sending}
        />

        {sending && (
          <p className={styles.sendingText}>
            Sending message...
          </p>
        )}

      </div>

    </section>
  );
}
