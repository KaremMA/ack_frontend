export interface PermissionGroupOption {
  id: number;
  code: string;
  name: string;
  isSystem: boolean;
  isActive: boolean;
}

export interface GroupPermissionMatrixRow {
  systemActionId: number;
  code: string;
  name: string;
  module: string | null;
  supportsQuery: boolean;
  supportsInsert: boolean;
  supportsUpdate: boolean;
  supportsDelete: boolean;
  supportsPrint: boolean;
  allowQuery: boolean;
  allowInsert: boolean;
  allowUpdate: boolean;
  allowDelete: boolean;
  allowPrint: boolean;
}

export interface GroupPermissionItemPayload {
  systemActionId: number;
  allowQuery: boolean;
  allowInsert: boolean;
  allowUpdate: boolean;
  allowDelete: boolean;
  allowPrint: boolean;
}

export interface UpdateGroupPermissionsPayload {
  permissions: GroupPermissionItemPayload[];
}
