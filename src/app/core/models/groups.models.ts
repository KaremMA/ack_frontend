export interface PermissionGroup {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePermissionGroupPayload {
  name: string;
  code?: string;
  description?: string;
}

export interface UpdatePermissionGroupPayload {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}
