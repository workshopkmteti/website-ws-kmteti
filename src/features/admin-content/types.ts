export type AdminProgram = {
  id: string;
  tag: string;
  title: string;
  description: string;
  schedule: string;
  prerequisites: string;
  whatsapp_group_url: string;
  is_open: boolean;
};

export type AdminSessionSchedule = {
  id: string;
  program_title: string;
  session_number: number;
  title: string;
  session_date: string;
  start_time: string;
  end_time: string;
  mode: "Online" | "Offline";
  meet_url: string;
};

export type AdminAnnouncement = {
  id: string;
  title: string;
  body: string;
};

export type AdminContentData = {
  programs: AdminProgram[];
  sessions: AdminSessionSchedule[];
  announcements: AdminAnnouncement[];
};
