# Dela App API Structure

## Setup

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Configure environment variables in a `.env` file:
   ```
   SUPABASE_URL=your_supabase_url
   SUPABASE_KEY=your_supabase_key
   JWT_SECRET=your_jwt_secret
   JWT_EXPIRES_IN=15d
   ```
4. Set up Supabase:
   - Run the SQL scripts in `src/auth/supabase/supabase-schema.sql` in your Supabase project
   - Enable Supabase Auth with Phone provider (requires Twilio integration)
5. Start the server:
   ```
   npm run start:dev
   ```

## API Endpoints

### Driver Authentication (Email-based)

#### Driver Signup

- **Route**: `POST /auth/signup`
- **Description**: Create a new driver account
- **Body**:
  ```json
  {
    "email": "driver@example.com",
    "password": "password123",
    "name": "Driver Name",
    "phone": "+1234567890",
    "address": "123 Main St",
    "vehicleNumber": "ABC123",
    "vehicleModel": "Toyota Camry",
    "vehicleYear": "2020"
  }
  ```
- **Response**: JWT token for the new account

#### Driver Email Verification

- **Route**: `POST /auth/verify-email`
- **Description**: Verify driver's email with OTP
- **Body**:
  ```json
  {
    "email": "driver@example.com",
    "otp": "123456"
  }
  ```
- **Response**: JWT token with verified status

#### Driver Login

- **Route**: `POST /auth/signin`
- **Description**: Log in with driver credentials
- **Body**:
  ```json
  {
    "email": "driver@example.com",
    "password": "password123"
  }
  ```
- **Response**: JWT token

#### Resend Verification Email

- **Route**: `POST /auth/resend-verification/:email`
- **Description**: Resend verification email with OTP
- **Response**: Success message

#### Forgot Password

- **Route**: `POST /auth/forgot-password`
- **Description**: Request password reset for driver
- **Body**:
  ```json
  {
    "email": "driver@example.com"
  }
  ```
- **Response**: Success message

#### Reset Password

- **Route**: `POST /auth/reset-password`
- **Description**: Reset driver password with token
- **Body**:
  ```json
  {
    "token": "reset_token",
    "password": "new_password123"
  }
  ```
- **Response**: Success message

#### Get Driver Profile

- **Route**: `GET /auth/profile`
- **Description**: Get driver profile information
- **Authentication**: JWT required
- **Response**: Driver profile data

#### Update Driver Profile

- **Route**: `PATCH /auth/profile`
- **Description**: Update driver profile information
- **Authentication**: JWT + Email verification required
- **Body**:
  ```json
  {
    "name": "Updated Name",
    "phone": "+9876543210",
    "address": "456 New St"
  }
  ```
- **Response**: Updated driver profile

#### Upload Driver Documents

- **Route**: `POST /auth/upload-documents`
- **Description**: Upload driver's ID documents
- **Authentication**: JWT + Email verification required
- **Body**: Multipart form with files:
  - `adharCard`: Adhar card file
  - `rcBook`: Registration certificate
  - `drivingLicense`: Driving license file
- **Response**: Document URLs

### User Authentication (Phone-based with Supabase/Twilio)

#### User Signup/Login

- **Route**: `POST /users/signup`
- **Description**: Create a new user account or login with phone number
- **Process**: Sends an OTP via Twilio to the provided phone number
- **Body**:
  ```json
  {
    "phone": "+1234567890"
  }
  ```
- **Response**: OTP sent confirmation

#### Verify Phone Number

- **Route**: `POST /users/verify`
- **Description**: Verify phone number with OTP received via SMS
- **Body**:
  ```json
  {
    "phone": "+1234567890",
    "otp": "123456"
  }
  ```
- **Response**: JWT token

#### Get User Profile

- **Route**: `GET /users/profile`
- **Description**: Get user profile information
- **Authentication**: JWT required
- **Response**: User profile data

#### Update User Profile

- **Route**: `PUT /users/profile`
- **Description**: Update user profile information
- **Authentication**: JWT required
- **Body**:
  ```json
  {
    "name": "User Name",
    "gender": "male",
    "email": "user@example.com"
  }
  ```
- **Response**: Updated user profile

#### Upload Profile Picture

- **Route**: `POST /users/profile/upload-picture`
- **Description**: Upload user profile picture
- **Authentication**: JWT required
- **Body**: Multipart form with file:
  - `file`: Profile picture
- **Response**: Profile picture URL

## Data Models

### Drivers

- `id` (UUID): Primary key
- `email` (String): Unique email address
- `name` (String): Name of the driver
- `phone` (String, optional): Phone number
- `address` (String, optional): Address
- `vehicle_number` (String, optional): Vehicle registration number
- `vehicle_model` (String, optional): Vehicle model
- `vehicle_year` (String, optional): Vehicle manufacturing year
- `hashed_password` (String): Encrypted password
- `is_email_verified` (Boolean): Email verification status
- `verification_token` (String, optional): Email verification token
- `verification_token_expires` (Timestamp, optional): Token expiry
- `password_reset_token` (String, optional): Password reset token
- `password_reset_token_expires` (Timestamp, optional): Token expiry
- `adhar_card_url` (String, optional): Adhar card document URL
- `rc_book_url` (String, optional): RC book document URL
- `driving_license_url` (String, optional): Driving license document URL
- `created_at` (Timestamp): Creation timestamp
- `updated_at` (Timestamp): Update timestamp

### Users

- `id` (UUID): Primary key
- `phone` (String): Unique phone number
- `name` (String, optional): Name of the user
- `gender` (String, optional): Gender (male, female, other)
- `email` (String, optional): Email address
- `pfp_url` (String, optional): Profile picture URL
- `phone_verified` (Boolean): Phone verification status
- `created_at` (Timestamp): Creation timestamp
- `updated_at` (Timestamp): Update timestamp
