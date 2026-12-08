import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  MessageCircle,
  PiggyBank,
  Radio,
  Send,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { NewMessageInput } from '../hooks/useFamilyFinance';
import { getMemberVisual } from '../lib/categoryIcons';
import { formatIDR, formatNumberInput, parseNumberInput } from '../lib/formatters';
import { CHAT_TOPIC_LABELS, ChatTopic, Family, FamilyMessage } from '../types/finance';

interface ChatViewProps {
  family: Family;
  currentUid: string;
  preferredMemberRole?: string;
  messages: FamilyMessage[];
  onSendMessage: (input: NewMessageInput) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
}

const TOPIC_COLORS: Record<ChatTopic, string> = {
  umum: 'text-[#0052CC] dark:text-sky-400',
  belanja: 'text-amber-600 dark:text-amber-400',
  anggaran: 'text-sky-600 dark:text-sky-400',
  tabungan: 'text-green-600 dark:text-green-400',
};

const QUICK_STARTERS: { label: string; text: string; topic: ChatTopic }[] = [
  { label: 'Izin belanja', text: 'Mau belanja kebutuhan dapur, aman?', topic: 'belanja' },
  { label: 'Cek anggaran', text: 'Pos anggaran bulan ini masih aman ya.', topic: 'anggaran' },
  { label: 'Sudah setor', text: 'Sudah setor ke tabungan keluarga.', topic: 'tabungan' },
];

export const ChatView: React.FC<ChatViewProps> = ({
  family,
  currentUid,
  preferredMemberRole,
  messages,
  onSendMessage,
  onDeleteMessage,
}) => {
  const [topicFilter, setTopicFilter] = useState<'all' | ChatTopic>('all');
  const [topic, setTopic] = useState<ChatTopic>('umum');
  const [senderRole, setSenderRole] = useState(
    preferredMemberRole && family.memberLabels.includes(preferredMemberRole)
      ? preferredMemberRole
      : family.memberLabels[0] || 'Ayah'
  );
  const [text, setText] = useState('');
  const [showAmountInput, setShowAmountInput] = useState(false);
  const [amountDisplay, setAmountDisplay] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages = useMemo(() => {
    if (topicFilter === 'all') return messages;
    return messages.filter((m) => m.topic === topicFilter);
  }, [messages, topicFilter]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length]);

  useEffect(() => {
    if (preferredMemberRole && family.memberLabels.includes(preferredMemberRole)) {
      setSenderRole(preferredMemberRole);
      return;
    }
    setSenderRole((prev) =>
      family.memberLabels.length > 0 && !family.memberLabels.includes(prev)
        ? family.memberLabels[0]
        : prev
    );
  }, [family.memberLabels, preferredMemberRole]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await onSendMessage({
        text: clean,
        topic,
        senderRole,
        relatedAmount: showAmountInput ? parseNumberInput(amountDisplay) : 0,
      });
      setText('');
      setAmountDisplay('');
      setShowAmountInput(false);
    } catch {
      setSendError('Pesan gagal terkirim. Periksa koneksi internet Anda.');
    } finally {
      setSending(false);
    }
  };

  const formatMsgTime = (createdAt: unknown): string => {
    if (!createdAt) return 'Baru saja';
    if (typeof (createdAt as { toDate?: () => Date }).toDate === 'function') {
      return (createdAt as { toDate: () => Date })
        .toDate()
        .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    if (createdAt instanceof Date) {
      return createdAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    return 'Baru saja';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
            Chat Keluarga
          </h1>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600 dark:text-green-400 shrink-0">
            <Radio className="w-3.5 h-3.5" />
            <span>{family.memberUids.length} akun</span>
          </span>
        </div>

        <div className="w-full sm:w-auto flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar">
          {(['all', 'belanja', 'anggaran', 'tabungan', 'umum'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicFilter(t)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                topicFilter === t
                  ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t === 'all' ? 'Semua' : CHAT_TOPIC_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Stream */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col h-[calc(100vh-260px)] min-h-[380px] max-h-[680px]">
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-3">
          {visibleMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950 text-[#0052CC] dark:text-sky-400 flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Belum ada obrolan koordinasi
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_STARTERS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      setText(q.text);
                      setTopic(q.topic);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#F4F7FC] dark:bg-slate-800 text-xs font-semibold text-[#0052CC] dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            visibleMessages.map((msg) => {
              const isMine = msg.senderUid === currentUid;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-1 px-1 max-w-full">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[160px] sm:max-w-none">
                      {msg.senderRole} · {msg.senderName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${TOPIC_COLORS[msg.topic]}`}>
                      {CHAT_TOPIC_LABELS[msg.topic]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatMsgTime(msg.createdAt)}</span>
                  </div>

                  <div className="flex items-end gap-1.5 max-w-[88%] sm:max-w-[75%]">
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => void onDeleteMessage(msg.id)}
                        aria-label="Hapus pesan"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <div
                      className={`rounded-2xl px-3.5 sm:px-4 py-2.5 text-sm leading-relaxed space-y-1.5 ${
                        isMine
                          ? 'bg-gradient-to-br from-[#0052CC] to-[#007BFF] text-white rounded-br-sm shadow-sm shadow-blue-600/15'
                          : 'bg-[#F4F7FC] dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm border border-slate-200/70 dark:border-slate-700'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      {msg.relatedAmount > 0 && (
                        <p
                          className={`font-mono text-xs font-bold pt-1 border-t tabular-nums ${
                            isMine
                              ? 'border-white/20 text-[#FACC15]'
                              : 'border-slate-200 dark:border-slate-700 text-[#0052CC] dark:text-sky-400'
                          }`}
                        >
                          Nominal: {formatIDR(msg.relatedAmount)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleSend}
          className="border-t border-slate-100 dark:border-slate-800 p-3 sm:p-4 space-y-2.5 bg-white/95 dark:bg-slate-900/95 rounded-b-3xl"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Peran pengirim"
              className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 overflow-x-auto no-scrollbar max-w-full"
            >
              {family.memberLabels.map((m) => {
                const mVis = getMemberVisual(m);
                const MIcon = mVis.icon;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSenderRole(m)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      senderRole === m
                        ? `bg-gradient-to-r ${mVis.activeBgClass} text-white shadow-sm`
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <MIcon className="w-3.5 h-3.5" />
                    <span>{m}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Topik chat"
              className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 overflow-x-auto no-scrollbar max-w-full"
            >
              {(
                [
                  { id: 'umum', Icon: MessageCircle },
                  { id: 'belanja', Icon: ShoppingBag },
                  { id: 'anggaran', Icon: Wallet },
                  { id: 'tabungan', Icon: PiggyBank },
                ] as const
              ).map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTopic(id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    topic === id
                      ? 'bg-white dark:bg-slate-800 text-[#0052CC] dark:text-sky-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{CHAT_TOPIC_LABELS[id]}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAmountInput((v) => !v)}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold whitespace-nowrap ${
                showAmountInput
                  ? 'border-[#005CE6] bg-blue-50 dark:bg-blue-950/60 text-[#0052CC] dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              + Rp
            </button>

            {showAmountInput && (
              <div className="flex items-center rounded-xl border border-blue-300 dark:border-blue-700 bg-[#F4F7FC] dark:bg-slate-950 px-2.5 min-h-[40px] w-36">
                <span className="font-mono text-xs text-slate-500 mr-1">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountDisplay}
                  onChange={(e) => setAmountDisplay(formatNumberInput(e.target.value))}
                  placeholder="0"
                  className="w-full bg-transparent font-mono text-xs font-bold text-slate-900 dark:text-white outline-none"
                />
              </div>
            )}
          </div>

          {sendError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {sendError}
            </p>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={500}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan koordinasi..."
              className="flex-1 min-w-0 min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 px-4 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
            />
            <button
              type="submit"
              disabled={!text.trim() || sending}
              aria-label="Kirim pesan"
              className="min-h-[44px] min-w-[48px] px-4 rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-blue-600/20 whitespace-nowrap shrink-0"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span className="hidden sm:inline text-xs">{sending ? 'Mengirim' : 'Kirim'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
