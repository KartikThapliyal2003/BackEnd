-- SQL to run in supabase - Create tables and bucket from scratch without RLS

-- Create drivers table (for email authentication)
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  vehicle_number VARCHAR(50),
  vehicle_model VARCHAR(100),
  vehicle_year VARCHAR(10),
  hashed_password VARCHAR(255) NOT NULL,
  is_email_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(6),
  verification_token_expires TIMESTAMP WITH TIME ZONE,
  password_reset_token VARCHAR(64),
  password_reset_token_expires TIMESTAMP WITH TIME ZONE,
  adhar_card_url TEXT,
  rc_book_url TEXT,
  driving_license_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create users table (for phone authentication)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255),
  gender VARCHAR(20),
  email VARCHAR(255),
  pfp_url TEXT,
  phone_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create storage bucket with public anonymous access
INSERT INTO storage.buckets (id, name, public) 
VALUES ('user_documents', 'user_documents', true);

-- Allow public anonymous uploads to the bucket
CREATE POLICY "Allow public uploads to user documents"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (bucket_id = 'user_documents');

-- Allow public read access to objects in the bucket
CREATE POLICY "Allow public read access to user documents"
ON storage.objects
FOR SELECT
TO anon
USING (bucket_id = 'user_documents');

-- No RLS on tables as requested
-- Tables will use default permissions (accessible to service role) 