/**
 * User Management Page
 *
 * Admin-only page for managing users.
 * Uses getServerSideProps to validate auth session and check admin role.
 * Redirects to /login if not authenticated.
 * Redirects to / if not admin.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { UserManagementTemplate } from "@/components/templates/UserManagementTemplate";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { SupabaseOrganizationRepository } from "@/core/repositories/SupabaseOrganizationRepository";
import { AuthService } from "@/core/services/AuthService";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type { UserProfile, UserRole } from "@/core/domain/types";

interface UserManagementPageProps {
  users: UserProfile[];
  currentUserId: string;
}

export default function UserManagementPage({
  users: initialUsers,
  currentUserId,
}: UserManagementPageProps): React.ReactElement {
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [isLoading, setIsLoading] = useState(false);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`/api/auth/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to update user role");
        setIsLoading(false);
        return;
      }

      const updatedUser = await response.json();
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    } catch (error) {
      console.error("Role change error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (userId: string) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`/api/auth/users/${userId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to delete user");
        setIsLoading(false);
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch (error) {
      console.error("Delete error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (
    email: string,
    password: string,
    displayName: string,
  ) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch("/api/auth/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email, password, displayName }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to create user");
        setIsLoading(false);
        return;
      }

      const newUser = await response.json();
      setUsers((prev) => [...prev, newUser]);
    } catch (error) {
      console.error("Create user error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <UserManagementTemplate
      users={users}
      currentUserId={currentUserId}
      isLoading={isLoading}
      onRoleChange={handleRoleChange}
      onDelete={handleDelete}
      onCreateUser={handleCreateUser}
    />
  );
}

export const getServerSideProps: GetServerSideProps<
  UserManagementPageProps
> = async (context) => {
  try {
    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    // Validate auth session
    const authResult = await validateAuthSession(
      context.req as any,
      supabaseServerClient,
      userRepository,
    );

    if (!authResult.authenticated || !authResult.userProfile) {
      return {
        redirect: {
          destination: "/login",
          permanent: false,
        },
      };
    }

    // Check admin role
    if (authResult.userProfile.role !== "admin") {
      return {
        redirect: {
          destination: "/",
          permanent: false,
        },
      };
    }

    // Fetch only users from the same organization
    const organizationRepository = new SupabaseOrganizationRepository(supabaseServerClient);
    const authService = new AuthService(userRepository, organizationRepository);
    const organizationId = authResult.userProfile.organization_id;

    if (!organizationId) {
      console.error("User profile missing organization_id");
      return {
        redirect: {
          destination: "/",
          permanent: false,
        },
      };
    }

    const users = await authService.findAllUserProfiles(organizationId);

    return {
      props: {
        users,
        currentUserId: authResult.userProfile.id,
      },
    };
  } catch (error) {
    console.error("User management page error:", error);
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }
};
