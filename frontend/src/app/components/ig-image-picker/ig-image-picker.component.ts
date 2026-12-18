import { Component, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InsightsService } from '../../services/insights.service';
import { IgIconComponent } from '../ig-icon/ig-icon.component';
import { LocalImageItem, UploadedMediaItem } from '../../models/insights.model';

export interface SelectedImagePayload {
  thumbnailUrl: string;
  videoUrl: string;
  imageString: string;
  imageName: string;
  mediaId?: string;
}

@Component({
  selector: 'ig-image-picker',
  imports: [CommonModule, FormsModule, IgIconComponent],
  templateUrl: './ig-image-picker.component.html',
  styleUrl: './ig-image-picker.component.css'
})
export class IgImagePickerComponent {
  readonly service = inject(InsightsService);

  readonly selectedUrl = input<string>('');
  readonly selectedImageName = input<string>('');
  readonly selectedMediaId = input<string>('');

  readonly imageChange = output<SelectedImagePayload>();
  readonly statusMessage = output<string>();

  readonly sourceTab = signal<'local' | 'db' | 'presets'>('local');
  readonly isProcessing = signal<boolean>(false);
  readonly isUploading = signal<boolean>(false);
  readonly isRenaming = signal<boolean>(false);
  readonly showStringPreview = signal<boolean>(false);
  readonly activeLocalId = signal<string | null>(null);
  readonly editableImageName = signal<string>('');

  readonly presets = [
    { label: 'Gym', thumb: '/assets/gym_reel_video.jpg', video: '/assets/gym_reel_video.jpg' },
    { label: 'Snow', thumb: '/assets/reel_thumb.jpg', video: '/assets/reel_video.jpg' },
    {
      label: 'Tech',
      thumb: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=400&auto=format&fit=crop',
      video: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=800&auto=format&fit=crop'
    },
    {
      label: 'Tokyo',
      thumb: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop',
      video: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop'
    }
  ];

  constructor() {
    effect(() => {
      const incomingName = this.selectedImageName();
      if (incomingName !== undefined) {
        this.editableImageName.set(incomingName);
      }
    });
  }

  async onFileSelected(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.statusMessage.emit('Please select a valid image file (PNG, JPG, WEBP)');
      return;
    }

    this.isProcessing.set(true);
    try {
      const dataUrl = await this.convertFileToOptimizedDataUrl(file);
      const saved = this.service.saveImageToLocalStorage(file.name, dataUrl);
      this.activeLocalId.set(saved.id);
      this.editableImageName.set(saved.name);
      this.sourceTab.set('local');

      this.imageChange.emit({
        thumbnailUrl: dataUrl,
        videoUrl: dataUrl,
        imageString: dataUrl,
        imageName: saved.name,
        mediaId: saved.uploadedMediaId || ''
      });
      this.statusMessage.emit(`✓ Image "${saved.name}" saved to localStorage (${this.formatKb(dataUrl.length)})`);
    } catch {
      this.statusMessage.emit('⚠️ Failed to process selected image');
    } finally {
      this.isProcessing.set(false);
      inputEl.value = '';
    }
  }

  private convertFileToOptimizedDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('File read error'));
      reader.onload = () => {
        const rawResult = reader.result as string;
        if (rawResult.length < 220 * 1024) {
          resolve(rawResult);
          return;
        }

        const img = new Image();
        img.onerror = () => resolve(rawResult);
        img.onload = () => {
          const maxDim = 1080;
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
            resolve(rawResult);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          resolve(compressed.length < rawResult.length ? compressed : rawResult);
        };
        img.src = rawResult;
      };
      reader.readAsDataURL(file);
    });
  }

  selectLocalImage(item: LocalImageItem) {
    this.activeLocalId.set(item.id);
    this.editableImageName.set(item.name);
    this.imageChange.emit({
      thumbnailUrl: item.dataUrl,
      videoUrl: item.dataUrl,
      imageString: item.dataUrl,
      imageName: item.name,
      mediaId: item.uploadedMediaId || ''
    });
  }

  removeLocalImage(event: Event, item: LocalImageItem) {
    event.stopPropagation();
    this.service.removeLocalImage(item.id);
    if (this.activeLocalId() === item.id) {
      this.activeLocalId.set(null);
    }
    this.statusMessage.emit('Removed image from localStorage');
  }

  selectDbMedia(media: UploadedMediaItem) {
    this.activeLocalId.set(null);
    this.editableImageName.set(media.filename);
    this.imageChange.emit({
      thumbnailUrl: media.imageData,
      videoUrl: media.imageData,
      imageString: media.imageData,
      imageName: media.filename,
      mediaId: media.mediaId
    });
  }

  selectPreset(label: string, thumb: string, video: string) {
    this.activeLocalId.set(null);
    this.editableImageName.set(label);
    this.imageChange.emit({
      thumbnailUrl: thumb,
      videoUrl: video,
      imageString: '',
      imageName: label,
      mediaId: ''
    });
  }

  onCustomUrlInput(url: string) {
    this.activeLocalId.set(null);
    const trimmed = url.trim();
    const currentName = this.editableImageName() || 'custom_image';
    this.imageChange.emit({
      thumbnailUrl: trimmed,
      videoUrl: trimmed,
      imageString: trimmed.startsWith('data:image/') ? trimmed : '',
      imageName: currentName,
      mediaId: ''
    });
  }

  onImageNameChange(newName: string) {
    this.editableImageName.set(newName);
    const current = this.selectedUrl();
    this.imageChange.emit({
      thumbnailUrl: current,
      videoUrl: current,
      imageString: current.startsWith('data:image/') ? current : '',
      imageName: newName,
      mediaId: this.selectedMediaId()
    });
  }

  saveImageNameEverywhere() {
    const newName = this.editableImageName().trim();
    if (!newName) {
      this.statusMessage.emit('Please enter an image name');
      return;
    }

    const currentUrl = this.selectedUrl();
    const matchingLocal = this.service.localImages().find(i => i.dataUrl === currentUrl);
    if (matchingLocal) {
      this.service.renameLocalImage(matchingLocal.id, newName);
    }

    const mediaId = this.selectedMediaId();
    if (mediaId) {
      this.isRenaming.set(true);
      this.service.updateDbMedia(mediaId, { filename: newName }).subscribe({
        next: () => {
          this.isRenaming.set(false);
          this.onImageNameChange(newName);
          this.statusMessage.emit(`✓ Image renamed to "${newName}" in MongoDB & localStorage`);
        },
        error: () => {
          this.isRenaming.set(false);
          this.onImageNameChange(newName);
          this.statusMessage.emit(`✓ Image renamed to "${newName}" locally`);
        }
      });
    } else {
      this.onImageNameChange(newName);
      this.statusMessage.emit(`✓ Image name set to "${newName}"`);
    }
  }

  uploadSelectedToDb() {
    const current = this.selectedUrl();
    if (!current || !current.startsWith('data:image/')) {
      this.statusMessage.emit('Select a local device image first to upload as a DB string');
      return;
    }

    const matchingLocal = this.service.localImages().find(i => i.dataUrl === current);
    const filename = this.editableImageName().trim() || matchingLocal?.name || 'selected_image.jpg';
    const mimeMatch = current.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);

    this.isUploading.set(true);
    this.service.uploadImageStringToDb({
      imageData: current,
      filename,
      mimeType: mimeMatch?.[1] || 'image/jpeg',
      localId: matchingLocal?.id
    }).subscribe({
      next: (res) => {
        this.isUploading.set(false);
        const mediaId = res?.data?.mediaId || '';
        this.imageChange.emit({
          thumbnailUrl: current,
          videoUrl: current,
          imageString: current,
          imageName: filename,
          mediaId
        });
        this.statusMessage.emit(`✓ Uploaded "${filename}" to MongoDB (${mediaId})`);
      },
      error: () => {
        this.isUploading.set(false);
        this.statusMessage.emit('⚠️ Backend offline — image remains saved in localStorage');
      }
    });
  }

  isDataString(value: string): boolean {
    return typeof value === 'string' && value.startsWith('data:image/');
  }

  formatKb(bytes: number): string {
    if (!bytes) return '0 KB';
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
}
