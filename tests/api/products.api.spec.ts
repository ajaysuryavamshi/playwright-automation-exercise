import { test, expect } from '../../api/fixtures';
import type { ApiMessageResponse, ProductsListResponse } from '../../api/types';

test.describe('Automation Exercise API - Products', () => {
  test(
    'API 1 - GET All Products List',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Critical' },
        { type: 'feature', description: 'Products API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.getProductsList();

      expect(res.status).toBe(200);
      expect(res.body.responseCode).toBe(200);
      expect(Array.isArray(res.body.products)).toBe(true);
      expect(res.body.products.length).toBeGreaterThan(0);

      const firstProduct = res.body.products[0];
      expect(firstProduct).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          name: expect.any(String),
          price: expect.any(String),
          brand: expect.any(String),
          category: expect.objectContaining({
            category: expect.any(String),
            usertype: expect.objectContaining({
              usertype: expect.any(String),
            }),
          }),
        })
      );
    }
  );

  test(
    'API 2 - POST To All Products List returns 405 Method Not Allowed',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P2' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Products API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.postProductsList();

      expect([200, 405]).toContain(res.status);
      expect(res.body.responseCode).toBe(405);
      expect(res.body.message).toBe('This request method is not supported.');
    }
  );

  test(
    'API 5 - POST To Search Product returns matching products',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P1' },
        { type: 'severity', description: 'Critical' },
        { type: 'feature', description: 'Products API' },
      ],
    },
    async ({ aeApi }) => {
      const searchTerm = 'top';
      const res = await aeApi.searchProduct(searchTerm);
      const body = res.body as ProductsListResponse;

      expect(res.status).toBe(200);
      expect(body.responseCode).toBe(200);
      expect(Array.isArray(body.products)).toBe(true);
      expect(body.products.length).toBeGreaterThan(0);

      const hasMatchingProduct = body.products.some(
        (product) =>
          product.name.toLowerCase().includes(searchTerm) ||
          product.category.category.toLowerCase().includes(searchTerm)
      );
      expect(hasMatchingProduct).toBe(true);
    }
  );

  test(
    'API 6 - POST To Search Product without search_product parameter returns 400',
    {
      annotation: [
        { type: 'owner', description: 'ajay' },
        { type: 'priority', description: 'P2' },
        { type: 'severity', description: 'Major' },
        { type: 'feature', description: 'Products API' },
      ],
    },
    async ({ aeApi }) => {
      const res = await aeApi.searchProduct();
      const body = res.body as ApiMessageResponse;

      expect([200, 400]).toContain(res.status);
      expect(body.responseCode).toBe(400);
      expect(body.message).toBe(
        'Bad request, search_product parameter is missing in POST request.'
      );
    }
  );
});
