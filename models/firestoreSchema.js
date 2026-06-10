/**
 * Firestore Models and Schema Helpers
 * Validates the new flexible product catalog structure.
 */

function validateProduct(product) {
  const errors = [];
  if (!product.name || typeof product.name !== 'string') errors.push('Product name is required.');
  if (!product.category || typeof product.category !== 'string') errors.push('Category is required.');
  if (!product.unit || typeof product.unit !== 'string') errors.push('Unit type is required.');
  if (!product.roomId || typeof product.roomId !== 'string') errors.push('Target Room is required.');

  // Validate optional materials array
  if (product.materials) {
    if (!Array.isArray(product.materials)) {
      errors.push('Materials must be an array.');
    } else {
      product.materials.forEach((mat, idx) => {
        if (!mat.id) errors.push(`Material at index ${idx} must have an ID.`);
        if (!mat.label) errors.push(`Material "${mat.id || idx}" must have a label.`);
        if (typeof mat.price !== 'number' || mat.price < 0) errors.push(`Material "${mat.label || idx}" must have a non-negative numeric price.`);
      });
    }
  }

  // Validate optional features array
  if (product.features) {
    if (!Array.isArray(product.features)) {
      errors.push('Features must be an array.');
    } else {
      product.features.forEach((feat, idx) => {
        if (!feat.id) errors.push(`Feature at index ${idx} must have an ID.`);
        if (!feat.label) errors.push(`Feature "${feat.id || idx}" must have a label.`);
        if (typeof feat.price !== 'number' || feat.price < 0) errors.push(`Feature "${feat.label || idx}" must have a non-negative numeric price.`);
      });
    }
  }

  // Validate optional subComponents array (for modular items like TV Unit)
  if (product.subComponents) {
    if (!Array.isArray(product.subComponents)) {
      errors.push('SubComponents must be an array.');
    } else {
      product.subComponents.forEach((comp, idx) => {
        if (!comp.key) errors.push(`Subcomponent at index ${idx} must have a key.`);
        if (!comp.label) errors.push(`Subcomponent "${comp.key || idx}" must have a label.`);
        if (!Array.isArray(comp.materials)) {
          errors.push(`Subcomponent "${comp.label}" must have a materials array.`);
        } else {
          comp.materials.forEach((mat, mIdx) => {
            if (!mat.id) errors.push(`Component material at index ${mIdx} under "${comp.label}" must have an ID.`);
            if (!mat.label) errors.push(`Component material "${mat.id || mIdx}" under "${comp.label}" must have a label.`);
            if (typeof mat.price !== 'number' || mat.price < 0) errors.push(`Component material "${mat.label}" under "${comp.label}" must have a non-negative numeric price.`);
          });
        }
      });
    }
  }

  // Validate optional configurations array (for sofa-like layout multipliers)
  if (product.configurations) {
    if (!Array.isArray(product.configurations)) {
      errors.push('Configurations must be an array.');
    } else {
      product.configurations.forEach((config, idx) => {
        if (!config.id) errors.push(`Configuration at index ${idx} must have an ID.`);
        if (!config.label) errors.push(`Configuration "${config.id || idx}" must have a label.`);
        if (typeof config.multiplier !== 'number' || config.multiplier < 0) errors.push(`Configuration "${config.label}" must have a non-negative multiplier.`);
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  validateProduct
};
