// Activity-first compatibility scoring and Random Adventure Match recommendations.
// Important: Compatibility is strictly a recommendation signal, not a psychological diagnosis or guarantee.

function overlapRatio(arrA = [], arrB = []) {
  if (!arrA.length || !arrB.length) return 0;
  const setB = new Set(arrB.map((x) => String(x).toLowerCase()));
  const matches = arrA.filter((x) => setB.has(String(x).toLowerCase()));
  return matches.length / Math.max(arrA.length, arrB.length);
}

function sharedItems(arrA = [], arrB = []) {
  const setB = new Set(arrB.map((x) => String(x).toLowerCase()));
  return arrA.filter((x) => setB.has(String(x).toLowerCase()));
}

/**
 * Computes transparent compatibility breakdown between the current user and a candidate profile.
 */
export function computeCompatibility(user, candidate, activityFilter = '') {
  const sharedInterests = sharedItems(user.interests, candidate.interests);
  const sharedActivities = sharedItems(user.preferredActivities, candidate.preferredActivities);
  const sharedAvailability = sharedItems(user.availability, candidate.availability);

  const interestScore = Math.round(overlapRatio(user.interests, candidate.interests) * 100);
  const activityScore = Math.round(overlapRatio(user.preferredActivities, candidate.preferredActivities) * 100);
  const availabilityScore = Math.round(overlapRatio(user.availability, candidate.availability) * 100);
  const personalityScore = user.socialPace === candidate.socialPace ? 92 : 68;
  const locationScore = user.city?.toLowerCase() === candidate.city?.toLowerCase() ? 98 : 42;
  const budgetScore = user.budgetTier === candidate.budgetTier ? 95 : 70;
  const groupSizeScore = user.preferredGroupSize === candidate.preferredGroupSize ? 94 : 72;
  const travelScore = user.travelStyle === candidate.travelStyle ? 96 : 64;

  let activityBoost = 0;
  if (activityFilter && activityFilter !== 'All') {
    const hasAct = candidate.preferredActivities.some(
      (a) => a.toLowerCase() === activityFilter.toLowerCase()
    );
    activityBoost = hasAct ? 12 : -18;
  }

  const rawWeighted =
    interestScore * 0.22 +
    activityScore * 0.22 +
    availabilityScore * 0.14 +
    personalityScore * 0.12 +
    locationScore * 0.12 +
    budgetScore * 0.06 +
    groupSizeScore * 0.06 +
    travelScore * 0.06 +
    activityBoost;

  const overallScore = Math.max(35, Math.min(99, Math.round(rawWeighted)));

  return {
    overallScore,
    sharedInterests,
    sharedActivities,
    sharedAvailability,
    factors: [
      { key: 'Interests', score: interestScore, reason: sharedInterests.length ? `Shared: ${sharedInterests.join(', ')}` : 'Complementary hobbies' },
      { key: 'Activities', score: activityScore, reason: sharedActivities.length ? `Both enjoy ${sharedActivities.join(', ')}` : 'Open to trying new activities' },
      { key: 'Personality', score: personalityScore, reason: `${candidate.socialPace} social pace` },
      { key: 'Availability', score: availabilityScore, reason: sharedAvailability.length ? `Overlap: ${sharedAvailability.join(', ')}` : 'Flexible scheduling' },
      {
        key: 'Location',
        score: locationScore,
        reason:
          candidate.privacy?.location === 'public' && candidate.neighborhood
            ? `${candidate.city} · ${candidate.neighborhood}`
            : `${candidate.city} (exact area shared on match)`,
      },
      { key: 'Budget', score: budgetScore, reason: candidate.budgetRange },
      { key: 'Group Size', score: groupSizeScore, reason: candidate.preferredGroupSize },
      { key: 'Travel Style', score: travelScore, reason: candidate.travelStyle },
    ],
    disclaimer:
      'Compatibility is a recommendation signal based on shared preferences — not a psychological diagnosis or guarantee of compatibility.',
  };
}

/**
 * Recommends solo travel trips and compatible companions for Random Adventure Match.
 * Never auto-assigns strangers; participants must review and explicitly approve.
 */
export function findAdventureMatches(store, criteria) {
  const {
    departureCity = '',
    travelStyle = '',
    maxBudget = 10000,
    minGroupSize = 2,
    maxGroupSize = 8,
    duration = '',
    womenOnly = false,
    viewerId,
  } = criteria;

  const matchingTrips = store.trips
    .filter((trip) => {
      if (womenOnly && !trip.womenOnly) return false;
      if (maxBudget && trip.budget > Number(maxBudget) * 1.25) return false;
      if (
        departureCity &&
        departureCity.toLowerCase() !== 'any' &&
        !trip.startingCity.toLowerCase().includes(departureCity.toLowerCase())
      ) {
        return false;
      }
      if (
        travelStyle &&
        travelStyle.toLowerCase() !== 'any' &&
        trip.travelStyle.toLowerCase() !== travelStyle.toLowerCase()
      ) {
        return false;
      }
      if (
        duration &&
        duration.toLowerCase() !== 'any' &&
        !trip.duration.toLowerCase().includes(duration.toLowerCase())
      ) {
        return false;
      }
      if (trip.maxGroupSize < Number(minGroupSize) || trip.maxGroupSize > Number(maxGroupSize) + 2) {
        return false;
      }
      return true;
    })
    .map((trip) => {
      let fit = 72;
      if (trip.budget <= Number(maxBudget)) fit += 10;
      if (travelStyle && trip.travelStyle.toLowerCase() === travelStyle.toLowerCase()) fit += 10;
      if (departureCity && trip.startingCity.toLowerCase().includes(departureCity.toLowerCase())) fit += 6;
      const host = store.users.find((u) => u.id === trip.hostId);
      return {
        ...trip,
        matchFit: Math.min(98, fit),
        hostName: host?.name || 'Verified Organizer',
        hostBadges: host?.verifications || [],
      };
    })
    .sort((a, b) => b.matchFit - a.matchFit);

  const viewer = store.users.find((u) => u.id === viewerId) || store.users[0];
  const candidateTravellers = store.users
    .filter((u) => u.id !== viewer.id && (!womenOnly || u.gender === 'Woman'))
    .filter((u) => !departureCity || departureCity === 'Any' || u.city.toLowerCase().includes(departureCity.toLowerCase()))
    .map((u) => ({
      id: u.id,
      name: u.name,
      age: u.age,
      city: u.city,
      avatar: u.avatar,
      travelStyle: u.travelStyle,
      budgetRange: u.budgetRange,
      verifications: u.verifications,
      compatibility: computeCompatibility(viewer, u, 'Travel').overallScore,
    }))
    .sort((a, b) => b.compatibility - a.compatibility)
    .slice(0, 4);

  return {
    trips: matchingTrips,
    travellers: candidateTravellers,
    ruleNotice:
      'Review & Mutual Approval Required: TRIBE never automatically assigns strangers to a trip. Every participant must review the itinerary and approve the group.',
  };
}
