import {
    sanitizeInput,
    validateChoreForm,
    validateHouseholdName,
    validateInviteCode,
    validateProfileName,
} from '../lib/utils/validation';

describe('Form Validation Utilities', () => {
  describe('validateChoreForm', () => {
    const validFormData = {
      title: 'Test Chore',
      description: 'Test description',
      difficulty: 3,
      smart_assignment_weight: 5,
      point_value: 30,
      chore_type: 'daily',
      assignment_strategy: 'smart',
    };

    it('should validate a correct chore form', () => {
      const result = validateChoreForm(validFormData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require title', () => {
      const result = validateChoreForm({ ...validFormData, title: '' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Title is required');
    });

    it('should limit title length', () => {
      const longTitle = 'a'.repeat(101);
      const result = validateChoreForm({ ...validFormData, title: longTitle });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Title must be 100 characters or less');
    });

    it('should limit description length', () => {
      const longDescription = 'a'.repeat(501);
      const result = validateChoreForm({ ...validFormData, description: longDescription });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Description must be 500 characters or less');
    });

    it('should validate difficulty range', () => {
      let result = validateChoreForm({ ...validFormData, difficulty: 0 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Difficulty must be between 1 and 5');

      result = validateChoreForm({ ...validFormData, difficulty: 6 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Difficulty must be between 1 and 5');
    });

    it('should validate smart assignment weight range', () => {
      let result = validateChoreForm({ ...validFormData, smart_assignment_weight: 0 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Smart assignment weight must be between 1 and 10');

      result = validateChoreForm({ ...validFormData, smart_assignment_weight: 11 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Smart assignment weight must be between 1 and 10');
    });

    it('should validate point value range', () => {
      let result = validateChoreForm({ ...validFormData, point_value: -1 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Point value cannot be negative');

      result = validateChoreForm({ ...validFormData, point_value: 1001 });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Point value cannot exceed 1000');
    });

    it('should validate chore type', () => {
      const result = validateChoreForm({ ...validFormData, chore_type: 'invalid' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid chore type');
    });

    it('should validate assignment strategy', () => {
      const result = validateChoreForm({ ...validFormData, assignment_strategy: 'invalid' });
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid assignment strategy');
    });

    it('should collect multiple errors', () => {
      const invalidData = {
        title: '',
        difficulty: 0,
        smart_assignment_weight: 11,
        point_value: -5,
        chore_type: 'invalid',
        assignment_strategy: 'invalid',
      };
      const result = validateChoreForm(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
      expect(result.errors).toContain('Title is required');
      expect(result.errors).toContain('Difficulty must be between 1 and 5');
      expect(result.errors).toContain('Smart assignment weight must be between 1 and 10');
      expect(result.errors).toContain('Point value cannot be negative');
      expect(result.errors).toContain('Invalid chore type');
      expect(result.errors).toContain('Invalid assignment strategy');
    });
  });

  describe('validateHouseholdName', () => {
    it('should validate correct household name', () => {
      const result = validateHouseholdName('Smith Family');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require household name', () => {
      const result = validateHouseholdName('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Household name is required');
    });

    it('should require minimum length', () => {
      const result = validateHouseholdName('A');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Household name must be at least 2 characters');
    });

    it('should limit maximum length', () => {
      const longName = 'a'.repeat(51);
      const result = validateHouseholdName(longName);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Household name must be 50 characters or less');
    });

    it('should handle whitespace', () => {
      const result = validateHouseholdName('  ');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Household name is required');
    });
  });

  describe('validateProfileName', () => {
    it('should validate correct profile name', () => {
      const result = validateProfileName('Johnny');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require profile name', () => {
      const result = validateProfileName('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Profile name is required');
    });

    it('should limit maximum length', () => {
      const longName = 'a'.repeat(31);
      const result = validateProfileName(longName);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Profile name must be 30 characters or less');
    });

    it('should handle single character names', () => {
      const result = validateProfileName('A');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('validateInviteCode', () => {
    it('should validate correct invite code', () => {
      const result = validateInviteCode('ABC123');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should require invite code', () => {
      const result = validateInviteCode('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invite code is required');
    });

    it('should require correct format', () => {
      let result = validateInviteCode('abc123'); // lowercase
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invite code must be 6 uppercase letters and numbers');

      result = validateInviteCode('ABC12'); // too short
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invite code must be 6 uppercase letters and numbers');

      result = validateInviteCode('ABC1234'); // too long
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invite code must be 6 uppercase letters and numbers');

      result = validateInviteCode('ABC12!'); // special character
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invite code must be 6 uppercase letters and numbers');
    });

    it('should accept valid formats', () => {
      expect(validateInviteCode('ABCDEF').isValid).toBe(true); // All letters
      expect(validateInviteCode('123456').isValid).toBe(true); // All numbers
      expect(validateInviteCode('A1B2C3').isValid).toBe(true); // Mixed
    });
  });

  describe('sanitizeInput', () => {
    it('should trim whitespace', () => {
      expect(sanitizeInput('  hello  ')).toBe('hello');
    });

    it('should remove potential XSS characters', () => {
      expect(sanitizeInput('hello<script>alert("xss")</script>')).toBe('helloscriptalert("xss")/script');
      expect(sanitizeInput('test>data<here')).toBe('testdatahere');
    });

    it('should handle empty strings', () => {
      expect(sanitizeInput('')).toBe('');
      expect(sanitizeInput('   ')).toBe('');
    });

    it('should preserve normal text', () => {
      expect(sanitizeInput('Hello World!')).toBe('Hello World!');
      expect(sanitizeInput('Test 123')).toBe('Test 123');
    });
  });
});