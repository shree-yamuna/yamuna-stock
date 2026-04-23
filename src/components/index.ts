/**
 * Components Barrel Export
 *
 * Central export point for all UI components organized by Atomic Design.
 * Atoms → Molecules → Organisms → Templates
 */

// Atoms
export { Button } from "./atoms/Button";
export { Input } from "./atoms/Input";
export { Badge } from "./atoms/Badge";
export { Label } from "./atoms/Label";
export { Image } from "./atoms/Image";

// Molecules
export { SearchInput } from "./molecules/SearchInput";
export { ProductAvailabilityBadge } from "./molecules/ProductAvailabilityBadge";
export { PriceDisplay } from "./molecules/PriceDisplay";
export { FormField } from "./molecules/FormField";
export { UserRoleBadge } from "./molecules/UserRoleBadge";

// Organisms
export { ProductCard } from "./organisms/ProductCard";
export {
  ProductCatalogCard,
  VariantImageCard,
} from "./organisms/ProductCatalogCard";
export { ProductListRow } from "./organisms/ProductListRow";
export { ProductForm } from "./organisms/ProductForm";
export { ImageUploader } from "./organisms/ImageUploader";
export { ImageGallery } from "./organisms/ImageGallery";
export { SearchFilterBar } from "./organisms/SearchFilterBar";
export { CategoryManager } from "./organisms/CategoryManager";
export { ConfirmDialog } from "./organisms/ConfirmDialog";
export { LoginForm } from "./organisms/LoginForm";
export { UserManagementTable } from "./organisms/UserManagementTable";

// Templates
export { CatalogTemplate } from "./templates/CatalogTemplate";
export { ProductDetailTemplate } from "./templates/ProductDetailTemplate";
export { FormTemplate } from "./templates/FormTemplate";
export { LoginTemplate } from "./templates/LoginTemplate";
export { UserManagementTemplate } from "./templates/UserManagementTemplate";
