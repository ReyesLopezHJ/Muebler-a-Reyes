import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SOCIAL_LINKS, WHATSAPP_URL } from '../../core/site-config';
import { Reveal } from '../../shared/reveal.directive';

@Component({
  selector: 'app-footer',
  imports: [Reveal, RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
  protected readonly whatsappUrl = WHATSAPP_URL;
  protected readonly socialLinks = SOCIAL_LINKS;
}
