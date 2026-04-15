# Requirements Document

## Introduction

A Clothing Inventory Management System for a small business that sells clothing via Instagram reels and processes orders through WhatsApp. The core problem: when customers inquire about a product (often at night), the seller cannot confirm availability without physically checking stock — leading to lost sales. This module provides real-time inventory visibility with image-based identification, enabling instant stock checks from anywhere. The system is category-agnostic — sellers can define their own product categories (e.g., sarees, suits, lehengas, kurtas, shirts) without code changes. It is designed as a loosely coupled module so future capabilities (WhatsApp integration, shipping management, UPI payment tracking) can be added independently. The system supports role-based authentication via Supabase Auth, where admins have full CRUD access and regular users have read-only catalog access.

## Glossary

- **Inventory_System**: The clothing inventory management web application built with Next.js (Pages Router) and TypeScript
- **Product_Record**: A data entity representing a single clothing item in inventory, containing metadata, images, category, and availability status
- **Product_Category**: A user-defined classification for clothing items (e.g., "Saree", "Suit", "Lehenga", "Kurta"). Categories are created and managed by the admin at runtime without code changes
- **Category_Registry**: The storage and retrieval mechanism for user-defined Product_Categories
- **Catalog_View**: The page that displays all products in a browsable grid with images and availability status
- **Product_Detail_View**: The page that displays full details and images for a single product
- **Image_Store**: The storage mechanism for product images (local filesystem or cloud-based)
- **Availability_Status**: An enumerated value indicating whether a product is "Available", "Sold", or "Reserved"
- **Search_Filter**: A mechanism to filter and search products by attributes such as name, category, color, price range, or availability status
- **API_Layer**: The Next.js API routes that expose inventory and category operations as RESTful endpoints, decoupled from the UI
- **Auth_Module**: The authentication and authorization module built on Supabase Auth, responsible for login, logout, session management, and role enforcement. Designed as an independent, loosely coupled module
- **User_Profile**: A record in the `users` table in Postgres that stores application-specific user data (display name, User_Role) and links to the Supabase auth.users entry via an `auth_id` foreign key
- **User_Role**: An enumerated value indicating the access level of a user: "admin" (full CRUD access to all features) or "user" (read-only catalog access)
- **Auth_Session**: The active authentication session managed by Supabase Auth, containing the authenticated user's identity and token. Used to determine access permissions on protected routes and API endpoints

## Requirements

### Requirement 1: Manage Product Categories

**User Story:** As an admin, I want to create and manage my own product categories, so that I can organize my inventory by clothing type without needing code changes.

#### Acceptance Criteria

1. WHEN the admin submits a new category name, THE Category_Registry SHALL create a new Product_Category and store it persistently
2. THE Category_Registry SHALL require a unique, non-empty name for each Product_Category
3. IF the admin submits a category name that already exists, THEN THE Category_Registry SHALL display a validation error indicating the name is a duplicate
4. WHEN the admin edits an existing Product_Category name, THE Category_Registry SHALL update the name and maintain all existing associations with Product_Records
5. WHEN the admin deletes a Product_Category that has no associated Product_Records, THE Category_Registry SHALL remove the Product_Category
6. IF the admin attempts to delete a Product_Category that has associated Product_Records, THEN THE Category_Registry SHALL display an error indicating the category is in use
7. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL hide category management controls and reject category mutation API requests with HTTP 403

### Requirement 2: Add Product to Inventory

**User Story:** As an admin, I want to add a new clothing item to my inventory with images, details, and a category, so that I can track my stock digitally.

#### Acceptance Criteria

1. WHEN the admin submits a new product form with valid data, THE Inventory_System SHALL create a new Product_Record and store it persistently
2. WHEN the admin uploads one or more images for a product, THE Inventory_System SHALL associate the uploaded images with the corresponding Product_Record
3. THE Inventory_System SHALL require the following fields for each Product_Record: name, at least one image, price, Product_Category, and Availability_Status
4. IF the admin submits a form with missing required fields, THEN THE Inventory_System SHALL display a validation error indicating which fields are missing
5. WHEN a Product_Record is successfully created, THE Inventory_System SHALL set the default Availability_Status to "Available"
6. WHEN the admin is creating a product, THE Inventory_System SHALL present a selectable list of existing Product_Categories from the Category_Registry
7. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL hide the product creation page and reject product creation API requests with HTTP 403

### Requirement 3: View Product Catalog

**User Story:** As a user, I want to browse all clothing items in a visual catalog with images, so that I can quickly identify products.

#### Acceptance Criteria

1. WHEN an authenticated user opens the Catalog_View, THE Inventory_System SHALL display all Product_Records as a grid of image cards showing the primary image, name, price, Product_Category, and Availability_Status
2. THE Inventory_System SHALL visually distinguish products by Availability_Status using color-coded badges (green for "Available", red for "Sold", yellow for "Reserved")
3. WHEN the user clicks on a product card in the Catalog_View, THE Inventory_System SHALL navigate to the Product_Detail_View for that product
4. WHILE a user with User_Role "user" is authenticated, THE Catalog_View SHALL hide admin-only controls (create, edit, delete buttons)

### Requirement 4: View Product Details

**User Story:** As a user, I want to view the full details and all images of a specific product, so that I can confirm it matches what I am looking for.

#### Acceptance Criteria

1. WHEN an authenticated user opens the Product_Detail_View, THE Inventory_System SHALL display all images, name, price, description, Product_Category, and current Availability_Status for the selected Product_Record
2. WHEN a Product_Record has multiple images, THE Inventory_System SHALL display the images in a scrollable or navigable gallery
3. WHILE a user with User_Role "user" is authenticated, THE Product_Detail_View SHALL hide admin-only controls (edit, delete, status update buttons)

### Requirement 5: Update Product Availability

**User Story:** As an admin, I want to quickly update a product's availability status, so that I can mark it as sold or reserved when a customer places an order.

#### Acceptance Criteria

1. WHEN the admin changes the Availability_Status of a Product_Record, THE Inventory_System SHALL persist the updated status immediately
2. THE Inventory_System SHALL allow the admin to set Availability_Status to one of: "Available", "Sold", or "Reserved"
3. WHEN the Availability_Status is updated, THE Catalog_View SHALL reflect the change on the next page load or refresh
4. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL reject status update API requests with HTTP 403

### Requirement 6: Edit Product Details

**User Story:** As an admin, I want to edit the details of an existing product, so that I can correct mistakes or update pricing.

#### Acceptance Criteria

1. WHEN the admin submits an edit form with valid changes, THE Inventory_System SHALL update the corresponding Product_Record with the new values
2. WHEN the admin adds or removes images during editing, THE Inventory_System SHALL update the associated images for that Product_Record
3. IF the admin submits an edit form with missing required fields, THEN THE Inventory_System SHALL display a validation error indicating which fields are missing
4. WHEN the admin edits a product, THE Inventory_System SHALL allow changing the Product_Category from the list of existing Product_Categories
5. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL hide the product edit page and reject product update API requests with HTTP 403

### Requirement 7: Delete Product from Inventory

**User Story:** As an admin, I want to remove a product from my inventory, so that I can keep my catalog clean and relevant.

#### Acceptance Criteria

1. WHEN the admin confirms deletion of a Product_Record, THE Inventory_System SHALL remove the Product_Record and its associated images from storage
2. WHEN the admin initiates deletion, THE Inventory_System SHALL display a confirmation prompt before proceeding
3. WHEN a Product_Record is deleted, THE Catalog_View SHALL no longer display that product on the next page load or refresh
4. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL reject product deletion API requests with HTTP 403

### Requirement 8: Search and Filter Products

**User Story:** As a user, I want to search and filter products by name, category, availability, or price range, so that I can quickly find a specific item.

#### Acceptance Criteria

1. WHEN the user enters a search term, THE Search_Filter SHALL filter the Catalog_View to show only Product_Records whose name contains the search term (case-insensitive)
2. WHEN the user selects an Availability_Status filter, THE Search_Filter SHALL filter the Catalog_View to show only Product_Records matching the selected status
3. WHEN the user specifies a price range, THE Search_Filter SHALL filter the Catalog_View to show only Product_Records within the specified range
4. WHEN the user selects a Product_Category filter, THE Search_Filter SHALL filter the Catalog_View to show only Product_Records belonging to the selected category
5. WHEN multiple filters are active, THE Search_Filter SHALL apply all filters together (AND logic)

### Requirement 9: RESTful API Layer (Loose Coupling)

**User Story:** As a developer, I want all inventory and category operations exposed through RESTful API routes, so that future modules (WhatsApp bot, shipping, payments) can integrate without depending on the UI.

#### Acceptance Criteria

1. THE API_Layer SHALL expose CRUD endpoints for Product_Records at `/api/inventory/products`
2. THE API_Layer SHALL expose CRUD endpoints for Product_Categories at `/api/inventory/categories`
3. THE API_Layer SHALL accept and return data in JSON format for all inventory and category operations
4. THE API_Layer SHALL return appropriate HTTP status codes: 200 for success, 201 for creation, 400 for validation errors, 403 for forbidden, 404 for not found, and 500 for server errors
5. THE API_Layer SHALL operate independently of the UI components, enabling external clients to perform all inventory and category operations
6. WHEN the API_Layer receives a request with an invalid or missing request body, THE API_Layer SHALL return a 400 status code with a descriptive error message
7. FOR ALL valid Product_Record JSON objects, serializing a Product_Record to JSON and then parsing the JSON back SHALL produce an equivalent Product_Record (round-trip property)
8. WHEN the API_Layer receives a mutation request (POST, PUT, PATCH, DELETE) without a valid Auth_Session with User_Role "admin", THE API_Layer SHALL return HTTP 403 with a descriptive error message
9. THE API_Layer SHALL expose authentication endpoints at `/api/auth` for login, logout, and session retrieval
10. THE API_Layer SHALL expose user management endpoints at `/api/auth/users` for admin-only user CRUD operations

### Requirement 10: Image Upload and Storage

**User Story:** As an admin, I want to upload product images that are stored reliably, so that I can visually identify my inventory from anywhere.

#### Acceptance Criteria

1. WHEN the admin uploads an image, THE Image_Store SHALL accept JPEG, PNG, and WebP formats
2. IF the admin uploads a file that is not a supported image format, THEN THE Inventory_System SHALL reject the upload and display an error message stating the supported formats
3. THE Image_Store SHALL store images in a location accessible via URL for rendering in the UI
4. WHEN a Product_Record is deleted, THE Image_Store SHALL remove all images associated with that Product_Record

### Requirement 11: Mobile-Responsive Interface

**User Story:** As a user, I want to access the inventory from my phone, so that I can check stock availability at night or while away from my computer.

#### Acceptance Criteria

1. THE Inventory_System SHALL render the Catalog_View and Product_Detail_View in a usable layout on screens as narrow as 320px
2. THE Inventory_System SHALL render the product creation and edit forms in a usable layout on screens as narrow as 320px
3. WHEN viewed on a mobile device, THE Catalog_View SHALL display product cards in a single-column or two-column grid based on screen width
4. THE Inventory_System SHALL render the login page in a usable layout on screens as narrow as 320px

### Requirement 12: User Authentication

**User Story:** As a user, I want to log in and log out of the system using my email and password, so that my access is secure and personalized.

#### Acceptance Criteria

1. WHEN a user submits valid email and password credentials, THE Auth_Module SHALL authenticate the user via Supabase Auth and establish an Auth_Session
2. WHEN a user submits invalid credentials, THE Auth_Module SHALL display an error message indicating the credentials are incorrect without revealing which field is wrong
3. WHEN an authenticated user clicks the logout button, THE Auth_Module SHALL terminate the Auth_Session and redirect the user to the login page
4. IF an unauthenticated user attempts to access a protected page, THEN THE Auth_Module SHALL redirect the user to the login page
5. THE Auth_Module SHALL persist the Auth_Session across page reloads using Supabase Auth session management
6. THE Auth_Module SHALL operate as an independent, loosely coupled module with no direct dependencies on the inventory domain layer

### Requirement 13: Role-Based Access Control

**User Story:** As an admin, I want to restrict write operations to admin users and allow regular users read-only catalog access, so that the inventory data is protected from unauthorized changes.

#### Acceptance Criteria

1. WHILE a user with User_Role "admin" is authenticated, THE Inventory_System SHALL grant access to all features: product CRUD, category CRUD, user management, and image upload
2. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL grant read-only access limited to the Catalog_View, Product_Detail_View, and Search_Filter
3. WHEN a user with User_Role "user" attempts to access an admin-only page (product create, product edit, category management, user management), THE Inventory_System SHALL redirect the user to the Catalog_View
4. WHEN the API_Layer receives a mutation request from a user with User_Role "user", THE API_Layer SHALL return HTTP 403 with error code "FORBIDDEN"
5. THE Inventory_System SHALL determine the User_Role by querying the User_Profile record associated with the current Auth_Session
6. IF a User_Profile record does not exist for an authenticated user, THEN THE Inventory_System SHALL treat the user as having User_Role "user" (default to least privilege)

### Requirement 14: User Management

**User Story:** As an admin, I want to manage user accounts and assign roles, so that I can control who has admin access to the inventory system.

#### Acceptance Criteria

1. THE Inventory_System SHALL maintain a `users` table in Postgres with fields: id, auth_id (linked to Supabase auth.users), email, display_name, User_Role, created_at, and updated_at
2. WHEN a new user signs up or is created, THE Auth_Module SHALL create a corresponding User_Profile record in the `users` table with User_Role defaulting to "user"
3. WHEN an admin views the user management page, THE Inventory_System SHALL display a list of all User_Profile records with email, display_name, and User_Role
4. WHEN an admin changes the User_Role of a User_Profile, THE Inventory_System SHALL persist the updated role immediately
5. THE Inventory_System SHALL prevent an admin from changing their own User_Role to "user" to avoid accidental lockout
6. WHILE a user with User_Role "user" is authenticated, THE Inventory_System SHALL hide the user management page and reject user management API requests with HTTP 403
7. THE API_Layer SHALL expose CRUD endpoints for User_Profile records at `/api/auth/users`
