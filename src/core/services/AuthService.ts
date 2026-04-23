/**
 * Auth Service
 *
 * Encapsulates authentication and user profile business logic
 * Auth module — loosely coupled from inventory domain, NO imports from inventory types
 * Depends on IUserRepository interface only (dependency inversion)
 */

import { IUserRepository, IOrganizationRepository } from "../repositories/interfaces";
import { UserProfile, UserRole } from "../domain/types";

/**
 * Custom error for self-demotion attempts
 */
export class SelfDemotionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SelfDemotionError";
  }
}

/**
 * Custom error for user not found
 */
export class UserNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserNotFoundError";
  }
}

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly organizationRepository: IOrganizationRepository,
  ) {}

  /**
   * Find a user profile by Supabase auth ID
   * Used by auth middleware to resolve user profile from authenticated session
   */
  async findUserProfileByAuthId(authId: string): Promise<UserProfile | null> {
    return this.userRepository.findByAuthId(authId);
  }

  /**
   * Find a user profile by user ID
   */
  async findUserProfileById(userId: string): Promise<UserProfile | null> {
    return this.userRepository.findById(userId);
  }

  /**
   * Create a new user profile
   * Default role is "user" (least privilege per Requirement 13.6)
   */
  async createUserProfile(
    authId: string,
    email: string,
    displayName: string,
    organizationId?: string,
  ): Promise<UserProfile> {
    let finalOrganizationId = organizationId;

    if (!finalOrganizationId) {
      // 1. Create a new organization for the new user if none provided
      const organizationName = `${displayName.split(" ")[0]}'s Organization`;
      const organization =
        await this.organizationRepository.create(organizationName);
      finalOrganizationId = organization.id;
    }

    // 2. Create the user profile linked to the organization
    return this.userRepository.create(
      authId,
      email,
      displayName,
      finalOrganizationId,
    );
  }

  /**
   * Retrieve all user profiles
   * Admin-only operation
   */
  async findAllUserProfiles(organizationId: string): Promise<UserProfile[]> {
    return this.userRepository.findAll(organizationId);
  }

  /**
   * Update a user's role
   * Prevents self-demotion: admin cannot change their own role to "user"
   *
   * @param userId - The user ID to update
   * @param newRole - The new role to assign
   * @param requestingUserId - The ID of the user making the request (for self-demotion check)
   * @returns Updated user profile
   * @throws SelfDemotionError if admin tries to demote themselves
   */
  async updateUserRole(
    userId: string,
    newRole: UserRole,
    requestingUserId: string,
    organizationId: string,
  ): Promise<UserProfile> {
    // Prevent self-demotion: admin cannot change their own role to "user"
    if (userId === requestingUserId && newRole === "user") {
      throw new SelfDemotionError(
        "Cannot change your own role to user — this would lock you out",
      );
    }

    return this.userRepository.updateRole(userId, newRole, organizationId);
  }

  /**
   * Delete a user profile
   * Admin-only operation
   */
  async deleteUserProfile(userId: string, organizationId: string): Promise<void> {
    return this.userRepository.delete(userId, organizationId);
  }

  /**
   * Check if a user profile has admin role
   * Utility method for role checking
   */
  isAdmin(userProfile: UserProfile | null): boolean {
    return userProfile?.role === "admin";
  }

  /**
   * Check if a user profile has user role
   * Utility method for role checking
   */
  isUser(userProfile: UserProfile | null): boolean {
    return userProfile?.role === "user";
  }
}
