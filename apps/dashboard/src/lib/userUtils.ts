import { prisma } from "@plinkk/prisma";
import { 
  getPublicPath as sharedGetPublicPath, 
  getUserWithRole as sharedGetUserWithRole, 
  getUserWithRoleAndCosmetics as sharedGetUserWithRoleAndCosmetics 
} from "@plinkk/shared";

const sharedPrisma = prisma as unknown as Parameters<typeof sharedGetPublicPath>[0];

export async function getPublicPath(userId: string): Promise<string> {
  return sharedGetPublicPath(sharedPrisma, userId);
}

export async function getUserWithRole(userId: string) {
  return sharedGetUserWithRole(sharedPrisma, userId);
}

export async function getUserWithRoleAndCosmetics(userId: string) {
  return sharedGetUserWithRoleAndCosmetics(sharedPrisma, userId);
}
