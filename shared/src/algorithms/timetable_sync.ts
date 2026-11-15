import { TimeInterval, ScheduleSyncResult } from '../types/index.js';

export function minutesToTimeString(minutes: number): string {
  const normalized = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minutes)));
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function timeStringToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return 0;
  const hh = parseInt(parts[0], 10) || 0;
  const mm = parseInt(parts[1], 10) || 0;
  return hh * 60 + mm;
}

/**
 * Syllabus Unit IV: Interval Scheduling Algorithm (Greedy)
 * Sorts intervals by finish time and selects maximal mutually compatible non-overlapping subset.
 * Time Complexity: O(n log n)
 */
export function intervalScheduling(intervals: TimeInterval[]): TimeInterval[] {
  if (intervals.length === 0) return [];

  // Sort intervals primarily by end_min (earliest finish time)
  const sorted = [...intervals].sort((a, b) => a.end_min - b.end_min || a.start_min - b.start_min);

  const selected: TimeInterval[] = [sorted[0]];
  let lastEnd = sorted[0].end_min;

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start_min >= lastEnd) {
      selected.push(sorted[i]);
      lastEnd = sorted[i].end_min;
    }
  }

  return selected;
}

export interface DriverScheduleInput {
  driver_id: string;
  free_start_min: number;
  free_end_min: number;
  buffer_min?: number; // minimum trip overlap buffer (default: 15 mins)
}

export interface RiderScheduleInput {
  user_id: string;
  free_start_min: number;
  free_end_min: number;
}

/**
 * Syllabus Unit IV: Driver-Rider Timetable Synchronization (Greedy)
 * Identifies the departure time within the driver's schedule window that maximizes the
 * number of mutually compatible commuter riders.
 * Time Complexity: O(m log m) where m is number of riders.
 */
export function synchronizeTimetable(
  driver: DriverScheduleInput,
  riders: RiderScheduleInput[]
): ScheduleSyncResult {
  const tStart = performance.now();
  const minBuffer = driver.buffer_min ?? 15;

  const validOverlaps: Array<{
    user_id: string;
    overlap_start: number;
    overlap_end: number;
    overlap_duration: number;
  }> = [];

  const unmatchedRiders: string[] = [];

  for (const rider of riders) {
    const start = Math.max(driver.free_start_min, rider.free_start_min);
    const end = Math.min(driver.free_end_min, rider.free_end_min);
    const duration = end - start;

    if (duration >= minBuffer) {
      validOverlaps.push({
        user_id: rider.user_id,
        overlap_start: start,
        overlap_end: end,
        overlap_duration: duration,
      });
    } else {
      unmatchedRiders.push(rider.user_id);
    }
  }

  if (validOverlaps.length === 0) {
    const tEnd = performance.now();
    return {
      optimal_departure_min: driver.free_start_min,
      departure_time_str: minutesToTimeString(driver.free_start_min),
      matching_riders: [],
      unmatched_riders: riders.map((r) => r.user_id),
      schedule_utilization: 0.0,
      elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
    };
  }

  // Find candidate departure points: each overlap start point within driver range
  const candidateDepTimes = Array.from(
    new Set(validOverlaps.map((o) => o.overlap_start))
  ).sort((a, b) => a - b);

  let bestDepTime = driver.free_start_min;
  let maxCoveredCount = -1;
  let maxTotalOverlapMin = -1;

  for (const depTime of candidateDepTimes) {
    let count = 0;
    let sumOverlap = 0;

    for (const ov of validOverlaps) {
      if (depTime >= ov.overlap_start && depTime + minBuffer <= ov.overlap_end) {
        count++;
        sumOverlap += ov.overlap_duration;
      }
    }

    if (count > maxCoveredCount || (count === maxCoveredCount && sumOverlap > maxTotalOverlapMin)) {
      maxCoveredCount = count;
      maxTotalOverlapMin = sumOverlap;
      bestDepTime = depTime;
    }
  }

  const finalMatched = validOverlaps
    .filter(
      (ov) => bestDepTime >= ov.overlap_start && bestDepTime + minBuffer <= ov.overlap_end
    )
    .map((ov) => ({
      user_id: ov.user_id,
      overlap_min: ov.overlap_duration,
      window_start: minutesToTimeString(ov.overlap_start),
      window_end: minutesToTimeString(ov.overlap_end),
    }));

  const finalMatchedIds = new Set(finalMatched.map((m) => m.user_id));
  const fullUnmatched = riders
    .filter((r) => !finalMatchedIds.has(r.user_id))
    .map((r) => r.user_id);

  const utilization =
    riders.length > 0 ? Number(((finalMatched.length / riders.length) * 100).toFixed(1)) : 0.0;

  const tEnd = performance.now();
  return {
    optimal_departure_min: bestDepTime,
    departure_time_str: minutesToTimeString(bestDepTime),
    matching_riders: finalMatched,
    unmatched_riders: fullUnmatched,
    schedule_utilization: utilization,
    elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
  };
}

