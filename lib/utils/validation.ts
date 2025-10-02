// Form validation utilities for ChoresQuest
export const validateChoreForm = (formData: {
  title: string;
  description?: string;
  difficulty: number;
  smart_assignment_weight: number;
  point_value: number;
  chore_type: string;
  assignment_strategy: string;
}) => {
  const errors: string[] = [];

  // Validate title
  if (!formData.title || formData.title.trim().length === 0) {
    errors.push('Title is required');
  }
  if (formData.title && formData.title.trim().length > 100) {
    errors.push('Title must be 100 characters or less');
  }

  // Validate description
  if (formData.description && formData.description.length > 500) {
    errors.push('Description must be 500 characters or less');
  }

  // Validate difficulty
  if (formData.difficulty < 1 || formData.difficulty > 5) {
    errors.push('Difficulty must be between 1 and 5');
  }

  // Validate smart assignment weight
  if (formData.smart_assignment_weight < 1 || formData.smart_assignment_weight > 10) {
    errors.push('Smart assignment weight must be between 1 and 10');
  }

  // Validate point value
  if (formData.point_value < 0) {
    errors.push('Point value cannot be negative');
  }
  if (formData.point_value > 1000) {
    errors.push('Point value cannot exceed 1000');
  }

  // Validate chore type
  const validChoreTypes = ['once', 'daily', 'weekly', 'monthly'];
  if (!validChoreTypes.includes(formData.chore_type)) {
    errors.push('Invalid chore type');
  }

  // Validate assignment strategy
  const validStrategies = ['smart', 'single', 'group', 'all'];
  if (!validStrategies.includes(formData.assignment_strategy)) {
    errors.push('Invalid assignment strategy');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateHouseholdName = (name: string) => {
  const errors: string[] = [];

  if (!name || name.trim().length === 0) {
    errors.push('Household name is required');
  }
  if (name && name.trim().length < 2) {
    errors.push('Household name must be at least 2 characters');
  }
  if (name && name.trim().length > 50) {
    errors.push('Household name must be 50 characters or less');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateProfileName = (name: string) => {
  const errors: string[] = [];

  if (!name || name.trim().length === 0) {
    errors.push('Profile name is required');
  }
  if (name && name.trim().length < 1) {
    errors.push('Profile name must be at least 1 character');
  }
  if (name && name.trim().length > 30) {
    errors.push('Profile name must be 30 characters or less');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const sanitizeInput = (input: string): string => {
  return input.trim().replace(/[<>]/g, ''); // Basic XSS prevention
};

export const validateInviteCode = (code: string) => {
  const errors: string[] = [];

  if (!code || code.trim().length === 0) {
    errors.push('Invite code is required');
  }
  if (code && !/^[A-Z0-9]{6}$/.test(code)) {
    errors.push('Invite code must be 6 uppercase letters and numbers');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};