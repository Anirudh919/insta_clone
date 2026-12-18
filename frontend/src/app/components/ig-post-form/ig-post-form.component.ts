import { Component, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InsightsService } from '../../services/insights.service';
import { IgImagePickerComponent, SelectedImagePayload } from '../ig-image-picker/ig-image-picker.component';
import { IgIconComponent } from '../ig-icon/ig-icon.component';
import { NewPostDraft, ReelStats } from '../../models/insights.model';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'ig-post-form',
  imports: [CommonModule, FormsModule, IgImagePickerComponent, IgIconComponent],
  templateUrl: './ig-post-form.component.html',
  styleUrl: './ig-post-form.component.css'
})
export class IgPostFormComponent {
  readonly service = inject(InsightsService);

  readonly mode = input<'create' | 'edit'>('create');
  readonly editReel = input<ReelStats | null>(null);
  readonly submitLabel = input<string>('');
  readonly cancelLabel = input<string>('Cancel');
  readonly showCancel = input<boolean>(true);

  readonly onPublished = output<{ offline: boolean; mode: 'create' | 'edit'; message: string }>();
  readonly onCancel = output<void>();
  readonly onStatusMessage = output<string>();

  readonly form = signal<NewPostDraft>({ ...this.service.postDraft() });
  readonly isSubmitting = signal<boolean>(false);

  constructor() {
    effect(() => {
      const currentMode = this.mode();
      const reel = this.editReel();
      const profile = this.service.userProfile();
      if (currentMode === 'edit' && reel) {
        this.form.set({
          username: reel.username || profile.username || 'duo_brothers_65',
          userAvatar: reel.userAvatar || profile.avatar || '/assets/avatar.jpg',
          audioTitle: reel.audioTitle || 'Original Audio',
          caption: reel.caption || '',
          thumbnailUrl: reel.imageString || reel.thumbnailUrl || '',
          videoUrl: reel.videoUrl || reel.imageString || reel.thumbnailUrl || '',
          imageString: reel.imageString || (reel.thumbnailUrl?.startsWith('data:image/') ? reel.thumbnailUrl : ''),
          imageName: reel.imageName || '',
          mediaId: reel.mediaId || '',
          views: reel.views ?? 0,
          likes: reel.likes ?? 0,
          comments: reel.comments ?? 0,
          reposts: reel.reposts ?? 0,
          shares: reel.shares ?? 0,
          bookmarks: reel.bookmarks ?? 0
        });
      } else if (currentMode === 'create') {
        const draft = this.service.postDraft();
        this.form.set({
          ...draft,
          username: draft.username || profile.username,
          userAvatar: draft.userAvatar || profile.avatar
        });
      }
    });
  }

  get effectiveSubmitLabel(): string {
    if (this.submitLabel()) return this.submitLabel();
    return this.mode() === 'edit' ? 'Save All Post Updates' : 'Publish New Post';
  }

  updateField<K extends keyof NewPostDraft>(key: K, value: NewPostDraft[K]) {
    const updated = { ...this.form(), [key]: value };
    this.form.set(updated);
    if (this.mode() === 'create') {
      this.service.savePostDraft(updated);
    }
  }

  handleImageChange(selection: SelectedImagePayload) {
    const updated: NewPostDraft = {
      ...this.form(),
      thumbnailUrl: selection.thumbnailUrl,
      videoUrl: selection.videoUrl,
      imageString: selection.imageString,
      imageName: selection.imageName,
      mediaId: selection.mediaId || ''
    };
    this.form.set(updated);
    if (this.mode() === 'create') {
      this.service.savePostDraft(updated);
    }
  }

  async onPostAvatarSelected(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.onStatusMessage.emit('Please select a valid image file for avatar');
      return;
    }
    try {
      const dataUrl = await this.readAvatarFile(file);
      this.service.saveImageToLocalStorage(`avatar_${file.name}`, dataUrl);
      this.updateField('userAvatar', dataUrl);
      this.onStatusMessage.emit('✓ Post profile avatar updated & saved in localStorage');
    } catch {
      this.onStatusMessage.emit('⚠️ Failed to read avatar image');
    } finally {
      inputEl.value = '';
    }
  }

  useCurrentProfileAvatar() {
    const profile = this.service.userProfile();
    this.updateField('userAvatar', profile.avatar);
    this.updateField('username', profile.username);
    this.onStatusMessage.emit('Applied current profile photo & username');
  }

  private readAvatarFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('File read error'));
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

  handleClearDraft() {
    if (this.mode() === 'edit' && this.editReel()) {
      const reel = this.editReel()!;
      this.form.set({
        username: reel.username,
        userAvatar: reel.userAvatar,
        audioTitle: reel.audioTitle,
        caption: reel.caption || '',
        thumbnailUrl: reel.imageString || reel.thumbnailUrl,
        videoUrl: reel.videoUrl || reel.thumbnailUrl,
        imageString: reel.imageString || '',
        imageName: reel.imageName || '',
        mediaId: reel.mediaId || '',
        views: reel.views,
        likes: reel.likes,
        comments: reel.comments,
        reposts: reel.reposts,
        shares: reel.shares,
        bookmarks: reel.bookmarks
      });
      this.onStatusMessage.emit('Reverted edits to original post values');
      return;
    }

    this.service.clearPostDraft();
    const profile = this.service.userProfile();
    this.form.set({
      ...this.service.postDraft(),
      username: profile.username,
      userAvatar: profile.avatar
    });
    this.onStatusMessage.emit('New post draft cleared');
  }

  async handleSubmit() {
    const current = this.form();
    if (!current.thumbnailUrl.trim()) {
      this.onStatusMessage.emit('Please select an image or preset for this post');
      return;
    }
    if (!current.caption.trim()) {
      this.onStatusMessage.emit('Please enter a caption for your post');
      return;
    }

    this.isSubmitting.set(true);
    let mediaId = current.mediaId || '';
    const imageString = current.imageString || (current.thumbnailUrl.startsWith('data:image/') ? current.thumbnailUrl : '');
    const imageName = (current.imageName || '').trim() || 'post_image.jpg';

    if (imageString && !mediaId) {
      try {
        const matchingLocal = this.service.localImages().find(i => i.dataUrl === imageString);
        const res = await firstValueFrom(
          this.service.uploadImageStringToDb({
            imageData: imageString,
            filename: imageName || matchingLocal?.name || 'post_image.jpg',
            localId: matchingLocal?.id
          })
        );
        if (res?.data?.mediaId) {
          mediaId = res.data.mediaId;
        }
      } catch {}
    }

    const profile = this.service.userProfile();
    const resolvedAvatar = (current.userAvatar || '').trim() || profile.avatar || '/assets/avatar.jpg';

    if (this.mode() === 'edit' && this.editReel()) {
      const targetId = this.editReel()!.id;
      const updatePayload = {
        username: current.username.trim() || profile.username,
        userAvatar: resolvedAvatar,
        audioTitle: current.audioTitle.trim() || 'Original Audio',
        caption: current.caption.trim(),
        thumbnailUrl: current.thumbnailUrl,
        videoUrl: current.videoUrl || current.thumbnailUrl,
        imageString,
        imageName,
        mediaId,
        views: Number(current.views) || 0,
        likes: Number(current.likes) || 0,
        comments: Number(current.comments) || 0,
        reposts: Number(current.reposts) || 0,
        shares: Number(current.shares) || 0,
        bookmarks: Number(current.bookmarks) || 0
      };

      this.service.updateReelDetails(targetId, updatePayload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.onPublished.emit({
            offline: false,
            mode: 'edit',
            message: '✓ Post, avatar & image name updated in MongoDB!'
          });
        },
        error: () => {
          this.isSubmitting.set(false);
          this.service.updateLocalFallbackReel(targetId, updatePayload);
          this.onPublished.emit({
            offline: true,
            mode: 'edit',
            message: '✓ Backend offline — post updates saved in localStorage!'
          });
        }
      });
      return;
    }

    const createPayload = {
      username: current.username.trim() || profile.username,
      userAvatar: resolvedAvatar,
      audioTitle: current.audioTitle.trim() || 'Original Audio',
      caption: current.caption.trim(),
      thumbnailUrl: current.thumbnailUrl,
      videoUrl: current.videoUrl || current.thumbnailUrl,
      imageString,
      imageName,
      mediaId,
      views: Number(current.views) || 0,
      likes: Number(current.likes) || 0
    };

    this.service.createReel(createPayload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.service.clearPostDraft();
        this.form.set({
          ...this.service.postDraft(),
          username: profile.username,
          userAvatar: profile.avatar
        });
        this.onPublished.emit({
          offline: false,
          mode: 'create',
          message: '✓ New post published to MongoDB!'
        });
      },
      error: () => {
        this.isSubmitting.set(false);
        this.service.createLocalFallbackReel({ ...current, userAvatar: resolvedAvatar, imageString, imageName, mediaId });
        this.service.clearPostDraft();
        this.form.set({
          ...this.service.postDraft(),
          username: profile.username,
          userAvatar: profile.avatar
        });
        this.onPublished.emit({
          offline: true,
          mode: 'create',
          message: '✓ Backend offline — new post saved in localStorage!'
        });
      }
    });
  }
}
