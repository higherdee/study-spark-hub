import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Swords,
  Zap,
  BookOpen,
  Upload,
  Mic,
  Square,
  Sparkles,
  AlertCircle,
  Check,
  X,
  FileText,
  Clock,
  Coins,
  ChevronRight,
  Loader2,
  Users,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  RotateCw,
  Minus,
  Plus,
  Link2,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  getGroupMembersWithBalancesServerFn,
  createStudyBattleServerFn,
} from "@/lib/battle.functions";
import { getMaterialsForChatServerFn } from "@/lib/community.functions";
import { transcribeVoiceAudioServerFn } from "@/lib/ai/study-assistant.functions";
import { useMembership } from "@/hooks/use-membership";
import { battleAudio } from "@/lib/battle-audio";

interface HostBattleModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  groupTitle: string;
  isDirectPeer?: boolean | undefined;
  peerUser?:
    | {
        id: string;
        fullName: string;
        username: string;
        avatarUrl?: string | null | undefined;
        points?: number | undefined;
      }
    | undefined;
  currentUser: {
    id: string;
    fullName?: string | null | undefined;
    avatarUrl?: string | null | undefined;
    points?: number | undefined;
  };
  onBattleCreated?: ((battleId: string) => void) | undefined;
}

type SourceType = "topic" | "file" | "library" | "voice";

const CURATED_TOPICS = [
  "Thermodynamics & Heat Cycles",
  "Organic Reaction Mechanisms",
  "Macroeconomics & Fiscal Policy",
  "Data Structures & Tree Traversal",
  "Cellular Respiration & Krebs Cycle",
  "Linear Algebra & Eigenvalues",
];

export function HostBattleModal({
  isOpen,
  onClose,
  groupId,
  groupTitle,
  isDirectPeer = false,
  peerUser,
  currentUser,
  onBattleCreated,
}: HostBattleModalProps) {
  const membership = useMembership();
  const maxQuestions = membership.data?.paid ? 50 : 5;
  // Battle Config State
  const [battleTitle, setBattleTitle] = useState("");
  const [mode, setMode] = useState<"mcq" | "theory">("mcq");
  const [timePerQuestion, setTimePerQuestion] = useState<number>(20);
  const [customTime, setCustomTime] = useState<string>("");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [customQuestionCount, setCustomQuestionCount] = useState<string>("");
  const [stakeAmount, setStakeAmount] = useState<number>(0);
  const [customStake, setCustomStake] = useState<string>("");

  // Omni-Source State
  const [sourceType, setSourceType] = useState<SourceType>("topic");
  const [topicPrompt, setTopicPrompt] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{ name: string; content: string } | null>(null);
  const [selectedLibraryMat, setSelectedLibraryMat] = useState<{
    id: string;
    title: string;
    course: string;
  } | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  // Fighter Selection & Sponsoring State
  const [selectAll, setSelectAll] = useState(true);
  const [selectedFighterIds, setSelectedFighterIds] = useState<string[]>([]);
  const [sponsoredFighterIds, setSponsoredFighterIds] = useState<string[]>([]);

  // Loading state
  const [isCreating, setIsCreating] = useState(false);

  // MediaRecorder Ref for Voice Input
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Fetch Group Members with Live Point Balances
  const { data: members = [], isLoading: isLoadingMembers } = useQuery({
    queryKey: ["group-members-balances", groupId],
    enabled: isOpen && Boolean(groupId),
    queryFn: async () => {
      return await getGroupMembersWithBalancesServerFn({ data: { groupId } });
    },
  });

  // 2. Fetch Library Materials
  const { data: libraryMaterials = [] } = useQuery({
    queryKey: ["chat-materials", groupId],
    enabled: isOpen && sourceType === "library",
    queryFn: async () => {
      return await getMaterialsForChatServerFn({ data: { limit: 12 } });
    },
  });

  // Initialize selected fighters when members load
  useEffect(() => {
    if (members.length > 0) {
      if (selectAll) {
        setSelectedFighterIds(members.map((m) => m.id));
      }
    }
  }, [members, selectAll]);

  // Compute lowest balance among selected fighters
  const selectedMembers = members.filter((m) => selectedFighterIds.includes(m.id));
  const underfundedMembers = selectedMembers.filter(
    (m) => m.id !== currentUser.id && !sponsoredFighterIds.includes(m.id) && m.points < stakeAmount,
  );
  const minBalance =
    selectedMembers.length > 0 ? Math.min(...selectedMembers.map((m) => m.points)) : 0;

  // Real-time Pot calculation
  const totalPot = stakeAmount * (selectedFighterIds.length || 1);

  // Toggle Fighter
  const toggleFighter = (id: string) => {
    if (id === currentUser.id) return; // host is always included
    setSelectedFighterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Toggle Sponsor for a fighter
  const toggleSponsor = (id: string) => {
    setSponsoredFighterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Auto-Cap Stake resolution
  const handleAutoCapStake = () => {
    const capped = Math.max(0, minBalance);
    setStakeAmount(capped);
    setCustomStake("");
    toast.info(`Stake calibrated to ${capped} pts to match lowest member balance.`);
  };

  // Bench Underfunded Fighters
  const handleBenchUnderfunded = () => {
    const underfundedIds = underfundedMembers.map((m) => m.id);
    setSelectedFighterIds((prev) => prev.filter((id) => !underfundedIds.includes(id)));
    toast.info(`Benched ${underfundedIds.length} underfunded scholars.`);
  };

  // Sponsor All Underfunded
  const handleSponsorAll = () => {
    const underfundedIds = underfundedMembers.map((m) => m.id);
    setSponsoredFighterIds((prev) => Array.from(new Set([...prev, ...underfundedIds])));
    toast.success(`You are sponsoring buy-ins for ${underfundedIds.length} scholar(s)!`);
  };

  // File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (!/\.txt$/i.test(file.name) || file.size > 1024 * 1024)
        throw new Error("Choose a text file under 1 MB. For PDFs, select a library material.");
      const text = (await file.text()).trim();
      if (text.length < 40)
        throw new Error("Add a clear passage of at least 40 characters to study.");
      setUploadedFile({
        name: file.name,
        content: text.slice(0, 16000),
      });
      if (!battleTitle) setBattleTitle(file.name.replace(/\.[^/.]+$/, ""));
      toast.success(`Loaded: ${file.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This file could not be read.");
    }
  };

  // Voice Prompt Recording via MediaRecorder + Groq Whisper
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((d) => d + 1);
      }, 1000);
    } catch {
      toast.error("Microphone access was denied or is unavailable.");
    }
  };

  const stopVoiceRecording = async () => {
    if (!mediaRecorderRef.current) return;

    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setIsRecording(false);

    mediaRecorderRef.current.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        try {
          toast.loading("Transcribing prompt with Whisper...", { id: "whisper-tx" });
          const res = await transcribeVoiceAudioServerFn({
            data: { audioBase64: base64Audio },
          });
          toast.dismiss("whisper-tx");
          if (res?.transcript) {
            setVoiceTranscript(res.transcript);
            if (!battleTitle) setBattleTitle(res.transcript.slice(0, 42) + "...");
            toast.success("Voice prompt transcribed!");
          } else {
            toast.error("Could not transcribe audio. Please try again.");
          }
        } catch {
          toast.dismiss("whisper-tx");
          toast.error("Transcription failed.");
        }
      };
      reader.readAsDataURL(audioBlob);
    };

    mediaRecorderRef.current.stop();
  };

  // Launch Battle
  const handleLaunchBattle = async () => {
    const topic =
      sourceType === "topic"
        ? topicPrompt.trim()
        : sourceType === "voice"
          ? voiceTranscript.trim()
          : sourceType === "file"
            ? uploadedFile?.content
            : selectedLibraryMat?.id;
    if (!topic || topic.length < 3) {
      toast.error("Choose a topic or source before generating the battle questions.");
      return;
    }
    const count = customQuestionCount ? Number(customQuestionCount) : questionCount;
    if (!Number.isInteger(count) || count < 1 || count > maxQuestions) {
      toast.error(`Choose between 1 and ${maxQuestions} questions.`);
      return;
    }
    const finalTitle =
      battleTitle.trim() ||
      (sourceType === "library"
        ? selectedLibraryMat?.title
        : sourceType === "file"
          ? uploadedFile?.name
          : topic.slice(0, 100)) ||
      "Study battle";

    if (selectedFighterIds.length === 0) {
      toast.error("Select at least one opponent or contestant.");
      return;
    }

    let sourceContext = topicPrompt;
    let sourceSummary = "Topic Prompt: " + (topicPrompt || finalTitle);
    if (sourceType === "file" && uploadedFile) {
      sourceContext = uploadedFile.content;
      sourceSummary = "Document: " + uploadedFile.name;
    } else if (sourceType === "library" && selectedLibraryMat) {
      sourceContext = selectedLibraryMat.title + " " + selectedLibraryMat.course;
      sourceSummary = "Library: " + selectedLibraryMat.title;
    } else if (sourceType === "voice" && voiceTranscript) {
      sourceContext = voiceTranscript;
      sourceSummary = "Voice Prompt: " + voiceTranscript;
    }

    setIsCreating(true);
    try {
      const battle = await createStudyBattleServerFn({
        data: {
          groupId,
          hostId: currentUser.id,
          hostName: currentUser.fullName || "Scholar",
          hostAvatar: currentUser.avatarUrl,
          title: finalTitle,
          mode,
          sourceSummary,
          sourceContext,
          sourceMaterialId: sourceType === "library" ? selectedLibraryMat?.id : undefined,
          timePerQuestion: mode === "mcq" ? timePerQuestion : null,
          questionCount: count,
          stakeAmount,
          fighterIds: selectedFighterIds,
          sponsoredIds: sponsoredFighterIds,
        },
      });

      battleAudio.playBattleHorn();
      toast.success(
        isDirectPeer ? "⚡ 1v1 Challenge dispatched!" : "⚡ Battle Lobby opened in chat!",
      );
      if (onBattleCreated) onBattleCreated(battle.id);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to launch battle challenge.");
    } finally {
      setIsCreating(false);
    }
  };

  const resetBattleSetup = () => {
    setBattleTitle("");
    setTopicPrompt("");
    setMode("mcq");
    setQuestionCount(5);
    setCustomQuestionCount("");
    setStakeAmount(0);
    setCustomStake("");
    setTimePerQuestion(20);
    setCustomTime("");
    setSourceType("topic");
    setSelectedLibraryMat(null);
    setUploadedFile(null);
    setVoiceTranscript("");
    setSelectAll(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        className="battle-sheet app-battle-host-dialog max-h-[92dvh] w-[calc(100%-1rem)] max-w-lg overflow-hidden rounded-[1.75rem] border border-border/80 bg-card p-0 shadow-pop"
      >
        <div className="flex max-h-[calc(92dvh-0.5rem)] flex-col overflow-hidden">
          <div className="battle-sheet-header">
            <button
              type="button"
              onClick={onClose}
              className="battle-sheet-icon-button"
              aria-label="Close battle setup"
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            <DialogTitle className="font-display text-[1.75rem] font-normal tracking-tight text-ink">
              Start a battle
            </DialogTitle>
            <button
              type="button"
              onClick={resetBattleSetup}
              className="battle-sheet-icon-button"
              aria-label="Reset battle setup"
            >
              <RotateCw aria-hidden="true" />
            </button>
          </div>

          <div className="battle-sheet-body">
            <p className="text-sm leading-relaxed text-ink-soft">
              Pick a topic and invite people in this conversation. You can play for free or set a
              SyllaPoints stake.
            </p>

            <div className="battle-sheet-field">
              <label htmlFor="battle-topic" className="battle-sheet-floating-label">
                Topic
              </label>
              <Input
                id="battle-topic"
                value={topicPrompt}
                onChange={(e) => {
                  setTopicPrompt(e.target.value);
                  if (!battleTitle) setBattleTitle(e.target.value);
                }}
                placeholder="Topic"
                className="battle-sheet-input h-14 text-base"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMode("mcq")}
                className={cn("battle-sheet-choice", mode === "mcq" && "is-active")}
              >
                Multiple choice
              </button>
              <button
                type="button"
                onClick={() => setMode("theory")}
                className={cn("battle-sheet-choice", mode === "theory" && "is-active")}
              >
                Theory
              </button>
            </div>

            <div className="battle-sheet-row">
              <span className="text-base font-medium text-ink">
                {customQuestionCount || questionCount} questions
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCustomQuestionCount("");
                    setQuestionCount((count) => Math.max(1, count - 1));
                  }}
                  className="battle-sheet-step"
                  aria-label="Decrease question count"
                >
                  <Minus aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomQuestionCount("");
                    setQuestionCount((count) => Math.min(maxQuestions, count + 1));
                  }}
                  className="battle-sheet-step"
                  aria-label="Increase question count"
                >
                  <Plus aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="battle-sheet-field">
              <label htmlFor="battle-stake" className="battle-sheet-floating-label">
                Stake per player (optional)
              </label>
              <Input
                id="battle-stake"
                type="number"
                min={0}
                value={customStake || (stakeAmount > 0 ? String(stakeAmount) : "")}
                onChange={(e) => {
                  setCustomStake(e.target.value);
                  const value = Number(e.target.value);
                  setStakeAmount(Number.isFinite(value) && value >= 0 ? value : 0);
                }}
                placeholder="0"
                className="battle-sheet-input h-14 text-base"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Leave blank for a friendly match. Your stake is deducted when you host.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  setSourceType((current) => (current === "library" ? "topic" : "library"))
                }
                className={cn(
                  "battle-sheet-material-button",
                  sourceType === "library" && "is-active",
                )}
              >
                <Link2 aria-hidden="true" />
                Use course material
              </button>

              {sourceType === "library" && (
                <div className="battle-sheet-library max-h-44 space-y-1.5 overflow-y-auto">
                  {libraryMaterials.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No course materials found in library.
                    </p>
                  ) : (
                    libraryMaterials.map((mat: any) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => {
                          setSelectedLibraryMat({
                            id: mat.id,
                            title: mat.title,
                            course: mat.course,
                          });
                          if (!battleTitle) setBattleTitle(mat.title);
                        }}
                        className={cn(
                          "battle-sheet-material-option",
                          selectedLibraryMat?.id === mat.id && "is-selected",
                        )}
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <strong>{mat.title}</strong>
                          <small>{mat.course}</small>
                        </span>
                        {selectedLibraryMat?.id === mat.id && (
                          <Check className="size-4 shrink-0 text-forest" aria-hidden="true" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}

              <details className="battle-sheet-more">
                <summary>More topic options</summary>
                <div className="space-y-2 pt-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSourceType("file")}
                      className={cn("battle-sheet-choice", sourceType === "file" && "is-active")}
                    >
                      <Upload className="size-3.5" aria-hidden="true" /> Upload text
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceType("voice")}
                      className={cn("battle-sheet-choice", sourceType === "voice" && "is-active")}
                    >
                      <Mic className="size-3.5" aria-hidden="true" /> Voice note
                    </button>
                  </div>

                  {sourceType === "file" && (
                    <div>
                      {uploadedFile ? (
                        <div className="battle-sheet-attachment">
                          <FileText className="size-4 shrink-0 text-brand" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">
                            {uploadedFile.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setUploadedFile(null)}
                            className="battle-sheet-icon-button"
                            aria-label="Remove uploaded file"
                          >
                            <X aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <label className="battle-sheet-upload">
                          <Upload className="size-5 text-forest/70" aria-hidden="true" />
                          <span className="text-xs font-semibold text-ink">
                            Upload a text passage
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            Text files up to 1 MB.
                          </span>
                          <input
                            type="file"
                            accept=".txt,text/plain"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {sourceType === "voice" && (
                    <div className="battle-sheet-voice">
                      {isRecording ? (
                        <div className="flex items-center gap-3">
                          <span className="size-2.5 animate-ping rounded-full bg-destructive" />
                          <span className="font-mono text-xs font-bold text-destructive">
                            Recording ({recordingDuration}s)
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={stopVoiceRecording}
                            className="rounded-full bg-destructive text-white"
                          >
                            <Square className="size-3 fill-current" aria-hidden="true" /> Stop
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={startVoiceRecording}
                          className="rounded-full bg-forest text-white"
                        >
                          <Mic className="size-3.5" aria-hidden="true" /> Record prompt
                        </Button>
                      )}
                      {voiceTranscript && (
                        <p className="mt-2 text-xs italic leading-relaxed text-ink-soft">
                          “{voiceTranscript}”
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </details>
            </div>

            <div className="battle-sheet-invite">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Invite
                </span>
                {members.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !selectAll;
                      setSelectAll(next);
                      setSelectedFighterIds(
                        next ? members.map((member: any) => member.id) : [currentUser.id],
                      );
                    }}
                    className="text-[11px] font-semibold text-brand"
                  >
                    {selectAll ? "Select none" : "Select all"}
                  </button>
                )}
              </div>
              <div className="battle-sheet-invite-list max-h-44 space-y-1.5 overflow-y-auto">
                {isLoadingMembers ? (
                  <div className="flex items-center justify-center gap-2 py-5 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin text-forest" aria-hidden="true" />{" "}
                    Loading people…
                  </div>
                ) : members.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No people found in this conversation.
                  </p>
                ) : (
                  members.map((member: any) => {
                    const isHost = member.id === currentUser.id;
                    const isSelected = selectedFighterIds.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleFighter(member.id)}
                        disabled={isHost}
                        className={cn("battle-sheet-invite-row", isSelected && "is-selected")}
                      >
                        <span className={cn("battle-sheet-checkbox", isSelected && "is-checked")}>
                          <Check aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-ink">
                          @{member.username || member.full_name || "student"}
                        </span>
                        {isHost && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Host
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
              {underfundedMembers.length > 0 && stakeAmount > 0 && (
                <p className="rounded-xl border border-brass/30 bg-brass/10 px-3 py-2 text-[11px] leading-relaxed text-brass-ink">
                  {underfundedMembers.length} player(s) have less than {stakeAmount} pts. Their
                  stake needs sponsorship or a lower stake.
                </p>
              )}
            </div>
          </div>

          <div className="battle-sheet-footer">
            <button
              type="button"
              disabled={isCreating || selectedFighterIds.length === 0}
              onClick={handleLaunchBattle}
              className="battle-sheet-submit"
            >
              {isCreating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Preparing questions…
                </>
              ) : isDirectPeer ? (
                "Send 1v1 challenge"
              ) : (
                "Create and invite"
              )}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
