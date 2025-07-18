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
  "access_token": "eyJhbGciOiJ...", // JWT access token
  "isNewUser": true // Boolean indicating if this is a new user
}
```

**Cookies:**

```
Set-Cookie: refresh_token=eyJhbGciOiJ...; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
```

**Error Responses:**

- `400 Bad Request`: Invalid phone number or OTP format
- `401 Unauthorized`: Invalid OTP
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

### Driver Status Management

#### Set Driver Online Status

```http
POST /auth/set-online-status
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "isOnline": true // true to go online, false to go offline
}
```

**Response:**

```
204 No Content
```

**Error Responses:**
- `400 Bad Request`: Driver account not verified, failed to update online status
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Driver profile not found

---

#### Set Driver Availability Status

```http
POST /auth/set-availability-status
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "isAvailable": true // true to become available, false to become unavailable
}
```

**Response:**

```
204 No Content
```

**Error Responses:**
- `400 Bad Request`: Driver must be online to be available, driver account not verified, failed to update availability status
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Driver profile not found

---

#### Get Driver Status

```http
GET /auth/driver-status
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "is_online": true,
  "is_available": false,
  "verification_status": "verified"
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Driver profile not found

---

#### Get All Online and Available Drivers

```http
GET /auth/online-drivers
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
[
  {
    "driver_id": "uuid",
    "user_id": "uuid",
    "current_location": null,
    "is_online": true,
    "is_available": true,
    "verification_status": "verified",
    "total_rides": 42,
    "average_rating": 4.9,
    "user": {
      "name": "John Doe",
      "phone": "+1234567890"
    },
    "vehicles": [
      {
        "vehicle_id": "uuid",
        "vehicle_type": "cab_economy",
        "make": "Toyota",
        "model": "Etios",
        "license_plate": "KA01AB1234"
      }
    ]
  }
]
```

**Error Responses:**
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Failed to fetch online drivers

---

> **Note:**
> - `is_online` means the driver is logged in and can receive ride requests.
> - `is_available` means the driver is actively accepting rides (a subset of online drivers).
> - A driver must be online to become available.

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
Set-Cookie: refresh_token=eyJhbGciOiJ...; HttpOnly; Secure; SameSite=Strict; Max-Age=604800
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

### User Registration

#### Sign Up

```http
POST /auth/signup
```

**Request Body:**

```json
{
  "phone": "+1234567890", // Phone number in E.164 format (required)
  "name": "John Doe", // Optional
  "email": "john@example.com", // Optional
  "profilePicture": "https://...", // Optional
  "isDriver": false, // Optional
  "address": "123 Main St" // Required if isDriver is true
}
```

**Response:**

```json
{
  "message": "User profile updated successfully"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input or missing required fields
- `404 Not Found`: User not found, please verify phone number first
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
  "isDriver": false, // Optional, indicates if user is a driver
  "licenseNumber": "ABC123", // Optional, updates driver's license number if isDriver is true
  "address": "123 Main St" // Optional, updates driver's address if isDriver is true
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

**Form Data:**

```
file: <image_file>
```

**Response:**

```json
{
  "url": "https://..."
}
```

**Error Responses:**

- `400 Bad Request`: Invalid file format or size
- `401 Unauthorized`: Invalid token
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

### Driver Specific Routes

#### Upload Driver Documents

```http
POST /auth/driver/documents
```

**Headers Required:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**

```
licenseFile: <file>
insuranceFile: <file>
rcFile: <file>
licenseNumber: "ABC123"
licenseExpiryDate: "2025-01-01"
insuranceNumber: "INS123"
insuranceExpiryDate: "2025-01-01"
rcNumber: "RC123"
rcExpiryDate: "2025-01-01"
```

**Response:**

```json
{
  "message": "Documents uploaded successfully",
  "licenseUrl": "https://...",
  "insuranceUrl": "https://...",
  "rcUrl": "https://..."
}
```

**Error Responses:**

- `400 Bad Request`: Invalid file format or missing required fields
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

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
  "driver_id": "uuid",
  "address": "123 Main St",
  "user_id": "uuid",
  "license_number": "ABC123",
  "verification_status": "verified",
  "current_location": null,
  "is_online": true,
  "is_available": false,
  "total_rides": 42,
  "average_rating": 4.9,
  "license_document_number": "ABC123",
  "license_file_path": "https://...",
  "license_expiry_date": "2025-01-01",
  "insurance_document_number": "INS123",
  "insurance_file_path": "https://...",
  "insurance_expiry_date": "2025-01-01",
  "rc_number": "RC123",
  "rc_file_path": "https://...",
  "rc_expiry_date": "2025-01-01",
  "documents_verification_status": "verified",
  "documents_verified_by": "admin",
  "documents_verification_date": "2024-01-01T00:00:00Z",
  "documents_rejection_reason": null,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z",
  "user": {
    "user_id": "uuid",
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profile_picture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver
- `404 Not Found`: User not found
- `500 Internal Server Error`: Server error

## Vehicle Management

All vehicle management routes are prefixed with `/drivers/vehicles`.

### Create Vehicle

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
  "vehicleType": "cab_economy", // Enum: "bike_lite", "bike", "auto", "cab_economy", "cab_premium", "cab_xl"
  "registrationNumber": "KA01AB1234",
  "model": "Swift",
  "make": "Maruti",
  "year": 2020
}
```

**Response:**

```json
{
  "id": "uuid",
  "driverId": "uuid",
  "vehicleType": "cab_economy",
  "registrationNumber": "KA01AB1234",
  "model": "Swift",
  "make": "Maruti",
  "year": 2020,
  "status": "active",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver
- `500 Internal Server Error`: Server error

### Get Vehicles

```http
GET /drivers/vehicles
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
[
  {
    "id": "uuid",
    "driverId": "uuid",
    "vehicleType": "cab_economy",
    "registrationNumber": "KA01AB1234",
    "model": "Swift",
    "make": "Maruti",
    "year": 2020,
    "status": "active",
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver
- `500 Internal Server Error`: Server error

### Update Vehicle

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
  "model": "Dzire", // Optional
  "make": "Maruti", // Optional
  "year": 2021 // Optional
}
```

**Response:**

```json
{
  "id": "uuid",
  "driverId": "uuid",
  "vehicleType": "cab_premium",
  "registrationNumber": "KA01AB1234",
  "model": "Dzire",
  "make": "Maruti",
  "year": 2021,
  "status": "active",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver or doesn't own the vehicle
- `404 Not Found`: Vehicle not found
- `500 Internal Server Error`: Server error

### Delete Vehicle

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
- `403 Forbidden`: User is not a driver or doesn't own the vehicle
- `404 Not Found`: Vehicle not found
- `500 Internal Server Error`: Server error

## Ride Management

All ride management routes are prefixed with `/rides`.

### Book Ride

```http
POST /rides/book
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "pickup_location": {
    "latitude": 12.9716,
    "longitude": 77.5946
  },
  "dropoff_location": {
    "latitude": 13.0827,
    "longitude": 77.509
  },
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "vehicle_type": "cab_economy",
  "promo_code": "WELCOME50" // Optional
}
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "status": "requested",
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Ride Details

```http
GET /rides/:id
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "pickup_time": "2024-01-01T00:10:00Z",
  "dropoff_time": "2024-01-01T00:40:00Z",
  "status": "completed",
  "base_fare": 100,
  "distance_fare": 150,
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:40:00Z",
  "user": {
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
- `403 Forbidden`: User doesn't own the ride
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Get Rides

```http
GET /rides
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
status: requested | accepted | in_progress | completed | cancelled (Optional)
ride_id: uuid (Optional)
```

**Response:**

```json
[
  {
    "ride_id": "uuid",
    "user_id": "uuid",
    "driver_id": "uuid",
    "vehicle_id": "uuid",
    "pickup_location": "12.9716,77.5946",
    "dropoff_location": "13.0827,77.5090",
    "pickup_address": "MG Road, Bengaluru",
    "dropoff_address": "Hebbal, Bengaluru",
    "request_time": "2024-01-01T00:00:00Z",
    "pickup_time": "2024-01-01T00:10:00Z",
    "dropoff_time": "2024-01-01T00:40:00Z",
    "status": "completed",
    "base_fare": 100,
    "distance_fare": 150,
    "total_fare": 250,
    "distance": 15.5,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:40:00Z",
    "user": {
      "name": "John Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "profilePicture": "https://...",
      "status": "active"
    }
  }
]
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Cancel Ride

```http
PUT /rides/:id/cancel
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "reason": "Changed my mind"
}
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "status": "cancelled",
  "cancellation_reason": "Changed my mind",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:05:00Z",
  "user": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User doesn't own the ride or ride cannot be cancelled
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Accept Ride (Driver Only)

```http
PUT /rides/:id/accept
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{}
```

*Note: No request body required. The system will automatically select one of the driver's vehicles.*

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "status": "accepted",
  "base_fare": 100,
  "distance_fare": 150,
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:05:00Z",
  "user": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `400 Bad Request`: Driver not available, driver has no vehicles registered, ride not available, driver already assigned to active ride
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, driver account not verified
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Start Ride (Driver Only)

```http
PUT /rides/:id/start
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "otp": "123456"
}
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "pickup_time": "2024-01-01T00:10:00Z",
  "status": "in_progress",
  "base_fare": 100,
  "distance_fare": 150,
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:10:00Z",
  "user": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `400 Bad Request`: Ride cannot be started at this stage, invalid or expired OTP
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, not authorized to start this ride
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Get Ride OTP (For Testing)

```http
GET /rides/:id/otp
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "otp": "123456"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Not authorized to view this ride OTP
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Get Driver's Today Rides

```http
GET /rides/driver/today
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
status: requested | accepted | in_progress | completed | cancelled (Optional)
```

**Response:**

```json
[
  {
    "ride_id": "uuid",
    "user_id": "uuid",
    "driver_id": "uuid",
    "vehicle_id": "uuid",
    "pickup_location": "12.9716,77.5946",
    "dropoff_location": "13.0827,77.5090",
    "pickup_address": "MG Road, Bengaluru",
    "dropoff_address": "Hebbal, Bengaluru",
    "request_time": "2024-01-01T00:00:00Z",
    "pickup_time": "2024-01-01T00:10:00Z",
    "dropoff_time": "2024-01-01T00:40:00Z",
    "status": "completed",
    "base_fare": 100,
    "distance_fare": 150,
    "total_fare": 250,
    "distance": 15.5,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:40:00Z",
    "user": {
      "name": "John Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "profilePicture": "https://...",
      "status": "active"
    }
  }
]
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Driver's All Rides

```http
GET /rides/driver/all
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
status: requested | accepted | in_progress | completed | cancelled (Optional)
```

**Response:**

```json
[
  {
    "ride_id": "uuid",
    "user_id": "uuid",
    "driver_id": "uuid",
    "vehicle_id": "uuid",
    "pickup_location": "12.9716,77.5946",
    "dropoff_location": "13.0827,77.5090",
    "pickup_address": "MG Road, Bengaluru",
    "dropoff_address": "Hebbal, Bengaluru",
    "request_time": "2024-01-01T00:00:00Z",
    "pickup_time": "2024-01-01T00:10:00Z",
    "dropoff_time": "2024-01-01T00:40:00Z",
    "status": "completed",
    "base_fare": 100,
    "distance_fare": 150,
    "total_fare": 250,
    "distance": 15.5,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:40:00Z",
    "user": {
      "name": "John Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "profilePicture": "https://...",
      "status": "active"
    }
  }
]
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Driver profile not found
- `500 Internal Server Error`: Server error

### Get Available Rides (Driver Only)

```http
GET /rides/driver/available
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
vehicle_type: bike_lite | bike | auto | cab_economy | cab_premium | cab_xl (Optional)
```

**Response:**

```json
[
  {
    "ride_id": "uuid",
    "user_id": "uuid",
    "pickup_location": "12.9716,77.5946",
    "dropoff_location": "13.0827,77.5090",
    "pickup_address": "MG Road, Bengaluru",
    "dropoff_address": "Hebbal, Bengaluru",
    "request_time": "2024-01-01T00:00:00Z",
    "status": "requested",
    "distance": 0,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z",
    "user": {
      "name": "John Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "profilePicture": "https://...",
      "status": "active"
    }
  }
]
```

**Error Responses:**

- `400 Bad Request`: Driver not available, driver already assigned to active ride, driver does not have vehicle of specified type
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, driver account not verified
- `500 Internal Server Error`: Server error

### Get Driver's Current Ride

```http
GET /rides/driver/current
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "pickup_time": "2024-01-01T00:10:00Z",
  "status": "in_progress",
  "base_fare": 100,
  "distance_fare": 150,
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:10:00Z",
  "user": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Response when no active ride:**

```json
null
```

**Error Responses:**

- `400 Bad Request`: Failed to fetch driver current ride
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, driver profile not found
- `500 Internal Server Error`: Server error

### Generate Early End OTP (Driver Only)

```http
POST /rides/:id/early-end-otp
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "otp": "123456"
}
```

**Error Responses:**

- `400 Bad Request`: Early end OTP can only be generated for rides in progress
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, not authorized to generate early end OTP for this ride
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Get Early End OTP (Driver Only)

```http
GET /rides/:id/early-end-otp
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "otp": "123456"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, not authorized to view early end OTP for this ride
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Complete Ride (Driver Only)

```http
PUT /rides/:id/complete
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "early_end_otp": "123456" // Optional, required if early end OTP was generated
}
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "12.9716,77.5946",
  "dropoff_location": "13.0827,77.5090",
  "pickup_address": "MG Road, Bengaluru",
  "dropoff_address": "Hebbal, Bengaluru",
  "request_time": "2024-01-01T00:00:00Z",
  "pickup_time": "2024-01-01T00:10:00Z",
  "dropoff_time": "2024-01-01T00:40:00Z",
  "status": "completed",
  "base_fare": 100,
  "distance_fare": 150,
  "total_fare": 250,
  "distance": 15.5,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:40:00Z",
  "user": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com",
    "profilePicture": "https://...",
    "status": "active"
  }
}
```

**Error Responses:**

- `400 Bad Request`: Ride cannot be completed at this stage, Early end OTP is required to complete this ride, Invalid or expired early end OTP
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: User is not a driver, not authorized to complete this ride
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

## Maps API

All maps routes are prefixed with `/maps`.

### Place Autocomplete

```http
GET /maps/places/autocomplete
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
input: "MG Road" (required)
sessionToken: "unique-session-token" (optional)
```

**Response:**

```json
[
  {
    "description": "MG Road, Bengaluru, Karnataka, India",
    "place_id": "ChIJbU60yXAWrjsR4E9-UejD3_g",
    "structured_formatting": {
      "main_text": "MG Road",
      "secondary_text": "Bengaluru, Karnataka, India"
    }
  }
]
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Geocode

```http
GET /maps/geocode
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
address: "MG Road, Bengaluru" (required)
```

**Response:**

```json
{
  "latitude": 12.9716,
  "longitude": 77.5946
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Place Details

```http
GET /maps/place/details
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
placeId: "ChIJbU60yXAWrjsR4E9-UejD3_g" (required)
```

**Response:**

```json
{
  "address": "MG Road, Bengaluru, Karnataka, India",
  "coordinates": {
    "latitude": 12.9716,
    "longitude": 77.5946
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Directions

```http
GET /maps/directions
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
origin[latitude]: 12.9716
origin[longitude]: 77.5946
destination[latitude]: 13.0827
destination[longitude]: 77.5090
```

**Response:**

```json
{
  "distance": {
    "text": "15.5 km",
    "value": 15500
  },
  "duration": {
    "text": "30 mins",
    "value": 1800
  },
  "polyline": "encoded_polyline_string",
  "coordinates": [
    {
      "latitude": 12.9716,
      "longitude": 77.5946
    },
    {
      "latitude": 13.0827,
      "longitude": 77.509
    }
  ],
  "fares": {
    "cab_economy": {
      "estimated_fare": 250,
      "fare_breakdown": {
        "base_fare": 100,
        "distance_fare": 150,
        "minimum_fare": 100
      }
    },
    "cab_premium": {
      "estimated_fare": 350,
      "fare_breakdown": {
        "base_fare": 150,
        "distance_fare": 200,
        "minimum_fare": 150
      }
    }
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error