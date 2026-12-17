import express from 'express';
import { saveStore, resetStore } from './store.mjs';
import {
  sanitizeText,
  analyzeMessageSafety,
  recordAudit,
  applyProfilePrivacy,
} from './security.mjs';
import { computeCompatibility, findAdventureMatches } from './matching.mjs';

export function createApiRouter(getStore, setStore, broadcast) {
  const router = express.Router();

  const getCurrentUser = (store) =>
    store.users.find((u) => u.id === store.currentUserId) || store.users[0];

  const isMember = (group, userId) => group.memberIds.includes(userId);

  // Full bootstrap state for the current user
  router.get('/bootstrap', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const blocked = new Set(me.blockedUserIds || []);
    const matched = new Set(store.swipes.matchedIds || []);

    const users = store.users.map((u) => {
      if (u.id === me.id) return u;
      return applyProfilePrivacy(u, me.id, matched.has(u.id));
    });

    const visibleGroups = store.groups.filter((g) => isMember(g, me.id));

    res.json({
      me,
      users: users.filter((u) => !blocked.has(u.id)),
      swipes: store.swipes,
      activities: store.activities,
      trips: store.trips,
      groups: visibleGroups,
      directMessages: store.directMessages,
      trustedContacts: store.trustedContacts,
      sosIncidents: store.sosIncidents,
      locationSessions: store.locationSessions,
      safetyCheckIns: store.safetyCheckIns,
      firstMeetingSafety: store.firstMeetingSafety,
      reports: store.reports,
      auditLogs: store.auditLogs.slice(0, 40),
    });
  });

  // Reset demo data
  router.post('/reset', (req, res) => {
    const fresh = resetStore();
    setStore(fresh);
    broadcast('STORE_RESET', {});
    res.json({ ok: true });
  });

  // Module 1: Registration, Onboarding, Profile & Privacy Controls
  router.put('/profile', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const body = req.body || {};

    const fields = ['name', 'city', 'neighborhood', 'bio', 'travelStyle', 'budgetRange', 'preferredGroupSize', 'socialPace', 'gender'];
    for (const f of fields) {
      if (typeof body[f] === 'string') {
        me[f] = sanitizeText(body[f], 400);
      }
    }
    if (typeof body.age === 'number' && body.age >= 18 && body.age <= 99) {
      me.age = body.age;
    }
    if (Array.isArray(body.languages)) me.languages = body.languages.map((s) => sanitizeText(s, 40)).filter(Boolean);
    if (Array.isArray(body.interests)) me.interests = body.interests.map((s) => sanitizeText(s, 40)).filter(Boolean);
    if (Array.isArray(body.preferredActivities)) me.preferredActivities = body.preferredActivities.map((s) => sanitizeText(s, 40)).filter(Boolean);
    if (Array.isArray(body.availability)) me.availability = body.availability.map((s) => sanitizeText(s, 40)).filter(Boolean);
    if (body.privacy && typeof body.privacy === 'object') {
      me.privacy = { ...me.privacy, ...body.privacy };
    }
    if (body.womenSafetyMode && typeof body.womenSafetyMode === 'object') {
      me.womenSafetyMode = { ...me.womenSafetyMode, ...body.womenSafetyMode };
    }
    if (typeof body.mfaEnabled === 'boolean') me.mfaEnabled = body.mfaEnabled;
    if (typeof body.onboarded === 'boolean') me.onboarded = body.onboarded;

    recordAudit(store, {
      actorId: me.id,
      action: 'PROFILE_PRIVACY_UPDATED',
      targetType: 'User',
      targetId: me.id,
      details: 'Updated profile preferences and field-level privacy controls',
    });
    saveStore(store);
    res.json({ me });
  });

  // Module 2: Discover — Compatibility-scored companion deck & swipe
  router.get('/discover', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const activity = sanitizeText(String(req.query.activity || 'All'), 50);
    const womenOnly = req.query.womenOnly === 'true' || me.womenSafetyMode?.womenOnlyDiscovery;
    const blocked = new Set(me.blockedUserIds || []);
    const seen = new Set([...(store.swipes.likedIds || []), ...(store.swipes.skippedIds || [])]);
    const matched = new Set(store.swipes.matchedIds || []);

    const candidates = store.users
      .filter((u) => u.id !== me.id && !blocked.has(u.id) && !seen.has(u.id))
      .filter((u) => !womenOnly || u.gender === 'Woman')
      .map((u) => ({
        profile: applyProfilePrivacy(u, me.id, matched.has(u.id)),
        compatibility: computeCompatibility(me, u, activity),
      }))
      .sort((a, b) => b.compatibility.overallScore - a.compatibility.overallScore);

    res.json({ candidates });
  });

  router.post('/discover/swipe', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const { targetUserId, direction } = req.body || {};
    const target = store.users.find((u) => u.id === targetUserId);
    if (!target) return res.status(404).json({ error: 'Candidate not found' });

    let isMatch = false;
    if (direction === 'right') {
      if (!store.swipes.likedIds.includes(targetUserId)) {
        store.swipes.likedIds.push(targetUserId);
      }
      // Realistic mutual match simulation for compatible companions
      const compat = computeCompatibility(me, target);
      if (compat.overallScore >= 65 || !store.swipes.matchedIds.includes(targetUserId)) {
        isMatch = true;
        if (!store.swipes.matchedIds.includes(targetUserId)) {
          store.swipes.matchedIds.push(targetUserId);
        }
        if (!store.directMessages[targetUserId]) {
          store.directMessages[targetUserId] = [
            {
              id: `dm_${Date.now()}`,
              senderId: targetUserId,
              text: `Hi ${me.name}! Great to connect on TRIBE. Want to plan a public meetup or join an activity together?`,
              createdAt: new Date().toISOString(),
              safetyFlag: { flagged: false, severity: 'none', warnings: [] },
            },
          ];
        }
      }
    } else {
      if (!store.swipes.skippedIds.includes(targetUserId)) {
        store.swipes.skippedIds.push(targetUserId);
      }
    }

    saveStore(store);
    res.json({ isMatch, swipes: store.swipes, directMessages: store.directMessages });
  });

  router.post('/discover/reset-swipes', (req, res) => {
    const store = getStore();
    store.swipes.likedIds = [];
    store.swipes.skippedIds = [];
    saveStore(store);
    res.json({ swipes: store.swipes });
  });

  // Module 3 & 4: Activities — Create, Request to Join, Approve/Reject
  router.post('/activities', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const b = req.body || {};

    const title = sanitizeText(b.title, 100);
    const venue = sanitizeText(b.venue, 120);
    if (!title || !venue) {
      return res.status(400).json({ error: 'Title and public venue are required' });
    }

    const actId = `act_${Date.now()}`;
    const grpId = `grp_${Date.now()}`;
    const meetupCode = String(Math.floor(1000 + Math.random() * 9000));

    const activity = {
      id: actId,
      title,
      category: sanitizeText(b.category || 'Sports', 40),
      subcategory: sanitizeText(b.subcategory || b.category || 'General', 40),
      city: sanitizeText(b.city || me.city || 'Bhopal', 40),
      venue,
      dateTime: sanitizeText(b.dateTime || 'Sun, 10:00 AM', 60),
      budgetPerPerson: Math.max(0, Number(b.budgetPerPerson) || 0),
      maxParticipants: Math.max(2, Math.min(30, Number(b.maxParticipants) || 4)),
      participantIds: [me.id],
      pendingRequestIds: [],
      hostId: me.id,
      preferences: sanitizeText(b.preferences || 'Public venue · Friendly & verified participants', 160),
      womenOnly: Boolean(b.womenOnly),
      isPublicVenue: true,
      groupId: grpId,
    };

    const group = {
      id: grpId,
      name: title,
      kind: 'activity',
      refId: actId,
      memberIds: [me.id],
      meetupCode,
      attendanceConfirmedIds: [me.id],
      tripCompleted: false,
      messages: [
        {
          id: `msg_${Date.now()}`,
          senderId: me.id,
          text: `Created "${title}" at ${venue}. Meetup confirmation code: ${meetupCode}.`,
          createdAt: new Date().toISOString(),
          safetyFlag: { flagged: false, severity: 'none', warnings: [] },
        },
      ],
      polls: [],
      itinerary: [{ id: `it_${Date.now()}`, time: activity.dateTime, item: `Meet at ${venue}` }],
      expenses: [],
    };

    store.activities.unshift(activity);
    store.groups.unshift(group);
    recordAudit(store, {
      actorId: me.id,
      action: 'ACTIVITY_CREATED',
      targetType: 'Activity',
      targetId: actId,
      details: `Hosted "${title}" in ${activity.city}`,
    });
    saveStore(store);
    res.status(201).json({ activity, group });
  });

  router.post('/activities/:id/request', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const act = store.activities.find((a) => a.id === req.params.id);
    if (!act) return res.status(404).json({ error: 'Activity not found' });

    if (act.womenOnly && me.gender !== 'Woman') {
      return res.status(403).json({ error: 'This is a women-only community activity.' });
    }
    if (act.participantIds.includes(me.id)) {
      return res.json({ activity: act, status: 'already_member' });
    }
    if (!act.pendingRequestIds.includes(me.id)) {
      act.pendingRequestIds.push(me.id);
    }
    saveStore(store);
    res.json({ activity: act, status: 'requested' });
  });

  // Approve/Reject join request (works for host or demo auto-approval when user requests)
  router.post('/activities/:id/approve', (req, res) => {
    const store = getStore();
    const act = store.activities.find((a) => a.id === req.params.id);
    if (!act) return res.status(404).json({ error: 'Activity not found' });

    const { userId, decision = 'approve' } = req.body || {};
    const targetId = userId || act.pendingRequestIds[0];
    if (!targetId) return res.status(400).json({ error: 'No pending request specified' });

    act.pendingRequestIds = act.pendingRequestIds.filter((id) => id !== targetId);
    if (decision === 'approve' && act.participantIds.length < act.maxParticipants) {
      if (!act.participantIds.includes(targetId)) {
        act.participantIds.push(targetId);
      }
      const grp = store.groups.find((g) => g.id === act.groupId);
      if (grp && !grp.memberIds.includes(targetId)) {
        grp.memberIds.push(targetId);
        const u = store.users.find((x) => x.id === targetId);
        grp.messages.push({
          id: `msg_${Date.now()}`,
          senderId: act.hostId,
          text: `${u?.name || 'A new companion'} was approved and joined the private activity group!`,
          createdAt: new Date().toISOString(),
          safetyFlag: { flagged: false, severity: 'none', warnings: [] },
        });
      }
    }
    saveStore(store);
    res.json({ activity: act, groups: store.groups.filter((g) => isMember(g, store.currentUserId)) });
  });

  // Module 5: Solo Travel Companion Matching & Random Adventure Match
  router.post('/trips', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const b = req.body || {};
    const title = sanitizeText(b.title, 100) || `${sanitizeText(b.startingCity || me.city, 30)} to ${sanitizeText(b.destination, 40)}`;
    const destination = sanitizeText(b.destination, 60);
    if (!destination) return res.status(400).json({ error: 'Destination is required' });

    const tripId = `trp_${Date.now()}`;
    const grpId = `grp_trp_${Date.now()}`;
    const meetupCode = String(Math.floor(1000 + Math.random() * 9000));

    const trip = {
      id: tripId,
      title,
      startingCity: sanitizeText(b.startingCity || me.city, 40),
      destination,
      dates: sanitizeText(b.dates || 'Upcoming Weekend', 60),
      duration: sanitizeText(b.duration || 'Weekend (3 Days)', 40),
      budget: Math.max(500, Number(b.budget) || 5000),
      transport: sanitizeText(b.transport || 'Train / Shared Carpool', 80),
      accommodation: sanitizeText(b.accommodation || 'Verified Hostel / Homestay', 80),
      travelStyle: sanitizeText(b.travelStyle || 'Adventure & Trails', 50),
      maxGroupSize: Math.max(2, Math.min(12, Number(b.maxGroupSize) || 5)),
      participantIds: [me.id],
      pendingRequestIds: [],
      hostId: me.id,
      womenOnly: Boolean(b.womenOnly),
      groupId: grpId,
    };

    const group = {
      id: grpId,
      name: title,
      kind: 'trip',
      refId: tripId,
      memberIds: [me.id],
      meetupCode,
      attendanceConfirmedIds: [me.id],
      tripCompleted: false,
      messages: [
        {
          id: `msg_${Date.now()}`,
          senderId: me.id,
          text: `Trip "${title}" created! Remember: everyone reviews the itinerary and approves the group before departure.`,
          createdAt: new Date().toISOString(),
          safetyFlag: { flagged: false, severity: 'none', warnings: [] },
        },
      ],
      polls: [],
      itinerary: [{ id: `it_${Date.now()}`, time: trip.dates, item: `Depart ${trip.startingCity} -> ${trip.destination}` }],
      expenses: [],
    };

    store.trips.unshift(trip);
    store.groups.unshift(group);
    saveStore(store);
    res.status(201).json({ trip, group });
  });

  router.post('/trips/:id/request', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const trip = store.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.womenOnly && me.gender !== 'Woman') {
      return res.status(403).json({ error: 'This is a women-only trip.' });
    }
    if (!trip.participantIds.includes(me.id) && !trip.pendingRequestIds.includes(me.id)) {
      trip.pendingRequestIds.push(me.id);
    }
    saveStore(store);
    res.json({ trip });
  });

  router.post('/trips/:id/approve', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const trip = store.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const targetId = req.body?.userId || me.id;
    trip.pendingRequestIds = trip.pendingRequestIds.filter((id) => id !== targetId);
    if (!trip.participantIds.includes(targetId) && trip.participantIds.length < trip.maxGroupSize) {
      trip.participantIds.push(targetId);
      const grp = store.groups.find((g) => g.id === trip.groupId);
      if (grp && !grp.memberIds.includes(targetId)) {
        grp.memberIds.push(targetId);
      }
    }
    saveStore(store);
    res.json({ trip, groups: store.groups.filter((g) => isMember(g, me.id)) });
  });

  router.post('/trips/random-match', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const result = findAdventureMatches(store, {
      ...(req.body || {}),
      viewerId: me.id,
    });
    res.json(result);
  });

  // Module 6 & 14: Group Management, Chat, Polls, Itinerary, Expenses, Anti-Scam Analysis
  router.post('/groups/:id/messages', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (!isMember(group, me.id)) {
      return res.status(403).json({ error: 'Object-level authorization denied: you are not a participant of this group.' });
    }

    const text = sanitizeText(req.body?.text, 800);
    if (!text) return res.status(400).json({ error: 'Message text required' });

    const safetyFlag = analyzeMessageSafety(text);
    const msg = {
      id: `msg_${Date.now()}`,
      senderId: me.id,
      text,
      createdAt: new Date().toISOString(),
      safetyFlag,
    };
    group.messages.push(msg);

    if (safetyFlag.flagged) {
      recordAudit(store, {
        actorId: me.id,
        action: 'SUSPICIOUS_MESSAGE_FLAGGED',
        targetType: 'Group',
        targetId: group.id,
        details: safetyFlag.warnings.join('; '),
        risk: safetyFlag.severity,
      });
    }
    saveStore(store);
    broadcast('GROUP_MESSAGE', { groupId: group.id, message: msg });
    res.status(201).json({ message: msg, group });
  });

  router.post('/groups/:id/polls', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group || !isMember(group, me.id)) return res.status(403).json({ error: 'Not authorized' });

    const question = sanitizeText(req.body?.question, 140);
    const options = (req.body?.options || []).map((o) => sanitizeText(o, 60)).filter(Boolean);
    if (!question || options.length < 2) return res.status(400).json({ error: 'Question and 2+ options required' });

    const poll = {
      id: `poll_${Date.now()}`,
      question,
      options: options.map((label, idx) => ({ id: `opt_${Date.now()}_${idx}`, label, votes: [] })),
    };
    group.polls.push(poll);
    saveStore(store);
    res.status(201).json({ group });
  });

  router.post('/groups/:id/polls/:pollId/vote', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group || !isMember(group, me.id)) return res.status(403).json({ error: 'Not authorized' });

    const poll = group.polls.find((p) => p.id === req.params.pollId);
    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    for (const opt of poll.options) {
      opt.votes = opt.votes.filter((id) => id !== me.id);
      if (opt.id === req.body?.optionId) {
        opt.votes.push(me.id);
      }
    }
    saveStore(store);
    res.json({ group });
  });

  router.post('/groups/:id/itinerary', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group || !isMember(group, me.id)) return res.status(403).json({ error: 'Not authorized' });

    const time = sanitizeText(req.body?.time, 40);
    const item = sanitizeText(req.body?.item, 140);
    if (!time || !item) return res.status(400).json({ error: 'Time and itinerary item required' });

    group.itinerary.push({ id: `it_${Date.now()}`, time, item });
    saveStore(store);
    res.status(201).json({ group });
  });

  router.post('/groups/:id/expenses', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group || !isMember(group, me.id)) return res.status(403).json({ error: 'Not authorized' });

    const title = sanitizeText(req.body?.title, 100);
    const amount = Number(req.body?.amount);
    if (!title || !(amount > 0)) return res.status(400).json({ error: 'Valid expense title and amount required' });

    group.expenses.push({
      id: `exp_${Date.now()}`,
      title,
      amount,
      paidById: me.id,
      splitAmongIds: [...group.memberIds],
    });
    saveStore(store);
    res.status(201).json({ group });
  });

  router.post('/groups/:id/attendance', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group || !isMember(group, me.id)) return res.status(403).json({ error: 'Not authorized' });

    if (req.body?.action === 'complete') {
      group.tripCompleted = true;
    } else if (!group.attendanceConfirmedIds.includes(me.id)) {
      group.attendanceConfirmedIds.push(me.id);
    }
    saveStore(store);
    res.json({ group });
  });

  router.post('/groups/:id/leave', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const group = store.groups.find((g) => g.id === req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    group.memberIds = group.memberIds.filter((id) => id !== me.id);
    const act = store.activities.find((a) => a.groupId === group.id);
    if (act) act.participantIds = act.participantIds.filter((id) => id !== me.id);
    const trip = store.trips.find((t) => t.groupId === group.id);
    if (trip) trip.participantIds = trip.participantIds.filter((id) => id !== me.id);

    saveStore(store);
    res.json({ groups: store.groups.filter((g) => isMember(g, me.id)) });
  });

  // Direct Messages
  router.post('/dm/:partnerId', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const partnerId = req.params.partnerId;

    if (me.womenSafetyMode?.restrictedDirectMessaging && !store.swipes.matchedIds.includes(partnerId)) {
      return res.status(403).json({ error: 'Restricted DM is active: only mutual connections can message directly.' });
    }
    const text = sanitizeText(req.body?.text, 800);
    if (!text) return res.status(400).json({ error: 'Message text required' });

    const safetyFlag = analyzeMessageSafety(text);
    const msg = {
      id: `dm_${Date.now()}`,
      senderId: me.id,
      text,
      createdAt: new Date().toISOString(),
      safetyFlag,
    };
    if (!store.directMessages[partnerId]) store.directMessages[partnerId] = [];
    store.directMessages[partnerId].push(msg);
    saveStore(store);
    res.status(201).json({ directMessages: store.directMessages, message: msg });
  });

  // Module 7: Identity Verification
  router.post('/safety/verify', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const { check } = req.body || {};

    const labels = {
      email: 'Email verified',
      mobileOtp: 'Mobile OTP verified',
      selfieLiveness: 'Selfie verified',
      hostVerified: 'Host verified',
      govtIdToken: 'Govt ID verified (tokenized)',
    };

    if (!labels[check]) return res.status(400).json({ error: 'Invalid verification check' });
    me.verificationDetails[check] = true;
    me.verifications = Object.entries(me.verificationDetails)
      .filter(([, done]) => Boolean(done))
      .map(([k]) => labels[k]);

    recordAudit(store, {
      actorId: me.id,
      action: 'IDENTITY_CHECK_COMPLETED',
      targetType: 'Verification',
      targetId: check,
      details: `${labels[check]} completed (documents not retained or displayed publicly)`,
    });
    saveStore(store);
    res.json({ me });
  });

  // Module 8: Emergency SOS
  router.post('/safety/sos', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const b = req.body || {};

    const incident = {
      id: `sos_${Date.now()}`,
      userId: me.id,
      timestamp: new Date().toISOString(),
      locationLabel: sanitizeText(b.locationLabel || `${me.neighborhood || ''}, ${me.city}`, 120),
      coords: b.coords || { lat: 23.2599, lng: 77.4126 },
      note: sanitizeText(b.note || 'User triggered Emergency SOS during active session', 200),
      status: 'active',
      notifiedContacts: store.trustedContacts
        .filter((c) => c.permissions.sosAlerts)
        .map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          deliveryStatus: 'Delivered (SMS + Push)',
        })),
      safetyTeamStatus: 'Alert queued to TRIBE Safety Desk',
      disclaimer:
        'SOS notifies your trusted contacts and TRIBE safety desk. It does not automatically dispatch public police or ambulance services — dial 112 (India) for immediate emergency services.',
    };

    store.sosIncidents.unshift(incident);
    recordAudit(store, {
      actorId: me.id,
      action: 'SOS_TRIGGERED',
      targetType: 'SOSIncident',
      targetId: incident.id,
      details: `SOS incident opened at ${incident.locationLabel}`,
      risk: 'high',
    });
    saveStore(store);
    broadcast('SOS_TRIGGERED', incident);
    res.status(201).json({ incident });
  });

  router.post('/safety/sos/:id/resolve', (req, res) => {
    const store = getStore();
    const inc = store.sosIncidents.find((i) => i.id === req.params.id);
    if (!inc) return res.status(404).json({ error: 'Incident not found' });
    inc.status = 'resolved';
    inc.resolvedAt = new Date().toISOString();
    saveStore(store);
    res.json({ sosIncidents: store.sosIncidents });
  });

  // Module 9: Emergency Trusted Contacts
  router.post('/safety/contacts', (req, res) => {
    const store = getStore();
    const b = req.body || {};
    const name = sanitizeText(b.name, 60);
    const phone = sanitizeText(b.phone, 30);
    if (!name || !phone) return res.status(400).json({ error: 'Name and phone required' });

    const contact = {
      id: `tc_${Date.now()}`,
      name,
      relation: sanitizeText(b.relation || 'Family / Friend', 30),
      phone,
      permissions: {
        sosAlerts: b.permissions?.sosAlerts ?? true,
        tripItinerary: b.permissions?.tripItinerary ?? true,
        scheduledCheckIns: b.permissions?.scheduledCheckIns ?? true,
        missedCheckIns: b.permissions?.missedCheckIns ?? true,
        tripCompletion: b.permissions?.tripCompletion ?? true,
      },
    };
    store.trustedContacts.push(contact);
    saveStore(store);
    res.status(201).json({ trustedContacts: store.trustedContacts });
  });

  router.put('/safety/contacts/:id', (req, res) => {
    const store = getStore();
    const c = store.trustedContacts.find((x) => x.id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Contact not found' });
    if (req.body?.permissions) {
      c.permissions = { ...c.permissions, ...req.body.permissions };
    }
    saveStore(store);
    res.json({ trustedContacts: store.trustedContacts });
  });

  router.delete('/safety/contacts/:id', (req, res) => {
    const store = getStore();
    store.trustedContacts = store.trustedContacts.filter((x) => x.id !== req.params.id);
    saveStore(store);
    res.json({ trustedContacts: store.trustedContacts });
  });

  // Module 10: Consent-Based Live Location Sharing
  router.post('/safety/location', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const b = req.body || {};
    const partner = store.users.find((u) => u.id === b.partnerId) || store.users[1];
    const duration = Math.min(240, Math.max(15, Number(b.durationMinutes) || 60));

    const session = {
      id: `loc_${Date.now()}`,
      partnerId: partner.id,
      partnerName: partner.name,
      activityLabel: sanitizeText(b.activityLabel || 'First-Time Meetup', 80),
      userSharing: true,
      partnerSharing: true,
      shareWithTrustedContact: Boolean(b.shareWithTrustedContact),
      durationMinutes: duration,
      expiresAt: new Date(Date.now() + duration * 60_000).toISOString(),
      status: 'active',
      lastCoords: { lat: 23.2498, lng: 77.3865, label: sanitizeText(b.locationLabel || `${me.neighborhood || ''}, ${me.city}`, 80) },
    };
    store.locationSessions.unshift(session);
    recordAudit(store, {
      actorId: me.id,
      action: 'LOCATION_SHARING_STARTED',
      targetType: 'LocationSession',
      targetId: session.id,
      details: `Explicit ${duration}m location session with ${partner.name}`,
    });
    saveStore(store);
    res.status(201).json({ locationSessions: store.locationSessions });
  });

  router.post('/safety/location/:id/toggle', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const sess = store.locationSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session not found' });

    if (req.body?.action === 'revoke') {
      sess.userSharing = false;
      sess.status = 'revoked';
    } else if (req.body?.action === 'share_with_contact') {
      sess.shareWithTrustedContact = !sess.shareWithTrustedContact;
    } else {
      sess.userSharing = !sess.userSharing;
      sess.status = sess.userSharing || sess.partnerSharing ? 'active' : 'paused';
    }

    recordAudit(store, {
      actorId: me.id,
      action: `LOCATION_${sess.status.toUpperCase()}`,
      targetType: 'LocationSession',
      targetId: sess.id,
      details: `Location sharing updated for ${sess.partnerName} (${sess.status})`,
    });
    saveStore(store);
    res.json({ locationSessions: store.locationSessions });
  });

  // Module 11: First-Meeting Safety Checklist
  router.put('/safety/first-meeting', (req, res) => {
    const store = getStore();
    const b = req.body || {};
    store.firstMeetingSafety = {
      ...store.firstMeetingSafety,
      before: { ...store.firstMeetingSafety.before, ...(b.before || {}) },
      during: { ...store.firstMeetingSafety.during, ...(b.during || {}) },
      after: { ...store.firstMeetingSafety.after, ...(b.after || {}) },
    };
    saveStore(store);
    res.json({ firstMeetingSafety: store.firstMeetingSafety });
  });

  // Module 12: Safety Check-In Timer
  router.post('/safety/checkins', (req, res) => {
    const store = getStore();
    const b = req.body || {};
    const tripTitle = sanitizeText(b.tripTitle, 100);
    if (!tripTitle) return res.status(400).json({ error: 'Trip or activity label required' });

    const chk = {
      id: `chk_${Date.now()}`,
      tripTitle,
      scheduledFor: sanitizeText(b.scheduledFor || 'Today · 7:00 PM', 40),
      graceMinutes: Math.min(60, Math.max(5, Number(b.graceMinutes) || 15)),
      status: 'scheduled',
      reminderSent: false,
      escalatedToContacts: false,
      note: 'A missed check-in sends a reminder first and notifies trusted contacts after the grace period — it does not automatically mean the person is in danger.',
    };
    store.safetyCheckIns.unshift(chk);
    saveStore(store);
    res.status(201).json({ safetyCheckIns: store.safetyCheckIns });
  });

  router.post('/safety/checkins/:id/action', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const chk = store.safetyCheckIns.find((c) => c.id === req.params.id);
    if (!chk) return res.status(404).json({ error: 'Check-in not found' });

    const action = req.body?.action;
    if (action === 'confirm_safe') {
      chk.status = 'completed_safe';
      chk.reminderSent = false;
      chk.escalatedToContacts = false;
    } else if (action === 'simulate_reminder') {
      chk.status = 'grace_period';
      chk.reminderSent = true;
    } else if (action === 'simulate_missed') {
      chk.status = 'missed_alert_sent';
      chk.reminderSent = true;
      chk.escalatedToContacts = true;
      recordAudit(store, {
        actorId: me.id,
        action: 'MISSED_CHECKIN_EVENT',
        targetType: 'SafetyCheckIn',
        targetId: chk.id,
        details: `Grace period elapsed for "${chk.tripTitle}"; trusted contacts notified (non-panic alert)`,
        risk: 'medium',
      });
    }
    saveStore(store);
    res.json({ safetyCheckIns: store.safetyCheckIns });
  });

  // Module 14: Report & Block + Security Audit Logs
  router.post('/safety/report', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    const b = req.body || {};
    const targetUserId = sanitizeText(b.targetUserId, 50);
    const targetUser = store.users.find((u) => u.id === targetUserId);
    const reason = sanitizeText(b.reason || 'Inappropriate behaviour', 100);
    const details = sanitizeText(b.details || '', 300);

    const report = {
      id: `rep_${Date.now()}`,
      reporterId: me.id,
      targetUserId,
      targetName: targetUser?.name || sanitizeText(b.targetName || 'Reported Account', 60),
      reason,
      details,
      status: 'Submitted to Safety Team',
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);

    if (b.alsoBlock && targetUserId && !me.blockedUserIds.includes(targetUserId)) {
      me.blockedUserIds.push(targetUserId);
    }

    recordAudit(store, {
      actorId: me.id,
      action: b.alsoBlock ? 'USER_REPORTED_AND_BLOCKED' : 'USER_REPORTED',
      targetType: 'User',
      targetId: targetUserId || 'unknown',
      details: reason,
      risk: 'medium',
    });
    saveStore(store);
    res.status(201).json({ reports: store.reports, me });
  });

  router.post('/safety/unblock', (req, res) => {
    const store = getStore();
    const me = getCurrentUser(store);
    me.blockedUserIds = (me.blockedUserIds || []).filter((id) => id !== req.body?.targetUserId);
    saveStore(store);
    res.json({ me });
  });

  return router;
}
