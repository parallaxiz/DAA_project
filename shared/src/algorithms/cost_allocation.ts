import { RiderCostShareInput, CostAllocationResult } from '../types/index.js';

export interface CostAllocationOptions {
  totalCostInr: number;
  riders: RiderCostShareInput[];
  baseWeight?: number;        // baseline constant per rider (default 10)
  detourFactor?: number;      // weight per km detour (default 5.0)
  orderFactor?: number;       // priority penalty for earlier stop (default 2.0)
  driverAbsorptionPct?: number; // percentage absorbed by driver (e.g. 20%)
}

/**
 * Syllabus Unit III: Dynamic Programming Fair Cost Allocation (Knapsack/Quota Allocation)
 * Computes fair proportional cost shares with zero-drift integer/paise rounding
 * using the Largest-Remainder Method (Hare-Niemeyer).
 * 
 * Formal Definition:
 * Weight: W_i = (base + alpha * detour_km + beta * (m - pickup_order + 1)) * frequency
 * Continuous Quota: Q_i = Payable_Total * (W_i / sum(W_j))
 * Discrete Allocation:
 *   Base_i = floor(Q_i)
 *   Surplus R = Payable_Total - sum(Base_i)
 *   Distribute 1 paise/rupee to top R riders ordered by fractional remainder (Q_i - floor(Q_i)).
 * Guarantee: sum(Share_i) == Payable_Total strictly.
 */
export function allocateFairCost(options: CostAllocationOptions): CostAllocationResult {
  const tStart = performance.now();
  const {
    totalCostInr,
    riders,
    baseWeight = 10,
    detourFactor = 5.0,
    orderFactor = 2.0,
    driverAbsorptionPct = 0,
  } = options;

  if (riders.length === 0 || totalCostInr <= 0) {
    const tEnd = performance.now();
    return {
      total_cost_inr: totalCostInr,
      shares: [],
      driver_absorbed_inr: 0,
      is_simulated: true,
      rounding_verified: true,
      elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
    };
  }

  // Driver absorbed fraction (if driver co-shares cost)
  const driverAbsorbedInr = Math.round(totalCostInr * (driverAbsorptionPct / 100));
  const payableByRiders = Math.max(0, totalCostInr - driverAbsorbedInr);

  const m = riders.length;

  // 1. Calculate composite fair weight for each rider
  const evaluated = riders.map((r) => {
    const detourComponent = Math.max(0, r.detour_km) * detourFactor;
    const orderComponent = Math.max(0, m - r.pickup_order + 1) * orderFactor;
    const frequency = Math.max(1, r.trips_per_week);

    const weight = (baseWeight + detourComponent + orderComponent) * frequency;
    return { rider: r, weight };
  });

  const totalWeight = evaluated.reduce((sum, item) => sum + item.weight, 0);

  // 2. Compute exact continuous quotas
  const quotaItems = evaluated.map((item, index) => {
    const exactQuota = totalWeight > 0 ? (payableByRiders * item.weight) / totalWeight : 0;
    const integerFloor = Math.floor(exactQuota);
    const remainder = exactQuota - integerFloor;

    return {
      index,
      rider: item.rider,
      weight: item.weight,
      exactQuota,
      integerFloor,
      remainder,
      allocated: integerFloor,
    };
  });

  // 3. Largest-Remainder Distribution
  const sumFloors = quotaItems.reduce((sum, item) => sum + item.integerFloor, 0);
  let surplus = payableByRiders - sumFloors;

  // Sort by remainder descending, tie-break by index
  const byRemainderDesc = [...quotaItems].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index
  );

  for (let i = 0; i < surplus && i < byRemainderDesc.length; i++) {
    byRemainderDesc[i].allocated += 1;
  }

  // 4. Verification of exact sum invariant
  const finalSum = quotaItems.reduce((sum, item) => sum + item.allocated, 0);
  const roundingVerified = finalSum === payableByRiders;

  const shares = quotaItems.map((item) => ({
    rider_id: item.rider.rider_id,
    name: item.rider.name,
    share_inr: item.allocated,
    exact_quota: Number(item.exactQuota.toFixed(2)),
    fractional_remainder: Number(item.remainder.toFixed(4)),
    percentage:
      payableByRiders > 0
        ? Number(((item.allocated / payableByRiders) * 100).toFixed(1))
        : 0,
  }));

  const tEnd = performance.now();
  return {
    total_cost_inr: totalCostInr,
    shares,
    driver_absorbed_inr: driverAbsorbedInr,
    is_simulated: true,
    rounding_verified: roundingVerified,
    elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
  };
}

