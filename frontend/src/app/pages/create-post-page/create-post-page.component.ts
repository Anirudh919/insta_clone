import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { IgStatusBarComponent } from '../../components/ig-status-bar/ig-status-bar.component';
import { IgHeaderComponent } from '../../components/ig-header/ig-header.component';
import { IgBaseApiBarComponent } from '../../components/ig-base-api-bar/ig-base-api-bar.component';
import { IgPostFormComponent } from '../../components/ig-post-form/ig-post-form.component';
import { IgProfileEditorComponent } from '../../components/ig-profile-editor/ig-profile-editor.component';
import { InsightsService } from '../../services/insights.service';
import { ReelStats } from '../../models/insights.model';

@Component({
  selector: 'app-create-post-page',
  imports: [
    CommonModule,
    IgStatusBarComponent,
    IgHeaderComponent,
    IgBaseApiBarComponent,
    IgPostFormComponent,
    IgProfileEditorComponent
  ],
  templateUrl: './create-post-page.component.html',
  styleUrl: './create-post-page.component.css'
})
export class CreatePostPageComponent implements OnInit {
  readonly service = inject(InsightsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'create' | 'edit' | 'profile'>('create');
  readonly editingReelId = signal<string | null>(null);
  readonly fetchedEditReel = signal<ReelStats | null>(null);
  readonly toastMessage = signal<string | null>(null);

  readonly activeEditReel = computed<ReelStats | null>(() => {
    const id = this.editingReelId();
    if (!id) return null;
    return this.service.getReelById(id) || this.fetchedEditReel();
  });

  readonly pageTitle = computed(() => {
    if (this.mode() === 'edit') return 'Edit Post';
    if (this.mode() === 'profile') return 'Edit Profile';
    return 'New Post';
  });

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.mode.set('edit');
        this.editingReelId.set(id);
        this.service.selectedReelId.set(id);

        if (!this.service.getReelById(id)) {
          this.service.fetchReelById(id).subscribe({
            next: (res) => {
              if (res?.success && res.data) {
                const d = res.data;
                this.fetchedEditReel.set({
                  id: d.reelId || d._id,
                  username: d.username,
                  userAvatar: d.userAvatar,
                  audioTitle: d.audioTitle,
                  thumbnailUrl: d.imageString || d.thumbnailUrl,
                  videoUrl: d.videoUrl || d.imageString || d.thumbnailUrl,
                  imageString: d.imageString || '',
                  mediaId: d.mediaId || '',
                  caption: d.caption,
                  views: d.views ?? 0,
                  likes: d.likes ?? 0,
                  comments: d.comments ?? 0,
                  reposts: d.reposts ?? 0,
                  shares: d.shares ?? 0,
                  bookmarks: d.bookmarks ?? 0,
                  isLiked: d.isLiked ?? false,
                  isBookmarked: d.isBookmarked ?? false,
                  isBoosted: d.isBoosted ?? false
                });
              }
            },
            error: () => {}
          });
        }
      } else {
        this.mode.set('create');
        this.editingReelId.set(null);
        this.fetchedEditReel.set(null);
      }
    });
  }

  selectPostToEdit(reelId: string) {
    this.router.navigate(['/edit', reelId]);
  }

  switchToNewPost() {
    this.mode.set('create');
    this.router.navigate(['/create']);
  }

  switchToProfile() {
    this.mode.set('profile');
  }

  handleProfileSaved(message: string) {
    this.showToast(message);
  }

  handleBack() {
    this.router.navigate(['/']);
  }

  handlePublished(event: { offline: boolean; mode: 'create' | 'edit'; message: string }) {
    this.showToast(event.message);
    setTimeout(() => {
      this.router.navigate(['/']);
    }, 800);
  }

  showToast(msg: string) {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 2800);
  }
}
