import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DepositComponent } from './deposit.component';
import { AccountService } from '../../services/account.service';
import { Account, TransactionDto, TransactionResponse, AccountType } from '../../models/account.model';

describe('DepositComponent', () => {
  let component: DepositComponent;
  let fixture: ComponentFixture<DepositComponent>;
  let accountService: jasmine.SpyObj<AccountService>;
  let router: jasmine.SpyObj<Router>;
  let activatedRoute: any;

  const mockAccount: Account = {
    accountNumber: '12345',
    balance: 1500.00,
    accountType: 'SAVINGS' as AccountType,
    createdAt: '2023-01-01T00:00:00Z',
    customerName: 'Test User'
  };

  beforeEach(async () => {
    const accountServiceSpy = jasmine.createSpyObj('AccountService', ['getAccountInfo', 'deposit']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    const activatedRouteMock = {
      snapshot: {
        params: { accountNumber: '12345' }
      }
    };

    await TestBed.configureTestingModule({
      imports: [DepositComponent, ReactiveFormsModule],
      providers: [
        { provide: AccountService, useValue: accountServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: activatedRouteMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DepositComponent);
    component = fixture.componentInstance;
    accountService = TestBed.inject(AccountService) as jasmine.SpyObj<AccountService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    activatedRoute = TestBed.inject(ActivatedRoute);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.accountNumber).toBe('');
      expect(component.accountInfo).toBeNull();
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
      expect(component.successMessage).toBe('');
    });

    it('should initialize form with empty values and proper validators', () => {
      expect(component.depositForm.get('amount')?.value).toBe('');
      expect(component.depositForm.get('description')?.value).toBe('');
      expect(component.depositForm.get('amount')?.hasError('required')).toBe(true);
    });

    it('should load account info on init when account number is provided', () => {
      accountService.getAccountInfo.and.returnValue(of(mockAccount));

      component.ngOnInit();

      expect(component.accountNumber).toBe('12345');
      expect(accountService.getAccountInfo).toHaveBeenCalledWith('12345');
      expect(component.accountInfo).toEqual(mockAccount);
    });

    it('should not load account info when no account number is provided', () => {
      activatedRoute.snapshot.params = {};

      component.ngOnInit();

      expect(component.accountNumber).toBeUndefined();
      expect(accountService.getAccountInfo).not.toHaveBeenCalled();
    });
  });

  describe('loadAccountInfo', () => {
    beforeEach(() => {
      component.accountNumber = '12345';
    });

    it('should load account information successfully', () => {
      accountService.getAccountInfo.and.returnValue(of(mockAccount));

      component.loadAccountInfo();

      expect(accountService.getAccountInfo).toHaveBeenCalledWith('12345');
      expect(component.accountInfo).toEqual(mockAccount);
    });

    it('should handle error when loading account info', () => {
      const error = { message: 'Account not found' };
      accountService.getAccountInfo.and.returnValue(throwError(() => error));

      component.loadAccountInfo();

      expect(component.errorMessage).toBe('Unable to load account information');
      expect(component.accountInfo).toBeNull();
    });
  });

  describe('Form Validation', () => {
    it('should be invalid when amount is empty', () => {
      expect(component.depositForm.valid).toBe(false);
      expect(component.depositForm.get('amount')?.hasError('required')).toBe(true);
    });

    it('should be invalid when amount is less than 0.01', () => {
      component.depositForm.patchValue({ amount: 0.005 });
      
      expect(component.depositForm.get('amount')?.hasError('min')).toBe(true);
      expect(component.depositForm.valid).toBe(false);
    });

    it('should be valid when amount is 0.01 or greater', () => {
      component.depositForm.patchValue({ amount: 0.01 });
      
      expect(component.depositForm.get('amount')?.valid).toBe(true);
      expect(component.depositForm.valid).toBe(true);
    });

    it('should be valid with amount and optional description', () => {
      component.depositForm.patchValue({
        amount: 100.50,
        description: 'Test deposit'
      });

      expect(component.depositForm.valid).toBe(true);
    });

    it('should be valid with amount and empty description', () => {
      component.depositForm.patchValue({
        amount: 50.00,
        description: ''
      });

      expect(component.depositForm.valid).toBe(true);
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      component.accountNumber = '12345';
      component.accountInfo = mockAccount;
      component.depositForm.patchValue({
        amount: 100.00,
        description: 'Test deposit'
      });
    });

    it('should not submit when form is invalid', () => {
      component.depositForm.patchValue({ amount: '' });

      component.onSubmit();

      expect(accountService.deposit).not.toHaveBeenCalled();
    });

    it('should submit deposit successfully', () => {
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1600.00,
        depositAmount: 100.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedTransactionData: TransactionDto = {
        amount: 100.00,
        description: 'Test deposit'
      };

      expect(component.isLoading).toBe(false);
      expect(accountService.deposit).toHaveBeenCalledWith('12345', expectedTransactionData);
      expect(component.successMessage).toBe('Deposit successful! New balance: $1600.00');
      expect(component.errorMessage).toBe('');
      expect(component.accountInfo?.balance).toBe(1600.00);
    });

    it('should handle deposit with undefined description', () => {
      component.depositForm.patchValue({
        amount: 100.00,
        description: ''
      });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1600.00,
        depositAmount: 100.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedTransactionData: TransactionDto = {
        amount: 100.00,
        description: undefined
      };

      expect(accountService.deposit).toHaveBeenCalledWith('12345', expectedTransactionData);
    });

    it('should handle deposit failure response', () => {
      const mockResponse: TransactionResponse = {
        success: false,
        message: 'Invalid amount',
        accountNumber: '12345',
        newBalance: 1500.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Invalid amount');
      expect(component.successMessage).toBe('');
    });

    it('should handle HTTP error during deposit', () => {
      const errorResponse = {
        error: { message: 'Server error occurred' }
      };

      accountService.deposit.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Server error occurred');
      expect(component.successMessage).toBe('');
    });

    it('should handle HTTP error without specific message', () => {
      const errorResponse = { status: 500 };

      accountService.deposit.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('An error occurred during the deposit');
      expect(component.successMessage).toBe('');
    });

    it('should reset form after successful deposit', () => {
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1600.00,
        depositAmount: 100.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.depositForm.get('amount')?.value).toBeNull();
      expect(component.depositForm.get('description')?.value).toBeNull();
    });

    it('should clear messages before new submission', () => {
      component.errorMessage = 'Previous error';
      component.successMessage = 'Previous success';

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1600.00,
        depositAmount: 100.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.errorMessage).toBe('');
      expect(component.successMessage).toBe('Deposit successful! New balance: $1600.00');
    });
  });

  describe('Template Integration', () => {
    beforeEach(() => {
      accountService.getAccountInfo.and.returnValue(of(mockAccount));
      component.ngOnInit();
      fixture.detectChanges();
    });

    it('should display account information when loaded', () => {
      const accountInfo = fixture.nativeElement.querySelector('.account-info');
      
      expect(accountInfo).toBeTruthy();
      expect(accountInfo.textContent).toContain('12345');
      expect(accountInfo.textContent).toContain('SAVINGS');
      expect(accountInfo.textContent).toContain('$1,500.00');
    });

    it('should disable submit button when form is invalid', () => {
      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(true);
    });

    it('should enable submit button when form is valid', () => {
      component.depositForm.patchValue({ amount: 100.00 });
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(false);
    });

    it('should disable submit button when loading', () => {
      component.depositForm.patchValue({ amount: 100.00 });
      component.isLoading = true;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(true);
    });

    it('should show loading text when isLoading is true', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.textContent.trim()).toBe('Processing...');
    });

    it('should show normal text when not loading', () => {
      component.isLoading = false;
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.textContent.trim()).toBe('Deposit Money');
    });

    it('should display error message when present', () => {
      component.errorMessage = 'Deposit failed';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Deposit failed');
    });

    it('should display success message when present', () => {
      component.successMessage = 'Deposit successful';
      fixture.detectChanges();

      const successElement = fixture.nativeElement.querySelector('.success-message');
      
      expect(successElement.textContent.trim()).toBe('Deposit successful');
    });

    it('should show form validation errors when fields are touched', () => {
      const amountControl = component.depositForm.get('amount');
      amountControl?.setValue('');
      amountControl?.markAsTouched();
      fixture.detectChanges();

      const errorElements = fixture.nativeElement.querySelectorAll('.error-message span');
      const requiredError = Array.from(errorElements).find((el: any) => 
        el.textContent.trim() === 'Amount is required'
      );
      
      expect(requiredError).toBeTruthy();
    });

    it('should show minimum amount error', () => {
      const amountControl = component.depositForm.get('amount');
      amountControl?.setValue(0.005);
      amountControl?.markAsTouched();
      fixture.detectChanges();

      const errorElements = fixture.nativeElement.querySelectorAll('.error-message span');
      const minError = Array.from(errorElements).find((el: any) => 
        el.textContent.trim() === 'Minimum deposit amount is $0.01'
      );
      
      expect(minError).toBeTruthy();
    });

    it('should have back to dashboard link', () => {
      const backButton = fixture.nativeElement.querySelector('.btn-back');
      
      expect(backButton).toBeTruthy();
      expect(backButton.getAttribute('routerLink')).toBe('/dashboard');
    });

    it('should call onSubmit when form is submitted', () => {
      spyOn(component, 'onSubmit');
      
      const form = fixture.nativeElement.querySelector('form');
      form.dispatchEvent(new Event('submit'));

      expect(component.onSubmit).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle null accountInfo when updating balance', () => {
      component.accountInfo = null;
      component.depositForm.patchValue({ amount: 100.00 });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1600.00,
        depositAmount: 100.00
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      expect(() => component.onSubmit()).not.toThrow();
      expect(component.accountInfo).toBeNull(); // Should remain null
    });

    it('should handle decimal amounts correctly', () => {
      component.accountNumber = '12345';
      component.depositForm.patchValue({ amount: 99.99 });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 1599.99,
        depositAmount: 99.99
      };

      accountService.deposit.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(accountService.deposit).toHaveBeenCalledWith('12345', {
        amount: 99.99,
        description: undefined
      });
    });
  });
});