describe('Validation Utilities', () => {
  describe('ID validation', () => {
    it('should validate positive integers', () => {
      const validateId = (id) => {
        const numericId = parseInt(id, 10);
        if (!Number.isInteger(numericId) || numericId <= 0 || numericId.toString() !== id.toString()) {
          throw new Error('Invalid ID');
        }
        return numericId;
      };

      expect(validateId(1)).toBe(1);
      expect(validateId(100)).toBe(100);
      expect(validateId('50')).toBe(50);
    });

    it('should reject invalid IDs', () => {
      const validateId = (id) => {
        const numericId = parseInt(id, 10);
        if (!Number.isInteger(numericId) || numericId <= 0 || numericId.toString() !== id.toString()) {
          throw new Error('Invalid ID');
        }
        return numericId;
      };

      expect(() => validateId(0)).toThrow('Invalid ID');
      expect(() => validateId(-1)).toThrow('Invalid ID');
      expect(() => validateId('abc')).toThrow('Invalid ID');
      expect(() => validateId(1.5)).toThrow('Invalid ID');
    });
  });

  describe('Email validation', () => {
    it('should validate correct email formats', () => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      expect(emailRegex.test('user@example.com')).toBe(true);
      expect(emailRegex.test('test.user@domain.co.uk')).toBe(true);
      expect(emailRegex.test('user+tag@example.com')).toBe(true);
    });

    it('should reject invalid email formats', () => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      expect(emailRegex.test('invalid')).toBe(false);
      expect(emailRegex.test('user@')).toBe(false);
      expect(emailRegex.test('@example.com')).toBe(false);
      expect(emailRegex.test('user @example.com')).toBe(false);
    });
  });

  describe('Password strength validation', () => {
    it('should validate strong passwords', () => {
      const isStrongPassword = (password) => {
        return (
          password.length >= 8 &&
          /[A-Z]/.test(password) &&
          /[a-z]/.test(password) &&
          /[0-9]/.test(password)
        );
      };

      expect(isStrongPassword('Password123')).toBe(true);
      expect(isStrongPassword('SecureP@ss1')).toBe(true);
    });

    it('should reject weak passwords', () => {
      const isStrongPassword = (password) => {
        return (
          password.length >= 8 &&
          /[A-Z]/.test(password) &&
          /[a-z]/.test(password) &&
          /[0-9]/.test(password)
        );
      };

      expect(isStrongPassword('short')).toBe(false);
      expect(isStrongPassword('alllowercase123')).toBe(false);
      expect(isStrongPassword('ALLUPPERCASE123')).toBe(false);
      expect(isStrongPassword('NoDigitsHere')).toBe(false);
    });
  });
});
