/**
 * AnalyticsDashboardTemplate Component
 *
 * Page-level layout for the admin analytics dashboard.
 * Visualizes inventory metrics, stock distributions, and financial summaries.
 * Pure component: receives analytics data via props.
 */

import React from "react";
import type { InventoryAnalytics } from "@/core/domain/types";

interface AnalyticsDashboardTemplateProps {
  analytics: InventoryAnalytics | null;
  isLoading?: boolean;
}

export function AnalyticsDashboardTemplate({
  analytics,
  isLoading = false,
}: AnalyticsDashboardTemplateProps): React.ReactElement {
  if (isLoading || !analytics) {
    return (
      <div className="p-6 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-secondary rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-secondary rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-secondary rounded-2xl" />
          <div className="h-64 bg-secondary rounded-2xl" />
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Total Products",
      value: analytics.totalProducts,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      color: "bg-blue-500",
      description: `${analytics.totalVariants} variants total`,
    },
    {
      label: "Total Items in Stock",
      value: analytics.totalItems,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: "bg-emerald-500",
      description: `${analytics.outOfStockVariants} variants out of stock`,
    },
    {
      label: "Inventory Value (Cost)",
      value: `₹${analytics.totalInventoryValuePurchase.toLocaleString()}`,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: "bg-amber-500",
      description: "Based on purchase price",
    },
    {
      label: "Potential Profit",
      value: `₹${analytics.potentialProfit.toLocaleString()}`,
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      color: "bg-indigo-600",
      description: "If all stock is sold",
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">Analytics Dashboard</h1>
        <p className="text-sm text-muted-foreground">Comprehensive overview of your inventory and finances.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((stat, i) => (
          <div 
            key={i} 
            className="group relative overflow-hidden bg-white rounded-3xl border border-border p-6 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 ${stat.color} opacity-[0.03] rounded-full group-hover:scale-110 transition-transform duration-500`} />
            
            <div className="relative space-y-4">
              <div className={`w-12 h-12 rounded-2xl ${stat.color} bg-opacity-10 flex items-center justify-center text-white`}>
                <div className={`p-2.5 rounded-xl ${stat.color}`}>
                  {stat.icon}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                <h3 className="text-2xl font-bold text-foreground mt-1 tabular-nums">{stat.value}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5 font-medium">
                   {stat.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-3xl border border-border p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Stock Availability</h2>
            <div className="p-2 bg-secondary rounded-lg">
              <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {analytics.statusDistribution.map((status) => {
              const colors = {
                Available: "bg-emerald-500",
                Sold: "bg-rose-500",
                Reserved: "bg-amber-500"
              }[status.status];
              
              const percentage = Math.round((status.count / analytics.totalVariants) * 100) || 0;

              return (
                <div key={status.status} className="p-4 rounded-2xl bg-secondary/30 border border-border space-y-2 text-center">
                  <div className={`w-3 h-3 rounded-full mx-auto ${colors}`} />
                  <div>
                    <p className="text-xs font-bold text-muted-foreground uppercase">{status.status}</p>
                    <p className="text-xl font-bold text-foreground">{status.count}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">{percentage}% of variants</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Critical Alerts */}
          <div className="pt-4 border-t border-border">
            <div className="flex items-center gap-2 text-rose-600 mb-3">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-sm font-bold uppercase tracking-wide">Critical Alerts</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-rose-50 border border-rose-100">
                <div>
                  <p className="text-sm font-bold text-rose-900">{analytics.outOfStockVariants} Variants Out of Stock</p>
                  <p className="text-xs text-rose-700">Stock count is zero.</p>
                </div>
                <div className="text-2xl font-black text-rose-500/20 tabular-nums">!</div>
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <div>
                  <p className="text-sm font-bold text-amber-900">{analytics.lowStockVariants} Variants Low Stock</p>
                  <p className="text-xs text-amber-700">Stock count ≤ 5.</p>
                </div>
                <div className="text-2xl font-black text-amber-500/20 tabular-nums">⚠</div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Distribution with Visual Bar Charts */}
        <div className="bg-white rounded-3xl border border-border p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Category Share</h2>
            <div className="p-2 bg-secondary rounded-lg">
              <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
          </div>

          <div className="space-y-5">
            {analytics.categoryDistribution.length > 0 ? (
              analytics.categoryDistribution.slice(0, 7).map((cat, i) => {
                const percentage = Math.round((cat.count / analytics.totalProducts) * 100);
                const colors = [
                  "bg-indigo-500",
                  "bg-primary",
                  "bg-emerald-500",
                  "bg-rose-500",
                  "bg-amber-500",
                  "bg-sky-500",
                  "bg-violet-500"
                ];
                return (
                  <div key={cat.id} className="group">
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-semibold text-foreground group-hover:text-primary transition-colors">{cat.name}</span>
                      <span className="text-muted-foreground font-mono bg-secondary px-1.5 py-0.5 rounded text-[10px]">{cat.count} items</span>
                    </div>
                    <div className="h-3 w-full bg-secondary/50 rounded-full overflow-hidden p-0.5">
                      <div 
                        className={`h-full rounded-full ${colors[i % colors.length]} transition-all duration-1000 ease-out`} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center space-y-2">
                <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center mx-auto text-muted-foreground">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                  </svg>
                </div>
                <p className="text-sm text-muted-foreground italic">No category data available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
