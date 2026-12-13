export const USER_ROLES = {
  ADMIN: "admin",
  PRESIDENT: "president",
  SECRETARY: "secretary",
  TREASURER: "treasurer",
  MEMBER: "member",
} as const;

export type UserRole =
  (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const MEMBER_BADGES = {
  ANCIEN: "ancien",
  NOUVEAU_BACHELIER: "nouveau_bachelier",
} as const;

export type MemberBadge =
  (typeof MEMBER_BADGES)[keyof typeof MEMBER_BADGES];
