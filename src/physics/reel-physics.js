export const NEWTONS_PER_KGF = 9.80665;
export const RUNNING_DRAG_FRACTION = 0.96;

// Effective inertia and damping include the response of the loaded line in this demonstration.
// The dynamic coefficients are illustrative. Daiwa supplies the maximum drag force.
export const LOADED_SPOOL_INERTIA = 0.00045; // kg m²
export const LOADED_SPOOL_DAMPING = 0.006;   // N m s / rad

function assertPositiveFinite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number`);
  }
}

export function dragLimit(settingKgf, fullRadius, radius, running = false) {
  assertPositiveFinite(fullRadius, 'fullRadius');
  assertPositiveFinite(radius, 'radius');
  const clampedSetting = Number.isFinite(settingKgf) ? Math.max(0, settingKgf) : 0;
  return (clampedSetting * fullRadius) / radius * (running ? RUNNING_DRAG_FRACTION : 1);
}

export function advanceDrag(omega, pullKgf, settingKgf, fullRadius, radius, dt) {
  const safeOmega = Number.isFinite(omega) ? Math.max(0, omega) : 0;
  const safePull = Number.isFinite(pullKgf) ? Math.max(0, pullKgf) : 0;
  const limit = dragLimit(settingKgf, fullRadius, radius, safeOmega > 0);

  if (!Number.isFinite(dt) || dt <= 0 || (safeOmega === 0 && safePull <= limit)) {
    return { omega: safeOmega, angle: 0, limit };
  }

  // Line tension applies torque at the line pack. Once sliding starts, the running
  // washer torque is slightly below breakaway torque to illustrate smooth ATD startup.
  const runningLimit = dragLimit(settingKgf, fullRadius, radius, true);
  const torque = (safePull - runningLimit) * NEWTONS_PER_KGF * radius;
  const rate = LOADED_SPOOL_DAMPING / LOADED_SPOOL_INERTIA;
  const steadyOmega = torque / LOADED_SPOOL_DAMPING;

  let movingTime = dt;
  if (steadyOmega < 0) {
    movingTime = Math.min(dt, Math.log1p(safeOmega / -steadyOmega) / rate);
  }

  // Integrate the linear torque/damping equation over the part of the step
  // spent moving. This allows the spool to stop without running backwards.
  const decay = -Math.expm1(-rate * movingTime);
  const nextOmega = Math.max(0, safeOmega + (steadyOmega - safeOmega) * decay);
  const angle = Math.max(0, steadyOmega * movingTime + ((safeOmega - steadyOmega) * decay) / rate);

  return {
    omega: nextOmega < 1e-4 ? 0 : nextOmega,
    angle,
    limit,
  };
}
