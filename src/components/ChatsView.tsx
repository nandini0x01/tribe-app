import React, { useState } from 'react';
import {
  Send,
  AlertTriangle,
  Vote,
  Map,
  Receipt,
  ShieldCheck,
  LogOut,
  Flag,
  CheckCircle2,
  Users,
} from 'lucide-react';
import type { ChatMessage, TribeGroup, UserProfile } from '../types';
import { api } from '../api';

interface ChatsViewProps {
  me: UserProfile;
  users: UserProfile[];
  groups: TribeGroup[];
  directMessages: Record<string, ChatMessage[]>;
  matchedIds: string[];
  selectedGroupId: string | null;
  selectedDmId: string | null;
  onSelectGroup: (id: string) => void;
  onSelectDm: (id: string) => void;
  onRefresh: () => Promise<void>;
  onReportUser: (userId: string, name: string) => void;
}

export const ChatsView: React.FC<ChatsViewProps> = ({
  me,
  users,
  groups,
  directMessages,
  matchedIds,
  selectedGroupId,
  selectedDmId,
  onSelectGroup,
  onSelectDm,
  onRefresh,
  onReportUser,
}) => {
  const [subTab, setSubTab] = useState<'chat' | 'polls' | 'itinerary' | 'expenses' | 'safety'>('chat');
  const [msgText, setMsgText] = useState('');
  const [pollQ, setPollQ] = useState('');
  const [pollOptA, setPollOptA] = useState('');
  const [pollOptB, setPollOptB] = useState('');
  const [itTime, setItTime] = useState('');
  const [itItem, setItItem] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const getUser = (id: string) => users.find((u) => u.id === id);
  const activeGroup = groups.find((g) => g.id === selectedGroupId) || (selectedDmId ? undefined : groups[0]);
  const activeDmUser = selectedDmId ? getUser(selectedDmId) : undefined;

  const handleSendGroupMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !msgText.trim()) return;
    setErrorMsg('');
    try {
      await api.sendGroupMessage(activeGroup.id, msgText);
      setMsgText('');
      await onRefresh();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDmUser || !msgText.trim()) return;
    setErrorMsg('');
    try {
      await api.sendDm(activeDmUser.id, msgText);
      setMsgText('');
      await onRefresh();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const renderMessageBubble = (m: ChatMessage) => {
    const sender = getUser(m.senderId);
    const mine = m.senderId === me.id;
    return (
      <div
        key={m.id}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: mine ? 'flex-end' : 'flex-start',
          marginBottom: 10,
        }}
      >
        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 3 }}>
          {mine ? 'You' : sender?.name || 'Member'} · {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div
          style={{
            maxWidth: '78%',
            padding: '10px 14px',
            borderRadius: 14,
            background: mine ? 'var(--bg-ink)' : 'var(--bg-muted)',
            color: mine ? '#fff' : 'var(--text-primary)',
            fontSize: 13.5,
            lineHeight: 1.45,
          }}
        >
          {m.text}
        </div>
        {m.safetyFlag?.flagged && (
          <div className="notice-box notice-warn" style={{ marginTop: 6, maxWidth: '82%', padding: '8px 10px' }}>
            <AlertTriangle size={15} style={{ flexShrink: 0 }} />
            <div>
              <strong>Anti-Scam Warning:</strong> {m.safetyFlag.warnings.join(' · ')}. Never send advance UPI
              deposits outside verified splits.
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Private Group Chats &amp; Connections</h2>
          <p>
            Authorized participants only · Live polls, shared itineraries, expense splitting &amp; anti-scam link protection.
          </p>
        </div>
      </div>

      <div className="chats-layout">
        {/* Sidebar: Groups + Direct Matches */}
        <aside className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            ACTIVITY &amp; TRIP GROUPS ({groups.length})
          </div>
          <div style={{ display: 'grid', gap: 6, marginBottom: 16 }}>
            {groups.map((g) => {
              const isSelected = !selectedDmId && activeGroup?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGroup(g.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--bg-ink)' : 'var(--border-subtle)',
                    background: isSelected ? 'var(--bg-ink)' : '#fff',
                    color: isSelected ? '#fff' : 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{g.name}</div>
                  <div style={{ fontSize: 11.5, opacity: 0.78 }}>
                    {g.kind === 'trip' ? 'Solo Trip' : 'Activity'} · {g.memberIds.length} members · Code {g.meetupCode}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            DIRECT CONNECTIONS ({matchedIds.length})
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {matchedIds.map((uid) => {
              const u = getUser(uid);
              if (!u) return null;
              const isSelected = selectedDmId === uid;
              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => onSelectDm(uid)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--accent-coral)' : 'var(--border-subtle)',
                    background: isSelected ? 'var(--accent-coral-soft)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <img src={u.avatar} alt={u.name} style={{ width: 28, height: 28, borderRadius: '50%' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{u.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{u.city}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Chat / Management Area */}
        <section className="card" style={{ padding: 18 }}>
          {errorMsg && (
            <div className="notice-box notice-danger" style={{ marginBottom: 12 }}>
              {errorMsg}
            </div>
          )}

          {activeDmUser ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src={activeDmUser.avatar} alt={activeDmUser.name} style={{ width: 38, height: 38, borderRadius: '50%' }} />
                  <div>
                    <h3 style={{ margin: 0, fontSize: 17 }}>{activeDmUser.name}</h3>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {activeDmUser.verifications.join(' · ')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onReportUser(activeDmUser.id, activeDmUser.name)}
                >
                  <Flag size={14} /> Report / Block
                </button>
              </div>

              <div style={{ minHeight: 280, maxHeight: 400, overflowY: 'auto', marginBottom: 14 }}>
                {(directMessages[activeDmUser.id] || []).map(renderMessageBubble)}
              </div>

              <form onSubmit={handleSendDm} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Write a message (suspicious links & UPI scams are flagged)..."
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <Send size={15} /> Send
                </button>
              </form>
            </div>
          ) : activeGroup ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18 }}>{activeGroup.name}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 3 }}>
                    <span><Users size={13} style={{ verticalAlign: 'middle' }} /> {activeGroup.memberIds.length} participants</span>
                    <span>Meetup Code: <strong>{activeGroup.meetupCode}</strong></span>
                    {activeGroup.tripCompleted && <span className="pill pill-emerald">Completed Safely</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className={`filter-chip ${subTab === 'chat' ? 'active' : ''}`} onClick={() => setSubTab('chat')}>
                    Chat
                  </button>
                  <button type="button" className={`filter-chip ${subTab === 'polls' ? 'active' : ''}`} onClick={() => setSubTab('polls')}>
                    <Vote size={13} style={{ verticalAlign: 'middle' }} /> Polls ({activeGroup.polls.length})
                  </button>
                  <button type="button" className={`filter-chip ${subTab === 'itinerary' ? 'active' : ''}`} onClick={() => setSubTab('itinerary')}>
                    <Map size={13} style={{ verticalAlign: 'middle' }} /> Itinerary
                  </button>
                  <button type="button" className={`filter-chip ${subTab === 'expenses' ? 'active' : ''}`} onClick={() => setSubTab('expenses')}>
                    <Receipt size={13} style={{ verticalAlign: 'middle' }} /> Split
                  </button>
                  <button type="button" className={`filter-chip ${subTab === 'safety' ? 'active' : ''}`} onClick={() => setSubTab('safety')}>
                    <ShieldCheck size={13} style={{ verticalAlign: 'middle' }} /> Attendance
                  </button>
                </div>
              </div>

              {subTab === 'chat' && (
                <div>
                  <div style={{ minHeight: 280, maxHeight: 380, overflowY: 'auto', marginBottom: 14 }} data-testid="group-chat-messages">
                    {activeGroup.messages.map(renderMessageBubble)}
                  </div>
                  <form onSubmit={handleSendGroupMessage} style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input"
                      placeholder="Coordinate meetup time or test scam warning (e.g. bit.ly link)..."
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      data-testid="group-chat-input"
                    />
                    <button type="submit" className="btn btn-primary" data-testid="group-chat-send">
                      <Send size={15} /> Send
                    </button>
                  </form>
                </div>
              )}

              {subTab === 'polls' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  {activeGroup.polls.map((poll) => (
                    <div key={poll.id} style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 14 }}>
                      <strong style={{ display: 'block', marginBottom: 10 }}>{poll.question}</strong>
                      <div style={{ display: 'grid', gap: 8 }}>
                        {poll.options.map((opt) => {
                          const voted = opt.votes.includes(me.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`btn ${voted ? 'btn-emerald' : 'btn-outline'}`}
                              style={{ justifyContent: 'space-between' }}
                              onClick={async () => {
                                await api.votePoll(activeGroup.id, poll.id, opt.id);
                                await onRefresh();
                              }}
                            >
                              <span>{opt.label}</span>
                              <span>{opt.votes.length} vote(s)</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  <form
                    style={{ display: 'grid', gap: 8, background: 'var(--bg-muted)', padding: 12, borderRadius: 12 }}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!pollQ || !pollOptA || !pollOptB) return;
                      await api.createPoll(activeGroup.id, pollQ, [pollOptA, pollOptB]);
                      setPollQ('');
                      setPollOptA('');
                      setPollOptB('');
                      await onRefresh();
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>Create Location / Time Poll</strong>
                    <input className="input" placeholder="Question (e.g. Which court or cafe?)" value={pollQ} onChange={(e) => setPollQ(e.target.value)} />
                    <div className="grid-2">
                      <input className="input" placeholder="Option 1" value={pollOptA} onChange={(e) => setPollOptA(e.target.value)} />
                      <input className="input" placeholder="Option 2" value={pollOptB} onChange={(e) => setPollOptB(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-ink btn-sm">Launch Poll</button>
                  </form>
                </div>
              )}

              {subTab === 'itinerary' && (
                <div style={{ display: 'grid', gap: 12 }}>
                  {activeGroup.itinerary.map((it) => (
                    <div key={it.id} style={{ display: 'flex', gap: 12, padding: 10, background: 'var(--bg-muted)', borderRadius: 10 }}>
                      <span className="pill pill-cobalt">{it.time}</span>
                      <span style={{ fontSize: 13.5, alignSelf: 'center' }}>{it.item}</span>
                    </div>
                  ))}
                  <form
                    style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!itTime || !itItem) return;
                      await api.addItinerary(activeGroup.id, itTime, itItem);
                      setItTime('');
                      setItItem('');
                      await onRefresh();
                    }}
                  >
                    <input className="input" style={{ width: 130 }} placeholder="Time (e.g. 6 PM)" value={itTime} onChange={(e) => setItTime(e.target.value)} />
                    <input className="input" style={{ flex: 1 }} placeholder="Add itinerary stop..." value={itItem} onChange={(e) => setItItem(e.target.value)} />
                    <button type="submit" className="btn btn-ink">Add Stop</button>
                  </form>
                </div>
              )}

              {subTab === 'expenses' && (
                <div style={{ display: 'grid', gap: 12 }}>
                  {activeGroup.expenses.map((ex) => {
                    const payer = getUser(ex.paidById);
                    const perPerson = Math.round(ex.amount / Math.max(1, ex.splitAmongIds.length));
                    return (
                      <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, border: '1px solid var(--border-subtle)', borderRadius: 10 }}>
                        <div>
                          <strong>{ex.title}</strong>
                          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            Paid by {payer?.name || 'Member'} · Split among {ex.splitAmongIds.length}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <strong>₹{ex.amount}</strong>
                          <div style={{ fontSize: 12, color: 'var(--accent-emerald)' }}>₹{perPerson} / person</div>
                        </div>
                      </div>
                    );
                  })}
                  <form
                    style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!expTitle || !(Number(expAmount) > 0)) return;
                      await api.addExpense(activeGroup.id, expTitle, Number(expAmount));
                      setExpTitle('');
                      setExpAmount('');
                      await onRefresh();
                    }}
                  >
                    <input className="input" style={{ flex: 1 }} placeholder="Expense description (e.g. Court fee)" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
                    <input className="input" style={{ width: 130 }} type="number" placeholder="Amount ₹" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} />
                    <button type="submit" className="btn btn-primary">Add &amp; Split</button>
                  </form>
                </div>
              )}

              {subTab === 'safety' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div className="notice-box notice-safety">
                    <ShieldCheck size={18} />
                    <div>
                      <strong>Mutual Meetup Code: {activeGroup.meetupCode}</strong> — Verify this 4-digit code in
                      person when meeting at the public venue.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-emerald"
                      onClick={async () => {
                        await api.confirmAttendance(activeGroup.id, 'confirm');
                        await onRefresh();
                      }}
                    >
                      <CheckCircle2 size={15} />
                      {activeGroup.attendanceConfirmedIds.includes(me.id)
                        ? 'Attendance Confirmed'
                        : 'Confirm Arrival & Attendance'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-cobalt"
                      onClick={async () => {
                        await api.confirmAttendance(activeGroup.id, 'complete');
                        await onRefresh();
                      }}
                    >
                      Mark Activity / Trip Completed Safely
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={async () => {
                        await api.leaveGroup(activeGroup.id);
                        await onRefresh();
                      }}
                    >
                      <LogOut size={15} /> Leave Group Anytime
                    </button>
                  </div>
                  <div>
                    <strong style={{ fontSize: 13 }}>Participants ({activeGroup.memberIds.length}):</strong>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      {activeGroup.memberIds.map((uid) => {
                        const u = getUser(uid);
                        if (!u) return null;
                        return (
                          <div key={uid} className="pill" style={{ gap: 8 }}>
                            <span>{u.name}</span>
                            {uid !== me.id && (
                              <button
                                type="button"
                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--accent-crimson)' }}
                                onClick={() => onReportUser(uid, u.name)}
                                title="Report or block"
                              >
                                <Flag size={12} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>
              Join an activity or match with a companion to start coordinating safely.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
