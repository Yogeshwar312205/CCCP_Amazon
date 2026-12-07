const { z } = require('zod');

describe('Product Validators', () => {
  describe('Product creation schema', () => {
    const productSchema = z.object({
      body: z.object({
        name: z.string().min(3, 'Product name must be at least 3 characters'),
        price: z.number().positive('Price must be positive'),
        stock: z.number().int().nonnegative('Stock must be non-negative'),
        categoryId: z.number().int().positive('Invalid category ID'),
      }),
    });

    it('should validate correct product data', () => {
      const validData = {
        body: {
          name: 'Laptop',
          price: 999.99,
          stock: 10,
          categoryId: 1,
        },
      };

      const result = productSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject product with short name', () => {
      const invalidData = {
        body: {
          name: 'AB',
          price: 100,
          stock: 5,
          categoryId: 1,
        },
      };

      const result = productSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject negative price', () => {
      const invalidData = {
        body: {
          name: 'Product',
          price: -10,
          stock: 5,
          categoryId: 1,
        },
      };

      const result = productSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject negative stock', () => {
      const invalidData = {
        body: {
          name: 'Product',
          price: 100,
          stock: -5,
          categoryId: 1,
        },
      };

      const result = productSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject invalid category ID', () => {
      const invalidData = {
        body: {
          name: 'Product',
          price: 100,
          stock: 5,
          categoryId: 0,
        },
      };

      const result = productSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('Product query schema', () => {
    const querySchema = z.object({
      query: z.object({
        page: z.string().optional().default('1'),
        limit: z.string().optional().default('12'),
        search: z.string().optional(),
        categoryId: z.string().optional(),
        minPrice: z.string().optional(),
        maxPrice: z.string().optional(),
      }),
    });

    it('should validate pagination parameters', () => {
      const validData = {
        query: {
          page: '2',
          limit: '20',
        },
      };

      const result = querySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should use default values', () => {
      const dataWithDefaults = {
        query: {},
      };

      const result = querySchema.safeParse(dataWithDefaults);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query.page).toBe('1');
        expect(result.data.query.limit).toBe('12');
      }
    });

    it('should validate search and filter parameters', () => {
      const validData = {
        query: {
          search: 'laptop',
          categoryId: '5',
          minPrice: '100',
          maxPrice: '1000',
        },
      };

      const result = querySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });
});
