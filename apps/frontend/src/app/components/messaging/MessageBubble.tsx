
"use client";

import { useEffect, useState } from "react";

import {
  fetchAttachment,
  type Message,
  type MessageAttachment,
} from "../services/messaging.service";

import styles from "../styles/message-bubble.module.css";

interface MessageBubbleProps {
  message: Message;
  currentUserId: number;
}

export default function MessageBubble({
  message,
  currentUserId,
}: MessageBubbleProps) {
  const isOwnMessage = message.senderId === currentUserId;

  const [attachmentUrls, setAttachmentUrls] = useState<
    Record<number, string>
  >({});

  const [attachmentErrors, setAttachmentErrors] = useState<
    Record<number, string>
  >({});

  const [downloading, setDownloading] = useState<
    Record<number, boolean>
  >({});

  const messageTime = new Date(
    message.createdAt
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  // ==========================================
  // LOAD PROTECTED ATTACHMENTS
  // ==========================================

  useEffect(() => {
    let active = true;

    const createdUrls: string[] = [];

    async function loadAttachments() {
      for (const attachment of message.attachments ?? []) {
        try {
          const blob = await fetchAttachment(
            attachment.storedName
          );

          if (!active) break;

          const objectUrl = URL.createObjectURL(blob);

          createdUrls.push(objectUrl);

          setAttachmentUrls((previous) => ({
            ...previous,
            [attachment.id]: objectUrl,
          }));

        } catch {
          if (active) {
            setAttachmentErrors((previous) => ({
              ...previous,
              [attachment.id]: "Unable to load attachment.",
            }));
          }
        }
      }
    }

    loadAttachments();

    return () => {
      active = false;

      createdUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [message.attachments]);

  // ==========================================
  // DOWNLOAD DOCUMENT
  // ==========================================

  async function downloadDocument(
    attachment: MessageAttachment
  ) {
    try {
      setDownloading((previous) => ({
        ...previous,
        [attachment.id]: true,
      }));

      const blob = await fetchAttachment(
        attachment.storedName
      );

      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = attachment.originalName;

      document.body.appendChild(link);

      link.click();

      link.remove();

      URL.revokeObjectURL(objectUrl);

    } catch {
      setAttachmentErrors((previous) => ({
        ...previous,
        [attachment.id]: "Download failed. Please try again.",
      }));

    } finally {
      setDownloading((previous) => ({
        ...previous,
        [attachment.id]: false,
      }));
    }
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <div
      className={`${styles.messageRow} ${
        isOwnMessage
          ? styles.ownMessage
          : styles.otherMessage
      }`}
    >
      <div
        className={`${styles.bubble} ${
          isOwnMessage
            ? styles.ownBubble
            : styles.otherBubble
        }`}
      >

        {/* SENDER NAME */}
        {!isOwnMessage && (
          <p className={styles.senderName}>
            {message.sender.username}
          </p>
        )}

        <div className={styles.bubbleContent}>

          {/* MESSAGE TEXT */}
          {message.content && (
            <p className={styles.messageText}>
              {message.content}
            </p>
          )}

          {/* ATTACHMENTS */}
          {(message.attachments ?? []).map((attachment) => {
            const fileUrl = attachmentUrls[attachment.id];

            const attachmentError =
              attachmentErrors[attachment.id];

            return (
              <div
                key={attachment.id}
                className={styles.attachment}
              >

                {/* LOADING OR ERROR */}
                {!fileUrl && (
                  <p className={styles.attachmentLoading}>
                    {attachmentError ||
                      `Loading ${attachment.originalName}...`}
                  </p>
                )}

                {/* IMAGE */}
                {fileUrl && attachment.type === "IMAGE" && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.imageLink}
                  >
                    <img
                      src={fileUrl}
                      alt={attachment.originalName}
                      className={styles.imagePreview}
                    />
                  </a>
                )}

                {/* VIDEO */}
                {fileUrl && attachment.type === "VIDEO" && (
                  <video
                    src={fileUrl}
                    controls
                    preload="metadata"
                    className={styles.videoPreview}
                  />
                )}

                {/* DOCUMENT */}
                {attachment.type === "DOCUMENT" && (
                  <div className={styles.documentCard}>

                    <div className={styles.documentIcon}>
                      📄
                    </div>

                    <div className={styles.documentInfo}>

                      <p className={styles.documentName}>
                        {attachment.originalName}
                      </p>

                      <p className={styles.documentSize}>
                        {(
                          attachment.size /
                          (1024 * 1024)
                        ).toFixed(2)} MB
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        downloadDocument(attachment)
                      }
                      disabled={downloading[attachment.id]}
                      className={styles.downloadButton}
                    >
                      {downloading[attachment.id]
                        ? "..."
                        : "Download"}
                    </button>

                  </div>
                )}

              </div>
            );
          })}

          {/* MESSAGE TIME */}
          <div className={styles.messageFooter}>
            <span className={styles.messageTime}>
              {messageTime}
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
