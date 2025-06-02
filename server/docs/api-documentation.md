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
  "driver_id": "uuid",
  "address": "123 Main St",
  "user_id": "uuid",
  "license_number": "DL123456",
  "verification_status": "pending",
  "current_location": {
    "latitude": 12.34,
    "longitude": 56.78
  },
  "is_available": false,
  "total_rides": 0,
  "average_rating": 0,
  "license_document_number": "DL123456",
  "license_file_path": "https://...",
  "license_expiry_date": "2025-01-01",
  "insurance_document_number": "INS123456",
  "insurance_file_path": "https://...",
  "insurance_expiry_date": "2025-01-01",
  "rc_number": "REG123456",
  "rc_file_path": "https://...",
  "rc_expiry_date": "2025-01-01",
  "documents_verification_status": "pending",
  "documents_verified_by": null,
  "documents_verification_date": null,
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
- `404 Not Found`: Driver profile not found
- `500 Internal Server Error`: Server error

#### Upload Driver Documents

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
licenseFile: <file> // License file (optional if already uploaded)
insuranceFile: <file> // Insurance file (optional if already uploaded)
rcFile: <file> // RC file (optional if already uploaded)
licenseNumber: "DL123456" // License number
licenseExpiryDate: "2025-01-01" // License expiry date
insuranceNumber: "INS123456" // Insurance number
insuranceExpiryDate: "2025-01-01" // Insurance expiry date
rcNumber: "RC123456" // RC number
rcExpiryDate: "2025-01-01" // RC expiry date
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
  "isDriver": false, // Optional, must be true only if user is already registered as a driver
  "address": "123 Main St" // Optional, required if isDriver is true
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

## Vehicle Management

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
  "vehicleType": "cab_economy", // Vehicle type
  "registrationNumber": "KA01AB1234", // License plate number
  "model": "Swift Dzire", // Vehicle model
  "make": "Maruti Suzuki", // Vehicle make/manufacturer
  "year": 2023 // Vehicle year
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
  "createdAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Only drivers can add vehicles
- `404 Not Found`: Driver not found
- `409 Conflict`: License plate number already exists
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
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Only drivers can view vehicles
- `404 Not Found`: Driver not found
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
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Invalid token
- `403 Forbidden`: Only drivers can update vehicles or Not authorized to update this vehicle
- `404 Not Found`: Vehicle not found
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
- `403 Forbidden`: Only drivers can delete vehicles or Not authorized to delete this vehicle
- `404 Not Found`: Vehicle not found
- `500 Internal Server Error`: Server error

## Ride Management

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
    "lat": 12.9716,
    "lng": 77.5946
  },
  "dropoff_location": {
    "lat": 13.0827,
    "lng": 77.5877
  },
  "vehicle_type": "cab_economy",
  "promo_code": "WELCOME50" // Optional
}
```

**Response:**

```json
{
  "ride_id": "uuid",
  "user_id": "uuid",
  "driver_id": "uuid",
  "vehicle_id": "uuid",
  "pickup_location": "(12.9716,77.5946)",
  "dropoff_location": "(13.0827,77.5877)",
  "request_time": "2024-01-01T00:00:00Z",
  "status": "requested",
  "distance": 15.3,
  "base_fare": 50.0,
  "distance_fare": 200.5,
  "total_fare": 250.5,
  "promo_code_id": "uuid"
}
```

**Error Responses:**

- `400 Bad Request`: Invalid input data, vehicle type, or no available drivers
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Ride Details

```http
GET /rides/:ride_id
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
  "pickup_location": "(12.9716,77.5946)",
  "dropoff_location": "(13.0827,77.5877)",
  "request_time": "2024-01-01T00:00:00Z",
  "pickup_time": "2024-01-01T00:05:00Z",
  "dropoff_time": "2024-01-01T00:45:00Z",
  "status": "completed",
  "distance": 15.3,
  "base_fare": 50.0,
  "distance_fare": 200.5,
  "total_fare": 250.5,
  "promo_code_id": "uuid",
  "users": {
    "name": "John Doe",
    "phone": "+1234567890"
  },
  "drivers": {
    "user_id": "uuid",
    "users": {
      "name": "Driver Name",
      "phone": "+1987654321"
    },
    "current_location": "(12.9716,77.5946)"
  },
  "vehicles": {
    "make": "Maruti Suzuki",
    "model": "Swift Dzire",
    "license_plate": "KA01AB1234",
    "vehicle_type": "cab_economy"
  }
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `404 Not Found`: Ride not found
- `500 Internal Server Error`: Server error

### Cancel Ride

```http
PUT /rides/:ride_id/cancel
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
  "status": "cancelled",
  "cancellation_reason": "Changed my mind",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

**Error Responses:**

- `401 Unauthorized`: Invalid token
- `404 Not Found`: Ride not found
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

## Maps API

All maps endpoints require authentication.

### Get Place Suggestions

```http
GET /maps/places/autocomplete
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
input: string           // Search text
sessionToken?: string   // Optional session token for billing optimization
```

**Response:**

```json
[
  {
    "description": "Koramangala, Bengaluru, Karnataka, India",
    "place_id": "ChIJLfyY2E4UrjsRVq4AjI7zgRY",
    "structured_formatting": {
      "main_text": "Koramangala",
      "secondary_text": "Bengaluru, Karnataka, India"
    }
  }
]
```

**Error Responses:**

- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Coordinates from Address

```http
GET /maps/geocode
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
address: string        // Address to geocode
```

**Response:**

```json
{
  "latitude": 12.9279,
  "longitude": 77.6271
}
```

**Error Responses:**

- `400 Bad Request`: Invalid address
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Place Details

```http
GET /maps/place/details
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
placeId: string       // Google Place ID
```

**Response:**

```json
{
  "address": "Koramangala, Bengaluru, Karnataka 560034, India",
  "coordinates": {
    "latitude": 12.9279,
    "longitude": 77.6271
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid place ID
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error

### Get Route Details

```http
GET /maps/directions
```

**Headers Required:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

```
origin[latitude]: number     // Origin latitude
origin[longitude]: number    // Origin longitude
destination[latitude]: number    // Destination latitude
destination[longitude]: number   // Destination longitude
```

**Response:**

```json
{
  "distance": {
    "text": "8.2 km",
    "value": 8200
  },
  "duration": {
    "text": "25 mins",
    "value": 1500
  },
  "polyline": "encoded_polyline_string",
  "coordinates": [
    {
      "latitude": 12.9279,
      "longitude": 77.6271
    }
    // ... more coordinates for the route
  ],
  "fares": {
    "bike_lite": {
      "estimated_fare": 120.5,
      "fare_breakdown": {
        "base_fare": 30.0,
        "distance_fare": 90.5,
        "minimum_fare": 50.0
      }
    },
    "bike": {
      "estimated_fare": 150.5,
      "fare_breakdown": {
        "base_fare": 40.0,
        "distance_fare": 110.5,
        "minimum_fare": 60.0
      }
    },
    "auto": {
      "estimated_fare": 180.5,
      "fare_breakdown": {
        "base_fare": 50.0,
        "distance_fare": 130.5,
        "minimum_fare": 70.0
      }
    },
    "cab_economy": {
      "estimated_fare": 250.5,
      "fare_breakdown": {
        "base_fare": 60.0,
        "distance_fare": 190.5,
        "minimum_fare": 100.0
      }
    },
    "cab_premium": {
      "estimated_fare": 350.5,
      "fare_breakdown": {
        "base_fare": 80.0,
        "distance_fare": 270.5,
        "minimum_fare": 150.0
      }
    },
    "cab_xl": {
      "estimated_fare": 450.5,
      "fare_breakdown": {
        "base_fare": 100.0,
        "distance_fare": 350.5,
        "minimum_fare": 200.0
      }
    }
  }
}
```

**Error Responses:**

- `400 Bad Request`: Invalid coordinates or Failed to get route details
- `401 Unauthorized`: Invalid token
- `500 Internal Server Error`: Server error
