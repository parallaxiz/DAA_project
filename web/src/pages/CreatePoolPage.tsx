import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, MapPin, Car, Clock, CheckCircle } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { useAuth } from '../context/AuthContext.js';
import { siteConfig } from '../config/site.js';

const createPoolSchema = z.object({
  departure_time: z.string().min(1, 'Departure time is required'),
  seats_available: z.coerce.number().min(1, 'Minimum 1 seat').max(7, 'Maximum 7 seats'),
  waypoints: z
    .array(
      z.object({
        label: z.string().min(2, 'Stop name required'),
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        stop_order: z.number().int(),
      })
    )
    .min(2, 'At least start and destination are required'),
});

type CreatePoolFormData = z.infer<typeof createPoolSchema>;

export const CreatePoolPage: React.FC = () => {
  const { user, isDriver } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreatePoolFormData>({
    resolver: zodResolver(createPoolSchema),
    defaultValues: {
      departure_time: new Date(Date.now() + 60 * 60000).toISOString().slice(0, 16),
      seats_available: 3,
      waypoints: [
        { label: 'Origin (Driver Departure)', lat: 18.5074, lng: 73.8077, stop_order: 1 },
        { label: 'Intermediate Stop (Karve Road)', lat: 18.5012, lng: 73.8185, stop_order: 2 },
        { label: 'VIT Pune Gate 1 (Kondhwa)', lat: siteConfig.coordinates.lat, lng: siteConfig.coordinates.lng, stop_order: 3 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'waypoints',
  });

  const onSubmit = async (data: CreatePoolFormData) => {
    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch('/api/pools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
        },
        body: JSON.stringify(data),
      });

      const resData = await res.json();
      if (resData.success) {
        navigate('/my-rides');
      } else {
        setServerError(resData.error || 'Failed to create carpool');
      }
    } catch (err: any) {
      setServerError(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDriver) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Car className="w-12 h-12 text-brand-primary mx-auto mb-3" />
        <h1 className="text-xl font-bold text-brand-text">Driver Status Required</h1>
        <p className="text-xs text-brand-text-muted mt-2">
          Only verified student and faculty drivers can publish new carpools.
        </p>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Create a Carpool | CampusConnect"
        description="Publish a student carpool from your Pune neighborhood to VIT Pune campus. Configure waypoints, departure windows, and empty seats."
        canonicalPath="/create-pool"
      />

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-brand-card p-6 rounded-md border border-brand-border">
          <div className="mb-6 border-b border-brand-border pb-3.5">
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              Driver Portal
            </span>
            <h1 className="text-xl font-bold text-brand-text mt-0.5">
              Create a New Campus Carpool
            </h1>
            <p className="text-xs text-brand-text-muted mt-0.5">
              Publish your route stops and schedule. Riders along your route will be sequenced
              automatically using Held-Karp dynamic programming.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-md text-red-700 dark:text-red-300 text-xs">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="departure_time" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Departure Date &amp; Time <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="departure_time"
                  type="datetime-local"
                  {...register('departure_time')}
                  aria-required="true"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs min-h-[44px]"
                />
                {errors.departure_time && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.departure_time.message}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="seats_available" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Seats Available <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="seats_available"
                  type="number"
                  min="1"
                  max="7"
                  {...register('seats_available')}
                  aria-required="true"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs min-h-[44px]"
                />
                {errors.seats_available && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.seats_available.message}
                  </span>
                )}
              </div>
            </div>

            {/* Route Waypoints */}
            <div className="space-y-3 pt-3.5 border-t border-brand-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-semibold text-brand-text uppercase">Route Waypoints &amp; Stops</h2>
                  <p className="text-[11px] text-brand-text-muted">
                    Order of planned pickup points leading into VIT Pune.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    append({
                      label: `Intermediate Pickup #${fields.length}`,
                      lat: 18.48,
                      lng: 73.84,
                      stop_order: fields.length + 1,
                    })
                  }
                  className="px-2.5 py-1 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border transition-colors flex items-center space-x-1 min-h-[36px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Stop</span>
                </button>
              </div>

              <div className="space-y-2">
                {fields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="p-2.5 bg-brand-surface rounded-md border border-brand-border flex items-center gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-brand-primary text-white text-[11px] font-medium flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <input
                        type="text"
                        {...register(`waypoints.${idx}.label` as const)}
                        placeholder="Stop name / landmark"
                        className="w-full px-2.5 py-1 rounded-md border border-brand-border bg-brand-card text-brand-text text-xs min-h-[36px]"
                      />
                    </div>
                    {fields.length > 2 && idx > 0 && idx < fields.length - 1 && (
                      <button
                        type="button"
                        onClick={() => remove(idx)}
                        className="p-1.5 text-brand-danger hover:bg-red-50 dark:hover:bg-red-950/20 rounded min-h-[36px]"
                        aria-label="Remove Stop"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-2.5 bg-brand-surface rounded-md border border-brand-border text-[11px] text-brand-text-muted">
              Note: Cost contributions are strictly simulated according to DAA Unit III dynamic
              programming algorithms. No commercial monetary transactions occur.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-brand-primary text-white font-medium rounded-md hover:bg-brand-primary-hover disabled:opacity-40 transition-colors min-h-[44px] text-xs"
            >
              {submitting ? 'Publishing Pool...' : 'Publish Carpool Route'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default CreatePoolPage;
