import type { APIRequestContext, APIResponse, TestInfo } from '@playwright/test';
import { attachApiLog } from '../utils/api-logger';
import type { TestUser } from '../utils/testDataGenerator';
import type {
  ApiMessageResponse,
  ApiResult,
  BrandsListResponse,
  ProductsListResponse,
  UserAccountForm,
  UserDetailResponse,
} from './types';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  params?: Record<string, string | number | boolean>;
  form?: Record<string, string | number | boolean>;
}

const MAX_LOGGED_RAW_BODY_CHARS = 4000;

export function toUserAccountForm(user: TestUser): UserAccountForm {
  return {
    name: user.name,
    email: user.email,
    password: user.password,
    title: user.title,
    birth_date: user.day,
    birth_month: user.month,
    birth_year: user.year,
    firstname: user.firstName,
    lastname: user.lastName,
    company: user.company,
    address1: user.address1,
    address2: user.address2,
    country: user.country,
    zipcode: user.zipcode,
    state: user.state,
    city: user.city,
    mobile_number: user.mobileNumber,
  };
}

export class AutomationExerciseApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly testInfo: TestInfo
  ) {}

  private async send<T>(
    method: HttpMethod,
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResult<T>> {
    const start = Date.now();
    let response: APIResponse;

    switch (method) {
      case 'GET':
        response = await this.request.get(endpoint, { params: options.params });
        break;
      case 'POST':
        response = await this.request.post(endpoint, {
          params: options.params,
          form: options.form,
        });
        break;
      case 'PUT':
        response = await this.request.put(endpoint, {
          params: options.params,
          form: options.form,
        });
        break;
      case 'DELETE':
        response = await this.request.delete(endpoint, {
          params: options.params,
          form: options.form,
        });
        break;
    }

    const durationMs = Date.now() - start;
    const rawBody = await response.text();
    const headers = response.headers();

    // Automation Exercise often returns JSON with Content-Type: text/html,
    // so parse from text() instead of calling response.json() directly.
    let parsedBody: T;
    try {
      parsedBody = JSON.parse(rawBody) as T;
    } catch {
      const preview =
        rawBody.length > MAX_LOGGED_RAW_BODY_CHARS
          ? `${rawBody.slice(0, MAX_LOGGED_RAW_BODY_CHARS)}...[truncated]`
          : rawBody;
      await attachApiLog(this.testInfo, {
        method,
        url: response.url(),
        status: response.status(),
        durationMs,
        requestBody: options.form ?? options.params,
        responseHeaders: headers,
        responseBody: preview,
      });
      throw new Error(
        `${method} ${endpoint} returned non-JSON body (HTTP ${response.status()}): ${preview}`
      );
    }

    await attachApiLog(this.testInfo, {
      method,
      url: response.url(),
      status: response.status(),
      durationMs,
      requestBody: options.form ?? options.params,
      responseHeaders: headers,
      responseBody: parsedBody,
    });

    return {
      status: response.status(),
      body: parsedBody,
      rawBody,
      headers,
      durationMs,
    };
  }

  // API 1: GET All Products List
  getProductsList(): Promise<ApiResult<ProductsListResponse>> {
    return this.send<ProductsListResponse>('GET', '/api/productsList');
  }

  // API 2: POST To All Products List (expected 405 in responseCode)
  postProductsList(): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('POST', '/api/productsList');
  }

  // API 3: GET All Brands List
  getBrandsList(): Promise<ApiResult<BrandsListResponse>> {
    return this.send<BrandsListResponse>('GET', '/api/brandsList');
  }

  // API 4: PUT To All Brands List (expected 405 in responseCode)
  putBrandsList(): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('PUT', '/api/brandsList');
  }

  // API 5 & 6: POST To Search Product (with or without search_product parameter)
  searchProduct(
    searchTerm?: string
  ): Promise<ApiResult<ProductsListResponse | ApiMessageResponse>> {
    const form: Record<string, string> = {};
    if (searchTerm !== undefined) {
      form.search_product = searchTerm;
    }
    return this.send<ProductsListResponse | ApiMessageResponse>(
      'POST',
      '/api/searchProduct',
      Object.keys(form).length > 0 ? { form } : undefined
    );
  }

  // API 7, 8 & 10: POST To Verify Login
  verifyLogin(credentials: {
    email?: string;
    password?: string;
  }): Promise<ApiResult<ApiMessageResponse>> {
    const form: Record<string, string> = {};
    if (credentials.email !== undefined) {
      form.email = credentials.email;
    }
    if (credentials.password !== undefined) {
      form.password = credentials.password;
    }
    return this.send<ApiMessageResponse>(
      'POST',
      '/api/verifyLogin',
      Object.keys(form).length > 0 ? { form } : undefined
    );
  }

  // API 9: DELETE To Verify Login (expected 405 in responseCode)
  deleteVerifyLogin(): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('DELETE', '/api/verifyLogin');
  }

  // API 11: POST To Create/Register User Account
  createAccount(user: TestUser): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('POST', '/api/createAccount', {
      form: { ...toUserAccountForm(user) },
    });
  }

  // API 12: DELETE To Delete User Account
  deleteAccount(
    email: string,
    password: string
  ): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('DELETE', '/api/deleteAccount', {
      form: { email, password },
    });
  }

  // API 13: PUT To Update User Account
  updateAccount(user: TestUser): Promise<ApiResult<ApiMessageResponse>> {
    return this.send<ApiMessageResponse>('PUT', '/api/updateAccount', {
      form: { ...toUserAccountForm(user) },
    });
  }

  // API 14: GET User Account Detail by Email
  getUserDetailByEmail(
    email: string
  ): Promise<ApiResult<UserDetailResponse | ApiMessageResponse>> {
    return this.send<UserDetailResponse | ApiMessageResponse>(
      'GET',
      '/api/getUserDetailByEmail',
      { params: { email } }
    );
  }
}
