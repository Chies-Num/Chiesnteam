import React, { useMemo, useState } from 'react';
import { MessageSquare, Paperclip, Send, Users, X } from 'lucide-react';
import type { Conversation, PdfMaterial, PeerStudent, StudentProfile } from '../types';

interface StudentMessagesDrawerProps {
  isOpen: boolean;
  currentUser: StudentProfile;
  peers: PeerStudent[];
  conversations: Conversation[];
  pdfs: PdfMaterial[];
  activeConversationId: string;
  onSelectConversation: (convId: string) => void;
  onStartDmWithPeer: (peerId: string) => Promise<void>;
  onSendMessage: (
    convId: string,
    content: string,
    attachmentTitle?: string
  ) => Promise<void>;
  onClose: () => void;
}

export const StudentMessagesDrawer: React.FC<StudentMessagesDrawerProps> = ({
  isOpen,
  currentUser,
  peers,
  conversations,
  pdfs,
  activeConversationId,
  onSelectConversation,
  onStartDmWithPeer,
  onSendMessage,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const [attachmentTitle, setAttachmentTitle] = useState('');
  const [sending, setSending] = useState(false);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || conversations[0],
    [conversations, activeConversationId]
  );

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    setSending(true);
    try {
      await onSendMessage(activeConv.id, draft, attachmentTitle || undefined);
      setDraft('');
      setAttachmentTitle('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-messages-title"
    >
      <div className="bg-white w-full max-w-4xl h-full border-l border-stone-200 flex flex-col">
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="student-messages-title" className="text-lg font-bold text-stone-900">
              Student Messages & Study Channels
            </h2>
            <p className="text-xs text-slate-500">
              Direct messages with classmates and active course study rooms
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close messages"
            className="p-2 text-slate-500 hover:text-stone-900 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          {/* Conversations & Peer Directory */}
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-stone-200 overflow-y-auto bg-slate-50/60 p-4 space-y-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 px-2">Conversations</div>
              <div className="mt-2 space-y-1">
                {conversations.map((conv) => {
                  const selected = activeConv?.id === conv.id;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                        selected
                          ? 'bg-white border border-stone-200 text-stone-900'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold truncate">
                          {conv.kind === 'group' ? (
                            <Users className="w-3.5 h-3.5 text-[#1B365D] shrink-0" />
                          ) : (
                            <MessageSquare className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span className="truncate">{conv.title}</span>
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#1B365D] shrink-0">
                            {conv.unreadCount} new
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                        {conv.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200">
              <div className="text-xs font-semibold text-slate-500 px-2">Classmates</div>
              <div className="mt-2 space-y-1">
                {peers.map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => onStartDmWithPeer(peer.id)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="text-xs font-semibold text-stone-900">{peer.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {peer.major} · {peer.statusNote}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Active Thread */}
          <section className="md:col-span-8 flex flex-col min-h-0">
            {activeConv ? (
              <>
                <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">{activeConv.title}</h3>
                    <p className="text-xs text-slate-500">{activeConv.subtitle}</p>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {activeConv.messages.length} messages
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {activeConv.messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <MessageSquare className="w-7 h-7 text-slate-300" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        Start studying together
                      </p>
                      <p className="mt-1 text-xs text-slate-500 max-w-xs">
                        Send a question, schedule a lab session, or attach a school PDF packet below.
                      </p>
                    </div>
                  ) : (
                    activeConv.messages.map((msg) => {
                      const isMe = msg.senderId === currentUser.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div className="text-[11px] text-slate-500 mb-1">
                            {isMe ? 'You' : msg.senderName} · {msg.createdAt}
                          </div>
                          <div
                            className={`max-w-[82%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                              isMe
                                ? 'bg-[#1B365D] text-white'
                                : 'bg-slate-100 text-stone-900 border border-stone-200'
                            }`}
                          >
                            <p>{msg.content}</p>
                            {msg.attachmentTitle && (
                              <div
                                className={`mt-2 pt-2 border-t text-xs flex items-center gap-1.5 ${
                                  isMe
                                    ? 'border-blue-500 text-blue-100'
                                    : 'border-stone-200 text-[#1B365D]'
                                }`}
                              >
                                <Paperclip className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{msg.attachmentTitle}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-4 border-t border-stone-200 bg-slate-50/70 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      value={attachmentTitle}
                      onChange={(e) => setAttachmentTitle(e.target.value)}
                      aria-label="Attach study material"
                      className="text-xs bg-white border border-stone-200 rounded-md px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">Attach PDF material (optional)</option>
                      {pdfs.map((pdf) => (
                        <option key={pdf.id} value={`${pdf.title}.pdf`}>
                          {pdf.course} — {pdf.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Message ${activeConv.title}...`}
                      className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-50 rounded-lg whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" />
                      Send
                    </button>
                  </div>
                </form>
              </>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
};
