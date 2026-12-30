
"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getMyConversations,
  searchEmployees,
  createDirectConversation,
  type Conversation,
  type SearchEmployee,
} from "../services/messaging.service";

export default function MessagingLayout() {
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);

  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const [search, setSearch] = useState("");

  const [employeeResults, setEmployeeResults] = useState<SearchEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchingEmployees, setSearchingEmployees] = useState(false);
  const [openingUserId, setOpeningUserId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");

  // 1. Get logged-in employee ID.
  useEffect(() => {
    try {
      const storedUser = sessionStorage.getItem("user");

      if (storedUser) {
        const userData = JSON.parse(storedUser);

        const userId =
          userData.id ?? userData.data?.user?.id;

        if (userId) {
          setCurrentUserId(Number(userId));
        }
      }
    } catch {
      console.error("Unable to read logged-in user information.");
    }
  }, []);

  // 2. Fetch existing conversations.
  useEffect(() => {
    let active = true;

    async function loadConversations() {
      try {
        setLoading(true);
        setError("");

        const data = await getMyConversations();

        if (active) {
          setConversations(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load conversations.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadConversations();

    return () => {
      active = false;
    };
  }, []);

  // 3. Get conversation name.
  function getConversationName(conversation: Conversation) {
    if (conversation.type === "GROUP") {
      return conversation.name || "Unnamed Group";
    }

    const otherMember = conversation.members.find(
      (member) => member.userId !== currentUserId,
    );

    return otherMember?.user.username || "Direct Conversation";
  }

  // 4. Search existing conversations.
  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return conversations.filter((conversation) =>
      getConversationName(conversation)
        .toLowerCase()
        .includes(query),
    );
  }, [conversations, search, currentUserId]);

  // 5. Search registered employees.
  useEffect(() => {
    const query = search.trim();

    let active = true;

    if (query.length < 2) {
      setEmployeeResults([]);
      setSearchingEmployees(false);
      setSearchError("");
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchingEmployees(true);
        setSearchError("");

        const results = await searchEmployees(query);

        if (active) {
          setEmployeeResults(results);
        }
      } catch (err) {
        if (active) {
          setEmployeeResults([]);
          setSearchError(
            err instanceof Error
              ? err.message
              : "Unable to search employees.",
          );
        }
      } finally {
        if (active) {
          setSearchingEmployees(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  // 6. Remove employees who already have a direct conversation.
  const newChatResults = useMemo(() => {
    return employeeResults.filter((employee) => {
      const existingConversation = conversations.some(
        (conversation) =>
          conversation.type === "DIRECT" &&
          conversation.members.some(
            (member) => member.userId === employee.id,
          ),
      );

      return !existingConversation;
    });
  }, [employeeResults, conversations]);

  // 7. Open an existing conversation.
  function openExistingConversation(conversation: Conversation) {
    setSelectedConversation(conversation);
  }

  // 8. Open an existing conversation or create a new one.
  async function openEmployeeChat(employee: SearchEmployee) {
    try {
      setOpeningUserId(employee.id);
      setSearchError("");

      // Backend returns existing conversation if one exists.
      const conversation = await createDirectConversation(employee.id);

      setConversations((previous) => {
        const alreadyExists = previous.some(
          (item) => item.id === conversation.id,
        );

        if (alreadyExists) {
          return previous.map((item) =>
            item.id === conversation.id ? conversation : item,
          );
        }

        return [conversation, ...previous];
      });

      setSelectedConversation(conversation);

      // Clear search after opening chat.
      setSearch("");
      setEmployeeResults([]);
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : "Unable to open conversation.",
      );
    } finally {
      setOpeningUserId(null);
    }
  }

  // 9. Format message time.
  function formatTime(date?: string) {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="h-[calc(100vh-80px)] min-h-[500px] bg-white text-[#292929] p-3 md:p-5">

      <div className="h-full flex overflow-hidden rounded-2xl border border-[#eee9dc] shadow-sm">

        {/* LEFT SIDEBAR */}
        <aside className="w-full md:w-[340px] shrink-0 flex flex-col border-r border-[#eee9dc] bg-[#fffdf7]">

          {/* HEADER */}
          <div className="p-5 border-b border-[#eee9dc]">

            <div className="flex justify-between items-center mb-4">

              <div>
                <h1 className="text-2xl font-bold">
                  Messages
                </h1>

                <p className="text-sm text-gray-500 mt-1">
                  Your conversations
                </p>
              </div>

              <div className="w-11 h-11 rounded-full bg-[#F5C518] flex items-center justify-center text-xl">
                ✉
              </div>

            </div>

            {/* SEARCH BAR */}
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employees or conversations..."
              className="w-full rounded-xl border border-[#eee9dc] bg-white px-4 py-3 text-sm outline-none focus:border-[#F5C518] focus:ring-2 focus:ring-[#F5C518]/20"
            />

            <p className="text-[11px] text-gray-400 mt-2">
              Search by employee username (minimum 2 characters).
            </p>

          </div>

          {/* SIDEBAR CONTENT */}
          <div className="flex-1 overflow-y-auto p-3">

            {loading && (
              <p className="text-center text-sm text-gray-500 py-8">
                Loading conversations...
              </p>
            )}

            {!loading && error && (
              <div className="text-center py-8">

                <p className="text-sm text-red-600 mb-3">
                  {error}
                </p>

                <button
                  onClick={() => window.location.reload()}
                  className="text-sm font-semibold underline"
                >
                  Try again
                </button>

              </div>
            )}

            {!loading && !error && (
              <>

                {/* EXISTING CONVERSATIONS */}
                <div className="mb-3">

                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2 mb-2">
                    Existing Conversations
                  </h2>

                  {filteredConversations.length === 0 ? (

                    <p className="text-sm text-gray-400 px-2 py-3">
                      {search
                        ? "No existing conversation found."
                        : "No conversations yet."}
                    </p>

                  ) : (

                    filteredConversations.map((conversation) => {

                      const latestMessage =
                        conversation.messages?.[0];

                      const isSelected =
                        selectedConversation?.id === conversation.id;

                      const name =
                        getConversationName(conversation);

                      return (

                        <button
                          key={conversation.id}
                          onClick={() =>
                            openExistingConversation(conversation)
                          }
                          className={`w-full flex items-center gap-3 p-3 mb-2 rounded-xl text-left transition-colors ${
                            isSelected
                              ? "bg-[#FFF1B8]"
                              : "hover:bg-[#fff5d6]"
                          }`}
                        >

                          <div className="w-11 h-11 shrink-0 rounded-full bg-[#F5C518] flex items-center justify-center font-bold text-[#292929]">
                            {name.charAt(0).toUpperCase()}
                          </div>

                          <div className="flex-1 min-w-0">

                            <div className="flex justify-between gap-2">

                              <h3 className="font-semibold text-sm truncate">
                                {name}
                              </h3>

                              <span className="text-[10px] text-gray-500 shrink-0">
                                {formatTime(latestMessage?.createdAt)}
                              </span>

                            </div>

                            <p className="text-xs text-gray-500 truncate mt-1">
                              {latestMessage?.content ||
                                "Start a conversation"}
                            </p>

                          </div>

                        </button>

                      );
                    })

                  )}

                </div>

                {/* NEW EMPLOYEE RESULTS */}
                {search.trim().length >= 2 && (

                  <div className="border-t border-[#eee9dc] pt-4 mt-4">

                    <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2 mb-3">
                      Start a New Chat
                    </h2>

                    {searchingEmployees && (
                      <p className="text-sm text-gray-500 px-2 py-3">
                        Searching employees...
                      </p>
                    )}

                    {!searchingEmployees && searchError && (
                      <p className="text-sm text-red-600 px-2 py-3">
                        {searchError}
                      </p>
                    )}

                    {!searchingEmployees &&
                      !searchError &&
                      newChatResults.length === 0 && (

                        <p className="text-sm text-gray-400 px-2 py-3">
                          {employeeResults.length > 0
                            ? "All matching employees already have conversations."
                            : "No new employees found."}
                        </p>

                      )}

                    {!searchingEmployees &&
                      !searchError &&
                      newChatResults.map((employee) => (

                        <button
                          key={employee.id}
                          disabled={openingUserId !== null}
                          onClick={() => openEmployeeChat(employee)}
                          className="w-full flex items-center gap-3 p-3 mb-2 rounded-xl text-left hover:bg-[#fff5d6] transition-colors disabled:opacity-50"
                        >

                          <div className="w-11 h-11 shrink-0 rounded-full bg-[#FFF1B8] flex items-center justify-center font-bold text-[#292929]">
                            {employee.username
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div className="flex-1 min-w-0">

                            <h3 className="font-semibold text-sm truncate">
                              {employee.username}
                            </h3>

                            <p className="text-xs text-gray-500 mt-1 truncate">
                              {employee.designation ||
                                employee.department ||
                                "Employee"}
                            </p>

                          </div>

                          <span className="text-xs font-semibold text-[#292929] shrink-0">
                            {openingUserId === employee.id
                              ? "Opening..."
                              : "+ Chat"}
                          </span>

                        </button>

                      ))}

                  </div>

                )}

              </>
            )}

          </div>

        </aside>

        {/* RIGHT CHAT AREA */}
        <section className="hidden md:flex flex-1 flex-col items-center justify-center bg-white text-center p-8">

          {selectedConversation ? (

            <div className="max-w-md">

              <div className="w-20 h-20 mx-auto rounded-full bg-[#FFF1B8] flex items-center justify-center text-3xl mb-5">
                💬
              </div>

              <h2 className="text-xl font-bold">
                {getConversationName(selectedConversation)}
              </h2>

              <p className="text-sm text-gray-500 mt-2">
                Conversation selected successfully.
              </p>

              <p className="text-xs text-gray-400 mt-3">
                Conversation ID: {selectedConversation.id}
              </p>

            </div>

          ) : (

            <div className="max-w-md">

              <div className="w-20 h-20 mx-auto rounded-full bg-[#FFF1B8] flex items-center justify-center text-3xl mb-5">
                ✉
              </div>

              <h2 className="text-2xl font-bold">
                Welcome to WorkSphere Messages
              </h2>

              <p className="text-gray-500 text-sm mt-3">
                Select a conversation from the sidebar
                or search for an employee to start a new chat.
              </p>

            </div>

          )}

        </section>

      </div>

    </main>
  );
}

