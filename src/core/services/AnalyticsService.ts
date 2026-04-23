/**
 * Analytics Service
 *
 * Provides aggregated business metrics for the dashboard.
 * Pure business logic layer — depends on repository interfaces.
 */

import type { IProductRepository } from "@/core/repositories/interfaces";
import type { InventoryAnalytics } from "@/core/domain/types";

export class AnalyticsService {
  constructor(private readonly productRepository: IProductRepository) {}

  /**
   * Get comprehensive inventory analytics summary
   */
  async getInventorySummary(organizationId: string): Promise<InventoryAnalytics> {
    return this.productRepository.getAnalyticsSummary(organizationId);
  }
}
