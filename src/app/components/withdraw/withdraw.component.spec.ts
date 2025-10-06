import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { WithdrawComponent } from './withdraw.component';
import { AccountService } from '../../services/account.service';
import { Account, TransactionDto, TransactionResponse, AccountType } from '../../models/account.model';

describe('WithdrawComponent', () => {
  let component: WithdrawComponent;
  let fixture: ComponentFixture<WithdrawComponent>;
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
    const accountServiceSpy = jasmine.createSpyObj('AccountService', ['getAccountInfo', 'withdraw']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    const activatedRouteMock = {
      snapshot: {
        params: { accountNumber: '12345' }
      }
    };

    await TestBed.configureTestingModule({
      imports: [WithdrawComponent, ReactiveFormsModule],
      providers: [
        { provide: AccountService, useValue: accountServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: activatedRouteMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WithdrawComponent);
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
      expect(component.withdrawForm.get('amount')?.value).toBe('');
      expect(component.withdrawForm.get('description')?.value).toBe('');
      expect(component.withdrawForm.get('amount')?.hasError('required')).toBe(true);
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
      expect(component.withdrawForm.valid).toBe(false);
      expect(component.withdrawForm.get('amount')?.hasError('required')).toBe(true);
    });

    it('should be invalid when amount is less than 0.01', () => {
      component.withdrawForm.patchValue({ amount: 0.005 });
      
      expect(component.withdrawForm.get('amount')?.hasError('min')).toBe(true);
      expect(component.withdrawForm.valid).toBe(false);
    });

    it('should be valid when amount is 0.01 or greater', () => {
      component.withdrawForm.patchValue({ amount: 0.01 });
      
      expect(component.withdrawForm.get('amount')?.valid).toBe(true);
      expect(component.withdrawForm.valid).toBe(true);
    });

    it('should be valid with amount and optional description', () => {
      component.withdrawForm.patchValue({
        amount: 100.50,
        description: 'ATM withdrawal'
      });

      expect(component.withdrawForm.valid).toBe(true);
    });

    it('should be valid with amount and empty description', () => {
      component.withdrawForm.patchValue({
        amount: 50.00,
        description: ''
      });

      expect(component.withdrawForm.valid).toBe(true);
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      component.accountNumber = '12345';
      component.accountInfo = mockAccount;
      component.withdrawForm.patchValue({
        amount: 100.00,
        description: 'ATM withdrawal'
      });
    });

    it('should not submit when form is invalid', () => {
      component.withdrawForm.patchValue({ amount: '' });

      component.onSubmit();

      expect(accountService.withdraw).not.toHaveBeenCalled();
    });

    it('should submit withdrawal successfully', () => {
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.00,
        withdrawalAmount: 100.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedTransactionData: TransactionDto = {
        amount: 100.00,
        description: 'ATM withdrawal'
      };

      expect(component.isLoading).toBe(false);
      expect(accountService.withdraw).toHaveBeenCalledWith('12345', expectedTransactionData);
      expect(component.successMessage).toBe('Withdrawal successful! New balance: $1400.00');
      expect(component.errorMessage).toBe('');
      expect(component.accountInfo?.balance).toBe(1400.00);
    });

    it('should handle withdrawal with undefined description', () => {
      component.withdrawForm.patchValue({
        amount: 100.00,
        description: ''
      });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.00,
        withdrawalAmount: 100.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      const expectedTransactionData: TransactionDto = {
        amount: 100.00,
        description: undefined
      };

      expect(accountService.withdraw).toHaveBeenCalledWith('12345', expectedTransactionData);
    });

    it('should handle withdrawal failure response', () => {
      const mockResponse: TransactionResponse = {
        success: false,
        message: 'Insufficient funds',
        accountNumber: '12345',
        newBalance: 1500.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Insufficient funds');
      expect(component.successMessage).toBe('');
    });

    it('should handle HTTP error during withdrawal', () => {
      const errorResponse = {
        error: { message: 'Server error occurred' }
      };

      accountService.withdraw.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Server error occurred');
      expect(component.successMessage).toBe('');
    });

    it('should handle HTTP error without specific message', () => {
      const errorResponse = { status: 500 };

      accountService.withdraw.and.returnValue(throwError(() => errorResponse));

      component.onSubmit();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('An error occurred during the withdrawal');
      expect(component.successMessage).toBe('');
    });

    it('should reset form after successful withdrawal', () => {
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.00,
        withdrawalAmount: 100.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.withdrawForm.get('amount')?.value).toBeNull();
      expect(component.withdrawForm.get('description')?.value).toBeNull();
    });

    it('should clear messages before new submission', () => {
      component.errorMessage = 'Previous error';
      component.successMessage = 'Previous success';

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.00,
        withdrawalAmount: 100.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(component.errorMessage).toBe('');
      expect(component.successMessage).toBe('Withdrawal successful! New balance: $1400.00');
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
      component.withdrawForm.patchValue({ amount: 100.00 });
      fixture.detectChanges();

      const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
      
      expect(submitButton.disabled).toBe(false);
    });

    it('should disable submit button when loading', () => {
      component.withdrawForm.patchValue({ amount: 100.00 });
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
      
      expect(submitButton.textContent.trim()).toBe('Withdraw Money');
    });

    it('should display error message when present', () => {
      component.errorMessage = 'Withdrawal failed';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Withdrawal failed');
    });

    it('should display success message when present', () => {
      component.successMessage = 'Withdrawal successful';
      fixture.detectChanges();

      const successElement = fixture.nativeElement.querySelector('.success-message');
      
      expect(successElement.textContent.trim()).toBe('Withdrawal successful');
    });

    it('should show form validation errors when fields are touched', () => {
      const amountControl = component.withdrawForm.get('amount');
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
      const amountControl = component.withdrawForm.get('amount');
      amountControl?.setValue(0.005);
      amountControl?.markAsTouched();
      fixture.detectChanges();

      const errorElements = fixture.nativeElement.querySelectorAll('.error-message span');
      const minError = Array.from(errorElements).find((el: any) => 
        el.textContent.trim() === 'Minimum withdrawal amount is $0.01'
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
      component.withdrawForm.patchValue({ amount: 100.00 });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.00,
        withdrawalAmount: 100.00
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      expect(() => component.onSubmit()).not.toThrow();
      expect(component.accountInfo).toBeNull(); // Should remain null
    });

    it('should handle decimal amounts correctly', () => {
      component.accountNumber = '12345';
      component.accountInfo = {
        accountNumber: '12345',
        accountType: 'SAVINGS',
        balance: 1500.00,
        customerName: 'Test User'
      };
      component.withdrawForm.patchValue({ amount: 99.99 });

      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1400.01,
        withdrawalAmount: 99.99
      };

      accountService.withdraw.and.returnValue(of(mockResponse));

      component.onSubmit();

      expect(accountService.withdraw).toHaveBeenCalledWith('12345', {
        amount: 99.99,
        description: undefined
      });
    });

    it('should handle insufficient funds scenario', () => {
      component.accountNumber = '12345';
      component.accountInfo = {
        accountNumber: '12345',
        accountType: 'SAVINGS',
        balance: 1500.00,
        customerName: 'Test User'
      };
      component.withdrawForm.patchValue({ amount: 2000.00 }); // More than available balance

      // Since hasSufficientFunds() returns false, onSubmit won't call the service
      // Let's test that the method returns early
      spyOn(component, 'onSubmit').and.callThrough();
      
      component.onSubmit();

      // The withdraw service should not be called because hasSufficientFunds() is false
      expect(accountService.withdraw).not.toHaveBeenCalled();
      
      // Test the hasSufficientFunds method directly
      expect(component.hasSufficientFunds()).toBeFalse();
    });
  });
});