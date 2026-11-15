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

      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-brand-card p-8 rounded-2xl border border-brand-border shadow-xl">
          <div className="mb-8 border-b border-brand-border pb-4">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              Driver Portal
            </span>
            <h1 className="text-2xl font-extrabold text-brand-text mt-1">
              Create a New Campus Carpool
            </h1>
            <p className="text-xs text-brand-text-muted mt-1">
              Publish your route stops and schedule. Riders along your route will be sequenced
              automatically using Held-Karp dynamic programming.
            </p>
          </div>

          {serverError && (
            <div className="mb-6 p-4 bg-brand-danger/15 border border-brand-danger rounded-xl text-brand-danger text-xs font-semibold">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="departure_time" className="block text-xs font-bold text-brand-text uppercase mb-1">
                  Departure Date &amp; Time <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="departure_time"
                  type="datetime-local"
                  {...register('departure_time')}
                  aria-required="true"
                  className="w-full px-3 py-2.5 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                />
                {errors.departure_time && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.departure_time.message}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="seats_available" className="block text-xs font-bold text-brand-text uppercase mb-1">
                  Seats Available <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="seats_available"
                  type="number"
                  min="1"
                  max="7"
                  {...register('seats_available')}
                  aria-required="true"
                  className="w-full px-3 py-2.5 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                />
                {errors.seats_available && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.seats_available.message}
                  </span>
                )}
              </div>
            </div>

            {/* Route Waypoints */}
            <div className="space-y-3 pt-4 border-t border-brand-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-brand-text">Route Waypoints &amp; Stops</h2>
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
                  className="px-3 py-1.5 bg-brand-surface text-brand-text text-xs font-bold rounded-lg hover:bg-brand-surface/80 transition-colors flex items-center space-x-1 min-h-[44px]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stop</span>
                </button>
              </div>

              <div className="space-y-3">
                {fields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="p-3 bg-brand-surface/30 rounded-xl border border-brand-border flex items-center gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-brand-primary text-brand-text text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <input
                        type="text"
                        {...register(`waypoints.${idx}.label` as const)}
                        placeholder="Stop name / landmark"
                        className="w-full px-3 py-1.5 rounded-lg border border-brand-border bg-brand-card text-brand-text text-xs min-h-[40px]"
                      />
                    </div>
                    {fields.length > 2 && idx > 0 && idx < fields.length - 1 && (
                      <button
                        type="button"
                        onClick={() => remove(idx)}
                        className="p-2 text-brand-danger hover:bg-brand-danger/10 rounded-lg min-h-[40px]"
                        aria-label="Remove Stop"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 bg-brand-surface/40 rounded-xl border border-brand-border text-xs text-brand-text-muted">
              Note: Cost contributions are strictly simulated according to DAA Unit III dynamic
              programming algorithms. No commercial monetary transactions occur.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-brand-primary text-brand-text font-bold rounded-xl shadow hover:bg-brand-primary-hover disabled:opacity-50 transition-colors min-h-[48px]"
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
