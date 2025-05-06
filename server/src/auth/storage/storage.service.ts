import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class StorageService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async uploadFile(
    file: Express.Multer.File,
    userId: string,
    documentType: string,
  ): Promise<string> {
    const fileExt = path.extname(file.originalname);
    const fileName = `${userId}/${documentType}_${crypto.randomUUID()}${fileExt}`;

    const { data, error } = await this.supabaseService
      .getClient()
      .storage.from('user_documents')
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
      });

    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }

    const { data: urlData } = this.supabaseService
      .getClient()
      .storage.from('user_documents')
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  }
}
