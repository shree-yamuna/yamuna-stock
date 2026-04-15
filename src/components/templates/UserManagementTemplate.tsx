/**
 * UserManagementTemplate Component
 *
 * Page-level layout: page header + UserManagementTable + optional create user form.
 * Pure component: receives data and callbacks, no data fetching.
 */

import React, { useState } from "react";
import { UserManagementTable } from "@/components/organisms/UserManagementTable";
import { Button } from "@/components/atoms/Button";
import { FormField } from "@/components/molecules/FormField";
import type { UserProfile, UserRole } from "@/core/domain/types";

interface UserManagementTemplateProps {
  users: UserProfile[];
  currentUserId: string;
  isLoading?: boolean;
  onRoleChange: (userId: string, newRole: UserRole) => void;
  onDelete: (userId: string) => void;
  onCreateUser?: (email: string, password: string, displayName: string) => void;
}

export function UserManagementTemplate({
  users,
  currentUserId,
  isLoading = false,
  onRoleChange,
  onDelete,
  onCreateUser,
}: UserManagementTemplateProps): React.ReactElement {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    email: "",
    password: "",
    displayName: "",
  });
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const handleCreateUser = () => {
    setCreateErrors({});

    const errors: Record<string, string> = {};

    if (!createFormData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createFormData.email)) {
      errors.email = "Invalid email format";
    }

    if (!createFormData.password) {
      errors.password = "Password is required";
    } else if (createFormData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    if (!createFormData.displayName.trim()) {
      errors.displayName = "Display name is required";
    }

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    onCreateUser?.(
      createFormData.email,
      createFormData.password,
      createFormData.displayName,
    );

    setCreateFormData({ email: "", password: "", displayName: "" });
    setShowCreateForm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              User Management
            </h1>
            {onCreateUser && (
              <Button
                onClick={() => setShowCreateForm(!showCreateForm)}
                variant="primary"
                disabled={isLoading}
              >
                {showCreateForm ? "Cancel" : "+ Add User"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Create User Form */}
        {showCreateForm && onCreateUser && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Create New User
            </h2>

            <FormField
              label="Email"
              type="email"
              value={createFormData.email}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  email: e.target.value,
                }))
              }
              error={createErrors.email}
              required
              placeholder="user@example.com"
              disabled={isLoading}
            />

            <FormField
              label="Password"
              type="password"
              value={createFormData.password}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  password: e.target.value,
                }))
              }
              error={createErrors.password}
              required
              placeholder="At least 6 characters"
              disabled={isLoading}
            />

            <FormField
              label="Display Name"
              type="text"
              value={createFormData.displayName}
              onChange={(e) =>
                setCreateFormData((prev) => ({
                  ...prev,
                  displayName: e.target.value,
                }))
              }
              error={createErrors.displayName}
              required
              placeholder="User's display name"
              disabled={isLoading}
            />

            <div className="flex gap-3 justify-end pt-4">
              <Button
                onClick={() => {
                  setShowCreateForm(false);
                  setCreateFormData({
                    email: "",
                    password: "",
                    displayName: "",
                  });
                  setCreateErrors({});
                }}
                variant="secondary"
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateUser}
                variant="primary"
                disabled={isLoading}
              >
                {isLoading ? "Creating..." : "Create User"}
              </Button>
            </div>
          </div>
        )}

        {/* Users Table */}
        <UserManagementTable
          users={users}
          currentUserId={currentUserId}
          onRoleChange={onRoleChange}
          onDelete={onDelete}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
