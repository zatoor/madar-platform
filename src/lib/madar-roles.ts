export const roles = ['employee', 'hr', 'management', 'evaluator'] as const
export type MadarRole = typeof roles[number]

export function isMadarRole(value: unknown): value is MadarRole {
  return roles.some(role => role === value)
}

export const roleLabels: Record<MadarRole, string> = {
  employee: 'الموظف',
  hr: 'الموارد البشرية',
  management: 'الإدارة',
  evaluator: 'المُقيّم',
}

export function hasRole(user: unknown, ...allowed: MadarRole[]) {
  if (!user || typeof user !== 'object' || !('collection' in user) || user.collection !== 'users' || !('role' in user)) return false
  return allowed.some(role => role === user.role)
}

export function isCmsAdmin(user: unknown) {
  return Boolean(user && typeof user === 'object' && 'collection' in user && user.collection === 'admins')
}
