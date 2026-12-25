export interface PermissionGroupSummary {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
}

export interface SystemUser {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  role: 'ADMIN' | 'CUSTOMER';
  groupId: number | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  group?: PermissionGroupSummary | null;
}

export interface CreateSystemUserPayload {
  username: string;
  firstName: string;
  lastName?: string;
  password: string;
  groupId: number;
  isActive?: boolean;
}

export interface UpdateSystemUserPayload {
  username?: string;
  firstName?: string;
  lastName?: string | null;
  groupId?: number;
  isActive?: boolean;
}

export interface ResetPasswordResult {
  temporaryPassword: string;
}
