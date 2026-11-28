import React, { useState } from 'react';
import { Clock, Plus, Trash2, Calendar, Sparkles } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { intervalScheduling } from '@campusconnect/shared/algorithms';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface ScheduleEntry {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  location_label: string;
}

export const ScheduleEditorPage: React.FC = () => {
  const [selectedDay, setSelectedDay] = useState<number>(1); // Monday default
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([
    {
      id: '1',
      day_of_week: 1,
      start_time: '08:30',
      end_time: '10:30',
      location_label: 'Lecture Hall 101 (Computer Engg)',
    },
    {
      id: '2',
      day_of_week: 1,
      start_time: '11:00',
      end_time: '13:00',
      location_label: 'DAA Algorithms Lab (CS Dept)',
    },
    {
      id: '3',
      day_of_week: 1,
      start_time: '14:00',
      end_time: '16:30',
      location_label: 'Central Library / Project Work',
    },
  ]);

  const [newStart, setNewStart] = useState('09:00');
  const [newEnd, setNewEnd] = useState('11:00');
  const [newLabel, setNewLabel] = useState('Campus Core');
  const [formError, setFormError] = useState<string | null>(null);

  const daySchedules = schedules.filter((s) => s.day_of_week === selectedDay);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (newEnd <= newStart) {
      setFormError('End time must be strictly after start time');
      return;
    }

    const newEntry: ScheduleEntry = {
      id: `${Date.now()}`,
      day_of_week: selectedDay,
      start_time: newStart,
      end_time: newEnd,
      location_label: newLabel || 'Academic Block',
    };

    setSchedules([...schedules, newEntry]);
    setNewLabel('Campus Core');
  };

  const handleRemove = (id: string) => {
    setSchedules(schedules.filter((s) => s.id !== id));
  };

  // Convert to minutes for Greedy Interval Scheduling validation
  const intervals = daySchedules.map((s) => {
    const sMin = parseInt(s.start_time.split(':')[0], 10) * 60 + parseInt(s.start_time.split(':')[1], 10);
    const eMin = parseInt(s.end_time.split(':')[0], 10) * 60 + parseInt(s.end_time.split(':')[1], 10);
    return {
      id: s.id,
      start_min: sMin,
      end_min: eMin,
      label: s.location_label,
    };
  });

  const optimalSubset = intervalScheduling(intervals);

  return (
    <>
      <SEO
        title="Weekly Schedule Editor | CampusConnect"
        description="Configure your weekly timetable and free hours at VIT Pune. The greedy interval scheduling algorithm automatically synchronizes conflict-free carpool departure windows."
        canonicalPath="/schedules"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            DAA Unit IV &bull; Greedy Synchronization
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            Weekly Commuter Timetable
          </h1>
          <p className="text-xs text-brand-text-muted mt-1 max-w-xl">
            Input your recurring classroom lectures and lab sessions. Our interval scheduling
            algorithm identifies your optimal arrival and departure carpool windows.
          </p>
        </div>

        {/* Day Selector Tabs */}
        <div className="flex overflow-x-auto space-x-1.5 pb-2 border-b border-brand-border">
          {DAYS.map((day, idx) => (
            <button
              key={day}
              onClick={() => setSelectedDay(idx)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors min-h-[38px] ${
                selectedDay === idx
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'bg-brand-card text-brand-text-muted hover:text-brand-text border border-brand-border font-normal'
              }`}
            >
              {day}
            </button>
          ))}
        </div>

        {/* Schedule List & Add Form */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Day Schedule Items */}
          <div className="md:col-span-2 space-y-3.5">
            <h2 className="text-sm font-semibold text-brand-text flex items-center justify-between">
              <span>{DAYS[selectedDay]} Classes &amp; Commute</span>
              <span className="text-[11px] text-brand-text-muted font-normal">
                {daySchedules.length} events logged
              </span>
            </h2>

            {daySchedules.length === 0 ? (
              <div className="p-6 bg-brand-card rounded-md border border-brand-border text-center text-xs text-brand-text-muted">
                No classes scheduled for {DAYS[selectedDay]}. Add your timetable using the form on the right.
              </div>
            ) : (
              <div className="space-y-2">
                {daySchedules.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 bg-brand-card rounded-md border border-brand-border flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-md bg-brand-surface flex items-center justify-center text-brand-text">
                        <Clock className="w-4 h-4 text-brand-primary" />
                      </div>
                      <div>
                        <div className="font-semibold text-xs text-brand-text">
                          {entry.start_time} &ndash; {entry.end_time}
                        </div>
                        <div className="text-[11px] text-brand-text-muted">{entry.location_label}</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemove(entry.id)}
                      className="p-1.5 text-brand-danger hover:bg-red-50 dark:hover:bg-red-950/20 rounded min-h-[36px]"
                      aria-label="Remove Event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Greedy Interval Scheduling Live Analysis */}
            <div className="p-3 bg-brand-surface rounded-md border border-brand-border text-xs space-y-1.5">
              <div className="flex items-center space-x-1.5 font-semibold text-brand-text">
                <Clock className="w-3.5 h-3.5 text-brand-primary" />
                <span>Greedy Interval Scheduling Analysis</span>
              </div>
              <p className="text-brand-text-muted">
                Maximal compatible non-overlapping classes on {DAYS[selectedDay]}:{' '}
                <strong className="text-brand-text">{optimalSubset.length} of {daySchedules.length}</strong>
              </p>
              <div className="text-[11px] text-brand-text-muted">
                Sorted by earliest finish time in O(n log n). Carpools can comfortably arrive by{' '}
                {daySchedules[0]?.start_time ? `${daySchedules[0].start_time} AM` : '08:30 AM'}.
              </div>
            </div>
          </div>

          {/* Add Interval Form */}
          <div className="bg-brand-card p-5 rounded-md border border-brand-border h-fit">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-text mb-3">Add Session</h2>

            {formError && (
              <div className="mb-3 p-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-md text-red-700 dark:text-red-300 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddEntry} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-brand-text uppercase text-[11px] mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  required
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text min-h-[40px]"
                />
              </div>

              <div>
                <label className="block font-medium text-brand-text uppercase text-[11px] mb-1">
                  End Time (Must be after start)
                </label>
                <input
                  type="time"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  required
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text min-h-[40px]"
                />
              </div>

              <div>
                <label className="block font-medium text-brand-text uppercase text-[11px] mb-1">
                  Class / Location Name
                </label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. DAA Lecture / Workshop"
                  required
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text min-h-[40px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-primary text-white font-medium rounded-md hover:bg-brand-primary-hover transition-colors min-h-[44px] flex items-center justify-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to {DAYS[selectedDay]}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};

export default ScheduleEditorPage;

