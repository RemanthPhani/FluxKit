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

  describe('when errors is null or empty', () => {
    it('renders nothing when errors is null', () => { fixture.detectChanges(); expect(fixture.nativeElement.querySelector('ul')).toBeNull(); });
    it('renders nothing when errors is empty object', () => { component.errors = {}; fixture.detectChanges(); expect(fixture.nativeElement.querySelector('ul')).toBeNull(); });
  });

  describe('required error', () => {
    it('displays required message', () => {
      component.errors = { required: true };
      fixture.detectChanges();
      const items = fixture.nativeElement.querySelectorAll('li');
      expect(items.length).toBe(1);
      expect(items[0].textContent?.trim()).toBe('This field is required.');
    });
  });

  describe('accessibility', () => {
    beforeEach(() => { component.errors = { required: true }; fixture.detectChanges(); });
    it('sets role="alert" on the list', () => { expect(fixture.nativeElement.querySelector('ul').getAttribute('role')).toBe('alert'); });
    it('sets aria-live="polite" on the list', () => { expect(fixture.nativeElement.querySelector('ul').getAttribute('aria-live')).toBe('polite'); });
  });

  describe('errorMessages getter', () => {
    it('returns empty array when errors is null', () => { component.errors = null; expect(component.errorMessages).toEqual([]); });
    it('returns required message', () => { component.errors = { required: true }; expect(component.errorMessages).toEqual(['This field is required.']); });
    it('returns email message', () => { component.errors = { email: true }; expect(component.errorMessages).toEqual(['Please enter a valid email address.']); });
    it('returns minlength message', () => { component.errors = { minlength: { requiredLength: 8, actualLength: 2 } }; expect(component.errorMessages).toEqual(['Must be at least 8 characters.']); });
    it('returns maxlength message', () => { component.errors = { maxlength: { requiredLength: 254, actualLength: 300 } }; expect(component.errorMessages).toEqual(['Cannot exceed 254 characters.']); });
    it('returns Invalid value for unknown key', () => { component.errors = { myCustomError: true }; expect(component.errorMessages).toEqual(['Invalid value.']); });
  });
});
