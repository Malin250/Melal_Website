// Auth changes render before the preference subscription effect can reset its
// state. Hide the old account's location during that interval.
export function selectScopedDeliveryLocation(state, uid, currentUid, ready = true) {
  const current = ready && state.uid === uid && uid === currentUid;
  return { current, location: current ? state.location : null };
}
