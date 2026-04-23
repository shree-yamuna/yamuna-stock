/**
 * Category Management Page
 *
 * Admin-only page for managing product categories.
 * Auth required: redirects to /login if not authenticated.
 * Admin-only: redirects to / if not admin.
 * Handles category CRUD operations.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { CategoryManager } from "@/components/organisms/CategoryManager";
import { SupabaseCategoryRepository } from "@/core/repositories/SupabaseCategoryRepository";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { CategoryService } from "@/core/services/CategoryService";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type { Category } from "@/core/domain/types";

interface CategoryManagementPageProps {
  categories: Category[];
}

export default function CategoryManagementPage({
  categories: initialCategories,
}: CategoryManagementPageProps): React.ReactElement {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [isLoading, setIsLoading] = useState(false);

  const handleAdd = async (name: string) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch("/api/inventory/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to create category");
        setIsLoading(false);
        return;
      }

      const newCategory = await response.json();
      setCategories((prev) => [...prev, newCategory]);
    } catch (error) {
      console.error("Add category error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRename = async (id: string, name: string) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`/api/inventory/categories/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to rename category");
        setIsLoading(false);
        return;
      }

      const updatedCategory = await response.json();
      setCategories((prev) =>
        prev.map((cat) => (cat.id === id ? updatedCategory : cat)),
      );
    } catch (error) {
      console.error("Rename category error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`/api/inventory/categories/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Failed to delete category");
        setIsLoading(false);
        return;
      }

      setCategories((prev) => prev.filter((cat) => cat.id !== id));
    } catch (error) {
      console.error("Delete category error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Category Management
            </h1>
            <button
              onClick={() => router.push("/")}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              ← Back to Catalog
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CategoryManager
          categories={categories}
          onAdd={handleAdd}
          onRename={handleRename}
          onDelete={handleDelete}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps<
  CategoryManagementPageProps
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

    // Fetch categories
    const categoryRepository = new SupabaseCategoryRepository(
      supabaseServerClient,
    );
    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );

    const categoryService = new CategoryService(
      categoryRepository,
      productRepository,
    );

    const organizationId = authResult.userProfile.organization_id;
    if (!organizationId) {
      return { redirect: { destination: "/login", permanent: false } };
    }

    const categories = await categoryService.findAllCategories(organizationId);

    return {
      props: {
        categories,
      },
    };
  } catch (error) {
    console.error("Category management page error:", error);
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }
};
