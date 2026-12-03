import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ValidationErrors } from '@angular/forms';
import { FormErrorComponent } from './form-error.component';

describe('FormErrorComponent', () => {
  let component: FormErrorComponent;
  let fixture: ComponentFixture<FormErrorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FormErrorComponent] }).compileComponents();
    fixture = TestBed.createComponent(FormErrorComponent);
    component = fixture.componentInstance;
  });

  it('renders nothing when errors is null', () => { fixture.detectChanges(); expect(fixture.nativeElement.querySelector('ul')).toBeNull(); });
  it('renders nothing when errors is an empty object', () => { component.errors = {}; fixture.detectChanges(); expect(fixture.nativeElement.querySelector('ul')).toBeNull(); });

  it('displays required message', () => {
    component.errors = { required: true };
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('li') as HTMLLIElement).textContent?.trim()).toBe('This field is required.');
  });

  it('displays email message', () => {
    component.errors = { email: true };
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('li') as HTMLLIElement).textContent?.trim()).toBe('Please enter a valid email address.');
  });

  it('interpolates requiredLength in minlength message', () => {
    component.errors = { minlength: { requiredLength: 8, actualLength: 3 } };
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('li') as HTMLLIElement).textContent?.trim()).toBe('Must be at least 8 characters.');
  });

  it('renders one list item per error key', () => {
    component.errors = { required: true, email: true } as ValidationErrors;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(2);
  });

  it('sets role="alert" on the list', () => {
    component.errors = { required: true };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ul')?.getAttribute('role')).toBe('alert');
  });

  it('returns empty array from errorMessages when errors is null', () => {
    component.errors = null;
    expect(component.errorMessages).toEqual([]);
  });
});
