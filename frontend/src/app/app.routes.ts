import { Routes } from '@angular/router';
import { PostPageComponent } from './pages/post-page/post-page.component';
import { InsightsPageComponent } from './pages/insights-page/insights-page.component';
import { ShowcasePageComponent } from './pages/showcase-page/showcase-page.component';
import { CreatePostPageComponent } from './pages/create-post-page/create-post-page.component';

export const routes: Routes = [
  // First page shows the Reel Post screen (Image 5) as requested
  { path: '', component: PostPageComponent, pathMatch: 'full' },
  { path: 'post', redirectTo: '', pathMatch: 'full' },
  { path: 'create', component: CreatePostPageComponent },
  { path: 'new-post', redirectTo: 'create', pathMatch: 'full' },
  { path: 'edit/:id', component: CreatePostPageComponent },
  { path: 'insights', component: InsightsPageComponent },
  { path: 'gallery', component: ShowcasePageComponent },
  { path: '**', redirectTo: '' }
];
