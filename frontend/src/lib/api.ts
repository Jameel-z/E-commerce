// Auth types from feature folder
import type {
  User,
  AuthResponse,
  UserRegistrationRequest,
} from "@/features/auth/types";

// Cart types from feature folder
import type { CartItem, Cart } from "@/features/cart/types";

// Order types from feature folder
import type {
  OrderItem,
  Order,
  CreateOrderRequest,
} from "@/features/orders/types";

// Shared types (products, categories)
import type {
  Category,
  Product,
  ProductDetail,
  ProductImage,
  ProductCreateRequest,
} from "@/shared/types";

//  Image utilities
import { getImageUrl, getProductImageUrl } from "@/shared/utils/image";

// API configuration
import { API_BASE_URL } from "@/shared/constants/config";

// ========================================
// BANNER TYPE
// ========================================

export type BannerPosition =
  | "top-left"    | "top-center"    | "top-right"
  | "middle-left" | "middle-center" | "middle-right"
  | "bottom-left" | "bottom-center" | "bottom-right";

export interface Banner {
  id: number;
  title: string | null;
  subtitle: string | null;
  cta_text: string | null;
  cta_link: string | null;
  media_url: string;
  media_type: string;
  text_position: BannerPosition;
  hide_overlay: boolean;
  is_active: boolean;
  display_order: number;
}

// ========================================
// API CLIENT CLASS
// ========================================

export interface CategoryListOptions {
  /** Leave out categories with no products of their own or in a sub-category. */
  withProducts?: boolean;
}

/** What shoppers see: a category with nothing to buy is never listed. */
export const STOREFRONT_CATEGORIES: CategoryListOptions = { withProducts: true };

function categoryQuery(options?: CategoryListOptions): string {
  return options?.withProducts ? "?with_products=true" : "";
}

class ApiClient {
  /**
   * Get authentication headers for API requests
   */
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem("access_token");
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  /**
   * Generic request method with error handling
   */
  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: this.getAuthHeaders(),
      ...options,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    if (response.status === 204 || response.headers.get("content-length") === "0") {
      return undefined as T;
    }

    return response.json();
  }

  // ========================================
  // AUTHENTICATION APIS
  // ========================================

  /**
   * Login user - matches backend /users/token endpoint
   */
  async login(username: string, password: string, recaptchaToken = ""): Promise<AuthResponse> {
    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    formData.append("recaptcha_token", recaptchaToken);

    const response = await fetch(`${API_BASE_URL}/users/token`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Invalid credentials");
    }

    const data: AuthResponse = await response.json();
    localStorage.setItem("access_token", data.access_token);
    return data;
  }

  /**
   * Register new user - matches backend /users/ POST endpoint
   */
  async register(userData: UserRegistrationRequest): Promise<{ message: string }> {
    return this.request<{ message: string }>("/users/", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/users/verify-email?token=${encodeURIComponent(token)}`);
  }

  /**
   * Google OAuth - verify Google ID token and get local JWT
   */
  async googleAuth(credential: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/users/google-auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || "Google sign-in failed");
    }
    const data: AuthResponse = await response.json();
    localStorage.setItem("access_token", data.access_token);
    return data;
  }

  /**
   * Get current user info - matches backend /users/me endpoint
   */
  async getCurrentUser(): Promise<User> {
    return this.request<User>("/users/me");
  }

  /**
   * Update current user profile - matches backend /users/me PATCH endpoint
   */
  async updateCurrentUser(data: {
    name?: string;
    password?: string;
  }): Promise<User> {
    return this.request<User>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  /**
   * Logout user (client-side token removal)
   */
  logout(): void {
    localStorage.removeItem("access_token");
  }

  // ========================================
  // PRODUCT APIS
  // ========================================

  /**
   * Get products list - matches backend /products/ GET endpoint
   * Returns ProductList items (for main page, category listings)
   */
  async getProducts(params?: {
    page?: number;
    per_page?: number;
    category_id?: number;
    parent_category_id?: number;
    search?: string;
  }): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.per_page) query.set("per_page", params.per_page.toString());
    if (params?.category_id) query.set("category_id", params.category_id.toString());
    if (params?.parent_category_id) query.set("parent_category_id", params.parent_category_id.toString());
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return this.request<Product[]>(`/products/${qs ? "?" + qs : ""}`);
  }

  /**
   * Get single product details - matches backend /products/{id} GET endpoint
   * Returns ProductDetail with full info including images
   */
  async getProduct(id: number): Promise<ProductDetail> {
    return this.request<ProductDetail>(`/products/${id}`);
  }

  /**
   * Create new product - matches backend /products/ POST endpoint (Admin only)
   */
  // async createProduct(
  //   productData: ProductCreateRequest
  // ): Promise<ProductDetail> {
  //   return this.request<ProductDetail>("/products/", {
  //     method: "POST",
  //     body: JSON.stringify(productData),
  //   });
  // }
  async createProduct(
    productData: ProductCreateRequest
  ): Promise<ProductDetail> {
    const formData = new FormData();

    // Required fields
    formData.append("name", productData.name);
    formData.append("price", productData.price.toString());
    formData.append(
      "stock_quantity",
      (productData.stock_quantity || 0).toString()
    );

    // Optional fields
    if (productData.description) {
      formData.append("description", productData.description);
    }
    if (productData.full_description) {
      formData.append("full_description", productData.full_description);
    }
    if ((productData as any).sku) {
      formData.append("sku", (productData as any).sku);
    }
    if ((productData as any).brand) {
      formData.append("brand", (productData as any).brand);
    }
    if ((productData as any).tags) {
      formData.append("tags", (productData as any).tags);
    }
    if ((productData as any).condition) {
      formData.append("condition", (productData as any).condition);
    }
    if ((productData as any).shipping) {
      formData.append("shipping", (productData as any).shipping);
    }
    if ((productData as any).vat) {
      formData.append("vat", (productData as any).vat);
    }

    // Only append category_id if it exists (following your login pattern)
    if (productData.category_id) {
      formData.append("category_id", productData.category_id.toString());
    }

    // Sale pricing fields
    if (productData.regular_price !== undefined) {
      formData.append("regular_price", productData.regular_price.toString());
    }
    if (productData.sale_price !== undefined) {
      formData.append("sale_price", productData.sale_price.toString());
    }

    // Handle file uploads
    if (productData.primary_image) {
      formData.append("primary_image", productData.primary_image);
    }

    if (
      productData.secondary_images &&
      productData.secondary_images.length > 0
    ) {
      productData.secondary_images.forEach((file) => {
        formData.append("secondary_images", file);
      });
    }

    const token = localStorage.getItem("access_token");
    const response = await fetch(`${API_BASE_URL}/products/`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        // No Content-Type - let browser handle FormData boundary
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Update product - matches backend /products/{id} PUT endpoint (Admin only)
   */
  async updateProduct(
    id: number,
    productData: any // Change type to accept keep_image_ids and new_images
  ): Promise<ProductDetail> {
    const formData = new FormData();

    // Add basic fields
    if (productData.name) {
      formData.append("name", productData.name);
    }
    if (productData.price !== undefined) {
      formData.append("price", productData.price.toString());
    }
    if (productData.stock_quantity !== undefined) {
      formData.append("stock_quantity", productData.stock_quantity.toString());
    }
    if (productData.description) {
      formData.append("description", productData.description);
    }
    if (productData.full_description) {
      formData.append("full_description", productData.full_description);
    }
    if (productData.sku) {
      formData.append("sku", productData.sku);
    }
    if (productData.brand) {
      formData.append("brand", productData.brand);
    }
    if (productData.tags) {
      formData.append("tags", productData.tags);
    }
    if (productData.condition) {
      formData.append("condition", productData.condition);
    }
    if (productData.shipping) {
      formData.append("shipping", productData.shipping);
    }
    if (productData.vat) {
      formData.append("vat", productData.vat);
    }
    if (productData.category_id !== undefined) {
      formData.append("category_id", productData.category_id.toString());
    }
    if (productData.regular_price !== undefined) {
      formData.append("regular_price", productData.regular_price.toString());
    }
    if (productData.sale_price !== undefined) {
      formData.append("sale_price", productData.sale_price.toString());
    }

    // Handle primary image
    if (productData.primary_image) {
      formData.append("primary_image", productData.primary_image);
    }

    // 🔥 NEW: Handle keep_image_ids for existing images
    if (productData.keep_image_ids !== undefined) {
      formData.append("keep_image_ids", productData.keep_image_ids);
    }

    // 🔥 FIXED: Use "new_images" instead of "secondary_images"
    if (productData.new_images && productData.new_images.length > 0) {
      productData.new_images.forEach((file: File) => {
        formData.append("new_images", file); // ✅ Correct field name
      });
    }

    const token = localStorage.getItem("access_token");
    const response = await fetch(`${API_BASE_URL}/products/${id}`, {
      method: "PUT",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Delete product - matches backend /products/{id} DELETE endpoint (Admin only)
   */
  async deleteProduct(id: number): Promise<void> {
    const url = `${API_BASE_URL}/products/${id}`;

    const response = await fetch(url, {
      method: "DELETE",
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `Failed to delete product: ${response.status}`);
    }

    // Don't try to parse JSON - DELETE returns empty response
    return;
  }

  // ========================================
  // CATEGORY APIS
  // ========================================

  /**
   * Get all categories - matches backend /categories/ GET endpoint
   */
  async getCategories(options?: CategoryListOptions): Promise<Category[]> {
    return this.request<Category[]>(`/categories/${categoryQuery(options)}`);
  }

  async getCategoryTree(options?: CategoryListOptions): Promise<Category[]> {
    return this.request<Category[]>(`/categories/tree${categoryQuery(options)}`);
  }

  /**
   * Create category - matches backend /categories/ POST endpoint (Admin only)
   */
  async createCategory(name: string, parentId?: number | null, image?: File | null): Promise<Category> {
    const token = localStorage.getItem("access_token");
    const formData = new FormData();
    formData.append("name", name);
    if (parentId != null) formData.append("parent_id", String(parentId));
    if (image) formData.append("image", image);
    const response = await fetch(`${API_BASE_URL}/categories/`, {
      method: "POST",
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }

  async updateCategory(id: number, data: { name?: string; parentId?: number | null; image?: File | null }): Promise<Category> {
    const token = localStorage.getItem("access_token");
    const formData = new FormData();
    if (data.name) formData.append("name", data.name);
    if (data.parentId != null) formData.append("parent_id", String(data.parentId));
    if (data.parentId === null) formData.append("parent_id", "0");
    if (data.image) formData.append("image", data.image);
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "PUT",
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }

  /**
   * Delete category - matches backend /categories/{id} DELETE endpoint (Admin only)
   */
  async deleteCategory(id: number): Promise<void> {
    return this.request(`/categories/${id}`, {
      method: "DELETE",
    });
  }

  /**
   * Reorder a set of sibling categories (all top-level, or all children of one
   * parent) - matches backend PATCH /categories/reorder endpoint (Admin only)
   */
  async reorderCategories(categoryIds: number[]): Promise<Category[]> {
    return this.request<Category[]>("/categories/reorder", {
      method: "PATCH",
      body: JSON.stringify({ category_ids: categoryIds }),
    });
  }

  // ========================================
  // CART APIS
  // ========================================

  /**
   * Get user's cart - matches backend /carts/my-cart GET endpoint
   */
  async getCart(): Promise<Cart> {
    return this.request<Cart>("/carts/my-cart");
  }

  /**
   * Add item to cart - matches backend /carts/add-item POST endpoint
   */
  async addToCart(product_id: number, quantity: number): Promise<Cart> {
    return this.request<Cart>("/carts/add-item", {
      method: "POST",
      body: JSON.stringify({ product_id, quantity }),
    });
  }

  /**
   * Update cart item quantity - matches backend /carts/update-item PATCH endpoint
   */
  async updateCartItem(product_id: number, quantity: number): Promise<Cart> {
    return this.request<Cart>("/carts/update-item", {
      method: "PATCH",
      body: JSON.stringify({ product_id, quantity }),
    });
  }

  /**
   * Remove item from cart - matches backend /carts/remove-item/{product_id} DELETE endpoint
   */
  async removeFromCart(product_id: number): Promise<Cart> {
    return this.request<Cart>(`/carts/remove-item/${product_id}`, {
      method: "DELETE",
    });
  }

  /**
   * Clear entire cart - matches backend /carts/clear DELETE endpoint
   */
  async clearCart(): Promise<void> {
    return this.request("/carts/clear", {
      method: "DELETE",
    });
  }

  /**
   * Merge guest cart with user cart - matches backend /carts/merge POST endpoint
   */
  async mergeCart(): Promise<Cart> {
    // Get guest cart from localStorage
    const guestCartData = localStorage.getItem("cart");

    if (!guestCartData) {
      // No guest cart to merge, just return empty response
      console.log("No guest cart found to merge");
      return this.getCart(); // Get user's existing cart instead
    }

    try {
      const guestCart = JSON.parse(guestCartData);

      // Transform localStorage cart format to backend format
      const mergeRequest = {
        items:
          guestCart.items?.map((item: any) => ({
            product_id: item.product_id || item.id,
            quantity: item.quantity,
          })) || [],
      };

      // Only merge if there are items
      if (mergeRequest.items.length === 0) {
        console.log("Guest cart is empty, skipping merge");
        return this.getCart();
      }

      console.log("Merging guest cart:", mergeRequest);

      const result = await this.request<Cart>("/carts/merge", {
        method: "POST",
        body: JSON.stringify(mergeRequest),
      });

      // Clear guest cart after successful merge
      localStorage.removeItem("cart");
      console.log("Guest cart merged and cleared");

      return result;
    } catch (error) {
      console.error("Failed to parse or merge guest cart:", error);
      // If merge fails, just get the user's existing cart
      return this.getCart();
    }
  }

  // ========================================
  // ORDER APIS
  // ========================================

  /**
   * Create order from cart - matches backend /orders/create POST endpoint
   */
  async createOrder(
    cartId: number,
    notes?: string,
    orderMethod: "online" | "whatsapp" = "online",
    paymentMethod?: string,
    customerName?: string,
    customerPhone?: string,
    shippingAddress?: string,
    shippingCity?: string,
    shippingArea?: string
  ): Promise<Order> {
    const params = new URLSearchParams({ cart_id: String(cartId) });
    if (notes) params.set("notes", notes);
    if (orderMethod) params.set("order_method", orderMethod);
    if (paymentMethod) params.set("payment_method", paymentMethod);
    if (customerName) params.set("customer_name", customerName);
    if (customerPhone) params.set("customer_phone", customerPhone);
    if (shippingAddress) params.set("shipping_address", shippingAddress);
    if (shippingCity) params.set("shipping_city", shippingCity);
    if (shippingArea) params.set("shipping_area", shippingArea);

    return this.request<Order>(`/orders/create?${params.toString()}`, {
      method: "POST",
    });
  }

  /**
   * Get user's orders - matches backend /orders/my-orders GET endpoint
   */
  async getOrders(): Promise<Order[]> {
    return this.request<Order[]>("/orders/my-orders");
  }

  /**
   * Get specific order - matches backend /orders/{id} GET endpoint
   */
  async getOrder(id: number): Promise<Order> {
    return this.request<Order>(`/orders/${id}`);
  }

  /**
   * Update order status - matches backend /orders/{id}/status PATCH endpoint (Admin only)
   */
  async updateOrderStatus(id: number, status: string): Promise<Order> {
    return this.request<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  /**
   * Delete a cancelled order - matches backend /orders/{id} DELETE endpoint (Admin only)
   */
  async deleteOrder(id: number): Promise<void> {
    return this.request<void>(`/orders/${id}`, {
      method: "DELETE",
    });
  }

  /**
   * Get all orders - matches backend /orders/ GET endpoint (Admin only)
   */
  async getAllOrders(page = 1, perPage = 20, statusFilter?: string, search?: string): Promise<{ orders: Order[]; total: number; page: number; per_page: number }> {
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    if (statusFilter) params.set("status_filter", statusFilter);
    if (search) params.set("search", search);
    return this.request(`/orders/?${params.toString()}`);
  }

  // ========================================
  // HOMEPAGE MANAGEMENT APIS
  // ========================================

  async getFeaturedProducts(): Promise<Product[]> {
    return this.request<Product[]>("/products/featured");
  }

  async setProductFeatured(id: number, is_featured: boolean, featured_order: number): Promise<ProductDetail> {
    return this.request<ProductDetail>(`/products/${id}/featured`, {
      method: "PATCH",
      body: JSON.stringify({ is_featured, featured_order }),
    });
  }

  async getFeaturedCategories(options?: CategoryListOptions): Promise<Category[]> {
    return this.request<Category[]>(`/categories/featured${categoryQuery(options)}`);
  }

  async setCategoryFeatured(id: number, show_on_homepage: boolean, homepage_order: number): Promise<Category> {
    return this.request<Category>(`/categories/${id}/featured`, {
      method: "PATCH",
      body: JSON.stringify({ show_on_homepage, homepage_order }),
    });
  }

  async getCategoryRows(options?: CategoryListOptions): Promise<Category[]> {
    return this.request<Category[]>(`/categories/category-rows${categoryQuery(options)}`);
  }

  async setCategoryRow(id: number, show_category_row: boolean, category_row_order: number): Promise<Category> {
    return this.request<Category>(`/categories/${id}/category-row`, {
      method: "PATCH",
      body: JSON.stringify({ show_category_row, category_row_order }),
    });
  }

  async getCategoryRowPins(categoryId: number): Promise<number[]> {
    return this.request<number[]>(`/categories/${categoryId}/row-pins`);
  }

  async setCategoryRowPins(categoryId: number, productIds: number[]): Promise<number[]> {
    return this.request<number[]>(`/categories/${categoryId}/row-pins`, {
      method: "PUT",
      body: JSON.stringify({ product_ids: productIds }),
    });
  }

  // ========================================
  // BANNER APIS
  // ========================================

  async getBanners(): Promise<Banner[]> {
    return this.request<Banner[]>("/banners/");
  }

  async getAdminBanners(): Promise<Banner[]> {
    return this.request<Banner[]>("/banners/all");
  }

  async createBanner(formData: FormData): Promise<Banner> {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const url = `${API_BASE_URL}/banners/`;
    const response = await fetch(url, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  async updateBanner(
    id: number,
    data: Partial<Pick<Banner, "title" | "subtitle" | "cta_text" | "cta_link" | "text_position" | "hide_overlay" | "is_active" | "display_order">>
  ): Promise<Banner> {
    return this.request<Banner>(`/banners/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteBanner(id: number): Promise<void> {
    await this.request<void>(`/banners/${id}`, { method: "DELETE" });
  }
}

// ========================================
// EXPORT API CLIENT INSTANCE
// ========================================

/**
 * Singleton API client instance for use throughout the application
 */
export const apiClient = new ApiClient();

// ========================================
// RE-EXPORT TYPES FOR CONVENIENCE
// ========================================

// Auth types
export type {
  User,
  AuthResponse,
  UserRegistrationRequest,
} from "@/features/auth/types";

// Cart types
export type { CartItem, Cart } from "@/features/cart/types";

// Order types
export type {
  OrderItem,
  Order,
  CreateOrderRequest,
} from "@/features/orders/types";

// Shared types (products, categories)
export type {
  Category,
  Product,
  ProductDetail,
  ProductImage,
  ProductCreateRequest,
} from "@/shared/types";
