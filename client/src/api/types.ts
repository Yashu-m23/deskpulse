export type Category = 'HARDWARE' | 'SOFTWARE' | 'NETWORK' | 'ACCESS';
export type Priority = 'P1' | 'P2' | 'P3' | 'P4';
export type TicketStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_USER'
  | 'RESOLVED'
  | 'CLOSED';

export type AssetType = 'LAPTOP' | 'MONITOR' | 'PERIPHERAL';
export type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'RETIRED';
