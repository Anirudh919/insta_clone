import { Component, inject, output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InsightsService } from '../../services/insights.service';
import { IgIconComponent } from '../ig-icon/ig-icon.component';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'ig-profile-editor',
  imports: [CommonModule, FormsModule, IgIconComponent],
  templateUrl: './ig-profile-editor.component.html',
  styleUrl: './ig-profile-editor.component.css'
})
export class IgProfileEditorComponent implements OnInit {
  readonly service = inject(InsightsService);

  readonly saved = output<string>();
  readonly closed = output<void>();
  readonly statusMessage = output<string>();

  readonly username = signal<string>('');
  readonly displayName = signal<string>('');
  readonly avatar = signal<string>('');
  readonly bio = signal<string>('');
  readonly syncPosts = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly isProcessingAvatar = signal<boolean>(false);

  ngOnInit() {
    const p = this.service.userProfile();
    this.username.set(p.username);
    this.displayName.set(p.displayName);
    this.avatar.set(p.avatar);
    this.bio.set(p.bio);
  }

  async onAvatarFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.statusMessage.emit('Please select a valid image file');
      return;
    }

    this.isProcessingAvatar.set(true);
    try {
      const dataUrl = await this.resizeAvatarToDataUrl(file);
      this.service.saveImageToLocalStorage(`profile_${file.name}`, dataUrl);
      this.avatar.set(dataUrl);
      this.statusMessage.emit('✓ Profile photo loaded & saved to localStorage');
    } catch {
      this.statusMessage.emit('⚠️ Could not read profile image');
    } finally {
      this.isProcessingAvatar.set(false);
      input.value = '';
    }
  }

  private resizeAvatarToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Read error'));
      reader.onload = () => {
        const raw = reader.result as string;
        const img = new Image();
        img.onerror = () => resolve(raw);
        img.onload = () => {
          const maxDim = 512;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(raw);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          resolve(compressed.length < raw.length ? compressed : raw);
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
  }

  selectSavedAvatar(dataUrl: string) {
    this.avatar.set(dataUrl);
  }

  async saveProfile() {
    if (!this.username().trim()) {
      this.statusMessage.emit('Username cannot be empty');
      return;
    }

    this.isSaving.set(true);
    const avatarStr = this.avatar().trim() || '/assets/avatar.jpg';

    // Also upload avatar string to /api/media/upload if it's a new data URI
    if (avatarStr.startsWith('data:image/')) {
      try {
        await firstValueFrom(
          this.service.uploadImageStringToDb({
            imageData: avatarStr,
            filename: `${this.username().trim()}_avatar.jpg`
          })
        );
      } catch {}
    }

    this.service.updateProfile({
      username: this.username().trim(),
      displayName: this.displayName().trim(),
      avatar: avatarStr,
      bio: this.bio(),
      syncPosts: this.syncPosts()
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saved.emit('✓ Profile image & details updated in MongoDB!');
      },
      error: () => {
        this.isSaving.set(false);
        this.saved.emit('✓ Profile saved in localStorage!');
      }
    });
  }
}
