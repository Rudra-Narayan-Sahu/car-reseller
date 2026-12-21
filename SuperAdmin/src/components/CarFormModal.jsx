import { ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';

const EMPTY_FORM = {
  brand_id: '',
  category_id: '',
  fuel_type_id: '',
  transmission_type_id: '',
  name: '',
  model: '',
  variant: '',
  manufacturing_year: new Date().getFullYear(),
  registration_year: '',
  mileage_kmpl: '',
  engine_cc: '',
  kilometers_driven: '',
  selling_price: '',
  is_negotiable: true,
  color: '',
  ownership_count: 1,
  registration_state: '',
  registration_city: '',
  description: '',
};

export function CarFormModal({ open, car = null, metadata, onClose, onSaved }) {
  const isEdit = Boolean(car?.id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSelectedFiles([]);

    if (car) {
      setForm({
        brand_id: car.brand?.id || '',
        category_id: car.category?.id || '',
        fuel_type_id: car.fuelType?.id || '',
        transmission_type_id: car.transmission?.id || '',
        name: car.name || '',
        model: car.model || '',
        variant: car.variant || '',
        manufacturing_year: car.manufacturingYear || new Date().getFullYear(),
        registration_year: car.registrationYear || '',
        mileage_kmpl: car.mileageKmpl || '',
        engine_cc: car.engineCc || '',
        kilometers_driven: car.kilometersDriven ?? '',
        selling_price: car.sellingPrice ?? '',
        is_negotiable: Boolean(car.isNegotiable),
        color: car.color || '',
        ownership_count: car.ownershipCount ?? 1,
        registration_state: car.registrationState || '',
        registration_city: car.registrationCity || '',
        description: car.description || '',
      });
      setExistingImages(car.images || []);
    } else {
      setForm({
        ...EMPTY_FORM,
        brand_id: metadata?.brands?.[0]?.id || '',
        category_id: metadata?.categories?.[0]?.id || '',
        fuel_type_id: metadata?.fuelTypes?.[0]?.id || '',
        transmission_type_id: metadata?.transmissionTypes?.[0]?.id || '',
      });
      setExistingImages([]);
    }
  }, [open, car, metadata]);

  if (!open) return null;

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function buildPayload() {
    return {
      brand_id: Number(form.brand_id),
      category_id: Number(form.category_id),
      fuel_type_id: Number(form.fuel_type_id),
      transmission_type_id: Number(form.transmission_type_id),
      name: form.name.trim(),
      model: form.model.trim(),
      variant: form.variant.trim() || null,
      manufacturing_year: Number(form.manufacturing_year),
      registration_year: form.registration_year ? Number(form.registration_year) : null,
      mileage_kmpl: form.mileage_kmpl ? Number(form.mileage_kmpl) : null,
      engine_cc: form.engine_cc ? Number(form.engine_cc) : null,
      kilometers_driven: Number(form.kilometers_driven),
      selling_price: Number(form.selling_price),
      is_negotiable: Boolean(form.is_negotiable),
      color: form.color.trim() || null,
      ownership_count: Number(form.ownership_count || 1),
      registration_state: form.registration_state.trim() || null,
      registration_city: form.registration_city.trim() || null,
      description: form.description.trim() || null,
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = buildPayload();
      let savedCar;
      if (isEdit) {
        const res = await adminApi.updateCar(car.id, payload);
        savedCar = res.data;
      } else {
        const res = await adminApi.createCar(payload);
        savedCar = res.data;
      }

      if (selectedFiles.length > 0) {
        setUploadingImages(true);
        await adminApi.uploadCarImages(savedCar.id, selectedFiles);
      }

      onSaved(isEdit ? 'Vehicle updated successfully.' : 'Vehicle draft created successfully.');
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save vehicle.');
    } finally {
      setSaving(false);
      setUploadingImages(false);
    }
  }

  async function handleSetPrimary(imageId) {
    try {
      await adminApi.setPrimaryImage(car.id, imageId);
      setExistingImages((prev) =>
        prev.map((img) => ({ ...img, isPrimary: img.id === imageId }))
      );
      onSaved('Primary image updated.');
    } catch (err) {
      setError(err?.message || 'Failed to update primary image.');
    }
  }

  async function handleDeleteImage(imageId) {
    try {
      await adminApi.deleteImage(imageId);
      const refreshed = await adminApi.getCarById(car.id);
      setExistingImages(refreshed.data.images || []);
      onSaved('Image deleted.');
    } catch (err) {
      setError(err?.message || 'Failed to delete image.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-surface border border-outline rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-8 shadow-xl flex flex-col gap-5">
        <div className="flex items-center justify-between pb-3 border-b border-outline">
          <div>
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              {isEdit ? `Edit ${car.name}` : 'Add New Vehicle'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Images are validated and uploaded to Cloudinary via Base64 Data URI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full hover:bg-surface-container text-on-surface-variant cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-error-container text-on-error-container px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="sm:col-span-2 flex flex-col gap-1 text-xs font-medium text-on-surface">
            Listing Name *
            <input
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. 2022 Hyundai Creta SX"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Brand *
            <select
              required
              value={form.brand_id}
              onChange={(e) => updateField('brand_id', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2.5 text-sm"
            >
              {metadata?.brands?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Category *
            <select
              required
              value={form.category_id}
              onChange={(e) => updateField('category_id', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2.5 text-sm"
            >
              {metadata?.categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Model *
            <input
              required
              value={form.model}
              onChange={(e) => updateField('model', e.target.value)}
              placeholder="Creta"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Variant
            <input
              value={form.variant}
              onChange={(e) => updateField('variant', e.target.value)}
              placeholder="SX 1.5 IVT"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Fuel Type *
            <select
              required
              value={form.fuel_type_id}
              onChange={(e) => updateField('fuel_type_id', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2.5 text-sm"
            >
              {metadata?.fuelTypes?.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Transmission *
            <select
              required
              value={form.transmission_type_id}
              onChange={(e) => updateField('transmission_type_id', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3 py-2.5 text-sm"
            >
              {metadata?.transmissionTypes?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Selling Price (₹) *
            <input
              required
              type="number"
              min="1"
              value={form.selling_price}
              onChange={(e) => updateField('selling_price', e.target.value)}
              placeholder="1250000"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Kilometers Driven *
            <input
              required
              type="number"
              min="0"
              value={form.kilometers_driven}
              onChange={(e) => updateField('kilometers_driven', e.target.value)}
              placeholder="24500"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Manufacturing Year *
            <input
              required
              type="number"
              min="1980"
              max={new Date().getFullYear() + 1}
              value={form.manufacturing_year}
              onChange={(e) => updateField('manufacturing_year', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            Registration Year
            <input
              type="number"
              min="1980"
              max={new Date().getFullYear() + 1}
              value={form.registration_year}
              onChange={(e) => updateField('registration_year', e.target.value)}
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            City
            <input
              value={form.registration_city}
              onChange={(e) => updateField('registration_city', e.target.value)}
              placeholder="Bengaluru"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-on-surface">
            State
            <input
              value={form.registration_state}
              onChange={(e) => updateField('registration_state', e.target.value)}
              placeholder="KA"
              className="rounded-xl border border-outline-strong bg-surface-canvas px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="sm:col-span-2 flex items-center gap-2 text-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_negotiable}
              onChange={(e) => updateField('is_negotiable', e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            <span>Price is negotiable</span>
          </label>

          <label className="sm:col-span-2 flex flex-col gap-1 text-xs font-medium text-on-surface">
            Description
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Service history, condition notes, key highlights..."
              className="rounded-xl border border-outline-strong bg-surface-canvas p-3 text-sm"
            />
          </label>

          {isEdit && existingImages.length > 0 && (
            <div className="sm:col-span-2 flex flex-col gap-2">
              <span className="text-xs font-medium text-on-surface">Current Images</span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {existingImages.map((img) => (
                  <div key={img.id} className="relative rounded-xl overflow-hidden border border-outline bg-surface-container">
                    <img src={img.url} alt="" className="w-full h-20 object-cover" />
                    <div className="flex items-center justify-between px-1.5 py-1 bg-surface">
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(img.id)}
                        title="Set as primary"
                        className={`text-xs inline-flex items-center gap-0.5 cursor-pointer ${
                          img.isPrimary ? 'text-brand-orange font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${img.isPrimary ? 'fill-current' : ''}`} />
                        {img.isPrimary ? 'Primary' : 'Set'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(img.id)}
                        aria-label="Delete image"
                        className="text-error hover:opacity-80 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">
              Upload Vehicle Images (JPEG, PNG, WebP · max 5 MB each)
            </span>
            <label className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline-strong bg-surface-canvas p-4 text-sm text-on-surface-variant hover:border-brand-orange cursor-pointer">
              <ImagePlus className="w-4 h-4 text-brand-orange" />
              <span>
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} image(s) queued for Cloudinary upload`
                  : 'Click to select images'}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>
          </div>

          <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-outline-strong text-sm font-semibold text-on-surface cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>
                {uploadingImages ? 'Uploading Images...' : saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Draft'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
