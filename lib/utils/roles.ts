export const ROLES = {
  HQ_ADMIN: 'hq_admin',
  BRANCH_MANAGER: 'branch_manager', 
  STORE_STAFF: 'store_staff',
} as const;

export const ROLE_LABELS = {
  hq_admin: 'HQ Admin',
  branch_manager: 'Branch Manager',
  store_staff: 'Store Staff',
};

export function formatRole(role: string): string {
  return ROLE_LABELS[role as keyof typeof ROLE_LABELS] || role;
}

export function canManageUsers(role: string): boolean {
  return role === ROLES.HQ_ADMIN;
}

export function canEditUserRole(currentUserRole: string, targetUserRole: string): boolean {
  if (currentUserRole === ROLES.HQ_ADMIN) return true;
  if (currentUserRole === ROLES.BRANCH_MANAGER && targetUserRole === ROLES.STORE_STAFF) return true;
  return false;
}

export function canDeleteUser(currentUserRole: string, targetUserRole: string, isSelf: boolean): boolean {
  if (isSelf) return false; // Cannot delete self
  if (currentUserRole === ROLES.HQ_ADMIN) return true;
  if (currentUserRole === ROLES.BRANCH_MANAGER && targetUserRole === ROLES.STORE_STAFF) return true;
  return false;
}

export function canAccessAdminPanel(role: string): boolean {
  return role === ROLES.HQ_ADMIN || role === ROLES.BRANCH_MANAGER;
}

export function getRoleHierarchy(role: string): number {
  switch (role) {
    case ROLES.HQ_ADMIN:
      return 3;
    case ROLES.BRANCH_MANAGER:
      return 2;
    case ROLES.STORE_STAFF:
      return 1;
    default:
      return 0;
  }
}

export function canManageRole(currentUserRole: string, targetRole: string): boolean {
  const currentHierarchy = getRoleHierarchy(currentUserRole);
  const targetHierarchy = getRoleHierarchy(targetRole);
  return currentHierarchy > targetHierarchy;
}
