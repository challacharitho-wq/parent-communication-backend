# FRONTEND API CONTRACT

This document contains the exact API specifications for building the frontend. It is divided into Authentication, Admin Onboarding, Session Details, Enums, Frontend Requirements, Validation, and TypeScript Types.

---

## FRONTEND REQUIREMENTS

### 1. Base URL
The backend is running at: `http://localhost:3000` (or the configured `PORT` in your environment).
All API requests must be prefixed with this Base URL.

### 2. Axios and withCredentials
All requests made via Axios **MUST** include `withCredentials: true`. 
Example:
```javascript
import axios from 'axios';
const api = axios.create({
  baseURL: 'http://localhost:3000',
  withCredentials: true,
});
```

### 3. Cookie Authentication Behavior
The backend utilizes **Better Auth**, which relies on HTTP-only cookies (e.g., `better-auth.session_token`). 
- On successful login, the backend will automatically set the session cookie via the `Set-Cookie` header.
- The browser will automatically include this cookie in subsequent requests if `withCredentials: true` is set.
- You do NOT need to manually extract or send Bearer tokens.

### 4. CORS Expectations
CORS is configured to allow requests exactly from the `FRONTEND_URL` environment variable, and it explicitly allows credentials. Ensure your frontend runs on the exact URL configured in the backend's `.env` file.

### 5. Google Login Flow
1. Admin user clicks "Login with Google".
2. Frontend calls Better Auth SDK: `authClient.signIn.social({ provider: 'google' })`.
3. User is redirected to Google OAuth consent screen.
4. Google redirects back to the backend's callback URL (e.g. `/api/auth/callback/google`).
5. Backend verifies the user exists and has the `ADMIN` role.
6. Backend sets the session cookie and redirects to the frontend dashboard.
**Note**: Only users with the `ADMIN` role who already exist in the database can log in with Google.

### 6. 2FA Flow
1. User logs in with email and password.
2. If 2FA is enabled, the backend responds with a specific status indicating 2FA is required, and does NOT set a full session cookie.
3. Frontend prompts the user for their TOTP code.
4. Frontend calls 2FA Verify endpoint (or `authClient.twoFactor.verify({ code })`).
5. On success, backend sets the full session cookie.

### 7. Temporary Password Flow
1. Admin creates a Teacher or Student (which creates Parent).
2. The backend sets the new user's `mustChangePassword` flag to `true` and emails them a temporary password.
3. The user logs in with the temporary password.
4. Global backend middleware detects `mustChangePassword === true` and blocks access to all protected routes (returning `403 Forbidden` with a specific error code).
5. Frontend must detect this state and redirect the user to a "Change Password" screen.
6. User submits their new password to the Custom Change Temporary Password endpoint.
7. Backend updates the password, sets `mustChangePassword` to `false`, and the user can now access the system.

### 8. Forgot Password Flow
1. User requests a password reset.
2. Frontend calls Forgot Password endpoint (or `authClient.forgetPassword({ email })`).
3. Backend emails a secure reset link to the user (e.g., `http://localhost:3000/reset-password?token=xyz`).
4. User clicks the link, opening the frontend reset page.
5. Frontend extracts the token from the URL and submits it with the new password to the Reset Password endpoint (or `authClient.resetPassword({ newPassword, token })`).

---

## SESSION DETAILS

### GET /api/auth/get-session

The session response contains both the `session` metadata and the strictly-typed `user` object. Because we mapped additional fields, the frontend receives exactly this structure:

```json
{
  "session": {
    "id": "string",
    "createdAt": "string (ISO Date)",
    "updatedAt": "string (ISO Date)",
    "userId": "string",
    "expiresAt": "string (ISO Date)",
    "token": "string",
    "ipAddress": "string | null",
    "userAgent": "string | null"
  },
  "user": {
    "id": "string",
    "name": "string",
    "email": "string",
    "emailVerified": "boolean",
    "createdAt": "string (ISO Date)",
    "updatedAt": "string (ISO Date)",
    "image": "string | null",
    "role": "string",
    "status": "string",
    "mustChangePassword": "boolean",
    "phoneNumber": "string | null",
    "phoneVerified": "boolean",
    "twoFactorEnabled": "boolean"
  }
}
```

---

## ENUMS

### Role
```typescript
enum Role {
  ADMIN = "ADMIN",
  TEACHER = "TEACHER",
  PARENT = "PARENT"
}
```

### UserStatus
```typescript
enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED"
}
```

---

## TYPESCRIPT TYPES

```typescript
// Core Entities
export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: Role;
  status: UserStatus;
  mustChangePassword: boolean;
  phoneNumber: string | null;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  userId: string;
  expiresAt: string;
  token: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionResponse {
  user: User;
  session: Session;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Teacher {
  id: string;
  userId: string;
  user: Partial<User>;
  createdAt: string;
  updatedAt: string;
}

export interface Parent {
  id: string;
  userId: string;
  user: Partial<User>;
  createdAt: string;
  updatedAt: string;
}

export interface Student {
  id: string;
  name: string;
  rollNumber: string | null;
  sectionId: string;
  createdAt: string;
  updatedAt: string;
  section?: any;
  studentParents?: any[];
}

// Input Types
export interface CreateTeacherInput {
  name: string;
  email: string;
  phoneNumber?: string;
}

export interface ParentInfoInput {
  name: string;
  email: string;
  phoneNumber?: string;
  relationType?: string;
}

export interface CreateStudentInput {
  name: string;
  rollNumber?: string;
  sectionId: string;
  parents: ParentInfoInput[];
}

export interface ChangeTempPasswordInput {
  currentPassword?: string;
  newPassword: string;
}
```

---

## VALIDATION

Use these Zod schemas in your frontend forms to ensure they exactly match backend expectations:

```typescript
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createTeacherSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phoneNumber: z.string().optional(),
});

export const parentInfoSchema = z.object({
  name: z.string().min(2, "Parent name must be at least 2 characters"),
  email: z.string().email("Invalid parent email address"),
  phoneNumber: z.string().optional(),
  relationType: z.string().optional(),
});

export const createStudentSchema = z.object({
  name: z.string().min(2, "Student name must be at least 2 characters"),
  rollNumber: z.string().optional(),
  sectionId: z.string().min(1, "Section is required"),
  parents: z.array(parentInfoSchema).min(1, "At least one parent is required").max(2, "Maximum 2 parents allowed"),
});

export const changeTempPasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});
```

---

## AUTHENTICATION

### 1. Login
**1. HTTP Method**: POST
**2. URL**: `/api/auth/sign-in/email`
**3. Authentication Required?**: No
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required (withCredentials: true)
**7. Request body schema**: 
```json
{
  "email": "string",
  "password": "string"
}
```
**8. Example request**: 
```json
{
  "email": "admin@school.com",
  "password": "SecurePassword123!"
}
```
**9. Success response schema**: 
```json
{
  "session": { "/* session object */": true },
  "user": { "/* user object */": true }
}
```
**10. Example success response**: See Session Details.
**11. Error responses**:
- `400 Bad Request`: Invalid email or password.
- `403 Forbidden`: Account suspended.
**12. Status codes**: 200, 400, 403.
**13. Validation rules**: Email must be valid. Password required.
**14. TypeScript request interfaces**: `{ email: string; password: string; }`
**15. TypeScript response interfaces**: `SessionResponse`

### 2. Logout
**1. HTTP Method**: POST
**2. URL**: `/api/auth/sign-out`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: Any
**5. Required Headers**: None
**6. Credentials/Cookies**: Required
**7. Request body schema**: Empty
**8. Example request**: `{}`
**9. Success response schema**: `{ success: boolean }`
**10. Example success response**: `{ "success": true }`
**11. Error responses**: None.
**12. Status codes**: 200.
**13. Validation rules**: Must include valid session cookie.
**14. TypeScript request interfaces**: `{}`
**15. TypeScript response interfaces**: `{ success: boolean }`

### 3. Get Session
**1. HTTP Method**: GET
**2. URL**: `/api/auth/get-session`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: Any
**5. Required Headers**: None
**6. Credentials/Cookies**: Required
**7. Request body schema**: None
**8. Example request**: GET request with cookies
**9. Success response schema**: `SessionResponse | null`
**10. Example success response**: See Session Details. Returns null if not authenticated.
**11. Error responses**: None.
**12. Status codes**: 200.
**13. Validation rules**: N/A
**14. TypeScript request interfaces**: N/A
**15. TypeScript response interfaces**: `SessionResponse | null`

### 4. Change Temporary Password
**1. HTTP Method**: POST
**2. URL**: `/api/auth/change-temp-password`
**3. Authentication Required?**: Yes (Valid Session required, bypasses mustChangePassword block)
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "currentPassword": "string (optional)",
  "newPassword": "string"
}
```
**8. Example request**:
```json
{
  "newPassword": "MyNewSecurePassword123!"
}
```
**9. Success response schema**: `ApiResponse<{ success: boolean; message: string }>`
**10. Example success response**:
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Password changed successfully"
  }
}
```
**11. Error responses**:
- `400 Bad Request`: Invalid input length.
- `401 Unauthorized`: Invalid session.
**12. Status codes**: 200, 400, 401.
**13. Validation rules**: newPassword >= 8 chars.
**14. TypeScript request interfaces**: `ChangeTempPasswordInput`
**15. TypeScript response interfaces**: `ApiResponse<{ success: boolean; message: string }>`

### 5. Forgot Password
**1. HTTP Method**: POST
**2. URL**: `/api/auth/forget-password`
**3. Authentication Required?**: No
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Not required
**7. Request body schema**:
```json
{
  "email": "string",
  "redirectTo": "string (URL)"
}
```
**8. Example request**:
```json
{
  "email": "parent@school.com",
  "redirectTo": "http://localhost:3000/reset-password"
}
```
**9. Success response schema**: `{ success: boolean }`
**10. Example success response**: `{ "success": true }`
**11. Error responses**: Always returns success to prevent email enumeration.
**12. Status codes**: 200.
**13. Validation rules**: Email format.
**14. TypeScript request interfaces**: `{ email: string; redirectTo: string; }`
**15. TypeScript response interfaces**: `{ success: boolean }`

### 6. Verify OTP
**1. HTTP Method**: POST
**2. URL**: `/api/auth/verify-email-otp` (Part of emailOTP plugin)
**3. Authentication Required?**: No
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Not required
**7. Request body schema**:
```json
{
  "email": "string",
  "otp": "string",
  "type": "string"
}
```
**8. Example request**:
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "type": "forget-password"
}
```
**9. Success response schema**: `{ success: boolean }`
**10. Example success response**: `{ "success": true }`
**11. Error responses**: `400 Bad Request`: Invalid OTP.
**12. Status codes**: 200, 400.
**13. Validation rules**: OTP must match.
**14. TypeScript request interfaces**: `{ email: string; otp: string; type: string; }`
**15. TypeScript response interfaces**: `{ success: boolean }`

### 7. Reset Password
**1. HTTP Method**: POST
**2. URL**: `/api/auth/reset-password`
**3. Authentication Required?**: No
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Not required
**7. Request body schema**:
```json
{
  "newPassword": "string",
  "token": "string (from email URL, optional if automatically detected from headers)"
}
```
**8. Example request**:
```json
{
  "newPassword": "BrandNewPassword123!",
  "token": "xyz123..."
}
```
**9. Success response schema**: `{ success: boolean }`
**10. Example success response**: `{ "success": true }`
**11. Error responses**: `400 Bad Request`: Invalid or expired token.
**12. Status codes**: 200, 400.
**13. Validation rules**: Valid token required.
**14. TypeScript request interfaces**: `{ newPassword: string; token?: string; }`
**15. TypeScript response interfaces**: `{ success: boolean }`

### 8. Google Login
**1. HTTP Method**: POST
**2. URL**: `/api/auth/sign-in/social`
**3. Authentication Required?**: No
**4. Allowed Roles**: ADMIN only
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "provider": "string"
}
```
**8. Example request**:
```json
{
  "provider": "google"
}
```
**9. Success response schema**: `{ url: string }`
**10. Example success response**: `{ "url": "https://accounts.google.com/..." }`
**11. Error responses**: N/A (Redirects occur).
**12. Status codes**: 200.
**13. Validation rules**: Must be configured Google App.
**14. TypeScript request interfaces**: `{ provider: "google" }`
**15. TypeScript response interfaces**: `{ url: string }`

### 9. 2FA Enable
**1. HTTP Method**: POST
**2. URL**: `/api/auth/two-factor/enable`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "password": "string"
}
```
**8. Example request**:
```json
{
  "password": "MyPassword123"
}
```
**9. Success response schema**: `{ totpURI: string, backupCodes: string[] }`
**10. Example success response**:
```json
{
  "totpURI": "otpauth://totp/...",
  "backupCodes": ["12345", "67890"]
}
```
**11. Error responses**: `400 Bad Request`: Invalid password.
**12. Status codes**: 200, 400.
**13. Validation rules**: Password must be correct.
**14. TypeScript request interfaces**: `{ password: string; }`
**15. TypeScript response interfaces**: `{ totpURI: string; backupCodes: string[]; }`

### 10. 2FA Verify
**1. HTTP Method**: POST
**2. URL**: `/api/auth/two-factor/verify`
**3. Authentication Required?**: Yes (Or during login phase)
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "code": "string"
}
```
**8. Example request**:
```json
{
  "code": "123456"
}
```
**9. Success response schema**: `{ success: boolean }` (or full SessionResponse if during login)
**10. Example success response**: `{ "success": true }`
**11. Error responses**: `400 Bad Request`: Invalid TOTP code.
**12. Status codes**: 200, 400.
**13. Validation rules**: 6 digit code.
**14. TypeScript request interfaces**: `{ code: string; }`
**15. TypeScript response interfaces**: `{ success: boolean } | SessionResponse`

### 11. 2FA Disable
**1. HTTP Method**: POST
**2. URL**: `/api/auth/two-factor/disable`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: Any
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "password": "string"
}
```
**8. Example request**:
```json
{
  "password": "MyPassword123"
}
```
**9. Success response schema**: `{ success: boolean }`
**10. Example success response**: `{ "success": true }`
**11. Error responses**: `400 Bad Request`: Invalid password.
**12. Status codes**: 200, 400.
**13. Validation rules**: Correct password required.
**14. TypeScript request interfaces**: `{ password: string; }`
**15. TypeScript response interfaces**: `{ success: boolean }`

---

## ADMIN ONBOARDING

### 1. Create Teacher
**1. HTTP Method**: POST
**2. URL**: `/api/admin/teachers`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: ADMIN
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "name": "string",
  "email": "string",
  "phoneNumber": "string (optional)"
}
```
**8. Example request**:
```json
{
  "name": "John Doe",
  "email": "johndoe@school.com",
  "phoneNumber": "1234567890"
}
```
**9. Success response schema**: `ApiResponse<Teacher>`
**10. Example success response**:
```json
{
  "success": true,
  "data": {
    "id": "clxyz123",
    "userId": "clabc456",
    "createdAt": "2023-10-01T12:00:00Z",
    "updatedAt": "2023-10-01T12:00:00Z",
    "user": {
      "id": "clabc456",
      "name": "John Doe",
      "email": "johndoe@school.com",
      "role": "TEACHER",
      "status": "ACTIVE"
    }
  }
}
```
**11. Error responses**: 
- `409 Conflict`: User with email already exists.
**12. Status codes**: 201, 400, 401, 403, 409.
**13. Validation rules**: Name >= 2 chars, valid email.
**14. TypeScript request interfaces**: `CreateTeacherInput`
**15. TypeScript response interfaces**: `ApiResponse<Teacher>`

### 2. List Teachers
**1. HTTP Method**: GET
**2. URL**: `/api/admin/teachers`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: ADMIN
**5. Required Headers**: None
**6. Credentials/Cookies**: Required
**7. Request body schema**: None
**8. Example request**: GET request
**9. Success response schema**: `ApiResponse<Teacher[]>`
**10. Example success response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "clxyz123",
      "user": {
        "name": "John Doe",
        "email": "johndoe@school.com"
      }
    }
  ]
}
```
**11. Error responses**: `403 Forbidden` if not ADMIN.
**12. Status codes**: 200, 401, 403.
**13. Validation rules**: N/A
**14. TypeScript request interfaces**: N/A
**15. TypeScript response interfaces**: `ApiResponse<Teacher[]>`

### 3. Create Student
**1. HTTP Method**: POST
**2. URL**: `/api/admin/students`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: ADMIN
**5. Required Headers**: `Content-Type: application/json`
**6. Credentials/Cookies**: Required
**7. Request body schema**:
```json
{
  "name": "string",
  "rollNumber": "string (optional)",
  "sectionId": "string",
  "parents": [
    {
      "name": "string",
      "email": "string",
      "phoneNumber": "string (optional)",
      "relationType": "string (optional)"
    }
  ]
}
```
**8. Example request**:
```json
{
  "name": "Jane Doe",
  "rollNumber": "101A",
  "sectionId": "clxyz123",
  "parents": [
    {
      "name": "Mary Doe",
      "email": "mary@example.com",
      "relationType": "Mother"
    }
  ]
}
```
**9. Success response schema**: `ApiResponse<{ student: Student; linkedParents: any[] }>`
**10. Example success response**:
```json
{
  "success": true,
  "data": {
    "student": {
      "id": "clabc123",
      "name": "Jane Doe",
      "sectionId": "clxyz123"
    },
    "linkedParents": [
      {
        "email": "mary@example.com",
        "isNewAccount": true
      }
    ]
  }
}
```
**11. Error responses**:
- `404 Not Found`: Section not found.
- `409 Conflict`: Parent email already exists as non-PARENT role.
**12. Status codes**: 201, 400, 401, 403, 404, 409.
**13. Validation rules**: At least 1 parent required, max 2.
**14. TypeScript request interfaces**: `CreateStudentInput`
**15. TypeScript response interfaces**: `ApiResponse<{ student: Student; linkedParents: any[] }>`

### 4. List Students
**1. HTTP Method**: GET
**2. URL**: `/api/admin/students`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: ADMIN
**5. Required Headers**: None
**6. Credentials/Cookies**: Required
**7. Request body schema**: None
**8. Example request**: GET request
**9. Success response schema**: `ApiResponse<Student[]>`
**10. Example success response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "clabc123",
      "name": "Jane Doe",
      "sectionId": "clxyz123",
      "section": { "name": "Section A" }
    }
  ]
}
```
**11. Error responses**: `403 Forbidden`
**12. Status codes**: 200, 401, 403.
**13. Validation rules**: N/A
**14. TypeScript request interfaces**: N/A
**15. TypeScript response interfaces**: `ApiResponse<Student[]>`

### 5. List Parents
**1. HTTP Method**: GET
**2. URL**: `/api/admin/parents`
**3. Authentication Required?**: Yes
**4. Allowed Roles**: ADMIN
**5. Required Headers**: None
**6. Credentials/Cookies**: Required
**7. Request body schema**: None
**8. Example request**: GET request
**9. Success response schema**: `ApiResponse<Parent[]>`
**10. Example success response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "clxyz456",
      "userId": "clabc123",
      "user": {
        "name": "Mary Doe",
        "email": "mary@example.com"
      }
    }
  ]
}
```
**11. Error responses**: `403 Forbidden`
**12. Status codes**: 200, 401, 403.
**13. Validation rules**: N/A
**14. TypeScript request interfaces**: N/A
**15. TypeScript response interfaces**: `ApiResponse<Parent[]>`
