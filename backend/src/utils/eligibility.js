const MIN_AGE = 18;
const MAX_AGE = 65;
const MIN_DAYS_BETWEEN = 56;
const MIN_WEIGHT_KG = 50;

/**
 * Compute donor eligibility for whole blood (demo rules: age, weight, inter-donation gap).
 * @param {object} user - user row (date_of_birth, weight_kg, last_donation_date)
 * @param {object} [opts] - { asOf: Date }
 */
const computeEligibility = (user, opts = {}) => {
  const asOf = opts.asOf || new Date();
  const strict = !!opts.strict;
  const reasons = [];
  let eligible = true;

  if (user?.date_of_birth) {
    const born = new Date(user.date_of_birth);
    const ageYears = (asOf - born) / (1000 * 60 * 60 * 24 * 365.25);
    if (ageYears < MIN_AGE) {
      eligible = false;
      reasons.push(`Age must be at least ${MIN_AGE} (currently ${ageYears.toFixed(1)}).`);
    }
    if (ageYears > MAX_AGE) {
      eligible = false;
      reasons.push(`Age must be at most ${MAX_AGE} for this demo rule set.`);
    }
  } else {
    const msg = 'Add date of birth in your profile to verify age (18–65).';
    if (strict) {
      eligible = false;
    }
    reasons.push(msg);
  }

  if (user?.weight_kg != null) {
    const w = parseFloat(user.weight_kg, 10);
    if (w < MIN_WEIGHT_KG) {
      eligible = false;
      reasons.push(`Minimum weight is ${MIN_WEIGHT_KG} kg.`);
    }
  } else {
    const msg = 'Add weight in your profile to verify the 50 kg minimum.';
    if (strict) {
      eligible = false;
    }
    reasons.push(msg);
  }

  if (user?.last_donation_date) {
    const last = new Date(user.last_donation_date);
    const days = Math.floor((asOf - last) / (1000 * 60 * 60 * 24));
    if (days < MIN_DAYS_BETWEEN) {
      eligible = false;
      const rem = MIN_DAYS_BETWEEN - days;
      reasons.push(`Wait ${rem} more day(s) after last donation (${MIN_DAYS_BETWEEN}-day rule).`);
    }
  }

  return {
    eligible,
    min_days_between_donations: MIN_DAYS_BETWEEN,
    min_age: MIN_AGE,
    max_age: MAX_AGE,
    min_weight_kg: MIN_WEIGHT_KG,
    reasons: !eligible || reasons.length ? reasons : [],
    message: eligible
      ? 'You meet the basic eligibility rules for this demo.'
      : reasons.join(' ')
  };
};

module.exports = { computeEligibility, MIN_AGE, MAX_AGE, MIN_DAYS_BETWEEN, MIN_WEIGHT_KG };
