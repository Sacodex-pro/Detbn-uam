import type { MemberBadge } from "@/lib/permissions/roles";

export interface MemberProfile {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  avatar_url: string | null;
  private_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicMember {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  badge: MemberBadge | null;
}
