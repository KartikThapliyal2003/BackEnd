import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class StorageService {
  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async uploadFile(
    file: Express.Multer.File,
    bucket: string,
    path: string,
  ): Promise<string> {
    const { data, error } = await this.supabaseService
      .getClient()
      .storage.from(bucket)
      .upload(path, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (error) {
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    const {
      data: { publicUrl },
    } = this.supabaseService
      .getClient()
      .storage.from(bucket)
      .getPublicUrl(path);

    return publicUrl;
  }

  async deleteFile(bucket: string, path: string): Promise<void> {
    const { error } = await this.supabaseService
      .getClient()
      .storage.from(bucket)
      .remove([path]);

    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  async deleteFolder(bucket: string, folderPath: string): Promise<void> {
    // List all files in the folder
    const { data: files, error: listError } = await this.supabaseService
      .getClient()
      .storage.from(bucket)
      .list(folderPath);

    console.log("files", files);

    if (listError) {
      throw new Error(`Failed to list files in folder: ${listError.message}`);
    }

    if (files && files.length > 0) {
      // Delete all files in the folder
      const filePaths = files.map(file => `${folderPath}${file.name}`);
      console.log(`Deleting ${filePaths.length} files from folder: ${folderPath}`);
      console.log(`Files to delete: ${filePaths.join(', ')}`);
      
      const { data: deleteData, error: deleteError } = await this.supabaseService
        .getClient()
        .storage.from(bucket)
        .remove([folderPath]);
      
      console.log("Delete Data: ", deleteData)

      if (deleteError) {
        throw new Error(`Failed to delete folder contents: ${deleteError.message}`);
      }
      
      console.log(`Successfully deleted ${filePaths.length} files from folder: ${folderPath}`);
    } else {
      console.log(`No files found in folder: ${folderPath}`);
    }
  }
}
