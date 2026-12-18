import { Component, inject, signal, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InsightsService } from '../../services/insights.service';
import { IgIconComponent } from '../ig-icon/ig-icon.component';

@Component({
  selector: 'ig-base-api-bar',
  imports: [CommonModule, FormsModule, IgIconComponent],
  templateUrl: './ig-base-api-bar.component.html',
  styleUrl: './ig-base-api-bar.component.css'
})
export class IgBaseApiBarComponent {
  readonly service = inject(InsightsService);

  readonly startExpanded = input<boolean>(false);
  readonly onStatusMessage = output<string>();

  readonly isExpanded = signal<boolean>(false);
  readonly draftUrl = signal<string>(this.service.baseApiUrl());
  readonly isTesting = signal<boolean>(false);

  ngOnInit() {
    this.isExpanded.set(this.startExpanded());
    this.draftUrl.set(this.service.baseApiUrl());
  }

  toggleExpand() {
    this.draftUrl.set(this.service.baseApiUrl());
    this.isExpanded.update(v => !v);
  }

  applyPreset(url: string) {
    this.draftUrl.set(url);
  }

  saveAndTest() {
    const candidate = this.draftUrl().trim();
    if (!candidate) {
      this.onStatusMessage.emit('Please enter a valid Base API URL');
      return;
    }

    this.isTesting.set(true);
    this.service.setBaseApiUrl(candidate).subscribe({
      next: () => {
        this.isTesting.set(false);
        this.draftUrl.set(this.service.baseApiUrl());
        this.onStatusMessage.emit(`✓ Base API connected: ${this.service.baseApiUrl()}`);
      },
      error: () => {
        this.isTesting.set(false);
        this.draftUrl.set(this.service.baseApiUrl());
        this.onStatusMessage.emit(`Saved Base API to localStorage (offline): ${this.service.baseApiUrl()}`);
      }
    });
  }

  resetDefault() {
    this.isTesting.set(true);
    this.service.resetBaseApiUrl().subscribe({
      next: () => {
        this.isTesting.set(false);
        this.draftUrl.set(this.service.baseApiUrl());
        this.onStatusMessage.emit(`↻ Reset Base API to ${this.service.baseApiUrl()}`);
      },
      error: () => {
        this.isTesting.set(false);
        this.draftUrl.set(this.service.baseApiUrl());
        this.onStatusMessage.emit(`↻ Reset Base API to ${this.service.baseApiUrl()}`);
      }
    });
  }
}
