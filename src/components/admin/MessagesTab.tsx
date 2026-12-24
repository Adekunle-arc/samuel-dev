import React, { useState } from 'react';
import { Check, Mail, MailOpen, Trash2 } from 'lucide-react';
import { deleteMessageAdmin, markMessageReadAdmin } from '../../services/portfolioService';
import type { ContactMessage } from '../../types/portfolio';

interface MessagesTabProps {
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export function MessagesTab({ messages, onRefresh, onNotice }: MessagesTabProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selected, setSelected] = useState<ContactMessage | null>(messages[0] || null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);

  const filtered = messages.filter((m) => {
    if (filter === 'unread') return !m.read;
    if (filter === 'read') return m.read;
    return true;
  });

  const handleToggleRead = async (msg: ContactMessage) => {
    try {
      await markMessageReadAdmin(msg.id, !msg.read);
      if (selected?.id === msg.id) {
        setSelected({ ...msg, read: !msg.read });
      }
      await onRefresh();
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to update message status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0E2340]">Contact Inbox</h2>
          <p className="text-sm text-[#52627A]">
            Recruiter and client messages submitted through the Contact page ({messages.filter((m) => !m.read).length} unread).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'unread', 'read'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize ${
                filter === f
                  ? 'bg-[#0E2340] text-white'
                  : 'bg-white border border-[#12233B]/15 text-[#12233B]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-[#12233B]/10 text-center space-y-2">
          <Mail className="w-8 h-8 text-[#C85A17] mx-auto" />
          <p className="font-semibold text-[#0E2340]">No messages in this view</p>
          <p className="text-sm text-[#52627A]">Submitted contact form inquiries appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Structured Message List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#12233B]/10 divide-y divide-[#12233B]/10 max-h-[540px] overflow-y-auto">
            {filtered.map((msg) => {
              const isSelected = selected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelected(msg)}
                  className={`w-full text-left p-4 transition-colors space-y-1 ${
                    isSelected ? 'bg-[#EDE9DF]' : 'hover:bg-[#F6F4EF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0E2340] truncate">{msg.name}</span>
                    <span
                      className={`text-[11px] font-mono-tabular ${
                        msg.read ? 'text-[#52627A]' : 'text-[#C85A17] font-semibold'
                      }`}
                    >
                      {msg.read ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#153156] truncate">{msg.subject}</p>
                  <p className="text-xs text-[#52627A] truncate">{msg.email}</p>
                </button>
              );
            })}
          </div>

          {/* Message Detail Pane */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#12233B]/10 space-y-5">
            {selected ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#12233B]/10">
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-display text-xl font-bold text-[#0E2340] break-words">
                      {selected.subject}
                    </h3>
                    <p className="text-sm text-[#52627A]">
                      From <strong className="text-[#0E2340]">{selected.name}</strong> ({selected.email})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleRead(selected)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#12233B]/15 rounded-lg hover:border-[#0E2340]"
                    >
                      {selected.read ? <MailOpen className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5 text-[#C85A17]" />}
                      {selected.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selected)}
                      className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-sm text-[#12233B] leading-relaxed whitespace-pre-line min-h-[160px]">
                  {selected.message}
                </div>

                <div className="pt-4 border-t border-[#12233B]/10">
                  <a
                    href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0E2340] text-white rounded-lg hover:bg-[#C85A17]"
                  >
                    Reply via Email
                  </a>
                </div>
              </>
            ) : (
              <p className="text-sm text-[#52627A]">Select a message on the left to read its full content.</p>
            )}
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Delete Message?</h3>
            <p className="text-sm text-[#52627A]">
              Permanently delete inquiry from <strong>{deleteTarget.name}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold border rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteMessageAdmin(deleteTarget.id);
                    if (selected?.id === deleteTarget.id) setSelected(null);
                    setDeleteTarget(null);
                    await onRefresh();
                    onNotice('success', 'Message deleted.');
                  } catch (err) {
                    onNotice('error', err instanceof Error ? err.message : 'Delete failed.');
                  }
                }}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
