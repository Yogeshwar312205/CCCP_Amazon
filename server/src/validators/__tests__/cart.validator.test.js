const { addToCartSchema, updateCartQuantitySchema } = require('../cart.validator');

describe('Cart Validators', () => {
  describe('addToCartSchema', () => {
    it('should validate correct cart item data', () => {
      const validData = {
        body: {
          productId: 10,
          quantity: 2,
        },
      };

      const result = addToCartSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject missing productId', () => {
      const invalidData = {
        body: {
          quantity: 2,
        },
      };

      const result = addToCartSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject negative quantity', () => {
      const invalidData = {
        body: {
          productId: 10,
          quantity: -1,
        },
      };

      const result = addToCartSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject zero quantity', () => {
      const invalidData = {
        body: {
          productId: 10,
          quantity: 0,
        },
      };

      const result = addToCartSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should use default quantity of 1', () => {
      const dataWithDefault = {
        body: {
          productId: 10,
        },
      };

      const result = addToCartSchema.safeParse(dataWithDefault);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.body.quantity).toBe(1);
      }
    });
  });

  describe('updateCartQuantitySchema', () => {
    it('should validate correct quantity update', () => {
      const validData = {
        body: {
          quantity: 5,
        },
      };

      const result = updateCartQuantitySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject missing quantity', () => {
      const invalidData = {
        body: {},
      };

      const result = updateCartQuantitySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject negative quantity', () => {
      const invalidData = {
        body: {
          quantity: -2,
        },
      };

      const result = updateCartQuantitySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject zero quantity', () => {
      const invalidData = {
        body: {
          quantity: 0,
        },
      };

      const result = updateCartQuantitySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should accept large quantities', () => {
      const validData = {
        body: {
          quantity: 100,
        },
      };

      const result = updateCartQuantitySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });
});
