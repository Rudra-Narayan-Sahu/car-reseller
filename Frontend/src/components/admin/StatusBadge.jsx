export function getCarBadgeMeta(car) {
  if (car.publicationStatus === 'ARCHIVED' || car.deletedAt) {
    return {
      label: 'Archived',
      classes: 'bg-error-container text-on-error-container',
      dot: 'bg-error',
    };
  }
  if (car.availabilityStatus === 'SOLD') {
    return {
      label: 'Sold',
      classes: 'bg-info-container text-on-info-container',
      dot: 'bg-info',
    };
  }
  if (car.publicationStatus === 'PUBLISHED') {
    return {
      label: 'Published',
      classes: 'bg-success-container text-on-success-container',
      dot: 'bg-success',
    };
  }
  return {
    label: 'Draft',
    classes: 'bg-primary-container text-on-primary-container',
    dot: 'bg-brand-orange',
  };
}

export function StatusBadge({ car }) {
  const meta = getCarBadgeMeta(car);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
