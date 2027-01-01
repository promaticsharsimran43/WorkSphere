
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";

import {
  getMessagingSocket,
  connectMessagingSocket,
  type Message,
} from "../services/messaging.service";

export default function MessageNotificationListener() {
  const pathname = usePathname();

  useEffect(() => {
    let active = true;

    let currentUserId: number | null = null;

    try {
      const storedUser = sessionStorage.getItem("user");

      if (storedUser) {
        const userData = JSON.parse(storedUser);
        currentUserId = Number(
          userData.id ?? userData.data?.user?.id
        );
      }
    } catch {
      console.error("Unable to read logged-in user.");
    }

    // Do not connect for logged-out users.
    if (!sessionStorage.getItem("access_token")) {
      return;
    }

    const socket = getMessagingSocket();

    const handleIncomingMessage = (message: Message) => {
      if (!active) return;

      // Do not notify the sender about their own message.
      if (message.senderId === currentUserId) return;

      const preview =
        message.content?.trim() ||
        (message.attachments?.length
          ? `Sent ${message.attachments.length} attachment(s)`
          : "Sent a message");

      toast("New message", {
        description: `${message.sender?.username || "Someone"}: ${preview}`,
        duration: 6000,
        action: {
          label: "View",
          onClick: () => {
            window.location.assign(
              `/employee/messages?conversationId=${message.conversationId}`
            );
          },
        },
      });
    };

    // Register before connecting so incoming events aren't missed.
    socket.on("message:new", handleIncomingMessage);

    async function connect() {
      try {
        await connectMessagingSocket();
      } catch (error) {
        if (active) {
          console.error(
            "Notification socket connection failed:",
            error
          );
        }
      }
    }

    connect();

    return () => {
      active = false;
      socket.off("message:new", handleIncomingMessage);
    };
  }, [pathname]);

  return null;
}
