export interface ProfileBadge {
  label: string;
  color: string;
}

export interface UserProfileData {
  fullName: string;
  email: string;
  phone: string;
  nim: string;
  university: string;
  major: string;
  batch: string;
  role: string;
  badges: ProfileBadge[];
}

export interface ProfileUser {
  name: string;
  initials: string;
  university: string;
  badges: ProfileBadge[];
}
