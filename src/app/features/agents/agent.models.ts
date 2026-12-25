export interface Agent {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  createdAt: string;
  phone: string | null;
  whatsappPhone: string | null;
  cityId: number | null;
  cityName: string | null;
  address: string | null;
  avatarUrl: string | null;
  openOrders: number;
  deliveredOrders: number;
}

export interface AgentPayload {
  username: string;
  password?: string;
  firstName: string;
  lastName: string | null;
  phone: string;
  whatsappPhone: string | null;
  cityId: number;
  address: string | null;
  avatarUrl: string | null;
  isActive: boolean;
}

export interface City {
  id: number;
  name: string;
}

export function agentName(agent: Pick<Agent, 'firstName' | 'lastName' | 'username'>): string {
  return [agent.firstName, agent.lastName].filter(Boolean).join(' ') || agent.username;
}
