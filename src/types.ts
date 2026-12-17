export type PrivacyLevel = 'public' | 'connections' | 'private';

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: string;
  avatar: string;
  mobile: string;
  email: string;
  city: string;
  neighborhood: string;
  languages: string[];
  interests: string[];
  preferredActivities: string[];
  travelStyle: string;
  budgetTier: string;
  budgetRange: string;
  preferredGroupSize: string;
  socialPace: string;
  availability: string[];
  bio: string;
  verifications: string[];
  verificationDetails: {
    email: boolean;
    mobileOtp: boolean;
    selfieLiveness: boolean;
    hostVerified: boolean;
    govtIdToken: boolean;
  };
  mfaEnabled: boolean;
  womenSafetyMode?: {
    womenOnlyDiscovery: boolean;
    femaleHostedOnly: boolean;
    restrictedDirectMessaging: boolean;
  };
  privacy: Record<string, PrivacyLevel>;
  blockedUserIds?: string[];
  onboarded?: boolean;
}

export interface CompatibilityFactor {
  key: string;
  score: number;
  reason: string;
}

export interface DiscoverCandidate {
  profile: UserProfile;
  compatibility: {
    overallScore: number;
    sharedInterests: string[];
    sharedActivities: string[];
    sharedAvailability: string[];
    factors: CompatibilityFactor[];
    disclaimer: string;
  };
}

export interface Activity {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  city: string;
  venue: string;
  dateTime: string;
  budgetPerPerson: number;
  maxParticipants: number;
  participantIds: string[];
  pendingRequestIds: string[];
  hostId: string;
  preferences: string;
  womenOnly: boolean;
  isPublicVenue: boolean;
  groupId: string;
}

export interface Trip {
  id: string;
  title: string;
  startingCity: string;
  destination: string;
  dates: string;
  duration: string;
  budget: number;
  transport: string;
  accommodation: string;
  travelStyle: string;
  maxGroupSize: number;
  participantIds: string[];
  pendingRequestIds: string[];
  hostId: string;
  womenOnly: boolean;
  groupId: string;
  matchFit?: number;
  hostName?: string;
  hostBadges?: string[];
}

export interface SafetyFlag {
  flagged: boolean;
  severity: 'none' | 'medium' | 'high';
  warnings: string[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
  safetyFlag?: SafetyFlag;
}

export interface PollOption {
  id: string;
  label: string;
  votes: string[];
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
}

export interface ItineraryItem {
  id: string;
  time: string;
  item: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  paidById: string;
  splitAmongIds: string[];
}

export interface TribeGroup {
  id: string;
  name: string;
  kind: 'activity' | 'trip';
  refId: string;
  memberIds: string[];
  meetupCode: string;
  attendanceConfirmedIds: string[];
  tripCompleted: boolean;
  messages: ChatMessage[];
  polls: Poll[];
  itinerary: ItineraryItem[];
  expenses: ExpenseItem[];
}

export interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  permissions: {
    sosAlerts: boolean;
    tripItinerary: boolean;
    scheduledCheckIns: boolean;
    missedCheckIns: boolean;
    tripCompletion: boolean;
  };
}

export interface SOSIncident {
  id: string;
  userId: string;
  timestamp: string;
  locationLabel: string;
  coords: { lat: number; lng: number };
  note: string;
  status: 'active' | 'resolved';
  notifiedContacts: { id: string; name: string; phone: string; deliveryStatus: string }[];
  safetyTeamStatus: string;
  disclaimer: string;
}

export interface LocationSession {
  id: string;
  partnerId: string;
  partnerName: string;
  activityLabel: string;
  userSharing: boolean;
  partnerSharing: boolean;
  shareWithTrustedContact: boolean;
  durationMinutes: number;
  expiresAt: string;
  status: 'active' | 'paused' | 'revoked';
  lastCoords: { lat: number; lng: number; label: string };
}

export interface SafetyCheckIn {
  id: string;
  tripTitle: string;
  scheduledFor: string;
  graceMinutes: number;
  status: 'scheduled' | 'grace_period' | 'missed_alert_sent' | 'completed_safe';
  reminderSent: boolean;
  escalatedToContacts: boolean;
  note: string;
}

export interface FirstMeetingSafety {
  activityTitle: string;
  meetupCode: string;
  before: {
    publicVenueConfirmed: boolean;
    verificationReviewed: boolean;
    sharedWithTrustedContact: boolean;
  };
  during: {
    arrivalCheckedIn: boolean;
    locationSharingEnabled: boolean;
  };
  after: {
    safeCompletionConfirmed: boolean;
    feedbackSubmitted: boolean;
  };
}

export interface SafetyReport {
  id: string;
  reporterId: string;
  targetUserId: string;
  targetName: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  risk: string;
}

export interface BootstrapPayload {
  me: UserProfile;
  users: UserProfile[];
  swipes: { likedIds: string[]; skippedIds: string[]; matchedIds: string[] };
  activities: Activity[];
  trips: Trip[];
  groups: TribeGroup[];
  directMessages: Record<string, ChatMessage[]>;
  trustedContacts: TrustedContact[];
  sosIncidents: SOSIncident[];
  locationSessions: LocationSession[];
  safetyCheckIns: SafetyCheckIn[];
  firstMeetingSafety: FirstMeetingSafety;
  reports: SafetyReport[];
  auditLogs: AuditLog[];
}
