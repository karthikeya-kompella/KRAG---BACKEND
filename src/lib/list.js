export function asList(payload, key) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.items)) return payload.items
  if (key && Array.isArray(payload?.[key])) return payload[key]
  return []
}
