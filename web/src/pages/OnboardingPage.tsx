import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Car, MapPin, CheckCircle, ArrowRight } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { MapPicker } from '../components/map/MapPicker.js';
import { useAuth } from '../context/AuthContext.js';
import { supabase } from '../lib/supabase.js';

const PUNE_SUBURBS = [
  { label: 'Kondhwa (Near VIT Pune)', lat: 18.4636, lng: 73.8682 },
  { label: 'Kothrud (Paud Road / MIT)', lat: 18.5074, lng: 73.8077 },
  { label: 'Hinjewadi (Phase 1 / Tech Hub)', lat: 18.5913, lng: 73.7389 },
  { label: 'Kharadi (EON Free Zone / WTC)', lat: 18.5515, lng: 73.9348 },
  { label: 'Hadapsar (Magarpatta City)', lat: 18.5089, lng: 73.9260 },
  { label: 'Baner (High Street)', lat: 18.5590, lng: 73.7868 },
  { label: 'Viman Nagar (Phoenix / Symbiosis)', lat: 18.5679, lng: 73.9143 },
];

const DEPARTMENTS = [
  'Computer Engineering',
  'Information Technology',
  'Artificial Intelligence & Data Science',
  'Mechanical Engineering',
  'Electronics & Telecommunication',
  'Civil Engineering',
  'Chemical Engineering',
];

const onboardingSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  department: z.string().min(1, 'Please select your department'),
  role: z.enum(['rider', 'driver']),
  suburb_index: z.coerce.number().min(0).max(6),
  // Vehicle details (conditional if driver)
  reg_number: z.string().optional(),
  model: z.string().optional(),
  seats: z.coerce.number().min(1).max(7).default(4),
  fuel_efficiency_kmpl: z.coerce.number().min(5).max(40).default(16),
  fuel_type: z.enum(['petrol', 'diesel', 'ev', 'cng']).default('petrol'),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

export const OnboardingPage: React.FC = () => {
  const { user, profile, isDemoUser, refreshProfile, updateDemoProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [homePoint, setHomePoint] = useState<{ lat: number; lng: number; label: string }>({
    lat: profile?.home_lat ? Number(profile.home_lat) : PUNE_SUBURBS[0].lat,
    lng: profile?.home_lng ? Number(profile.home_lng) : PUNE_SUBURBS[0].lng,
    label: profile?.home_label || PUNE_SUBURBS[0].label,
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      full_name: profile?.full_name || '',
      department: profile?.department || 'Computer Engineering',
      role: profile?.is_driver ? 'driver' : 'rider',
      suburb_index: 0,
      seats: 4,
      fuel_efficiency_kmpl: 16,
      fuel_type: 'petrol',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: OnboardingFormData) => {
    setSaving(true);
    const isDriver = data.role === 'driver';
    const finalLabel = homePoint.label || PUNE_SUBURBS[data.suburb_index]?.label || 'Pune';

    try {
      if (isDemoUser) {
        updateDemoProfile({
          full_name: data.full_name,
          department: data.department,
          is_driver: isDriver,
          home_lat: homePoint.lat,
          home_lng: homePoint.lng,
          home_label: finalLabel,
        });
      } else if (user) {
        // Update profile in Supabase
        await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email || profile?.email || '',
          full_name: data.full_name,
          department: data.department,
          is_driver: isDriver,
          home_lat: homePoint.lat,
          home_lng: homePoint.lng,
          home_label: finalLabel,
        });

        // If driver, insert vehicle details
        if (isDriver && data.reg_number && data.model) {
          await supabase.from('vehicles').insert({
            driver_id: user.id,
            reg_number: data.reg_number,
            model: data.model,
            seats: data.seats,
            fuel_efficiency_kmpl: data.fuel_efficiency_kmpl,
            fuel_type: data.fuel_type,
          });
        }

        await refreshProfile();
      }

      navigate('/dashboard');
    } catch (err) {
      console.error('Onboarding save failed:', err);
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SEO
        title="Complete Profile Setup | CampusConnect"
        description="Set up your student commuter profile, choose rider or driver status, pick your home location, and configure your vehicle for carpooling at VIT Pune."
        canonicalPath="/onboarding"
      />

      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="bg-brand-card p-6 rounded-md border border-brand-border">
          <div className="mb-6 border-b border-brand-border pb-3">
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              Step {step} of 2 &bull; Profile Onboarding
            </span>
            <h1 className="text-xl font-bold text-brand-text mt-0.5">
              Welcome to CampusConnect
            </h1>
            <p className="text-xs text-brand-text-muted mt-0.5">
              Configure your commuting role and home base for intelligent peer matching.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {step === 1 && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="full_name" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                    Full Name <span className="text-brand-danger">*</span>
                  </label>
                  <input
                    id="full_name"
                    type="text"
                    {...register('full_name')}
                    aria-required="true"
                    className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:ring-2 focus:ring-brand-primary min-h-[44px]"
                  />
                  {errors.full_name && (
                    <span className="text-brand-danger text-xs mt-1 block">
                      {errors.full_name.message}
                    </span>
                  )}
                </div>

                <div>
                  <label htmlFor="department" className="block text-xs font-bold text-brand-text uppercase mb-1">
                    Department <span className="text-brand-danger">*</span>
                  </label>
                  <select
                    id="department"
                    {...register('department')}
                    aria-required="true"
                    className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:ring-2 focus:ring-brand-primary min-h-[44px]"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text uppercase mb-2">
                    Select Your Role <span className="text-brand-danger">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border cursor-pointer transition-colors min-h-[44px] ${
                        selectedRole === 'rider'
                          ? 'border-brand-primary bg-brand-primary/15'
                          : 'border-brand-border bg-brand-card hover:bg-brand-surface/30'
                      }`}
                    >
                      <input
                        type="radio"
                        value="rider"
                        {...register('role')}
                        className="sr-only"
                      />
                      <User className="w-6 h-6 text-brand-primary mb-1" />
                      <span className="font-bold text-sm text-brand-text">Commuter Rider</span>
                      <span className="text-[11px] text-brand-text-muted text-center mt-1">
                        Find and join carpools
                      </span>
                    </label>

                    <label
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border cursor-pointer transition-colors min-h-[44px] ${
                        selectedRole === 'driver'
                          ? 'border-brand-primary bg-brand-primary/15'
                          : 'border-brand-border bg-brand-card hover:bg-brand-surface/30'
                      }`}
                    >
                      <input
                        type="radio"
                        value="driver"
                        {...register('role')}
                        className="sr-only"
                      />
                      <Car className="w-6 h-6 text-brand-primary mb-1" />
                      <span className="font-bold text-sm text-brand-text">Vehicle Driver</span>
                      <span className="text-[11px] text-brand-text-muted text-center mt-1">
                        Offer empty seats
                      </span>
                    </label>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label htmlFor="suburb_index" className="block text-xs font-bold text-brand-text uppercase mb-1">
                      Home Base Suburb Preset <span className="text-brand-danger">*</span>
                    </label>
                    <select
                      id="suburb_index"
                      {...register('suburb_index', {
                        onChange: (e) => {
                          const idx = Number(e.target.value);
                          const chosen = PUNE_SUBURBS[idx];
                          if (chosen) {
                            setHomePoint({ lat: chosen.lat, lng: chosen.lng, label: chosen.label });
                          }
                        },
                      })}
                      aria-required="true"
                      className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:ring-2 focus:ring-brand-primary min-h-[44px]"
                    >
                      {PUNE_SUBURBS.map((suburb, idx) => (
                        <option key={suburb.label} value={idx}>
                          {suburb.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="home_label_input" className="block text-xs font-bold text-brand-text uppercase mb-1">
                      Location Label
                    </label>
                    <input
                      id="home_label_input"
                      type="text"
                      value={homePoint.label}
                      onChange={(e) => setHomePoint((prev) => ({ ...prev, label: e.target.value }))}
                      placeholder="e.g., Paud Road Depot, Kothrud"
                      className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-xs min-h-[40px]"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-bold text-brand-text uppercase mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Click on Map to Pin Exact Home / Start Location</span>
                    </span>
                    <MapPicker
                      mode="single"
                      value={homePoint}
                      showRouteToCampus={selectedRole === 'driver'}
                      markerLabel={selectedRole === 'driver' ? 'START' : 'HOME'}
                      height="240px"
                      onChange={(pt) =>
                        setHomePoint((prev) => ({
                          lat: pt.lat,
                          lng: pt.lng,
                          label: pt.label || prev.label,
                        }))
                      }
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full py-2 bg-brand-primary text-white font-medium rounded-md hover:bg-brand-primary-hover transition-colors flex items-center justify-center space-x-1.5 min-h-[44px] text-xs"
                >
                  <span>Continue to Step 2</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5 animate-in fade-in">
                {selectedRole === 'driver' ? (
                  <>
                    <h2 className="text-base font-bold text-brand-text border-b border-brand-border pb-2">
                      Vehicle Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="reg_number" className="block text-xs font-bold text-brand-text uppercase mb-1">
                          Reg Number (e.g. MH 12 AB 1234)
                        </label>
                        <input
                          id="reg_number"
                          type="text"
                          {...register('reg_number')}
                          placeholder="MH 12 CC 2026"
                          className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="model" className="block text-xs font-bold text-brand-text uppercase mb-1">
                          Vehicle Model
                        </label>
                        <input
                          id="model"
                          type="text"
                          {...register('model')}
                          placeholder="Tata Nexon EV / Swift"
                          className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="seats" className="block text-xs font-bold text-brand-text uppercase mb-1">
                          Passenger Seats
                        </label>
                        <input
                          id="seats"
                          type="number"
                          min="1"
                          max="7"
                          {...register('seats')}
                          className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="fuel_efficiency_kmpl" className="block text-xs font-bold text-brand-text uppercase mb-1">
                          Mileage (km/l or km/kWh)
                        </label>
                        <input
                          id="fuel_efficiency_kmpl"
                          type="number"
                          step="0.5"
                          {...register('fuel_efficiency_kmpl')}
                          className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="fuel_type" className="block text-xs font-bold text-brand-text uppercase mb-1">
                          Fuel Type
                        </label>
                        <select
                          id="fuel_type"
                          {...register('fuel_type')}
                          className="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm min-h-[44px]"
                        >
                          <option value="petrol">Petrol</option>
                          <option value="diesel">Diesel</option>
                          <option value="ev">Electric (EV)</option>
                          <option value="cng">CNG</option>
                        </select>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 bg-brand-surface/40 rounded-xl border border-brand-border text-center">
                    <CheckCircle className="w-8 h-8 text-brand-primary mx-auto mb-2" />
                    <h2 className="text-base font-bold text-brand-text">Ready to Ride</h2>
                    <p className="text-xs text-brand-text-muted mt-1 max-w-sm mx-auto">
                      Your rider profile is ready. You will be matched with student carpools along
                      your route to VIT Pune.
                    </p>
                  </div>
                )}

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3.5 py-2 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border min-h-[44px]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2 bg-brand-primary text-white font-medium rounded-md hover:bg-brand-primary-hover transition-colors min-h-[44px] text-xs"
                  >
                    {saving ? 'Completing Setup...' : 'Finish Setup & Open Dashboard'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </>
  );
};

export default OnboardingPage;

