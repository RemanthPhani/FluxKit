import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HudComponent } from './hud.component';

describe('HudComponent', () => {
  let component: HudComponent;
  let fixture: ComponentFixture<HudComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HudComponent] }).compileComponents();
    fixture = TestBed.createComponent(HudComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('health', 100);
    fixture.componentRef.setInput('maxHealth', 100);
    fixture.componentRef.setInput('keyCount', 3);
    fixture.componentRef.setInput('totalKeys', 5);
    fixture.componentRef.setInput('score', 150);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('should create', () => { expect(component).toBeTruthy(); });
  it('renders header with aria-label "Game HUD"', () => { expect(el.querySelector('header.fk-hud')?.getAttribute('aria-label')).toBe('Game HUD'); });
  it('renders health bar fill at 100%', () => { expect(el.querySelector<HTMLElement>('.fk-health-bar__fill')?.style.width).toBe('100%'); });
  it('renders health bar fill at 75%', () => { fixture.componentRef.setInput('health', 75); fixture.detectChanges(); expect(el.querySelector<HTMLElement>('.fk-health-bar__fill')?.style.width).toBe('75%'); });
  it('healthPercent returns 0 when maxHealth is 0', () => { fixture.componentRef.setInput('maxHealth', 0); fixture.detectChanges(); expect(component.healthPercent).toBe(0); });
  it('applies --high class when health > 50%', () => { fixture.componentRef.setInput('health', 80); fixture.detectChanges(); expect(el.querySelector('.fk-health-bar__fill')?.classList.contains('fk-health-bar__fill--high')).toBe(true); });
  it('renders "Keys: 3/5"', () => { expect(el.querySelector('.fk-hud__key-count')?.textContent?.trim()).toBe('Keys: 3/5'); });
  it('renders "Score: 150"', () => { expect(el.querySelector('.fk-hud__score-value')?.textContent?.trim()).toBe('Score: 150'); });
});
