# Ride-Sharing Backend API

A secure and scalable backend API for a ride-sharing application built with NestJS, featuring phone-based authentication, driver verification, and document management.

## Features

- 🔐 Secure phone-based authentication with OTP
- 🚗 Driver registration and verification system
- 📄 Document management for drivers
- 🔄 JWT-based authentication with refresh tokens
- 📱 Profile management for users and drivers
- 🔒 Secure file uploads with size and type restrictions
- 🛡️ Rate limiting and security best practices

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: JWT + Phone OTP
- **File Storage**: Supabase Storage
- **API Documentation**: OpenAPI/Swagger
- **Validation**: class-validator, class-transformer
- **Testing**: Jest

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL
- Supabase account
- Twilio account (for OTP)

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/ride-sharing-backend.git
cd ride-sharing-backend
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
cp .env.example .env
```

Edit `.env` with your configuration values.

4. Start the development server:

```bash
npm run start:dev
```

### Environment Variables

Required environment variables (see `.env.example` for all options):

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ridesharing

# JWT
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_secure_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d

# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Twilio (for OTP)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_phone
```

## API Documentation

- [Detailed API Documentation](docs/api-documentation.md)
- [Token System Documentation](docs/token-system.md)

## Project Structure

```
src/
├── auth/                 # Authentication module
│   ├── controllers/     # Route handlers
│   ├── guards/         # Authentication guards
│   ├── services/       # Business logic
│   └── types/          # TypeScript types
├── config/             # Configuration
├── storage/            # File storage
├── phone/              # Phone verification
└── token/              # Token management
```

## Security Features

- Phone number verification via OTP
- JWT-based authentication
- HTTP-only cookies for refresh tokens
- Rate limiting on sensitive endpoints
- File upload restrictions
- Input validation
- CORS protection
- XSS protection

## Development

### Running Tests

```bash
# Unit tests
npm run test

# e2e tests
npm run test:e2e

# Test coverage
npm run test:cov
```

### Code Style

```bash
# Lint
npm run lint

# Format
npm run format
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email support@ridesharing.com or open an issue in the repository.

## Authentication System

The authentication system uses phone OTP verification for both users and drivers, with all routes under the `/auth` prefix. The system implements a secure token-based authentication with refresh tokens for better security and user experience.

### Authentication Flow

1. **Send OTP**

   - Route: `POST /auth/send-otp`
   - Request: `{ phone: string, isDriver?: boolean }`
   - Response: `{ success: boolean, message: string }`
   - Sends OTP to the provided phone number

2. **Verify OTP**

   - Route: `POST /auth/verify-otp`
   - Request: `{ phone: string, otp: string, isDriver?: boolean }`
   - Response: `{ access_token: string, refresh_token: string }`
   - Verifies OTP and returns JWT tokens

3. **Refresh Token**

   - Route: `POST /auth/refresh`
   - Request: `{ refresh_token: string }`
   - Response: `{ access_token: string, refresh_token: string }`
   - Generates new access and refresh tokens

4. **Logout**

   - Route: `POST /auth/logout`
   - Headers: `Authorization: Bearer <access_token>`
   - Request: `{ refresh_token: string }`
   - Response: `{ success: boolean, message: string }`
   - Revokes the provided refresh token

5. **Logout All Devices**
   - Route: `POST /auth/logout-all`
   - Headers: `Authorization: Bearer <access_token>`
   - Response: `{ success: boolean, message: string }`
   - Revokes all refresh tokens for the user

### Token Management

The system uses two types of tokens:

1. **Access Token**

   - Short-lived (15 minutes by default)
   - Used for API authentication
   - Contains user ID, phone, and role (isDriver)
   - Sent in Authorization header: `Bearer <access_token>`

2. **Refresh Token**
   - Long-lived (7 days by default)
   - Used to obtain new access tokens
   - Stored securely in database
   - Can be revoked individually or all at once
   - Sent in request body for refresh endpoint

### Security Features

1. **Token Storage**

   - Refresh tokens are stored in the database
   - Each token has an expiration time
   - Tokens can be revoked
   - One-time use of refresh tokens (new refresh token issued with each refresh)

2. **Token Validation**

   - Access tokens are validated on every protected request
   - Refresh tokens are validated during refresh
   - Expired tokens are automatically rejected
   - Revoked tokens are rejected

3. **Logout Mechanisms**
   - Single device logout (revokes specific refresh token)
   - All devices logout (revokes all refresh tokens)
   - Automatic token expiration

### Protected Routes

All routes except `/auth/send-otp` and `/auth/verify-otp` require authentication:

1. **Profile Management**

   - `GET /auth/profile` - Get user profile
   - `PUT /auth/profile` - Update user profile
   - Requires valid access token

2. **Driver Documents**
   - `POST /auth/driver/documents` - Upload driver documents
   - Requires valid access token and phone verification
   - Additional driver-specific guard

### Environment Variables

Required environment variables for authentication:

```env
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_REFRESH_EXPIRES_IN=7d
```

### Database Schema

The authentication system uses the following tables:

1. **users**

   - `user_id` (UUID, primary key)
   - `phone` (string, unique)
   - `status` (enum: 'active', 'inactive', 'suspended')
   - `created_at` (timestamp)
   - `updated_at` (timestamp)

2. **refresh_tokens**
   - `id` (UUID, primary key)
   - `user_id` (UUID, foreign key to users)
   - `token` (string, unique)
   - `expires_at` (timestamp)
   - `is_revoked` (boolean)
   - `created_at` (timestamp)
   - `updated_at` (timestamp)

### Error Handling

The system handles various error cases:

1. **Authentication Errors**

   - Invalid OTP
   - Expired tokens
   - Revoked tokens
   - Missing tokens
   - Invalid tokens

2. **Authorization Errors**

   - Insufficient permissions
   - Unverified phone numbers
   - Invalid user status

3. **Validation Errors**
   - Invalid phone numbers
   - Invalid OTP format
   - Missing required fields

### Migration Notes

1. **From Previous Version**

   - Removed email-based authentication
   - Consolidated user and driver auth into single system
   - Added refresh token support
   - Updated token expiration times
   - Added new logout endpoints

2. **New Features**

   - Phone OTP verification
   - Refresh token rotation
   - Multi-device support
   - Secure token storage
   - Enhanced logout capabilities

3. **Database Changes**
   - Added refresh_tokens table
   - Updated users table structure
   - Added new indexes for performance
   - Added token revocation support

## Authentication System

The authentication system uses phone OTP verification for both users and drivers. All authentication routes are now unified under the `/auth` prefix.

### Authentication Flow

1. **Send OTP**

   ```http
   POST /auth/send-otp
   Content-Type: application/json

   {
     "phone": "+1234567890"
   }
   ```

   Response:

   ```json
   {
     "message": "OTP sent successfully"
   }
   ```

2. **Verify OTP & Sign Up/Sign In**

   ```http
   POST /auth/verify-otp
   Content-Type: application/json

   {
     "phone": "+1234567890",
     "otp": "123456",
     "isDriver": true  // Optional, defaults to false
   }
   ```

   Response:

   ```json
   {
     "access_token": "jwt_token_here"
   }
   ```

### Profile Management

#### Common Profile Routes (for both Users and Drivers)

1. **Get Profile**

   ```http
   GET /auth/profile
   Authorization: Bearer <jwt_token>
   ```

   Response:

   ```json
   {
     "userId": "uuid",
     "name": "John Doe",
     "phone": "+1234567890",
     "email": "john@example.com",
     "profilePicture": "https://...",
     "status": "active",
     "createdAt": "2024-03-20T..."
   }
   ```

2. **Update Profile**

   ```http
   PUT /auth/profile
   Authorization: Bearer <jwt_token>
   Content-Type: application/json

   {
     "name": "John Doe",
     "email": "john@example.com"
   }
   ```

   Response: Same as Get Profile

3. **Upload Profile Picture**

   ```http
   POST /auth/profile/upload-picture
   Authorization: Bearer <jwt_token>
   Content-Type: multipart/form-data

   file: <image_file>
   ```

   Response:

   ```json
   {
     "url": "https://..."
   }
   ```

### Driver-Specific Routes

1. **Get Driver Profile**

   ```http
   GET /auth/driver/profile
   Authorization: Bearer <jwt_token>
   ```

   Response:

   ```json
   {
     "driverId": "uuid",
     "userId": "uuid",
     "licenseNumber": "DL123456",
     "verificationStatus": "pending",
     "currentLocation": [longitude, latitude],
     "isAvailable": false,
     "totalRides": 0,
     "averageRating": 0.00,
     "licenseDocumentNumber": "DL123456",
     "licenseFilePath": "https://...",
     "licenseExpiryDate": "2025-03-20",
     "insuranceDocumentNumber": "INS123456",
     "insuranceFilePath": "https://...",
     "insuranceExpiryDate": "2025-03-20",
     "registrationDocumentNumber": "REG123456",
     "registrationFilePath": "https://...",
     "registrationExpiryDate": "2025-03-20",
     "adharCardNumber": "123456789012",
     "adharCardFilePath": "https://...",
     "documentsVerificationStatus": "pending",
     "documentsVerifiedBy": null,
     "documentsVerificationDate": null,
     "documentsRejectionReason": null,
     "createdAt": "2024-03-20T...",
     "updatedAt": "2024-03-20T...",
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

2. **Upload Driver Document**

   ```http
   POST /auth/driver/documents
   Authorization: Bearer <jwt_token>
   Content-Type: multipart/form-data

   file: <document_file>
   documentType: "license" | "insurance" | "registration" | "adhar"
   ```

   Response:

   ```json
   {
     "url": "https://..."
   }
   ```

## Migration Notes

The following changes have been made to the authentication system:

1. **Removed Routes**:

   - `/auth/users/signup` → Replaced by `/auth/send-otp` and `/auth/verify-otp`
   - `/auth/users/verify` → Replaced by `/auth/verify-otp`
   - `/auth/users/profile` → Replaced by `/auth/profile`
   - `/auth/users/profile/upload-picture` → Replaced by `/auth/profile/upload-picture`
   - `/auth/drivers/*` → All driver routes consolidated under `/auth/driver/*`

2. **Removed Features**:

   - Email authentication completely removed
   - Password-based authentication removed
   - Email verification removed
   - Password reset functionality removed

3. **New Features**:
   - Unified phone OTP authentication for both users and drivers
   - Common profile management for both users and drivers
   - Driver-specific document management
   - JWT token now includes `isDriver` flag

## Database Schema

The system uses two main tables for authentication:

1. **users** table:

   - Common table for both users and drivers
   - Contains basic profile information
   - Status can be: active, inactive, suspended

2. **drivers** table:
   - Contains driver-specific information
   - References users table via user_id
   - Handles document verification and driver status

## Security

- All routes except `/auth/send-otp` and `/auth/verify-otp` require JWT authentication
- JWT tokens expire after 15 days by default (configurable)
- Phone numbers must be verified via OTP
- Document uploads are stored securely with public URLs
- Profile updates require authentication

## Error Handling

Common error responses:

```json
{
  "statusCode": 401,
  "message": "Invalid OTP"
}
```

```json
{
  "statusCode": 404,
  "message": "User not found"
}
```

```json
{
  "statusCode": 404,
  "message": "Driver profile not found"
}
```

## Environment Variables

Required environment variables:

```env
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=15d
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
STORAGE_BUCKET=user_documents
```
