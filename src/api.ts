async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  bootstrap: () => request('/api/bootstrap'),
  resetDemo: () => request('/api/reset', { method: 'POST' }),
  updateProfile: (payload: Record<string, unknown>) =>
    request('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getDiscover: (activity: string, womenOnly: boolean) =>
    request(`/api/discover?activity=${encodeURIComponent(activity)}&womenOnly=${womenOnly}`),
  swipe: (targetUserId: string, direction: 'left' | 'right') =>
    request('/api/discover/swipe', { method: 'POST', body: JSON.stringify({ targetUserId, direction }) }),
  resetSwipes: () => request('/api/discover/reset-swipes', { method: 'POST' }),
  createActivity: (payload: Record<string, unknown>) =>
    request('/api/activities', { method: 'POST', body: JSON.stringify(payload) }),
  requestActivityJoin: (id: string) =>
    request(`/api/activities/${id}/request`, { method: 'POST' }),
  approveActivityJoin: (id: string, userId: string, decision: 'approve' | 'reject' = 'approve') =>
    request(`/api/activities/${id}/approve`, { method: 'POST', body: JSON.stringify({ userId, decision }) }),
  createTrip: (payload: Record<string, unknown>) =>
    request('/api/trips', { method: 'POST', body: JSON.stringify(payload) }),
  requestTripJoin: (id: string) =>
    request(`/api/trips/${id}/request`, { method: 'POST' }),
  approveTripJoin: (id: string, userId: string) =>
    request(`/api/trips/${id}/approve`, { method: 'POST', body: JSON.stringify({ userId }) }),
  randomAdventureMatch: (payload: Record<string, unknown>) =>
    request('/api/trips/random-match', { method: 'POST', body: JSON.stringify(payload) }),
  sendGroupMessage: (groupId: string, text: string) =>
    request(`/api/groups/${groupId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),
  createPoll: (groupId: string, question: string, options: string[]) =>
    request(`/api/groups/${groupId}/polls`, { method: 'POST', body: JSON.stringify({ question, options }) }),
  votePoll: (groupId: string, pollId: string, optionId: string) =>
    request(`/api/groups/${groupId}/polls/${pollId}/vote`, { method: 'POST', body: JSON.stringify({ optionId }) }),
  addItinerary: (groupId: string, time: string, item: string) =>
    request(`/api/groups/${groupId}/itinerary`, { method: 'POST', body: JSON.stringify({ time, item }) }),
  addExpense: (groupId: string, title: string, amount: number) =>
    request(`/api/groups/${groupId}/expenses`, { method: 'POST', body: JSON.stringify({ title, amount }) }),
  confirmAttendance: (groupId: string, action: 'confirm' | 'complete' = 'confirm') =>
    request(`/api/groups/${groupId}/attendance`, { method: 'POST', body: JSON.stringify({ action }) }),
  leaveGroup: (groupId: string) =>
    request(`/api/groups/${groupId}/leave`, { method: 'POST' }),
  sendDm: (partnerId: string, text: string) =>
    request(`/api/dm/${partnerId}`, { method: 'POST', body: JSON.stringify({ text }) }),
  completeVerification: (check: string) =>
    request('/api/safety/verify', { method: 'POST', body: JSON.stringify({ check }) }),
  triggerSos: (payload: Record<string, unknown>) =>
    request('/api/safety/sos', { method: 'POST', body: JSON.stringify(payload) }),
  resolveSos: (id: string) =>
    request(`/api/safety/sos/${id}/resolve`, { method: 'POST' }),
  addTrustedContact: (payload: Record<string, unknown>) =>
    request('/api/safety/contacts', { method: 'POST', body: JSON.stringify(payload) }),
  updateTrustedContact: (id: string, permissions: Record<string, boolean>) =>
    request(`/api/safety/contacts/${id}`, { method: 'PUT', body: JSON.stringify({ permissions }) }),
  deleteTrustedContact: (id: string) =>
    request(`/api/safety/contacts/${id}`, { method: 'DELETE' }),
  startLocationSession: (payload: Record<string, unknown>) =>
    request('/api/safety/location', { method: 'POST', body: JSON.stringify(payload) }),
  toggleLocationSession: (id: string, action: 'toggle' | 'revoke' | 'share_with_contact') =>
    request(`/api/safety/location/${id}/toggle`, { method: 'POST', body: JSON.stringify({ action }) }),
  updateFirstMeeting: (payload: Record<string, unknown>) =>
    request('/api/safety/first-meeting', { method: 'PUT', body: JSON.stringify(payload) }),
  createCheckIn: (payload: Record<string, unknown>) =>
    request('/api/safety/checkins', { method: 'POST', body: JSON.stringify(payload) }),
  actionCheckIn: (id: string, action: 'confirm_safe' | 'simulate_reminder' | 'simulate_missed') =>
    request(`/api/safety/checkins/${id}/action`, { method: 'POST', body: JSON.stringify({ action }) }),
  submitReport: (payload: Record<string, unknown>) =>
    request('/api/safety/report', { method: 'POST', body: JSON.stringify(payload) }),
  unblockUser: (targetUserId: string) =>
    request('/api/safety/unblock', { method: 'POST', body: JSON.stringify({ targetUserId }) }),
};
