/**
 * CategoryManager Organism Component
 *
 * Displays list of categories with inline edit and delete controls.
 * Pure component: receives categories and callbacks, emits CRUD operations.
 * Shows error messages for duplicate names and in-use categories.
 */

import React, { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import type { Category } from "@/core/domain/types";

interface CategoryManagerProps {
  categories: Category[];
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

export function CategoryManager({
  categories,
  onAdd,
  onRename,
  onDelete,
  isLoading = false,
}: CategoryManagerProps): React.ReactElement {
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState<string>("");

  const handleAddCategory = () => {
    setError("");

    if (!newCategoryName.trim()) {
      setError("Category name cannot be empty");
      return;
    }

    // Check for duplicates
    if (
      categories.some(
        (cat) => cat.name.toLowerCase() === newCategoryName.toLowerCase(),
      )
    ) {
      setError("Category already exists");
      return;
    }

    onAdd(newCategoryName.trim());
    setNewCategoryName("");
  };

  const handleRenameCategory = (id: string) => {
    setError("");

    if (!editingName.trim()) {
      setError("Category name cannot be empty");
      return;
    }

    // Check for duplicates (excluding current category)
    if (
      categories.some(
        (cat) =>
          cat.id !== id && cat.name.toLowerCase() === editingName.toLowerCase(),
      )
    ) {
      setError("Category already exists");
      return;
    }

    onRename(id, editingName.trim());
    setEditingId(null);
    setEditingName("");
  };

  const handleDeleteCategory = (id: string) => {
    if (
      window.confirm(
        "Are you sure you want to delete this category? Make sure it has no products.",
      )
    ) {
      onDelete(id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Add New Category */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
        <h3 className="font-semibold text-gray-900">Add New Category</h3>
        <div className="flex gap-2">
          <Input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Enter category name"
            disabled={isLoading}
          />
          <Button
            onClick={handleAddCategory}
            variant="primary"
            disabled={isLoading}
          >
            Add
          </Button>
        </div>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded p-2 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Categories List */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No categories yet. Create one to get started.
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {categories.map((category) => (
              <li
                key={category.id}
                className="p-4 flex items-center justify-between gap-4 hover:bg-gray-50 transition-colors"
              >
                {editingId === category.id ? (
                  /* Edit Mode */
                  <div className="flex-1 flex gap-2">
                    <Input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      placeholder="Enter new name"
                      disabled={isLoading}
                      autoFocus
                    />
                    <Button
                      onClick={() => handleRenameCategory(category.id)}
                      variant="primary"
                      disabled={isLoading}
                    >
                      Save
                    </Button>
                    <Button
                      onClick={() => {
                        setEditingId(null);
                        setEditingName("");
                        setError("");
                      }}
                      variant="secondary"
                      disabled={isLoading}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  /* View Mode */
                  <>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {category.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        Created{" "}
                        {new Date(category.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setEditingId(category.id);
                          setEditingName(category.name);
                          setError("");
                        }}
                        variant="secondary"
                        disabled={isLoading}
                      >
                        Edit
                      </Button>
                      <Button
                        onClick={() => handleDeleteCategory(category.id)}
                        variant="danger"
                        disabled={isLoading}
                      >
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
