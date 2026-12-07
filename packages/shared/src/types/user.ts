import { Prisma } from "@plinkk/prisma";

export type UserWithIncludeStrict = Prisma.UserGetPayload<{
  include: {
    role?: true,
    announcement?: true,
    backgroundColors?: true,
    cosmetics?: true,
    host?: true,
    labels?: true,
    links?: true,
    neonColors?: true,
    plinkks?: true,
    socialIcons?: true,
    statusbar?: true,
    themes?: true
  };
}>;

export type UserWithInclude = Omit<UserWithIncludeStrict, keyof UserWithIncludeStrict> &
  Partial<UserWithIncludeStrict>;

export type SafeUser = Omit<UserWithInclude, 'email' | 'password' | 'twoFactorSecret' | 'apiKey' | 'stripeCustomerId' | 'twoFactorEnabled' | 'mustChangePassword' | 'onboardingCompleted' | 'plinkkGems' | 'premiumSource' | 'premiumUntil' | 'lastLogin'>;

export function toSafeUser(user: UserWithInclude): SafeUser {
  const { email, password, twoFactorSecret, apiKey, stripeCustomerId, twoFactorEnabled, mustChangePassword, onboardingCompleted, plinkkGems, premiumSource, premiumUntil, lastLogin, ...safe } = user;
  return safe;
}

export type UserRoleRef = {
  id?: string | null;
  name?: string | null;
} | null;

export type AvatarUser = {
  id?: string | null;
  userName?: string | null;
  name?: string | null;
  image?: string | null;
  profileImage?: string | null;
  role?: UserRoleRef;
  isPremium?: boolean | null;
  isPartner?: boolean | null;
  premiumUntil?: string | Date | null;
  showPremiumUi?: boolean | null;
};

export const STAFF_ROLE_NAMES = ["ADMIN", "DEVELOPER", "MODERATOR"] as const;

export function isStaffUser(user?: Pick<AvatarUser, "role"> | null): boolean {
  const roleName = user?.role ? (user.role.id || user.role.name) : null;
  return !!(roleName && (STAFF_ROLE_NAMES as readonly string[]).includes(roleName));
}

export function hasActivePremium(user?: Pick<AvatarUser, "isPremium" | "premiumUntil"> | null): boolean {
  if (!user?.isPremium) return false;
  if (!user.premiumUntil) return true;
  const until = user.premiumUntil instanceof Date ? user.premiumUntil : new Date(user.premiumUntil);
  return !Number.isNaN(until.getTime()) && until.getTime() > Date.now();
}

export function isPremiumOrStaffUser(user?: AvatarUser | null): boolean {
  return !!(user && (isStaffUser(user) || user.isPartner || hasActivePremium(user)));
}