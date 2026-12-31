
"use client";

import { useRef, useState } from "react";

export type AttachmentType = "IMAGE" | "VIDEO" | "DOCUMENT";

interface MessageInputProps {
  onSend: (content: string, files: File[]) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

function getAttachmentType(file: File): AttachmentType {
  if (file.type.startsWith("image/")) {
    return "IMAGE";
  }

  if (file.type.startsWith("video/")) {
    return "VIDEO";
  }

  return "DOCUMENT";
}

export default function MessageInput({
  onSend,
  disabled = false,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Employee selects files
  const handleFileSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);

    setError("");

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} exceeds the 25 MB limit.`);
        event.target.value = "";
        return;
      }
    }

    setSelectedFiles((previousFiles) => [
      ...previousFiles,
      ...files,
    ]);

    // Allows selecting the same file again later
    event.target.value = "";
  };

  // 2. Remove selected attachment
  const removeFile = (index: number) => {
    setSelectedFiles((previousFiles) =>
      previousFiles.filter((_, i) => i !== index),
    );

    setError("");
  };

  // 3. Send text and attachments to parent component
  const handleSend = () => {
    const content = message.trim();

    if (!content && selectedFiles.length === 0) {
      return;
    }

    onSend(content, selectedFiles);

    setMessage("");
    setSelectedFiles([]);
    setError("");
  };

  return (
    <div className="border-t border-gray-200 bg-white p-4">

      {/* Selected attachment previews */}
      {selectedFiles.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">

          {selectedFiles.map((file, index) => {
            const type = getAttachmentType(file);

            return (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-3 rounded-lg border border-gray-200 bg-[#FFFDF7] p-3"
              >
                <span className="text-2xl">
                  {type === "IMAGE"
                    ? "🖼️"
                    : type === "VIDEO"
                      ? "🎬"
                      : "📄"}
                </span>

                <div className="min-w-0">
                  <p className="max-w-40 truncate text-sm font-medium">
                    {file.name}
                  </p>

                  <p className="text-xs text-gray-500">
                    {type} · {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  disabled={disabled}
                  className="text-red-500 hover:text-red-700"
                  aria-label={`Remove ${file.name}`}
                >
                  ✕
                </button>
              </div>
            );
          })}

        </div>
      )}

      {/* Message input */}
      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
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
        placeholder="Write your message..."
        rows={2}
        disabled={disabled}
        className="w-full resize-none rounded-lg border border-gray-200 p-3 outline-none focus:border-[#F5C518] disabled:opacity-50"
      />

      {/* Error message */}
      {error && (
        <p className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}

      {/* Bottom toolbar */}
      <div className="mt-3 flex items-center justify-between">

        <div className="flex items-center gap-3">

          {/* Attachment button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
          >
            📎 Attach
          </button>

          {/* Hidden file picker */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip"
            onChange={handleFileSelect}
          />

          <span className="text-xs text-gray-400">
            Images · Videos · Documents
          </span>

        </div>

        {/* Send button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={
            disabled ||
            (!message.trim() && selectedFiles.length === 0)
          }
          className="rounded-lg bg-[#F5C518] px-6 py-2 font-semibold text-[#292929] hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>

      </div>
    </div>
  );
}
