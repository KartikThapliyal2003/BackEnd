-- SQL commands to be executed in Supabase
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  vehicle_number VARCHAR(50) NOT NULL,
  vehicle_model VARCHAR(100) NOT NULL,
  vehicle_year VARCHAR(10) NOT NULL,
  hashed_password VARCHAR(255) NOT NULL,
  adhar_card_url TEXT,
  rc_book_url TEXT,
  driving_license_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO storage.buckets (id, name, public) 
VALUES ('user_documents', 'user_documents', true);

CREATE POLICY "Allow authenticated users to upload files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'user_documents');

CREATE POLICY "Allow users to read their own documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'user_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_read_own ON users 
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY user_update_own ON users
FOR UPDATE 
TO authenticated
USING (id = auth.uid()); 