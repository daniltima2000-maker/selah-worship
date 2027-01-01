export function canManageEvents(role: string, email?: string) {
  return role === 'leader' || role === 'editor' || email?.toLowerCase() === 'ivan@selah.team';
}
