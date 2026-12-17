export type PageMode = "create_join" | "your_team";

export interface Team {
  id: string;
  name: string;
  code: string;
  leaderId: string;
  leader: string;
  members: string[];
  isLeader: boolean;
}

export interface AvailableTeam {
  id: string;
  name: string;
  code: string;
  membersCount: number;
  maxMembers: number;
}

export interface TeamMatchData {
  teams: AvailableTeam[];
  currentTeam: Team | null;
}
