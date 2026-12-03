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

  it('renders health bar fill at 100% when health equals maxHealth', () => {
    expect(el.querySelector<HTMLElement>('.fk-health-bar__fill')?.style.width).toBe('100%');
  });

  it('renders correct health percentage', () => {
    fixture.componentRef.setInput('health', 75); fixture.detectChanges();
    expect(component.healthPercent).toBe(75);
  });

  it('applies high class when health > 50%', () => {
    fixture.componentRef.setInput('health', 80); fixture.detectChanges();
    expect(el.querySelector('.fk-health-bar__fill')?.classList).toContain('fk-health-bar__fill--high');
  });

  it('applies medium class when health is between 25% and 50%', () => {
    fixture.componentRef.setInput('health', 40); fixture.detectChanges();
    expect(el.querySelector('.fk-health-bar__fill')?.classList).toContain('fk-health-bar__fill--medium');
  });

  it('applies low class when health <= 25%', () => {
    fixture.componentRef.setInput('health', 25); fixture.detectChanges();
    expect(el.querySelector('.fk-health-bar__fill')?.classList).toContain('fk-health-bar__fill--low');
  });

  it('renders key count', () => { expect(el.querySelector('.fk-hud__key-count')?.textContent?.trim()).toBe('Keys: 3/5'); });
  it('renders score', () => { expect(el.querySelector('.fk-hud__score-value')?.textContent?.trim()).toBe('Score: 150'); });
  it('returns 0 when maxHealth is 0', () => { fixture.componentRef.setInput('maxHealth', 0); fixture.detectChanges(); expect(component.healthPercent).toBe(0); });
});
