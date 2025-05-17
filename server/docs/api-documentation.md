# API Documentation

## Authentication Routes

All authentication routes are prefixed with `/auth`.

### Phone Authentication

#### Send OTP

```http
POST /auth/send-otp
```

**Request Body:**

```json
{
  "phone": "+1234567890" // Phone number in E.164 format
}
```

**Response:**

```json
{
  "message": "OTP sent successfully"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid phone number format
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Failed to send OTP

#### Verify OTP

```http
POST /auth/verify-otp
```

**Request Body:**

```json
{
  "phone": "+1234567890", // Phone number in E.164 format
  "otp": "123456", // 6-digit OTP
  "isDriver": false // Optional: true if registering as a driver
}
```

**Response:**

```json
{
  "access_token": "eyJhbGciOiJ..." // JWT access token
}
```

**Cookies:**

```
Set-Cookie: refresh_token=eyJhbGciOiJ...; HttpOnly; Secure; SameSite=Strict; Path=/auth; Max-Age=604800
```

**Error Responses:**

- `400 Bad Request`: Invalid phone number or OTP format
- `401 Unauthorized`: Invalid OTP
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

### Token Management

#### Refresh Token

```http
POST /auth/refresh
```

**Cookies Required:**

```
Cookie: refresh_token=eyJhbGciOiJ...
```

**Response:**

```json
{
  "access_token": "eyJhbGciOiJ..." // New JWT access token
}
```

**Cookies:**

```
Set-Cookie: refresh_token=eyJhbGciOiJ...; HttpOnly; Secure; SameSite=Strict; Path=/auth; Max-Age=604800
```

**Error Responses:**

- `400 Bad Request`: No refresh token provided
- `401 Unauthorized`: Invalid or expired refresh token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

#### Logout

```http
POST /auth/logout
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Cookies Required:**

```
Cookie: refresh_token=eyJhbGciOiJ...
```

**Response:**

```json
{
  "message": "Logged out successfully"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token or no refresh token provided
- `500 Internal Server Error`: Server error

#### Logout All Devices

```http
POST /auth/logout-all
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "message": "Logged out from all devices"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Profile Management

#### Get Profile

```http
GET /auth/profile
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "userId": "uuid",
  "name": "John Doe",
  "phone": "+1234567890",
  "email": "john@example.com",
  "profilePicture": "https://...",
  "status": "active",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

#### Update Profile

```http
POST /auth/profile
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "name": "John Doe", // Optional
  "email": "john@example.com", // Optional
  "address": "123 Main St", // Optional, required if isDriver is true
  "isDriver": false // Optional, indicates if user is a driver
}
```

**Response:**

```json
{
  "userId": "uuid",
  "name": "John Doe",
  "phone": "+1234567890",
  "email": "john@example.com",
  "profilePicture": "https://...",
  "status": "active",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

#### Upload Profile Picture

```http
POST /auth/profile/picture
```

**Headers Required:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request Body:**

```
file: <image_file>  // Max size: 5MB, Allowed types: jpg, jpeg, png
```

**Response:**

```json
{
  "url": "https://..." // URL of uploaded image
}
```

**Error Responses:**

- `400 Bad Request`: Invalid file type or size
- `401 Unauthorized`: Invalid token
- `413 Payload Too Large`: File too large
- `500 Internal Server Error`: Upload failed

### Driver Management

#### Get Driver Profile

```http
GET /auth/driver-profile
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "driverId": "uuid",
  "userId": "uuid",
  "address": "123 Main St",
  "licenseNumber": "DL123456",
  "verificationStatus": "pending",
  "currentLocation": {
    "latitude": 12.34,
    "longitude": 56.78
  },
  "isAvailable": false,
  "totalRides": 0,
  "averageRating": 0,
  "licenseDocumentNumber": "DL123456",
  "licenseFilePath": "https://...",
  "licenseExpiryDate": "2025-01-01",
  "insuranceDocumentNumber": "INS123456",
  "insuranceFilePath": "https://...",
  "insuranceExpiryDate": "2025-01-01",
  "registrationDocumentNumber": "REG123456",
  "registrationFilePath": "https://...",
  "registrationExpiryDate": "2025-01-01",
  "adharCardNumber": "123456789012",
  "adharCardFilePath": "https://...",
  "documentsVerificationStatus": "pending",
  "documentsVerifiedBy": null,
  "documentsVerificationDate": null,
  "documentsRejectionReason": null,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "user": {
    "userId": "uuid",
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `404 Not Found`: Driver profile not found
- `500 Internal Server Error`: Server error

#### Upload Driver Document

```http
POST /auth/driver/documents
```

**Headers Required:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request Body:**

```
file: <document_file>  // Max size: 5MB, Allowed types: pdf, jpg, jpeg, png
documentType: "license" | "insurance" | "registration" | "adhar"
```

**Response:**

```json
{
  "url": "https://..." // URL of uploaded document
}
```

**Error Responses:**

- `400 Bad Request`: Invalid file type, size, or document type
- `401 Unauthorized`: Invalid token
- `404 Not Found`: Driver profile not found
- `413 Payload Too Large`: File too large
- `500 Internal Server Error`: Upload failed

### User Registration

#### Sign Up

```http
POST /auth/signup
```

**Request Body:**

```json
{
  "phone": "+1234567890", // Required: Must be a verified phone number
  "name": "John Doe", // Optional
  "email": "john@example.com", // Optional
  "profilePicture": "https://...", // Optional
  "isDriver": false // Optional, must be true only if user is already registered as a driver
}
```

**Response:**

```json
{
  "message": "User profile updated successfully"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `404 Not Found`: User not found (phone number not verified) or Driver profile not found (if isDriver is true)
- `500 Internal Server Error`: Server error

**Notes:**

- This endpoint only updates existing users who have already verified their phone number
- If the phone number is not found, the user must first verify their phone number using the OTP system
- If `isDriver` is true, the user must already have a driver profile
- New user registration is handled through the OTP verification process

## Authentication Flow

### User Authentication

1. User requests OTP via `/auth/send-otp`
2. User verifies OTP via `/auth/verify-otp`
3. Server returns access token and sets refresh token cookie
4. Client stores access token in memory
5. Client includes access token in Authorization header for subsequent requests
6. When access token expires, client uses refresh token to get new access token

### Driver Authentication

1. Same as user authentication
2. Additional step: Set `isDriver: true` in verify OTP request
3. Server creates driver profile
4. Driver must upload required documents
5. Documents are verified by admin

## Security

### Token Security

- Access tokens are short-lived (15 minutes)
- Refresh tokens are long-lived (7 days)
- Refresh tokens are stored in HTTP-only cookies
- Access tokens are stored in memory only
- Tokens can be revoked
- All tokens are JWTs with proper signatures

### Rate Limiting

- OTP requests are rate-limited
- Token refresh is rate-limited
- Failed attempts are tracked

### File Upload Security

- File size limits (5MB)
- Allowed file types only
- Files are stored securely
- URLs are signed and temporary

## Error Codes

### Common Error Codes

- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Invalid or expired token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `413 Payload Too Large`: File too large
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

### Error Response Format

```json
{
  "statusCode": 400,
  "message": "Error message",
  "error": "Bad Request"
}
```

## Environment Variables

Required environment variables:

```env
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_secure_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d
```

## Database Schema

### Users Table

```sql
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255),           -- Nullable
    email VARCHAR(255) UNIQUE,   -- Nullable
    phone VARCHAR(20) UNIQUE NOT NULL,
    profile_picture TEXT,        -- Nullable
    status VARCHAR(20) CHECK (status IN ('active', 'inactive', 'suspended')) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Drivers Table

```sql
CREATE TABLE drivers (
    driver_id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(user_id),
    license_number VARCHAR(50),
    residential_address TEXT,
    verification_status VARCHAR(20) DEFAULT 'pending',
    current_location POINT,
    is_available BOOLEAN DEFAULT false,
    total_rides INTEGER DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0,
    license_document_number VARCHAR(50),
    license_file_path VARCHAR(255),
    license_expiry_date DATE,
    insurance_document_number VARCHAR(50),
    insurance_file_path VARCHAR(255),
    insurance_expiry_date DATE,
    registration_document_number VARCHAR(50),
    registration_file_path VARCHAR(255),
    registration_expiry_date DATE,
    adhar_card_number VARCHAR(12),
    adhar_card_file_path VARCHAR(255),
    documents_verification_status VARCHAR(20) DEFAULT 'pending',
    documents_verified_by UUID,
    documents_verification_date TIMESTAMP,
    documents_rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Vehicle Types Table

````sql
CREATE TABLE vehicle_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    base_fare DECIMAL(10,2) NOT NULL,
    per_km_rate DECIMAL(10,2) NOT NULL,
    per_minute_rate DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert default vehicle types
INSERT INTO vehicle_types (name, description, base_fare, per_km_rate, per_minute_rate) VALUES
    ('bike_lite', 'Light motorcycle for short trips', 20.00, 5.00, 0.50),
    ('bike', 'Standard motorcycle', 25.00, 6.00, 0.60),
    ('auto', 'Three-wheeler auto rickshaw', 30.00, 8.00, 0.70),
    ('cab_economy', 'Economy sedan', 40.00, 12.00, 1.00),
    ('cab_premium', 'Premium sedan', 50.00, 15.00, 1.20),
    ('cab_xl', 'Large vehicle for 6+ passengers', 60.00, 18.00, 1.50);

### Vehicles Table
```sql
CREATE TABLE vehicles (
    id UUID PRIMARY KEY,
    driver_id UUID REFERENCES drivers(driver_id),
    vehicle_type_id INTEGER REFERENCES vehicle_types(id),
    registration_number VARCHAR(20) UNIQUE NOT NULL,
    model VARCHAR(100) NOT NULL,
    make VARCHAR(100) NOT NULL,
    year INTEGER NOT NULL,
    color VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    verification_status VARCHAR(20) DEFAULT 'pending',
    verification_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
````

### Refresh Tokens Table

```sql
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(user_id),
    token VARCHAR(255) UNIQUE,
    expires_at TIMESTAMP,
    is_revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Vehicle Management

#### Create Vehicle

```http
POST /drivers/vehicles
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "vehicleType": "cab_economy", // One of: bike_lite, bike, auto, cab_economy, cab_premium, cab_xl
  "registrationNumber": "KA01AB1234",
  "model": "Swift Dzire",
  "make": "Maruti Suzuki",
  "year": 2023
}
```

**Response:**

```json
{
  "id": "uuid",
  "driverId": "uuid",
  "vehicleType": "cab_economy",
  "registrationNumber": "KA01AB1234",
  "model": "Swift Dzire",
  "make": "Maruti Suzuki",
  "year": 2023,
  "isActive": true,
  "verificationStatus": "pending",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a driver
- `404 Not Found`: Driver not found or Invalid vehicle type
- `409 Conflict`: Registration number already exists
- `500 Internal Server Error`: Server error

#### Get Vehicles

```http
GET /drivers/vehicles
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "vehicles": [
    {
      "id": "uuid",
      "driverId": "uuid",
      "vehicleType": "cab_economy",
      "registrationNumber": "KA01AB1234",
      "model": "Swift Dzire",
      "make": "Maruti Suzuki",
      "year": 2023,
      "isActive": true,
      "verificationStatus": "pending",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a driver
- `500 Internal Server Error`: Server error

#### Update Vehicle

```http
PUT /drivers/vehicles/:id
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "vehicleType": "cab_premium", // Optional
  "model": "Creta", // Optional
  "make": "Hyundai", // Optional
  "year": 2024 // Optional
}
```

**Response:**

```json
{
  "id": "uuid",
  "driverId": "uuid",
  "vehicleType": "cab_premium",
  "registrationNumber": "KA01AB1234",
  "model": "Creta",
  "make": "Hyundai",
  "year": 2024,
  "isActive": true,
  "verificationStatus": "pending",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a driver or not authorized to update this vehicle
- `404 Not Found`: Vehicle not found or Invalid vehicle type
- `500 Internal Server Error`: Server error

#### Delete Vehicle

```http
DELETE /drivers/vehicles/:id
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "message": "Vehicle deleted successfully"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not a driver or not authorized to delete this vehicle
- `404 Not Found`: Vehicle not found
- `500 Internal Server Error`: Server error

## Authentication System

### User Registration

#### Sign Up (Update Profile)

```http
POST /auth/signup
Content-Type: application/json

{
  "phone": "+1234567890",        // Required: Must be a verified phone number
  "name": "John Doe",           // Optional
  "email": "john@example.com",  // Optional
  "profilePicture": "https://...", // Optional
  "isDriver": false            // Optional, must be true only if user is already registered as a driver
}
```

**Response:**

```json
{
  "message": "User profile updated successfully"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `404 Not Found`: User not found (phone number not verified) or Driver profile not found (if isDriver is true)
- `500 Internal Server Error`: Server error

**Notes:**

- This endpoint only updates existing users who have already verified their phone number
- If the phone number is not found, the user must first verify their phone number using the OTP system
- If `isDriver` is true, the user must already have a driver profile
- New user registration is handled through the OTP verification process
