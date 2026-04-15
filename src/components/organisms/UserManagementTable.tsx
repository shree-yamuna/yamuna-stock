/**
 * UserManagementTable Organism Component
 *
 * Table of users displaying email, display_name, and role.
 * Pure component: receives users and currentUserId as props.
 * Emits onRoleChange and onDelete callbacks.
 * Disables role change for current user (prevent self-demotion in UI).
 */

import React from "react";
import { Button } from "@/components/atoms/Button";
import { UserRoleBadge } from "@/components/molecules/UserRoleBadge";
import type { UserProfile, UserRole } from "@/core/domain/types";

interface UserManagementTableProps {
  users: UserProfile[];
  currentUserId: string;
  onRoleChange: (userId: string, newRole: UserRole) => void;
  onDelete: (userId: string) => void;
  isLoading?: boolean;
}

export function UserManagementTable({
  users,
  currentUserId,
  onRoleChange,
  onDelete,
  isLoading = false,
}: UserManagementTableProps): React.ReactElement {
  const handleRoleChange = (userId: string, newRole: string) => {
    onRoleChange(userId, newRole as UserRole);
  };

  const handleDelete = (userId: string) => {
    if (
      window.confirm(
        "Are you sure you want to delete this user? This action cannot be undone.",
      )
    ) {
      onDelete(userId);
    }
  };

  return (
    <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Email
            </th>
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Display Name
            </th>
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Role
            </th>
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {users.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                No users found
              </td>
            </tr>
          ) : (
            users.map((user) => {
              const isCurrentUser = user.id === currentUserId;

              return (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  {/* Email */}
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {user.email}
                    {isCurrentUser && (
                      <span className="ml-2 text-xs text-gray-500">(You)</span>
                    )}
                  </td>

                  {/* Display Name */}
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {user.display_name || "—"}
                  </td>

                  {/* Role */}
                  <td className="px-6 py-4 text-sm">
                    {isCurrentUser ? (
                      <UserRoleBadge role={user.role} />
                    ) : (
                      <select
                        value={user.role}
                        onChange={(e) =>
                          handleRoleChange(user.id, e.target.value)
                        }
                        disabled={isLoading}
                        className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 text-sm">
                    <div className="flex gap-2">
                      {!isCurrentUser && (
                        <Button
                          onClick={() => handleDelete(user.id)}
                          variant="danger"
                          disabled={isLoading}
                          className="text-xs px-2 py-1"
                        >
                          Delete
                        </Button>
                      )}
                      {isCurrentUser && (
                        <span className="text-xs text-gray-500">
                          Cannot delete yourself
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
