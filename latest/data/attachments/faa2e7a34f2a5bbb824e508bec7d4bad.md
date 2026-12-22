# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api/products.api.spec.ts >> Automation Exercise API - Products >> API 6 - POST To Search Product without search_product parameter returns 400
- Location: tests/api/products.api.spec.ts:89:3

# Error details

```
Error: POST /api/searchProduct returned non-JSON body (HTTP 503): <html><head><meta name='viewport' content='width=device-width, initial-scale=1'></head><body><h2>This website is under heavy load (queue full)</h2><p>We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.</p></body></html>
```

# Test source

```ts
  5   |   ApiMessageResponse,
  6   |   ApiResult,
  7   |   BrandsListResponse,
  8   |   ProductsListResponse,
  9   |   UserAccountForm,
  10  |   UserDetailResponse,
  11  | } from './types';
  12  | 
  13  | type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
  14  | 
  15  | interface RequestOptions {
  16  |   params?: Record<string, string | number | boolean>;
  17  |   form?: Record<string, string | number | boolean>;
  18  | }
  19  | 
  20  | const MAX_LOGGED_RAW_BODY_CHARS = 4000;
  21  | 
  22  | export function toUserAccountForm(user: TestUser): UserAccountForm {
  23  |   return {
  24  |     name: user.name,
  25  |     email: user.email,
  26  |     password: user.password,
  27  |     title: user.title,
  28  |     birth_date: user.day,
  29  |     birth_month: user.month,
  30  |     birth_year: user.year,
  31  |     firstname: user.firstName,
  32  |     lastname: user.lastName,
  33  |     company: user.company,
  34  |     address1: user.address1,
  35  |     address2: user.address2,
  36  |     country: user.country,
  37  |     zipcode: user.zipcode,
  38  |     state: user.state,
  39  |     city: user.city,
  40  |     mobile_number: user.mobileNumber,
  41  |   };
  42  | }
  43  | 
  44  | export class AutomationExerciseApiClient {
  45  |   constructor(
  46  |     private readonly request: APIRequestContext,
  47  |     private readonly testInfo: TestInfo
  48  |   ) {}
  49  | 
  50  |   private async send<T>(
  51  |     method: HttpMethod,
  52  |     endpoint: string,
  53  |     options: RequestOptions = {}
  54  |   ): Promise<ApiResult<T>> {
  55  |     const start = Date.now();
  56  |     let response: APIResponse;
  57  | 
  58  |     switch (method) {
  59  |       case 'GET':
  60  |         response = await this.request.get(endpoint, { params: options.params });
  61  |         break;
  62  |       case 'POST':
  63  |         response = await this.request.post(endpoint, {
  64  |           params: options.params,
  65  |           form: options.form,
  66  |         });
  67  |         break;
  68  |       case 'PUT':
  69  |         response = await this.request.put(endpoint, {
  70  |           params: options.params,
  71  |           form: options.form,
  72  |         });
  73  |         break;
  74  |       case 'DELETE':
  75  |         response = await this.request.delete(endpoint, {
  76  |           params: options.params,
  77  |           form: options.form,
  78  |         });
  79  |         break;
  80  |     }
  81  | 
  82  |     const durationMs = Date.now() - start;
  83  |     const rawBody = await response.text();
  84  |     const headers = response.headers();
  85  | 
  86  |     // Automation Exercise often returns JSON with Content-Type: text/html,
  87  |     // so parse from text() instead of calling response.json() directly.
  88  |     let parsedBody: T;
  89  |     try {
  90  |       parsedBody = JSON.parse(rawBody) as T;
  91  |     } catch {
  92  |       const preview =
  93  |         rawBody.length > MAX_LOGGED_RAW_BODY_CHARS
  94  |           ? `${rawBody.slice(0, MAX_LOGGED_RAW_BODY_CHARS)}...[truncated]`
  95  |           : rawBody;
  96  |       await attachApiLog(this.testInfo, {
  97  |         method,
  98  |         url: response.url(),
  99  |         status: response.status(),
  100 |         durationMs,
  101 |         requestBody: options.form ?? options.params,
  102 |         responseHeaders: headers,
  103 |         responseBody: preview,
  104 |       });
> 105 |       throw new Error(
      |             ^ Error: POST /api/searchProduct returned non-JSON body (HTTP 503): <html><head><meta name='viewport' content='width=device-width, initial-scale=1'></head><body><h2>This website is under heavy load (queue full)</h2><p>We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.</p></body></html>
  106 |         `${method} ${endpoint} returned non-JSON body (HTTP ${response.status()}): ${preview}`
  107 |       );
  108 |     }
  109 | 
  110 |     await attachApiLog(this.testInfo, {
  111 |       method,
  112 |       url: response.url(),
  113 |       status: response.status(),
  114 |       durationMs,
  115 |       requestBody: options.form ?? options.params,
  116 |       responseHeaders: headers,
  117 |       responseBody: parsedBody,
  118 |     });
  119 | 
  120 |     return {
  121 |       status: response.status(),
  122 |       body: parsedBody,
  123 |       rawBody,
  124 |       headers,
  125 |       durationMs,
  126 |     };
  127 |   }
  128 | 
  129 |   // API 1: GET All Products List
  130 |   getProductsList(): Promise<ApiResult<ProductsListResponse>> {
  131 |     return this.send<ProductsListResponse>('GET', '/api/productsList');
  132 |   }
  133 | 
  134 |   // API 2: POST To All Products List (expected 405 in responseCode)
  135 |   postProductsList(): Promise<ApiResult<ApiMessageResponse>> {
  136 |     return this.send<ApiMessageResponse>('POST', '/api/productsList');
  137 |   }
  138 | 
  139 |   // API 3: GET All Brands List
  140 |   getBrandsList(): Promise<ApiResult<BrandsListResponse>> {
  141 |     return this.send<BrandsListResponse>('GET', '/api/brandsList');
  142 |   }
  143 | 
  144 |   // API 4: PUT To All Brands List (expected 405 in responseCode)
  145 |   putBrandsList(): Promise<ApiResult<ApiMessageResponse>> {
  146 |     return this.send<ApiMessageResponse>('PUT', '/api/brandsList');
  147 |   }
  148 | 
  149 |   // API 5 & 6: POST To Search Product (with or without search_product parameter)
  150 |   searchProduct(
  151 |     searchTerm?: string
  152 |   ): Promise<ApiResult<ProductsListResponse | ApiMessageResponse>> {
  153 |     const form: Record<string, string> = {};
  154 |     if (searchTerm !== undefined) {
  155 |       form.search_product = searchTerm;
  156 |     }
  157 |     return this.send<ProductsListResponse | ApiMessageResponse>(
  158 |       'POST',
  159 |       '/api/searchProduct',
  160 |       Object.keys(form).length > 0 ? { form } : undefined
  161 |     );
  162 |   }
  163 | 
  164 |   // API 7, 8 & 10: POST To Verify Login
  165 |   verifyLogin(credentials: {
  166 |     email?: string;
  167 |     password?: string;
  168 |   }): Promise<ApiResult<ApiMessageResponse>> {
  169 |     const form: Record<string, string> = {};
  170 |     if (credentials.email !== undefined) {
  171 |       form.email = credentials.email;
  172 |     }
  173 |     if (credentials.password !== undefined) {
  174 |       form.password = credentials.password;
  175 |     }
  176 |     return this.send<ApiMessageResponse>(
  177 |       'POST',
  178 |       '/api/verifyLogin',
  179 |       Object.keys(form).length > 0 ? { form } : undefined
  180 |     );
  181 |   }
  182 | 
  183 |   // API 9: DELETE To Verify Login (expected 405 in responseCode)
  184 |   deleteVerifyLogin(): Promise<ApiResult<ApiMessageResponse>> {
  185 |     return this.send<ApiMessageResponse>('DELETE', '/api/verifyLogin');
  186 |   }
  187 | 
  188 |   // API 11: POST To Create/Register User Account
  189 |   createAccount(user: TestUser): Promise<ApiResult<ApiMessageResponse>> {
  190 |     return this.send<ApiMessageResponse>('POST', '/api/createAccount', {
  191 |       form: { ...toUserAccountForm(user) },
  192 |     });
  193 |   }
  194 | 
  195 |   // API 12: DELETE To Delete User Account
  196 |   deleteAccount(
  197 |     email: string,
  198 |     password: string
  199 |   ): Promise<ApiResult<ApiMessageResponse>> {
  200 |     return this.send<ApiMessageResponse>('DELETE', '/api/deleteAccount', {
  201 |       form: { email, password },
  202 |     });
  203 |   }
  204 | 
  205 |   // API 13: PUT To Update User Account
```