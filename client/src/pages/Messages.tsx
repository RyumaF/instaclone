import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Edit, ArrowLeft } from "lucide-react";
import { Link, useParams } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

export default function Messages() {
  const { conversationId: convIdParam } = useParams<{ conversationId: string }>();
  const { user, isAuthenticated } = useAuth();
  const [activeConvId, setActiveConvId] = useState<number | null>(
    convIdParam ? parseInt(convIdParam) : null
  );
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();

  const { data: conversations, isLoading: convsLoading } = trpc.messages.getConversations.useQuery(
    undefined,
    { enabled: isAuthenticated, refetchInterval: 5000 }
  );

  const { data: messages, isLoading: msgsLoading } = trpc.messages.getMessages.useQuery(
    { conversationId: activeConvId! },
    { enabled: !!activeConvId, refetchInterval: 3000 }
  );

  const sendMessage = trpc.messages.send.useMutation({
    onSuccess: () => {
      setMessageInput("");
      utils.messages.getMessages.invalidate({ conversationId: activeConvId! });
      utils.messages.getConversations.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConvId) return;
    sendMessage.mutate({ conversationId: activeConvId, content: messageInput.trim() });
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-lg font-semibold">Log in to view messages</p>
        <a href={getLoginUrl()}>
          <Button>Log in</Button>
        </a>
      </div>
    );
  }

  const activeConversation = conversations?.find((c) => c.id === activeConvId);

  return (
    <div className="flex h-screen border-l border-border">
      {/* Conversation list */}
      <div
        className={`${
          activeConvId ? "hidden md:flex" : "flex"
        } flex-col w-full md:w-[350px] border-r border-border flex-shrink-0`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h1 className="font-semibold text-lg">{user?.username || user?.name}</h1>
          <button className="hover:opacity-70">
            <Edit className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          <button className="flex-1 py-3 text-sm font-semibold border-b-2 border-foreground">
            Messages
          </button>
          <button className="flex-1 py-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
            Requests
          </button>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {convsLoading ? (
            <div className="space-y-1 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3">
                  <div className="skeleton w-14 h-14 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-24 rounded" />
                    <div className="skeleton h-3 w-40 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : conversations?.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="w-16 h-16 rounded-full border-2 border-foreground flex items-center justify-center mb-4">
                <Send className="w-8 h-8" />
              </div>
              <h2 className="font-semibold text-xl mb-2">Your messages</h2>
              <p className="text-muted-foreground text-sm">
                Send a message to start a conversation.
              </p>
            </div>
          ) : (
            conversations?.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`w-full flex items-center gap-3 p-4 hover:bg-secondary transition-colors text-left ${
                  activeConvId === conv.id ? "bg-secondary" : ""
                }`}
              >
                <Avatar className="w-14 h-14 flex-shrink-0">
                  <AvatarImage src={conv.otherUser?.avatarUrl || undefined} />
                  <AvatarFallback>
                    {(conv.otherUser?.username || conv.otherUser?.name || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${conv.unreadCount > 0 ? "font-semibold" : ""}`}>
                    {conv.otherUser?.username || conv.otherUser?.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {conv.lastMessage?.content || "Start a conversation"}
                    {conv.lastMessage && (
                      <span className="ml-1">
                        · {formatDistanceToNow(new Date(conv.lastMessage.createdAt), { addSuffix: false })}
                      </span>
                    )}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat view */}
      <div className={`${activeConvId ? "flex" : "hidden md:flex"} flex-1 flex-col`}>
        {activeConvId && activeConversation ? (
          <>
            {/* Chat header */}
            <div className="flex items-center gap-4 px-6 py-4 border-b border-border flex-shrink-0">
              <button
                className="md:hidden hover:opacity-70"
                onClick={() => setActiveConvId(null)}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <Link href={`/${activeConversation.otherUser?.username || activeConversation.otherUser?.id}`}>
                <div className="flex items-center gap-3 cursor-pointer">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={activeConversation.otherUser?.avatarUrl || undefined} />
                    <AvatarFallback>
                      {(activeConversation.otherUser?.username || activeConversation.otherUser?.name || "U").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-sm">
                      {activeConversation.otherUser?.username || activeConversation.otherUser?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">Active now</p>
                  </div>
                </div>
              </Link>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
              {msgsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-border border-t-foreground rounded-full animate-spin" />
                </div>
              ) : messages?.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <Avatar className="w-20 h-20 mb-4">
                    <AvatarImage src={activeConversation.otherUser?.avatarUrl || undefined} />
                    <AvatarFallback className="text-2xl">
                      {(activeConversation.otherUser?.username || "U").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="font-semibold">
                    {activeConversation.otherUser?.username || activeConversation.otherUser?.name}
                  </p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Start a conversation
                  </p>
                </div>
              ) : (
                messages?.map((msg) => {
                  const isMine = msg.senderId === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm ${
                          isMine
                            ? "bg-blue-500 text-white rounded-br-sm"
                            : "bg-secondary text-foreground rounded-bl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message input */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-3 px-4 py-4 border-t border-border flex-shrink-0"
            >
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Message..."
                className="flex-1 rounded-full bg-secondary border-none"
              />
              {messageInput.trim() && (
                <button
                  type="submit"
                  disabled={sendMessage.isPending}
                  className="text-blue-500 font-semibold text-sm hover:text-blue-600 transition-colors disabled:opacity-50"
                >
                  Send
                </button>
              )}
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-20 h-20 rounded-full border-2 border-foreground flex items-center justify-center mb-4">
              <Send className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Your messages</h2>
            <p className="text-muted-foreground text-sm mb-4">
              Send private photos and messages to a friend or group.
            </p>
            <Button>Send message</Button>
          </div>
        )}
      </div>
    </div>
  );
}
