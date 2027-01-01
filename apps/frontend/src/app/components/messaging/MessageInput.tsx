
"use client";

import { useRef, useState } from "react";
import styles from "../styles/message-input.module.css";

export type AttachmentType = "IMAGE" | "VIDEO" | "DOCUMENT";

interface MessageInputProps {
  onSend: (content: string, files: File[]) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;

function getAttachmentType(file: File): AttachmentType {
  if (file.type.startsWith("image/")) return "IMAGE";
  if (file.type.startsWith("video/")) return "VIDEO";
  return "DOCUMENT";
}

export default function MessageInput({
  onSend,
  disabled = false,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageVideoRef = useRef<HTMLInputElement>(null);
  const documentRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);

    setError("");

    const invalidFile = files.find(
      (file) => file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setError(`${invalidFile.name} exceeds the 25 MB limit.`);
      event.target.value = "";
      return;
    }

    setSelectedFiles((previous) => [...previous, ...files]);
    event.target.value = "";
    setMenuOpen(false);
  };

  const removeFile = (index: number) => {
    setSelectedFiles((previous) =>
      previous.filter((_, i) => i !== index),
    );
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (disabled) return;

    const files = Array.from(event.dataTransfer.files);

    setError("");

    const invalidFile = files.find(
      (file) => file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setError(`${invalidFile.name} exceeds the 25 MB limit.`);
      return;
    }

    setSelectedFiles((previous) => [...previous, ...files]);
  };

  const handleMessageChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setMessage(event.target.value);
    setError("");

    event.target.style.height = "auto";
    event.target.style.height =
      `${Math.min(event.target.scrollHeight, 144)}px`;
  };

  const handleSend = () => {
    const content = message.trim();

    if (disabled || (!content && selectedFiles.length === 0)) {
      return;
    }

    onSend(content, selectedFiles);

    setMessage("");
    setSelectedFiles([]);
    setError("");

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  return (
    <div
      className={styles.composerArea}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <div className={styles.composerGlowLeft} />
      <div className={styles.composerGlowRight} />

      <div className={styles.composer}>
        {/* Selected attachments */}
        {selectedFiles.length > 0 && (
          <div className={styles.filePreviewContainer}>
            {selectedFiles.map((file, index) => {
              const type = getAttachmentType(file);

              return (
                <div
                  key={`${file.name}-${index}`}
                  className={styles.filePreview}
                >
                  <span className={styles.fileIcon}>
                    {type === "IMAGE"
                      ? "🖼️"
                      : type === "VIDEO"
                        ? "🎬"
                        : "📄"}
                  </span>

                  <div className={styles.fileInfo}>
                    <p className={styles.fileName}>
                      {file.name}
                    </p>

                    <p className={styles.fileDetails}>
                      {type} · {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    disabled={disabled}
                    aria-label={`Remove ${file.name}`}
                    className={styles.removeFileButton}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Message writing area */}
        <div className={styles.composerRow}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setMenuOpen((previous) => !previous)}
            aria-label="Open attachment menu"
            aria-expanded={menuOpen}
            className={styles.actionButton}
          >
            +
          </button>

          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleMessageChange}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                handleSend();
              }
            }}
            placeholder="Write something meaningful..."
            rows={1}
            disabled={disabled}
            className={styles.textarea}
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={
              disabled ||
              (!message.trim() && selectedFiles.length === 0)
            }
            aria-label="Send message"
            className={styles.sendButton}
          >
            ↑
          </button>
        </div>

        {/* Attachment menu */}
        {menuOpen && (
          <div className={styles.attachmentMenu}>
            <p className={styles.menuTitle}>
              Share something
            </p>

            <button
              type="button"
              disabled={disabled}
              onClick={() => imageVideoRef.current?.click()}
              className={styles.menuItem}
            >
              <span className={styles.menuIcon}>🌄</span>
              <span>
                <span className={styles.menuItemTitle}>
                  Photos & Videos
                </span>
                <span className={styles.menuItemDescription}>
                  Share visual moments
                </span>
              </span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => documentRef.current?.click()}
              className={styles.menuItem}
            >
              <span className={styles.menuIcon}>📄</span>
              <span>
                <span className={styles.menuItemTitle}>
                  Documents
                </span>
                <span className={styles.menuItemDescription}>
                  PDF, Word, Excel and more
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Hidden file inputs */}
        <input
          ref={imageVideoRef}
          type="file"
          multiple
          accept="image/*,video/*"
          hidden
          onChange={handleFileSelect}
        />

        <input
          ref={documentRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
          hidden
          onChange={handleFileSelect}
        />

        {/* Error */}
        {error && (
          <p className={styles.errorMessage}>
            {error}
          </p>
        )}

        {/* Bottom toolbar */}
        <div className={styles.composerFooter}>
          <div className={styles.brandLabel}>
            <span>✦</span>
            <span>WorkSphere Messenger</span>
          </div>

          <span className={styles.keyboardHint}>
            ENTER TO SEND · SHIFT + ENTER FOR NEW LINE
          </span>
        </div>
      </div>
    </div>
  );
}
