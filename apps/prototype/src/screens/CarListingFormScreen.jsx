import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Plus,
  Trash2,
  AlertCircle,
  Send,
  Save,
} from 'lucide-react';
import { buildCarPhotos } from '../utils/carImageGenerator';

const CURRENT_YEAR = 2026;

/**
 * SCR-07: Create / Edit Used Car Listing Form (FT-03, US-04, US-05)
 */
export function CarListingFormScreen({
  existingCar,
  masterData,
  sellerId,
  onSaveCar,
  onCancel,
}) {
  const activeMakes = masterData.makes.filter((m) => m.active);
  const activeBodyTypes = masterData.bodyTypes.filter((b) => b.active);
  const activeProvinces = masterData.provinces.filter((p) => p.active);

  const [title, setTitle] = useState(existingCar?.title || '');
  const [make, setMake] = useState(
    existingCar?.make || activeMakes[0]?.name || 'Toyota'
  );
  const [model, setModel] = useState(existingCar?.model || '');
  const [bodyType, setBodyType] = useState(
    existingCar?.bodyType || activeBodyTypes[0]?.name || 'Sedan'
  );
  const [year, setYear] = useState(existingCar?.year || 2022);
  const [odo, setOdo] = useState(existingCar?.odo ?? 25000);
  const [transmission, setTransmission] = useState(
    existingCar?.transmission || 'AT'
  );
  const [fuelType, setFuelType] = useState(
    existingCar?.fuelType || 'Gasoline'
  );
  const [exteriorColor, setExteriorColor] = useState(
    existingCar?.exteriorColor || 'Pearl White'
  );
  const [origin, setOrigin] = useState(existingCar?.origin || 'CKD Vietnam');
  const [price, setPrice] = useState(existingCar?.price ?? 650000000);
  const [province, setProvince] = useState(
    existingCar?.province || activeProvinces[0]?.name || 'Hanoi'
  );
  const [legalStatus, setLegalStatus] = useState(
    existingCar?.legalStatus ||
      'Private ownership, clean title, inspection valid until 10/2027'
  );
  const [description, setDescription] = useState(
    existingCar?.description || ''
  );
  const [photos, setPhotos] = useState(
    existingCar?.photos ||
      buildCarPhotos(
        existingCar?.make || 'Toyota',
        existingCar?.model || 'Camry',
        existingCar?.year || 2022,
        existingCar?.bodyType || 'Sedan',
        '#1E3A8A',
        4
      )
  );
  const [errors, setErrors] = useState([]);

  const selectedMakeObj = activeMakes.find((m) => m.name === make);
  const availableModels = masterData.models.filter(
    (md) => md.active && selectedMakeObj && md.makeId === selectedMakeObj.id
  );

  const handleMakeChange = (newMake) => {
    setMake(newMake);
    const mkObj = activeMakes.find((m) => m.name === newMake);
    const firstModel = masterData.models.find(
      (md) => md.active && mkObj && md.makeId === mkObj.id
    );
    setModel(firstModel?.name || '');
  };

  const handleAddSamplePhoto = () => {
    if (photos.length >= 15) return;
    const pool = buildCarPhotos(
      make || 'Car',
      model || 'Model',
      year || 2022,
      bodyType,
      '#1E3A8A',
      6
    );
    const nextImg = pool[photos.length % pool.length];
    setPhotos([...photos, nextImg]);
  };

  const handleRemovePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const validateForSubmit = () => {
    const errs = [];
    if (!title.trim()) errs.push('Listing Title is required.');
    if (!make) errs.push('Vehicle Make is required.');
    if (!model) errs.push('Vehicle Model is required.');
    if (!year || Number(year) < 1980 || Number(year) > CURRENT_YEAR) {
      errs.push(`Manufacturing Year must be between 1980 and ${CURRENT_YEAR}.`);
    }
    if (Number(odo) < 0 || odo === '') {
      errs.push('Mileage (ODO) must be >= 0 km.');
    }
    if (!price || Number(price) <= 0) {
      errs.push('Asking Price (VNĐ) must be greater than 0.');
    }
    if (!legalStatus.trim()) {
      errs.push('Registration & Inspection / Legal Status is required.');
    }
    if (photos.length < 3 || photos.length > 15) {
      errs.push(
        `You must include between 3 and 15 real vehicle photos (currently ${photos.length}).`
      );
    }
    return errs;
  };

  const handleSave = (targetStatus) => {
    if (targetStatus === 'Pending Approval') {
      const errs = validateForSubmit();
      if (errs.length > 0) {
        setErrors(errs);
        return;
      }
    }
    setErrors([]);

    onSaveCar({
      id: existingCar?.id || `car-${Date.now()}`,
      title:
        title.trim() ||
        `${year} ${make} ${model || 'Used Car'}`.trim(),
      make,
      model: model || availableModels[0]?.name || 'Standard',
      bodyType,
      year: Number(year),
      odo: Number(odo),
      transmission,
      fuelType,
      exteriorColor: exteriorColor.trim() || 'Silver',
      origin,
      price: Number(price),
      province,
      legalStatus: legalStatus.trim(),
      description:
        description.trim() ||
        'Standardized used-car listing submitted via DriveX Seller Workspace.',
      status: targetStatus,
      rejectionReason: '',
      sellerId,
      submittedAt: new Date().toISOString().split('T')[0],
      photos,
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <button
        type="button"
        onClick={onCancel}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#1E3A8A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Seller Dashboard
      </button>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 border-b border-[#E2E8F0] pb-4">
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {existingCar ? 'Edit Used Car Listing' : 'Post a Used Car Listing'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            All submitted listings enter <strong>Pending Approval</strong> for mandatory DriveX Admin verification before going live.
          </p>
        </div>

        {errors.length > 0 && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              Please fix the following before submitting for review:
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-6">
          {/* Section 1: Basic Info */}
          <section className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1E3A8A]">
              1. Standardized Vehicle Identity
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Listing Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2022 Mazda CX-5 2.0 Premium"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Make *
                </label>
                <select
                  value={make}
                  onChange={(e) => handleMakeChange(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  {activeMakes.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Model * (filtered by Make)
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select Model</option>
                  {availableModels.map((md) => (
                    <option key={md.id} value={md.name}>
                      {md.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Body Type *
                </label>
                <select
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  {activeBodyTypes.map((bt) => (
                    <option key={bt.id} value={bt.name}>
                      {bt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Year (1980–{CURRENT_YEAR}) *
                </label>
                <input
                  type="number"
                  min="1980"
                  max={CURRENT_YEAR}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Specs, Price, Legal */}
          <section className="space-y-4 border-t border-[#E2E8F0] pt-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1E3A8A]">
              2. Technical Specs, Pricing & Legal Status
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Asking Price (VNĐ) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="1000000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Mileage / ODO (km) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={odo}
                  onChange={(e) => setOdo(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Transmission *
                </label>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  <option value="AT">Automatic (AT)</option>
                  <option value="MT">Manual (MT)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Fuel Type *
                </label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  <option value="Gasoline">Gasoline</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Province / City *
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  {activeProvinces.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Exterior Color
                </label>
                <input
                  type="text"
                  value={exteriorColor}
                  onChange={(e) => setExteriorColor(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Origin
                </label>
                <select
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                >
                  <option value="CKD Vietnam">CKD Vietnam</option>
                  <option value="Imported (Thailand)">Imported (Thailand)</option>
                  <option value="Imported (Indonesia)">Imported (Indonesia)</option>
                  <option value="Imported (Japan / EU)">Imported (Japan / EU)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Registration, Inspection & Legal Status *
              </label>
              <input
                type="text"
                value={legalStatus}
                onChange={(e) => setLegalStatus(e.target.value)}
                placeholder="e.g. Hanoi plate, clean title, inspection valid until 11/2027"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Vehicle Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe service history, condition, and included accessories..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </section>

          {/* Section 3: Photos (3-15 validation) */}
          <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#1E3A8A]">
                  3. Vehicle Photos (3–15 Required)
                </h2>
                <p className="text-xs text-[#475569]">
                  Current count:{' '}
                  <strong
                    className={`tabular-nums ${
                      photos.length < 3 || photos.length > 15
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {photos.length} / 15 photos
                  </strong>
                </p>
              </div>

              <button
                type="button"
                disabled={photos.length >= 15}
                onClick={handleAddSamplePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Vehicle Photo
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {photos.map((src, idx) => (
                <div
                  key={idx}
                  className="group relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-slate-100"
                >
                  <img
                    src={src}
                    alt={`Upload ${idx + 1}`}
                    className="aspect-video w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    aria-label="Remove photo"
                    className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/75 p-1 text-white opacity-90 hover:bg-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <span className="absolute bottom-1 left-1.5 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-medium text-white tabular-nums">
                    <Camera className="mr-1 inline h-2.5 w-2.5" />#{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Footer Actions */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-[#E2E8F0] pt-5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave('Draft')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E3A8A] hover:bg-[#EFF6FF]"
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSave('Pending Approval')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172554]"
            >
              <Send className="h-4 w-4" />
              Submit for Review
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
