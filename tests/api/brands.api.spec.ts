import { test, expect } from '../../api/fixtures';

test.describe('Automation Exercise API - Brands', () => {
  test(
    'API 3 - GET All Brands List',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Critical' },
        { type: 'feature', description: 'Brands API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.getBrandsList();

      expect(res.status).toBe(200);
      expect(res.body.responseCode).toBe(200);
      expect(Array.isArray(res.body.brands)).toBe(true);
      expect(res.body.brands.length).toBeGreaterThan(0);

      expect(res.body.brands[0]).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          brand: expect.any(String),
        })
      );
    }
  );

  test(
    'API 4 - PUT To All Brands List returns 405 Method Not Allowed',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P2' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Brands API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.putBrandsList();

      expect([200, 405]).toContain(res.status);
      expect(res.body.responseCode).toBe(405);
      expect(res.body.message).toBe('This request method is not supported.');
    }
  );
});
