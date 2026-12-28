import { useState, useRef, useEffect, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  MessageSquare,
  Send,
  Plus,
  Search,
  GraduationCap,
  FileText,
  ExternalLink,
  ChevronRight,
  Flame,
  ArrowLeft,
  QrCode,
  ScanLine,
  Check,
  CheckCheck,
  UserPlus,
  Sparkles,
  BookOpen,
  X,
  Share2,
  Clock,
  MoreVertical,
  Upload,
  Bot,
  Copy,
  Trash2,
  Edit2,
  CornerUpLeft,
  Pin,
  Archive,
  VolumeX,
  Volume2,
  Ban,
  ShieldAlert,
  Swords,
  Camera,
  Mic,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AiMessageRenderer } from "@/components/ai-message-renderer";
import { AnimatedSearchText, useAnimatedSearch } from "@/components/animated-search-placeholder";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/lib/profile";
import {
  getStudentConversationsServerFn,
  getDirectMessagesServerFn,
  sendDirectMessageServerFn,
  getStudyGroupsServerFn,
  createStudyGroupServerFn,
  getGroupMessagesServerFn,
  sendGroupMessageServerFn,
  searchPeersServerFn,
  getOrCreatePeerConversationServerFn,
  getMaterialsForChatServerFn,
  updateStreakServerFn,
  editDirectMessageServerFn,
  deleteDirectMessageServerFn,
  editGroupMessageServerFn,
  deleteGroupMessageServerFn,
  addMemberToStudyGroupServerFn,
  markDirectMessagesReadServerFn,
} from "@/lib/community.functions";
import { askBossAiServerFn } from "@/lib/ai/study-assistant.functions";
import { subscribeToChatChannel, broadcastChatMessage } from "@/lib/supabase-realtime";
import { sendDeviceNotification } from "@/lib/notifications";
import { StudentQrModal } from "@/components/student-qr-modal";
import { QrScannerModal } from "@/components/qr-scanner-modal";

import { HostBattleModal } from "@/components/battle/host-battle-modal";
import { BattleLobbyCard } from "@/components/battle/battle-lobby-card";
import { BattleArenaModal } from "@/components/battle/battle-arena-modal";
import { cn } from "@/lib/utils";

function peerMedia(
  content: string,
): { text: string; id: string; title: string; mime: string } | null {
  if (!content?.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(content);
    const media = parsed?.syllabossAttachment;
    if (!media || typeof media.id !== "string" || !/^[a-f0-9-]{36}$/i.test(media.id)) return null;
    return {
      id: media.id,
      text: String(parsed.text || ""),
      title: String(media.title || "Attachment"),
      mime: String(media.mime || ""),
    };
  } catch {
    return null;
  }
}
function peerReply(content: string): { text: string; sender: string; preview: string } | null {
  try {
    const value = JSON.parse(content);
    const reply = value.syllabossReply;
    return reply && typeof value.text === "string"
      ? {
          text: value.text,
          sender: String(reply.sender || "Student"),
          preview: String(reply.preview || ""),
        }
      : null;
  } catch {
    return null;
  }
}

function PeerMediaAttachment({ media }: { media: NonNullable<ReturnType<typeof peerMedia>> }) {
  const { getToken } = useAuth();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const audio = media.mime.startsWith("audio/");
  async function load() {
    setBusy(true);
    setError("");
    try {
      const token = await getToken();
      const response = await fetch("/api/study-media?id=" + encodeURIComponent(media.id), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error();
      setUrl(URL.createObjectURL(await response.blob()));
    } catch {
      setError("Could not open this attachment. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      {media.text && (
        <AiMessageRenderer
          content={media.text}
          className="text-inherit [&_p]:text-inherit [&_p]:whitespace-pre-wrap"
        />
      )}
      {url ? (
        audio ? (
          <audio className="max-w-full" controls src={url} />
        ) : (
          <a className="underline" href={url} download={media.title}>
            Download {media.title}
          </a>
        )
      ) : (
        <button
          type="button"
          className="rounded-lg border border-current/25 px-3 py-2 text-left text-xs font-medium"
          onClick={load}
          disabled={busy}
        >
          {busy ? "Loading…" : audio ? "Load voice note" : "Open " + media.title}
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
export const Route = createFileRoute("/_authenticated/dashboard/community")({
  head: () => ({
    meta: [
      { title: "Peers & Student Study Chats — Syllaboss" },
      {
        name: "description",
        content:
          "Chat with peers, create study groups, mention Boss AI, and share academic materials.",
      },
    ],
  }),
  component: CommunityPage,
});

type ChatType = "peer" | "group";

interface ActiveChat {
  type: ChatType;
  id: string; // conversationId for peer, groupId for group
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  peerId?: string;
  memberCount?: number;
}

export function CommunityPage() {
  const { user, getToken } = useAuth();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const [showLatestMessage, setShowLatestMessage] = useState(false);
  const composerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const chatCameraInputRef = useRef<HTMLInputElement>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);

  // Navigation & View States
  const [activeChat, setActiveChat] = useState<ActiveChat | null>(null);
  const [chatTab, setChatTab] = useState<"all" | "direct" | "groups">("direct");
  const [searchQuery, setSearchQuery] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [isAttachPickerOpen, setIsAttachPickerOpen] = useState(false);
  const [chatAttachment, setChatAttachment] = useState<{
    id: string;
    title: string;
    mime: string;
    bytes: number;
  } | null>(null);
  const [isUploadingChatAttachment, setIsUploadingChatAttachment] = useState(false);
  const [isRecordingVoiceNote, setIsRecordingVoiceNote] = useState(false);
  const [voiceRecordingSeconds, setVoiceRecordingSeconds] = useState(0);
  const [materialSearch, setMaterialSearch] = useState("");

  // Telegram Features: Reply & Edit States
  const [replyingToMessage, setReplyingToMessage] = useState<any | null>(null);
  const [editingMessage, setEditingMessage] = useState<any | null>(null);
  const [selectedMessageForMenu, setSelectedMessageForMenu] = useState<any | null>(null);

  // Telegram Features: Pinned, Archived, Muted, Blocked Lists
  const [pinnedChatIds, setPinnedChatIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("syllaboss_pinned_chats") || "[]");
    } catch {
      return [];
    }
  });

  const [archivedChatIds, setArchivedChatIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("syllaboss_archived_chats") || "[]");
    } catch {
      return [];
    }
  });

  const [blockedPeerIds, setBlockedPeerIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("syllaboss_blocked_peers") || "[]");
    } catch {
      return [];
    }
  });

  const [mutedChatIds, setMutedChatIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("syllaboss_muted_chats") || "[]");
    } catch {
      return [];
    }
  });

  // Long-pressed chat in sidebar for Telegram options
  const [chatForContextMenu, setChatForContextMenu] = useState<any | null>(null);

  // Modals
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isNewDirectChatOpen, setIsNewDirectChatOpen] = useState(false);
  const [isAttachMaterialOpen, setIsAttachMaterialOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [addMemberSearch, setAddMemberSearch] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState<{
    id: string;
    title: string;
    course: string;
  } | null>(null);

  // Study Battle States
  const [isHostBattleOpen, setIsHostBattleOpen] = useState(false);
  const [activeBattleIdForArena, setActiveBattleIdForArena] = useState<string | null>(null);
  const [battleArenaRole, setBattleArenaRole] = useState<"fighter" | "spectator">("fighter");

  // New Group Form
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [newGroupCourse, setNewGroupCourse] = useState("");

  // Direct Peer Search
  const [peerSearchQuery, setPeerSearchQuery] = useState("");
  const mainSearch = useAnimatedSearch({
    value: searchQuery,
    placeholder: "Search @username or group",
    suggestions: [
      "Search @username or group",
      "Try “@kemi” or “MTH 101”",
      "Find a study group by course",
      "Search coursemates and groups",
    ],
  });
  const addMemberSearchState = useAnimatedSearch({
    value: addMemberSearch,
    placeholder: "Search peers by name or @username...",
    suggestions: [
      "Search peers by name or @username...",
      "Try “@tunde” or “Ada”",
      "Find a coursemate by username",
    ],
  });
  const peerSearchState = useAnimatedSearch({
    value: peerSearchQuery,
    placeholder: "Search @username...",
    suggestions: ["Search @username...", "Try “@chidi”", "Find a coursemate to chat with"],
  });
  const materialSearchState = useAnimatedSearch({
    value: materialSearch,
    placeholder: "Search title, course or school",
    suggestions: [
      "Search title, course or school",
      "Try “CHM 102” or “Organic chemistry”",
      "Find “MTH 101 calculus notes”",
      "Search by title, course code or school",
    ],
  });

  // Mobile detection
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => {
      setIsMobile(typeof window !== "undefined" && window.innerWidth < 768);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Swipe-to-reply gesture tracking
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Save pinned, archived, blocked to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("syllaboss_pinned_chats", JSON.stringify(pinnedChatIds));
    } catch {}
  }, [pinnedChatIds]);

  useEffect(() => {
    try {
      localStorage.setItem("syllaboss_archived_chats", JSON.stringify(archivedChatIds));
    } catch {}
  }, [archivedChatIds]);

  useEffect(() => {
    try {
      localStorage.setItem("syllaboss_blocked_peers", JSON.stringify(blockedPeerIds));
    } catch {}
  }, [blockedPeerIds]);

  // 1. Fetch 1-on-1 Direct Conversations
  const {
    data: directConversations = [],
    refetch: refetchConversations,
    isPending: inboxLoading,
    isError: inboxError,
  } = useQuery({
    queryKey: ["direct-conversations", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      if (!user) return [];
      return await getStudentConversationsServerFn({ data: { userId: user.id } });
    },
    refetchInterval: 4000,
  });

  // 2. Fetch Study Groups (Exclude any dummy placeholder groups per requirement)
  const {
    data: rawStudyGroups = [],
    refetch: refetchGroups,
    isPending: groupsLoading,
    isError: groupsError,
  } = useQuery({
    queryKey: ["study-groups", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      return await getStudyGroupsServerFn({ data: { userId: user?.id } });
    },
    refetchInterval: 15000,
  });

  // Requirement: Remove dummy groups that were previously there
  const studyGroups = useMemo(() => {
    return rawStudyGroups.filter((g: any) => {
      const name = (g.name || "").toLowerCase();
      // Filter out test/dummy names
      if (name.includes("dummy") || name.includes("placeholder") || name === "test group") {
        return false;
      }
      return true;
    });
  }, [rawStudyGroups]);

  // 3. Search Peers for New Direct Chat
  const { data: searchedPeers = [], isFetching: isSearchingPeers } = useQuery({
    queryKey: ["search-peers", peerSearchQuery, user?.id],
    enabled: Boolean(user?.id && peerSearchQuery.trim().length >= 1),
    queryFn: async () => {
      return await searchPeersServerFn({
        data: { query: peerSearchQuery.trim(), currentUserId: user?.id },
      });
    },
  });

  // Search Peers for Add-Member-to-Group Modal
  const { data: addMemberCandidates = [], isFetching: isSearchingAddMembers } = useQuery({
    queryKey: ["search-add-members", addMemberSearch, user?.id],
    enabled: Boolean(user?.id && addMemberSearch.trim().length >= 1),
    queryFn: async () => {
      return await searchPeersServerFn({
        data: { query: addMemberSearch.trim(), currentUserId: user?.id },
      });
    },
  });

  // 4. Fetch Available Materials for Attachment Picker
  const { data: availableMaterials = [] } = useQuery({
    queryKey: ["materials-for-chat"],
    enabled: isAttachMaterialOpen,
    queryFn: async () => {
      return await getMaterialsForChatServerFn();
    },
  });
  const normalizedMaterialSearch = materialSearch.trim().toLowerCase();
  const filteredChatMaterials = availableMaterials.filter((material: any) => {
    return (
      !normalizedMaterialSearch ||
      [material.title, material.course, material.course_code, material.institution].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(normalizedMaterialSearch),
      )
    );
  });

  // 5. Active Chat Messages Query
  const isDirect = activeChat?.type === "peer";
  const { data: directRequest, refetch: refreshDirectRequest } = useQuery({
    queryKey: ["direct-request", activeChat?.id],
    enabled: isDirect && Boolean(activeChat?.id),
    refetchInterval: 5000,
    queryFn: async () => {
      const token = await getToken();
      const response = await fetch(
        `/api/mobile?resource=direct-request&thread=${encodeURIComponent(activeChat!.id)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      if (!response.ok) throw new Error("Message request unavailable.");
      return (await response.json()).requestState as string;
    },
  });
  const { data: chatMessages = [], refetch: refetchActiveMessages } = useQuery({
    queryKey: [isDirect ? "direct-messages" : "group-messages", activeChat?.id],
    enabled: Boolean(activeChat?.id),
    refetchInterval: 3000,
    queryFn: async () => {
      if (!activeChat) return [];
      if (activeChat.type === "peer") {
        return await getDirectMessagesServerFn({ data: { conversationId: activeChat.id } });
      } else {
        return await getGroupMessagesServerFn({ data: { groupId: activeChat.id } });
      }
    },
  });

  const lastUnread =
    isDirect &&
    chatMessages.find(
      (message) => "sender_id" in message && message.sender_id !== user?.id && !message.is_read,
    );
  useEffect(() => {
    if (!lastUnread || !activeChat?.id || !user?.id || !document.hasFocus() || showLatestMessage)
      return;
    void markDirectMessagesReadServerFn({
      data: { conversationId: activeChat.id, readerUserId: user.id },
    })
      .then(() => Promise.all([refetchActiveMessages(), refetchConversations()]))
      .catch(() => {});
  }, [
    lastUnread,
    activeChat?.id,
    user?.id,
    refetchActiveMessages,
    refetchConversations,
    showLatestMessage,
  ]);

  const hasInitializedDesktopChatRef = useRef(false);

  // Default selection on desktop ONLY
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isDesktop = window.innerWidth >= 768;
    if (!isDesktop) return;

    if (!hasInitializedDesktopChatRef.current && !activeChat) {
      if (directConversations.length > 0) {
        const first = directConversations[0];
        if (first) {
          setActiveChat({
            type: "peer",
            id: first.id,
            title: `@${first.peer.username || "student"}`,
            subtitle: `@${first.peer.username}`,
            avatarUrl: first.peer.avatar_url,
            peerId: first.peer.id,
          });
          hasInitializedDesktopChatRef.current = true;
        }
      } else if (studyGroups.length > 0) {
        const first = studyGroups[0];
        if (first) {
          setActiveChat({
            type: "group",
            id: first.id,
            title: first.name,
            subtitle: `${first.member_count} members`,
            memberCount: first.member_count,
          });
          hasInitializedDesktopChatRef.current = true;
        }
      }
    }
  }, [directConversations, studyGroups]);

  // Supabase Realtime Subscription for active chat
  useEffect(() => {
    if (!activeChat?.id) return;

    const channel = subscribeToChatChannel(activeChat.id, () => {
      refetchActiveMessages();
      refetchConversations();
    });

    return () => {
      channel.unsubscribe();
    };
  }, [activeChat?.id]);

  // Auto-scroll messages
  useEffect(() => {
    if (!showLatestMessage) {
      const el = messagesScrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [chatMessages]);

  // Start 1-on-1 Chat with peer
  async function startDirectChatWithPeer(peer: any) {
    if (!user) return;
    try {
      const res = await getOrCreatePeerConversationServerFn({
        data: { user1Id: user.id, user2Id: peer.id },
      });
      await refetchConversations();
      setActiveChat({
        type: "peer",
        id: res.id,
        title: `@${peer.username || "student"}`,
        subtitle: `@${peer.username}`,
        avatarUrl: peer.avatar_url,
        peerId: peer.id,
      });
      setIsNewDirectChatOpen(false);
      setPeerSearchQuery("");
      toast.success(`Chat started with @${peer.username}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to start direct chat");
    }
  }

  // Telegram Feature: Copy Message
  function handleCopyMessage(content: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(content);
      toast.success("Message copied to clipboard");
    }
    setSelectedMessageForMenu(null);
  }

  // Telegram Feature: Delete Message
  async function handleDeleteMessage(msgId: string) {
    if (!user || !activeChat) return;
    try {
      if (activeChat.type === "peer") {
        await deleteDirectMessageServerFn({ data: { messageId: msgId, userId: user.id } });
      } else {
        await deleteGroupMessageServerFn({ data: { messageId: msgId, userId: user.id } });
      }
      refetchActiveMessages();
      toast.success("Message deleted");
    } catch {
      toast.error("Failed to delete message");
    } finally {
      setSelectedMessageForMenu(null);
    }
  }

  // Telegram Feature: Edit Message within 10 Minutes
  function handleStartEditMessage(msg: any) {
    const createdAt = new Date(msg.created_at).getTime();
    const diffMins = (Date.now() - createdAt) / (1000 * 60);

    if (diffMins > 10) {
      toast.error("Messages can only be edited within 10 minutes of being sent.");
      setSelectedMessageForMenu(null);
      return;
    }

    setEditingMessage(msg);
    setMessageInput(msg.content);
    setSelectedMessageForMenu(null);
    if (composerTextareaRef.current) {
      composerTextareaRef.current.focus();
    }
  }

  // Telegram Feature: Add Member to Study Group
  async function handleAddMemberToGroup(peerId: string) {
    if (!activeChat || activeChat.type !== "group") return;
    try {
      await addMemberToStudyGroupServerFn({
        data: { groupId: activeChat.id, memberUserId: peerId },
      });
      await refetchGroups();
      setIsAddMemberOpen(false);
      setAddMemberSearch("");
      toast.success("Member added to study group!");
    } catch {
      toast.error("Failed to add member");
    }
  }

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("syllaboss-peer-chat", { detail: { active: Boolean(activeChat) } }),
    );
    return () =>
      window.dispatchEvent(new CustomEvent("syllaboss-peer-chat", { detail: { active: false } }));
  }, [activeChat?.id]);

  useEffect(() => {
    setMessageInput("");
    setSelectedMaterial(null);
    setChatAttachment(null);
    setReplyingToMessage(null);
    setEditingMessage(null);
  }, [activeChat?.id]);

  useEffect(() => {
    if (!isRecordingVoiceNote) return;
    const timer = window.setInterval(() => {
      setVoiceRecordingSeconds((seconds) => {
        if (seconds >= 119) {
          voiceRecorderRef.current?.stop();
          return 120;
        }
        return seconds + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecordingVoiceNote]);

  useEffect(
    () => () => {
      voiceRecorderRef.current?.stop();
      voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  // Send or Edit Message in Active Chat
  async function handleSendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    if (!user || !activeChat || (!messageInput.trim() && !selectedMaterial && !chatAttachment))
      return;

    // Handle Editing existing message
    if (editingMessage) {
      const newText = messageInput.trim();
      setEditingMessage(null);
      setMessageInput("");

      try {
        if (activeChat.type === "peer") {
          await editDirectMessageServerFn({
            data: { messageId: editingMessage.id, userId: user.id, newContent: newText },
          });
        } else {
          await editGroupMessageServerFn({
            data: { messageId: editingMessage.id, userId: user.id, newContent: newText },
          });
        }
        await refetchActiveMessages();
        toast.success("Message updated");
      } catch (err: any) {
        toast.error(err?.message || "Edit failed");
      }
      return;
    }

    // Handle Sending new message (with optional Telegram-style reply quote)
    let content = messageInput.trim();
    if (replyingToMessage) {
      const sender = replyingToMessage.sender_name || replyingToMessage.user_name || "Scholar";
      const quoteSnippet = (
        peerReply(replyingToMessage.content)?.text ?? replyingToMessage.content
      ).slice(0, 60);
      content = `[Replying to ${sender}: "${quoteSnippet}"]\n${content}`;
      setReplyingToMessage(null);
    }

    if (!content && selectedMaterial) {
      content = `Shared document: "${selectedMaterial.title}"`;
    }

    const matId = selectedMaterial?.id;
    const matTitle = selectedMaterial?.title;
    const matCourse = selectedMaterial?.course;
    const mediaId = chatAttachment?.id;

    setMessageInput("");
    setSelectedMaterial(null);
    setChatAttachment(null);
    if (composerTextareaRef.current) {
      composerTextareaRef.current.style.height = "auto";
    }

    try {
      if (mediaId) {
        const token = await getToken();
        if (!token) throw new Error("Sign in again to send this attachment.");
        const response = await fetch("/api/mobile", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: activeChat.type === "peer" ? "direct-message" : "group-message",
            ...(activeChat.type === "peer"
              ? { conversationId: activeChat.id }
              : { group: activeChat.id }),
            content,
            attachmentId: mediaId,
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Attachment could not be sent.");
        await broadcastChatMessage(activeChat.id, result.message);
      } else if (activeChat.type === "peer") {
        const newMsg = await sendDirectMessageServerFn({
          data: {
            conversationId: activeChat.id,
            senderId: user.id,
            content,
            materialId: matId,
          },
        });
        await broadcastChatMessage(activeChat.id, newMsg);
      } else {
        const newMsg = await sendGroupMessageServerFn({
          data: {
            groupId: activeChat.id,
            userId: user.id,
            userName: profile?.username ? `@${profile.username}` : "Student",
            userInstitution: profile?.institution || undefined,
            content,
            materialId: matId,
            materialTitle: matTitle,
            materialCourseCode: matCourse,
          },
        });
        await broadcastChatMessage(activeChat.id, newMsg);
      }

      await refetchActiveMessages();
      await refetchConversations();

      // Requirement: When Boss AI is tagged/mentioned in a message, it should reply!
      const isAiMentioned = /@(bossai|boss|ai)\b/i.test(content);
      if (isAiMentioned) {
        const aiPrompt = content.replace(/@(bossai|boss|ai)\b/gi, "").trim() || content;
        toast.loading("Boss AI is formulating an answer...", { id: "ai-peer-reply" });

        askBossAiServerFn({
          data: {
            userId: user.id,
            query: `A student in a peer study discussion tagged @BossAI: "${aiPrompt}". Please provide a helpful, concise academic answer. Do NOT use any emojis.`,
            taskType: "general",
          },
        })
          .then(async (aiRes) => {
            const cleanAiResponse = aiRes.response.replace(
              /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu,
              "",
            );
            const aiFormattedText = `**Boss AI**:\n${cleanAiResponse}`;

            if (activeChat.type === "peer") {
              const aiMsg = await sendDirectMessageServerFn({
                data: {
                  conversationId: activeChat.id,
                  senderId: user.id,
                  content: aiFormattedText,
                },
              });
              await broadcastChatMessage(activeChat.id, aiMsg);
            } else {
              const aiMsg = await sendGroupMessageServerFn({
                data: {
                  groupId: activeChat.id,
                  userId: "boss-ai",
                  userName: "Boss AI",
                  userInstitution: "Campus AI Intelligence",
                  content: aiFormattedText,
                },
              });
              await broadcastChatMessage(activeChat.id, aiMsg);
            }

            await refetchActiveMessages();
            toast.success("Boss AI replied to the discussion!", { id: "ai-peer-reply" });
          })
          .catch((err) => {
            console.error("Boss AI reply error:", err);
            toast.error("Boss AI could not reply at this time.", { id: "ai-peer-reply" });
          });
      }
    } catch (err: any) {
      toast.error(err?.message || "Message delivery failed");
    }
  }

  async function uploadChatAttachment(file?: File) {
    if (!file || !activeChat) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Choose a chat file smaller than 3 MB.");
      return;
    }
    setIsUploadingChatAttachment(true);
    const form = new FormData();
    form.set("file", file);
    form.set("target", activeChat.id);
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in again to attach a file.");
      const response = await fetch("/api/study-media", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "File could not be attached.");
      setChatAttachment({
        id: result.id,
        title: result.title || file.name,
        mime: result.mime || file.type,
        bytes: result.bytes || file.size,
      });
      setSelectedMaterial(null);
      setIsAttachPickerOpen(false);
      toast.success("Attachment ready to send.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "File could not be attached.");
    } finally {
      setIsUploadingChatAttachment(false);
      if (chatFileInputRef.current) chatFileInputRef.current.value = "";
      if (chatCameraInputRef.current) chatCameraInputRef.current.value = "";
    }
  }

  async function startVoiceNoteRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice notes are not supported by this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voiceStreamRef.current = stream;
      voiceRecorderRef.current = recorder;
      voiceChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) voiceChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        voiceStreamRef.current = null;
        voiceRecorderRef.current = null;
        if (voiceChunksRef.current.length) {
          const blob = new Blob(voiceChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          void uploadChatAttachment(new File([blob], "Voice note.webm", { type: blob.type }));
        }
        voiceChunksRef.current = [];
        setIsRecordingVoiceNote(false);
      };
      recorder.start();
      setVoiceRecordingSeconds(0);
      setIsRecordingVoiceNote(true);
    } catch {
      toast.error("Allow microphone access to record a voice note.");
    }
  }

  function stopVoiceNoteRecording(discard = false) {
    if (discard) voiceChunksRef.current = [];
    if (voiceRecorderRef.current?.state === "recording") voiceRecorderRef.current.stop();
    else {
      voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
      voiceStreamRef.current = null;
      setIsRecordingVoiceNote(false);
    }
  }

  // Create Study Group
  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newGroupName.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    try {
      const created = await createStudyGroupServerFn({
        data: {
          name: newGroupName.trim(),
          description: newGroupDesc.trim() || undefined,
          course_code: newGroupCourse.trim() || undefined,
          userId: user.id,
        },
      });

      await refetchGroups();
      setIsCreateGroupOpen(false);
      setNewGroupName("");
      setNewGroupDesc("");
      setNewGroupCourse("");

      setActiveChat({
        type: "group",
        id: created.id,
        title: created.name,
        subtitle: "1 member",
        memberCount: 1,
      });

      toast.success(`Group "${created.name}" created!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create group");
    }
  }

  // Handle scanned student QR Code
  async function handleScanPeer(scannedUsername: string) {
    setIsScannerOpen(false);
    if (!user) {
      toast.error("Please sign in to connect with peers.");
      return;
    }
    if (scannedUsername.toLowerCase() === profile?.username?.toLowerCase()) {
      toast.info("That's your own SyllaID QR code!");
      return;
    }

    try {
      const peers = await searchPeersServerFn({
        data: { query: scannedUsername, currentUserId: user.id },
      });
      const peer = peers.find(
        (p: any) => p.username?.toLowerCase() === scannedUsername.toLowerCase(),
      );

      if (!peer) {
        toast.error(`Student @${scannedUsername} could not be found.`);
        return;
      }

      const conv = await getOrCreatePeerConversationServerFn({
        data: { user1Id: user.id, user2Id: peer.id },
      });

      await queryClient.invalidateQueries({ queryKey: ["student-conversations"] });

      setActiveChat({
        type: "peer",
        id: conv.id,
        title: `@${peer.username || "student"}`,
        subtitle: `@${peer.username}`,
        avatarUrl: peer.avatar_url,
        peerId: peer.id,
      });
      toast.success(`Connected with @${peer.username}!`);
    } catch {
      toast.error("Could not start conversation with scanned student.");
    }
  }

  // Filter conversations & study groups based on search & tabs
  const filteredPeers = useMemo(() => {
    return directConversations
      .filter((c: any) => {
        if (blockedPeerIds.includes(c.peer.id)) return false;
        const matchesSearch = c.peer.username.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
      })
      .sort((a: any, b: any) => {
        const aPinned = pinnedChatIds.includes(a.id);
        const bPinned = pinnedChatIds.includes(b.id);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        return 0;
      });
  }, [directConversations, searchQuery, blockedPeerIds, pinnedChatIds]);

  const filteredGroups = useMemo(() => {
    return studyGroups
      .filter((g: any) => {
        const matchesSearch =
          g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (g.course_code && g.course_code.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesSearch;
      })
      .sort((a: any, b: any) => {
        const aPinned = pinnedChatIds.includes(a.id);
        const bPinned = pinnedChatIds.includes(b.id);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        return 0;
      });
  }, [studyGroups, searchQuery, pinnedChatIds]);

  // Touch Swipe Handlers for Swipe-to-Reply
  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  }

  function handleTouchEnd(e: React.TouchEvent, msg: any) {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (touch) {
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = Math.abs(touch.clientY - touchStartRef.current.y);

      // Horizontal swipe > 40px and not a vertical scroll
      if (Math.abs(deltaX) > 40 && deltaY < 30) {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(12);
        }
        setReplyingToMessage(msg);
        if (composerTextareaRef.current) {
          composerTextareaRef.current.focus();
        }
      }
    }
    touchStartRef.current = null;
  }

  return (
    <div
      data-chat-active={Boolean(activeChat)}
      className="native-peers-page app-peer-workspace flex min-h-0 h-full max-h-full flex-1 w-full max-w-[1440px] mx-auto overflow-hidden rounded-none sm:rounded-3xl border-y sm:border border-border/80 bg-card shadow-lg font-sans relative"
    >
      <input
        ref={chatFileInputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(event) => void uploadChatAttachment(event.currentTarget.files?.[0])}
      />
      <input
        ref={chatCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void uploadChatAttachment(event.currentTarget.files?.[0])}
      />
      {/* ========================================================================= */}
      {/* LEFT SIDEBAR: Conversations List (Telegram Style) */}
      {/* ========================================================================= */}
      <div
        className={cn(
          "w-full md:w-[22rem] lg:w-[25rem] flex flex-col border-r border-border/70 bg-secondary/15 shrink-0 transition-all min-h-0 h-full max-h-full overflow-hidden",
          activeChat ? "hidden md:flex" : "flex",
        )}
      >
        <div className="native-peers-index-scroll">
          <header className="app-peer-toolbar">
            <h1>Your people</h1>
            <button
              type="button"
              className="native-icon-button"
              aria-label="New conversation"
              onClick={() => setIsNewDirectChatOpen(true)}
            >
              <MessageSquare />
            </button>
            <button
              type="button"
              className="native-icon-button"
              aria-label="Create study group"
              onClick={() => setIsCreateGroupOpen(true)}
            >
              <Users />
            </button>
          </header>
          <section className="app-peer-intro">
            <div className="app-peer-qr">
              <button type="button" onClick={() => setIsQrModalOpen(true)}>
                <QrCode />
                My QR code
              </button>
              <button type="button" onClick={() => setIsScannerOpen(true)}>
                <ScanLine />
                Scan a peer
              </button>
            </div>
            <h2>A good question starts a conversation.</h2>
            <p>Search a student’s @username to start a chat, or find a course group below.</p>
            <label className="native-search">
              <Search />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPeerSearchQuery(e.target.value);
                }}
                {...mainSearch.inputProps}
                aria-label="Search peers and groups"
              />
              <AnimatedSearchText active={mainSearch.animating} text={mainSearch.typed} />
            </label>
            <div className="app-peer-sections">
              <button
                type="button"
                aria-pressed={chatTab !== "groups"}
                onClick={() => setChatTab("direct")}
              >
                <MessageSquare />
                Messages
              </button>
              <button
                type="button"
                aria-pressed={chatTab === "groups"}
                onClick={() => setChatTab("groups")}
              >
                <Users />
                Study groups
              </button>
            </div>
          </section>
          {searchQuery.trim() && chatTab !== "groups" && (
            <section className="app-peer-search-results" aria-label="Find a peer">
              {isSearchingPeers ? (
                <p role="status">Searching usernames…</p>
              ) : (
                searchedPeers.map((peer: any) => (
                  <button type="button" key={peer.id} onClick={() => startDirectChatWithPeer(peer)}>
                    <span>
                      <strong>@{peer.username || "student"}</strong>
                      <small>{peer.course || "Syllaboss student"}</small>
                    </span>
                    <MessageSquare />
                  </button>
                ))
              )}
            </section>
          )}
          {/* Conversations List with Long-press Menu */}
          <div className="native-conversation-list app-peer-cards">
            {(chatTab === "groups" ? groupsLoading : inboxLoading) && (
              <p className="app-peer-empty" role="status">
                Loading your {chatTab === "groups" ? "study groups" : "conversations"}…
              </p>
            )}
            {(chatTab === "groups" ? groupsError : inboxError) && (
              <div role="alert" className="app-peer-empty">
                <p>Your {chatTab === "groups" ? "groups" : "messages"} could not load.</p>
                <button
                  type="button"
                  className="native-text-button"
                  onClick={() =>
                    void (chatTab === "groups" ? refetchGroups() : refetchConversations())
                  }
                >
                  Try again
                </button>
              </div>
            )}
            {!(chatTab === "groups" ? groupsLoading || groupsError : inboxLoading || inboxError) &&
              !searchQuery.trim() &&
              ((chatTab === "groups" && !filteredGroups.length) ||
                (chatTab !== "groups" && !filteredPeers.length)) && (
                <p className="app-peer-empty">
                  {chatTab === "groups"
                    ? "Create a study group to bring your coursemates together."
                    : "Your conversations will appear here. Search a username to say hello."}
                </p>
              )}
            {/* Direct Peer Conversations */}
            {(chatTab === "all" || chatTab === "direct") &&
              filteredPeers.map((c: any) => {
                const isSelected = activeChat?.id === c.id;
                const isPinned = pinnedChatIds.includes(c.id);

                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveChat({
                        type: "peer",
                        id: c.id,
                        title: `@${c.peer.username || "student"}`,
                        subtitle: `@${c.peer.username}`,
                        avatarUrl: c.peer.avatar_url,
                        peerId: c.peer.id,
                      });
                      if (c.unread_count > 0 && user?.id) {
                        markDirectMessagesReadServerFn({
                          data: {
                            conversationId: c.id,
                            readerUserId: user.id,
                          },
                        })
                          .then(() => refetchConversations())
                          .catch(() => {});
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setChatForContextMenu({ ...c, type: "peer" });
                    }}
                    className={cn(
                      "flex items-center gap-3 p-3 cursor-pointer select-none transition-colors relative hover:bg-secondary/40",
                      isSelected && "bg-secondary/70 font-semibold",
                    )}
                  >
                    <Avatar className="size-10 shrink-0">
                      <AvatarImage src={c.peer.avatar_url || ""} />
                      <AvatarFallback className="bg-brand text-white font-bold text-xs">
                        {c.peer.full_name?.charAt(0) || "P"}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-xs text-foreground truncate">
                          @{c.peer.username || "student"}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isPinned && <Pin className="size-3 text-primary shrink-0 rotate-45" />}
                          {c.unread_count > 0 && (
                            <span className="size-4.5 min-w-4.5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold grid place-items-center shadow-xs">
                              {c.unread_count > 9 ? "9+" : c.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {peerMedia(c.last_message_text || "")?.text ||
                          (peerMedia(c.last_message_text || "")
                            ? "Attachment"
                            : c.last_message_text) ||
                          `@${c.peer.username}`}
                      </p>
                    </div>
                  </div>
                );
              })}

            {/* Study Groups */}
            {(chatTab === "all" || chatTab === "groups") &&
              filteredGroups.map((g: any) => {
                const isSelected = activeChat?.id === g.id;
                const isPinned = pinnedChatIds.includes(g.id);

                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      setActiveChat({
                        type: "group",
                        id: g.id,
                        title: g.name,
                        subtitle: `${g.member_count} members`,
                        memberCount: g.member_count,
                      });
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setChatForContextMenu({ ...g, type: "group" });
                    }}
                    className={cn(
                      "flex items-center gap-3 p-3 cursor-pointer select-none transition-colors relative hover:bg-secondary/40",
                      isSelected && "bg-secondary/70 font-semibold",
                    )}
                  >
                    <div className="size-10 rounded-full bg-brand/10 text-brand grid place-items-center font-bold text-xs shrink-0">
                      <Users className="size-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-foreground truncate">{g.name}</span>
                        {isPinned && <Pin className="size-3 text-primary shrink-0 rotate-45" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {g.member_count} members {g.course_code ? `· ${g.course_code}` : ""}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT SIDE: Active Conversation View (Telegram Style) */}
      {/* ========================================================================= */}
      <div
        className={cn(
          "flex-1 flex flex-col min-h-0 h-full max-h-full bg-background overflow-hidden relative",
          !activeChat ? "hidden md:flex" : "flex",
        )}
      >
        {activeChat ? (
          <>
            {/* Active Chat Header */}
            <div className="app-peer-active-header p-3 border-b border-border/70 flex items-center justify-between gap-2 bg-card shrink-0 z-20">
              <div className="app-peer-active-identity flex items-center gap-2.5 min-w-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setActiveChat(null)}
                  className="size-8 rounded-full md:hidden text-muted-foreground"
                >
                  <ArrowLeft className="size-4" />
                </Button>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="app-peer-active-name font-bold text-xs sm:text-sm text-foreground truncate">
                      {activeChat.title}
                    </h3>
                    {activeChat.type === "group" && (
                      <span className="rounded-full bg-brand/10 text-brand text-[10px] font-bold px-2 py-0.2">
                        Group
                      </span>
                    )}
                  </div>
                  <p className="app-peer-active-subtitle text-[11px] text-muted-foreground truncate">
                    {activeChat.type === "peer"
                      ? "Direct message"
                      : activeChat.subtitle || "Study group"}
                  </p>
                </div>
              </div>

              {/* Header Actions */}
              <div className="app-peer-active-actions flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={() => setIsHostBattleOpen(true)}
                  aria-label={
                    activeChat.type === "group" ? "Start a study battle" : "Challenge to 1v1 battle"
                  }
                  className="app-peer-action app-peer-action-battle h-8 gap-1.5 rounded-full bg-forest px-3 text-xs font-semibold text-white hover:bg-ink lift press shadow-xs"
                >
                  <Swords className="size-3.5 text-brass-soft" />
                  <span>
                    {activeChat.type === "group" ? "Battle" : isMobile ? "Battles" : "Challenge"}
                  </span>
                </Button>

                {activeChat.type === "group" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsAddMemberOpen(true)}
                    className="app-peer-action app-peer-action-member h-8 rounded-full text-xs font-semibold gap-1 border-primary/40 text-primary hover:bg-primary/10"
                  >
                    <UserPlus className="size-3.5" />
                    <span>Add Member</span>
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAttachMaterialOpen(true)}
                  aria-label="Attach material"
                  className="app-peer-action app-peer-action-attach h-8 rounded-full text-xs font-semibold gap-1"
                >
                  <BookOpen className="size-3.5" />
                  <span>Attach Material</span>
                </Button>
              </div>
            </div>

            {/* Chat Messages Stream */}
            <div
              ref={messagesScrollRef}
              onScroll={(event) => {
                const el = event.currentTarget;
                setShowLatestMessage(el.scrollHeight - el.scrollTop - el.clientHeight > 100);
              }}
              className="app-peer-message-list flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3.5 space-y-3 bg-secondary/10 [scrollbar-width:thin]"
            >
              {chatMessages.length === 0 ? (
                <div className="py-16 text-center flex flex-col items-center">
                  <div className="size-12 rounded-full bg-brand/10 text-brand grid place-items-center mb-2">
                    <MessageSquare className="size-5" />
                  </div>
                  <h4 className="text-xs font-semibold text-foreground">Start of conversation</h4>
                  <p className="text-[11px] text-muted-foreground max-w-xs mt-1">
                    Send a message, attach documents, or tag <strong>@BossAI</strong> to get
                    answers!
                  </p>
                </div>
              ) : (
                chatMessages.map((msg: any) => {
                  const media = peerMedia(msg.content);
                  const reply = peerReply(msg.content);
                  const messageText = reply?.text ?? msg.content;
                  const battleMatch =
                    !media &&
                    msg.content?.match(/\[(STUDY_BATTLE|BATTLE_RECEIPT):([a-zA-Z0-9-]+)\]/);
                  if (battleMatch) {
                    const battleId = battleMatch[2];
                    return (
                      <div key={msg.id} className="w-full flex justify-center my-2.5">
                        <BattleLobbyCard
                          battleId={battleId}
                          groupId={activeChat.id}
                          currentUserId={user?.id || ""}
                          currentUserName={profile?.username ? `@${profile.username}` : "Student"}
                          currentUserAvatar={profile?.avatar_url ?? null}
                          onOpenArena={(bId, role) => {
                            setActiveBattleIdForArena(bId);
                            setBattleArenaRole(role);
                          }}
                          onRunItBack={() => {
                            setIsHostBattleOpen(true);
                          }}
                        />
                      </div>
                    );
                  }

                  const isMe = msg.sender_id === user?.id || msg.user_id === user?.id;
                  const senderDisplay = msg.sender_name || msg.user_name || "Scholar";
                  const isBossAi = senderDisplay.includes("Boss AI") || msg.user_id === "system";

                  return (
                    <div
                      key={msg.id}
                      onTouchStart={handleTouchStart}
                      onTouchEnd={(e) => handleTouchEnd(e, msg)}
                      onTouchCancel={() => {
                        touchStartRef.current = null;
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setSelectedMessageForMenu(msg);
                      }}
                      className={cn(
                        "app-peer-message-row flex flex-col max-w-[85%] sm:max-w-[72%] transition-all",
                        isMe ? "ml-auto items-end" : "mr-auto items-start",
                      )}
                    >
                      {/* Sender Tag */}
                      {!isMe && (
                        <span
                          className={cn(
                            "text-[10px] font-bold mb-0.5 px-1",
                            isBossAi ? "text-brass" : "text-brand dark:text-brand",
                          )}
                        >
                          {senderDisplay}
                          {msg.sender_verified && (
                            <span
                              className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-primary"
                              title="Verified Syllaboss administrator"
                            >
                              Verified admin
                            </span>
                          )}
                        </span>
                      )}

                      {/* Message Bubble with Long-press & Swipe options */}
                      <div
                        className={cn(
                          "app-peer-message-bubble rounded-2xl px-3.5 py-2 text-xs shadow-xs leading-relaxed space-y-1.5 relative",
                          isMe
                            ? "bg-primary text-primary-foreground rounded-br-xs"
                            : isBossAi
                              ? "bg-brass/10 border border-brass/30 text-foreground rounded-bl-xs"
                              : "bg-card border border-border/80 text-foreground rounded-bl-xs",
                        )}
                      >
                        {msg.material_id && (
                          <div className="rounded-xl p-2 bg-black/10 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-[11px] truncate">
                                {msg.material_title || "Course Material"}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              asChild
                              className="h-5 px-2 text-[10px] rounded-full"
                            >
                              <Link to="/dashboard/preview" search={{ id: msg.material_id }}>
                                Open
                              </Link>
                            </Button>
                          </div>
                        )}

                        {reply && (
                          <blockquote className="mb-2 border-l-2 border-primary/60 pl-3 text-xs">
                            <strong>{reply.sender}</strong>
                            <p className="line-clamp-3 opacity-80">{reply.preview}</p>
                          </blockquote>
                        )}
                        {media ? (
                          <PeerMediaAttachment media={media} />
                        ) : isBossAi ? (
                          <AiMessageRenderer
                            content={messageText}
                            className="text-xs [&_p]:mb-1 [&_h1]:text-sm [&_h2]:text-xs [&_h3]:text-xs"
                          />
                        ) : (
                          <AiMessageRenderer
                            content={messageText}
                            className="text-inherit [&_p]:text-inherit [&_p]:mb-1 [&_p]:whitespace-pre-wrap [&_.katex]:text-inherit"
                          />
                        )}

                        <div
                          className={cn(
                            "flex items-center justify-end gap-1 text-[9px] pt-0.5 opacity-70",
                            isMe ? "text-primary-foreground" : "text-muted-foreground",
                          )}
                        >
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {isMe &&
                            (isDirect ? (
                              <span>
                                {msg.is_read
                                  ? "Read"
                                  : msg.receipt === "delivered"
                                    ? "Delivered"
                                    : "Sent"}
                              </span>
                            ) : (
                              <CheckCheck className="size-3" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
              {showLatestMessage && (
                <button
                  type="button"
                  className="sticky bottom-2 ml-auto block rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground shadow-sm"
                  onClick={() => {
                    const el = messagesScrollRef.current;
                    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                  }}
                >
                  ↓ Latest messages
                </button>
              )}
            </div>

            {isDirect && (directRequest === "incoming" || directRequest === "outgoing") && (
              <div className="app-peer-request-banner flex items-center justify-between gap-3 border-t border-border px-4 py-2 text-sm">
                <span>
                  {directRequest === "incoming"
                    ? "Accept this message request to reply."
                    : "Waiting for the recipient to accept your message."}
                </span>
                {directRequest === "incoming" && (
                  <Button
                    size="sm"
                    onClick={async () => {
                      const response = await fetch("/api/mobile", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "direct-accept",
                          conversationId: activeChat?.id,
                        }),
                      });
                      if (response.ok) await refreshDirectRequest();
                      else toast.error("Could not accept this request. Try again.");
                    }}
                  >
                    Accept
                  </Button>
                )}
              </div>
            )}
            {/* Telegram Feature: Replying Quote Banner */}
            {replyingToMessage && (
              <div className="px-3 py-1.5 bg-secondary/80 border-t border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <CornerUpLeft className="size-3.5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-[10px] text-primary truncate">
                      Replying to {replyingToMessage.sender_name || "Scholar"}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {replyingToMessage.content}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingToMessage(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* Telegram Feature: Editing Message Banner */}
            {editingMessage && (
              <div className="px-3 py-1.5 bg-brass/10 border-t border-brass/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Edit2 className="size-3.5 text-brass-ink shrink-0" />
                  <span className="font-bold text-[11px] text-brass-ink dark:text-brass">
                    Editing message (within 10-minute window)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMessage(null);
                    setMessageInput("");
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* Bottom Composer Capsule */}
            <div className="p-2.5 border-t border-border/70 bg-card shrink-0 relative">
              {/* Mention Suggestion Popup */}
              {(() => {
                const match = messageInput.match(/@(\w*)$/);
                const query = match?.[1]?.toLowerCase() ?? "";
                const showSuggestion =
                  match !== null &&
                  ("bossai".startsWith(query) ||
                    query === "" ||
                    "boss".startsWith(query) ||
                    "ai".startsWith(query));
                if (!showSuggestion) return null;
                return (
                  <div className="absolute bottom-full left-3 mb-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
                    <button
                      type="button"
                      onClick={() => {
                        const next = messageInput.replace(/@\w*$/, "@BossAI ");
                        setMessageInput(next);
                        composerTextareaRef.current?.focus();
                      }}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card border border-primary/40 shadow-xl text-foreground text-xs font-semibold hover:border-primary hover:bg-primary/5 active:scale-95 transition-all"
                    >
                      <div className="size-5 rounded-lg bg-primary text-primary-foreground grid place-items-center">
                        <Bot className="size-3" />
                      </div>
                      <span className="font-bold text-primary">@BossAI</span>
                      <span className="text-[10px] text-muted-foreground">
                        · Summon AI Study Assistant
                      </span>
                    </button>
                  </div>
                );
              })()}

              <div className="app-peer-compose-input">
                {chatAttachment && (
                  <div className="app-peer-attachment-preview" role="status">
                    <FileText aria-hidden="true" />
                    <span title={chatAttachment.title}>{chatAttachment.title}</span>
                    <button
                      type="button"
                      aria-label="Remove attachment"
                      onClick={() => setChatAttachment(null)}
                      disabled={isUploadingChatAttachment}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                )}
                <textarea
                  ref={composerTextareaRef}
                  disabled={
                    isDirect && (directRequest === "incoming" || directRequest === "outgoing")
                  }
                  value={messageInput}
                  onChange={(e) => {
                    setMessageInput(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 84)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (!isMobile && e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  onFocus={() => {}}
                  onClick={() => {}}
                  inputMode="text"
                  placeholder={`Message ${activeChat.title}…`}
                  rows={1}
                  className="w-full resize-none bg-transparent text-xs sm:text-sm text-foreground focus:outline-hidden min-h-[26px] max-h-[84px] overflow-y-auto px-1 py-0.5 leading-relaxed"
                />

                <div className="flex items-center justify-between pt-1 border-t border-border/40">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsAttachPickerOpen(true)}
                      title="Attach a file, photo, or course material"
                      aria-label="Attach a file, photo, or course material"
                      disabled={
                        isUploadingChatAttachment ||
                        (isDirect && (directRequest === "incoming" || directRequest === "outgoing"))
                      }
                      className="size-7.5 rounded-full grid place-items-center text-muted-foreground hover:text-foreground hover:bg-secondary"
                    >
                      <Plus className="size-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsHostBattleOpen(true)}
                      title={
                        activeChat.type === "group"
                          ? "Start a study battle"
                          : `Challenge ${activeChat.title} to 1v1 battle`
                      }
                      aria-label={
                        activeChat.type === "group"
                          ? "Start a study battle"
                          : `Challenge ${activeChat.title} to 1v1 battle`
                      }
                      disabled={isUploadingChatAttachment}
                      className="press size-7.5 rounded-full grid place-items-center text-brass hover:bg-brass-soft transition-colors"
                    >
                      <Swords className="size-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {isMobile && !messageInput.trim() && !selectedMaterial && !chatAttachment ? (
                      <button
                        type="button"
                        onClick={() => void startVoiceNoteRecording()}
                        disabled={
                          isRecordingVoiceNote ||
                          isUploadingChatAttachment ||
                          (isDirect &&
                            (directRequest === "incoming" || directRequest === "outgoing"))
                        }
                        aria-label="Record a voice note"
                        title="Record a voice note"
                        className="size-7.5 rounded-full grid place-items-center text-primary hover:bg-primary/10"
                      >
                        <Mic className="size-5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          (!messageInput.trim() && !selectedMaterial && !chatAttachment) ||
                          isUploadingChatAttachment ||
                          (isDirect &&
                            (directRequest === "incoming" || directRequest === "outgoing"))
                        }
                        onClick={() => handleSendMessage()}
                        aria-label="Send message"
                        className={cn(
                          "size-7.5 rounded-full grid place-items-center transition-all",
                          messageInput.trim() || selectedMaterial || chatAttachment
                            ? "bg-primary text-primary-foreground hover:bg-primary/90"
                            : "text-muted-foreground opacity-40 cursor-not-allowed",
                        )}
                      >
                        <Send className="size-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="app-peer-desktop-empty">
            <div className="size-16 rounded-full bg-brand/10 text-brand grid place-items-center mb-3">
              <MessageSquare className="size-8" />
            </div>
            <h3 className="text-base font-bold text-foreground">Good conversations belong here.</h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-sm leading-relaxed">
              Connect with coursemates, join study groups, share documents, or tag{" "}
              <strong>@BossAI</strong> for instant answers.
            </p>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: Telegram Message Actions (Copy, Edit, Delete, Reply) */}
      {/* ========================================================================= */}
      <Dialog
        open={Boolean(selectedMessageForMenu)}
        onOpenChange={() => setSelectedMessageForMenu(null)}
      >
        <DialogContent className="max-w-xs rounded-3xl p-4 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Message Options</DialogTitle>
          </DialogHeader>

          <div className="space-y-1.5 mt-2 text-xs">
            <button
              type="button"
              onClick={() => handleCopyMessage(selectedMessageForMenu?.content || "")}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-secondary font-semibold"
            >
              <Copy className="size-4 text-primary" /> Copy Text
            </button>

            <button
              type="button"
              onClick={() => {
                setReplyingToMessage(selectedMessageForMenu);
                setSelectedMessageForMenu(null);
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-secondary font-semibold"
            >
              <CornerUpLeft className="size-4 text-brand" /> Reply to Message
            </button>

            {selectedMessageForMenu?.sender_id === user?.id && (
              <>
                <button
                  type="button"
                  onClick={() => handleStartEditMessage(selectedMessageForMenu)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-secondary font-semibold"
                >
                  <Edit2 className="size-4 text-brass" /> Edit Message (within 10m)
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteMessage(selectedMessageForMenu.id)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-destructive/10 text-destructive font-semibold"
                >
                  <Trash2 className="size-4" /> Delete Message
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL: Long-Press Conversation Options (Pin, Archive, Mute, Block) */}
      {/* ========================================================================= */}
      <Dialog open={Boolean(chatForContextMenu)} onOpenChange={() => setChatForContextMenu(null)}>
        <DialogContent className="max-w-xs rounded-3xl p-4 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">
              {chatForContextMenu?.title || chatForContextMenu?.name || "Chat"} Options
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-1.5 mt-2 text-xs">
            {/* Pin / Unpin */}
            <button
              type="button"
              onClick={() => {
                const id = chatForContextMenu.id;
                setPinnedChatIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                );
                setChatForContextMenu(null);
                toast.success(pinnedChatIds.includes(id) ? "Chat unpinned" : "Chat pinned to top");
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-secondary font-semibold"
            >
              <Pin className="size-4 text-primary" />
              {pinnedChatIds.includes(chatForContextMenu?.id) ? "Unpin Chat" : "Pin to Top"}
            </button>

            {/* Mute / Unmute */}
            <button
              type="button"
              onClick={() => {
                const id = chatForContextMenu.id;
                setMutedChatIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                );
                setChatForContextMenu(null);
                toast.success(mutedChatIds.includes(id) ? "Chat unmuted" : "Chat muted");
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-secondary font-semibold"
            >
              <VolumeX className="size-4 text-muted-foreground" />
              {mutedChatIds.includes(chatForContextMenu?.id)
                ? "Unmute Notifications"
                : "Mute Notifications"}
            </button>

            {/* Block User (for direct peer chats) */}
            {chatForContextMenu?.type === "peer" && (
              <button
                type="button"
                onClick={() => {
                  const peerId = chatForContextMenu.peer?.id || chatForContextMenu.peerId;
                  if (peerId) {
                    setBlockedPeerIds((prev) => [...prev, peerId]);
                    setActiveChat(null);
                    setChatForContextMenu(null);
                    toast.success("User blocked");
                  }
                }}
                className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-destructive/10 text-destructive font-semibold"
              >
                <Ban className="size-4" /> Block User
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL: Add Member to Group */}
      {/* ========================================================================= */}
      <Dialog open={isAddMemberOpen} onOpenChange={setIsAddMemberOpen}>
        <DialogContent className="max-w-md rounded-3xl p-5 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <UserPlus className="size-4 text-primary" /> Add Members to {activeChat?.title}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2 text-xs">
            <div className="search-field-wrap relative">
              <Search className="search-field-icon absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={addMemberSearch}
                onChange={(e) => setAddMemberSearch(e.target.value)}
                {...addMemberSearchState.inputProps}
                className="search-field-fine h-8.5 rounded-full pl-9 text-xs"
                autoFocus
              />
              <AnimatedSearchText
                active={addMemberSearchState.animating}
                text={addMemberSearchState.typed}
                className="search-typewriter-overlay search-typewriter-overlay--compact"
              />
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {isSearchingAddMembers ? (
                <div className="py-6 text-center text-muted-foreground">Searching peers...</div>
              ) : addMemberCandidates.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground">
                  {addMemberSearch.trim() ? "No peers found." : "Type a student name to add."}
                </div>
              ) : (
                addMemberCandidates.map((peer: any) => (
                  <div
                    key={peer.id}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs truncate">@{peer.username || "student"}</p>
                      <p className="text-[10px] text-muted-foreground">@{peer.username}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleAddMemberToGroup(peer.id)}
                      className="h-7 text-xs font-bold rounded-lg"
                    >
                      Add
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODALS: QR Code & Scanner */}
      {/* ========================================================================= */}
      <StudentQrModal
        open={isQrModalOpen}
        onOpenChange={setIsQrModalOpen}
        username={profile?.username || "scholar"}
        fullName={profile?.username ? `@${profile.username}` : "Student"}
        avatarUrl={profile?.avatar_url}
        institution={profile?.institution}
        onOpenScanner={() => setIsScannerOpen(true)}
      />

      <QrScannerModal
        open={isScannerOpen}
        onOpenChange={setIsScannerOpen}
        onScanPeer={handleScanPeer}
      />

      {/* MODAL: New Direct Chat */}
      <Dialog open={isNewDirectChatOpen} onOpenChange={setIsNewDirectChatOpen}>
        <DialogContent className="max-w-md rounded-3xl p-5 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <UserPlus className="size-4 text-brand" /> Start Direct Peer Chat
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2 text-xs">
            <div className="search-field-wrap relative">
              <Search className="search-field-icon absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={peerSearchQuery}
                onChange={(e) => setPeerSearchQuery(e.target.value)}
                {...peerSearchState.inputProps}
                className="search-field-fine h-8.5 rounded-full pl-9 text-xs"
                autoFocus
              />
              <AnimatedSearchText
                active={peerSearchState.animating}
                text={peerSearchState.typed}
                className="search-typewriter-overlay search-typewriter-overlay--compact"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
              {isSearchingPeers ? (
                <div className="py-6 text-center text-muted-foreground">Searching peers...</div>
              ) : searchedPeers.length === 0 ? (
                <div className="py-6 text-center text-muted-foreground">
                  {peerSearchQuery.trim() ? "No students found." : "Type to find coursemates."}
                </div>
              ) : (
                searchedPeers.map((peer: any) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => startDirectChatWithPeer(peer)}
                    className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs truncate">@{peer.username || "student"}</p>
                      <p className="text-[10px] text-muted-foreground">@{peer.username}</p>
                    </div>
                    <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg">
                      Message
                    </Button>
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL: Create Study Group */}
      <Dialog open={isCreateGroupOpen} onOpenChange={setIsCreateGroupOpen}>
        <DialogContent className="max-w-sm rounded-3xl p-5 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Users className="size-4 text-primary" /> Create Study Group
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateGroup} className="space-y-3 mt-2 text-xs">
            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Group Name *</label>
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Thermodynamics Exam Prep"
                className="h-8.5 text-xs rounded-xl"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-muted-foreground block mb-1">
                Course Code (Optional)
              </label>
              <Input
                value={newGroupCourse}
                onChange={(e) => setNewGroupCourse(e.target.value)}
                placeholder="e.g. MEE 201"
                className="h-8.5 text-xs rounded-xl"
              />
            </div>

            <div>
              <label className="font-semibold text-muted-foreground block mb-1">Description</label>
              <Input
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
                placeholder="What is this group studying?"
                className="h-8.5 text-xs rounded-xl"
              />
            </div>

            <Button type="submit" className="w-full rounded-xl font-bold h-9 text-xs">
              Create Study Group
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: Attach Material */}
      <Dialog open={isAttachMaterialOpen} onOpenChange={setIsAttachMaterialOpen}>
        <DialogContent className="material-picker-dialog flex w-[calc(100%-0.75rem)] max-w-md flex-col overflow-hidden rounded-3xl border-border bg-card p-4 max-h-[88dvh] sm:p-5">
          <DialogHeader className="pr-7 text-left">
            <DialogTitle className="text-lg font-semibold flex items-center gap-2">
              <BookOpen className="size-5 text-primary" /> Choose a course material
            </DialogTitle>
          </DialogHeader>

          <label className="native-search app-peer-material-search">
            <Search aria-hidden="true" />
            <input
              value={materialSearch}
              onChange={(event) => setMaterialSearch(event.target.value)}
              {...materialSearchState.inputProps}
              aria-label="Search course materials"
            />
            <AnimatedSearchText
              active={materialSearchState.animating}
              text={materialSearchState.typed}
            />
          </label>
          <div className="app-peer-material-options material-picker-list max-h-[52dvh] overflow-y-auto space-y-2 mt-2 pr-1">
            {filteredChatMaterials.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {materialSearch ? "No materials match that search." : "No library documents found."}
              </p>
            ) : (
              filteredChatMaterials.map((mat: any) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => {
                    setSelectedMaterial({ id: mat.id, title: mat.title, course: mat.course });
                    setChatAttachment(null);
                    setIsAttachMaterialOpen(false);
                    setMaterialSearch("");
                    toast.success(`Attached "${mat.title}"`);
                  }}
                  className="app-peer-material-option"
                >
                  <span className="app-peer-material-icon">
                    <FileText aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong>{mat.title}</strong>
                    <span>{mat.course_code || mat.course || mat.institution}</span>
                  </div>
                  <Plus aria-hidden="true" />{" "}
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAttachPickerOpen} onOpenChange={setIsAttachPickerOpen}>
        <DialogContent className="app-peer-attach-sheet max-w-md rounded-3xl p-5 border-border bg-card">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal">
              Bring your material
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Share a document, a photo, or a course resource in this conversation.
            </DialogDescription>
          </DialogHeader>
          <div className="app-peer-attach-options">
            <button
              type="button"
              onClick={() => chatFileInputRef.current?.click()}
              disabled={isUploadingChatAttachment}
            >
              <span>
                <Upload aria-hidden="true" />
              </span>
              <strong>Upload a file</strong>
              <small>PDF or image · up to 3 MB</small>
              <ChevronRight aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => chatCameraInputRef.current?.click()}
              disabled={isUploadingChatAttachment}
            >
              <span>
                <Camera aria-hidden="true" />
              </span>
              <strong>Take a photo</strong>
              <small>A page, diagram, or written question</small>
              <ChevronRight aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAttachPickerOpen(false);
                setIsAttachMaterialOpen(true);
              }}
              disabled={isUploadingChatAttachment}
            >
              <span>
                <BookOpen aria-hidden="true" />
              </span>
              <strong>Course library</strong>
              <small>Notes and past questions</small>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          {isUploadingChatAttachment && (
            <p className="text-sm text-muted-foreground" role="status">
              Uploading your attachment…
            </p>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={isRecordingVoiceNote}
        onOpenChange={(open) => {
          if (!open) stopVoiceNoteRecording(true);
        }}
      >
        <DialogContent className="native-voice-note-dialog" showCloseButton={false}>
          <div className="native-voice-note-mark">
            <Mic aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-3xl font-normal">
            Recording your voice
          </DialogTitle>
          <DialogDescription>Up to two minutes. Stop when you’re ready.</DialogDescription>
          <p className="native-voice-note-time" aria-live="off">
            {`${Math.floor(voiceRecordingSeconds / 60)}:${String(voiceRecordingSeconds % 60).padStart(2, "0")}`}
          </p>
          <div className="native-voice-note-actions">
            <Button type="button" variant="ghost" onClick={() => stopVoiceNoteRecording(true)}>
              Discard
            </Button>
            <Button type="button" onClick={() => stopVoiceNoteRecording(false)}>
              Stop recording
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL: Host Study Battle */}
      {activeChat && (
        <HostBattleModal
          isOpen={isHostBattleOpen}
          onClose={() => setIsHostBattleOpen(false)}
          groupId={activeChat.id}
          groupTitle={activeChat.title}
          isDirectPeer={activeChat.type !== "group"}
          peerUser={
            activeChat.type === "peer" && activeChat.peerId
              ? {
                  id: activeChat.peerId,
                  fullName: activeChat.title.replace(/^@/, ""),
                  username: activeChat.title.replace(/^@/, ""),
                  avatarUrl: activeChat.avatarUrl,
                }
              : undefined
          }
          currentUser={{
            id: user?.id || "",
            fullName: "Student",
            avatarUrl: profile?.avatar_url,
            points: profile?.points || 0,
          }}
          onBattleCreated={(battleId) => {
            setActiveBattleIdForArena(battleId);
            setBattleArenaRole("fighter");
          }}
        />
      )}

      {/* MODAL: Battle Arena & Results */}
      {activeBattleIdForArena && activeChat && (
        <BattleArenaModal
          isOpen={Boolean(activeBattleIdForArena)}
          onClose={() => setActiveBattleIdForArena(null)}
          battleId={activeBattleIdForArena}
          groupId={activeChat.id}
          currentUserId={user?.id || ""}
          currentUserName={profile?.username ? `@${profile.username}` : "Student"}
          userRole={battleArenaRole}
          onRunItBack={() => {
            setActiveBattleIdForArena(null);
            setIsHostBattleOpen(true);
          }}
        />
      )}
    </div>
  );
}

export default CommunityPage;
