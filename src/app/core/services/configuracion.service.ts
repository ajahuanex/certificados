import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ConfiguracionService {
  private readonly STORAGE_KEY_MAX_FILE_SIZE = 'sys_max_file_size_mb';
  
  // Límite por defecto de subida en MB (20MB)
  readonly maxFileUploadMB = signal<number>(this.loadMaxFileSizeMB());

  private loadMaxFileSizeMB(): number {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY_MAX_FILE_SIZE);
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val > 0) {
          return val;
        }
      }
    } catch (e) {}
    return 20; // 20 MB por defecto
  }

  setMaxFileSizeMB(mb: number): void {
    if (mb > 0) {
      this.maxFileUploadMB.set(mb);
      try {
        localStorage.setItem(this.STORAGE_KEY_MAX_FILE_SIZE, mb.toString());
      } catch (e) {}
    }
  }

  getMaxFileSizeBytes(): number {
    return this.maxFileUploadMB() * 1024 * 1024;
  }
}
