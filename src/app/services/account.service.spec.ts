import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AccountService } from './account.service';
import { 
  Account, 
  TransactionDto, 
  Transaction, 
  TransactionResponse, 
  BalanceResponse,
  AccountType,
  TransactionType
} from '../models/account.model';

describe('AccountService', () => {
  let service: AccountService;
  let httpMock: HttpTestingController;
  const baseUrl = 'http://localhost:8080/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AccountService]
    });
    
    service = TestBed.inject(AccountService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCustomerAccounts', () => {
    it('should fetch customer accounts', () => {
      const customerId = 1;
      const mockAccounts: Account[] = [
        {
          accountNumber: '12345',
          balance: 1500.00,
          accountType: 'SAVINGS' as AccountType,
          createdAt: '2023-01-01T00:00:00Z',
          customerName: 'Test User'
        },
        {
          accountNumber: '67890',
          balance: 2500.50,
          accountType: 'CHECKING' as AccountType,
          createdAt: '2023-01-02T00:00:00Z',
          customerName: 'Test User'
        }
      ];

      service.getCustomerAccounts(customerId).subscribe(accounts => {
        expect(accounts).toEqual(mockAccounts);
        expect(accounts.length).toBe(2);
      });

      const req = httpMock.expectOne(`${baseUrl}/customers/${customerId}/accounts`);
      expect(req.request.method).toBe('GET');
      req.flush(mockAccounts);
    });

    it('should handle error when fetching customer accounts', () => {
      const customerId = 999;

      service.getCustomerAccounts(customerId).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(404);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/customers/${customerId}/accounts`);
      req.flush('Customer not found', { status: 404, statusText: 'Not Found' });
    });
  });

  describe('getAccountBalance', () => {
    it('should fetch account balance', () => {
      const accountNumber = '12345';
      const mockBalanceResponse: BalanceResponse = {
        accountNumber: '12345',
        balance: 1500.00,
        accountType: 'SAVINGS' as AccountType
      };

      service.getAccountBalance(accountNumber).subscribe(response => {
        expect(response).toEqual(mockBalanceResponse);
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/balance`);
      expect(req.request.method).toBe('GET');
      req.flush(mockBalanceResponse);
    });

    it('should handle error when account not found', () => {
      const accountNumber = 'invalid';

      service.getAccountBalance(accountNumber).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(404);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/balance`);
      req.flush('Account not found', { status: 404, statusText: 'Not Found' });
    });
  });

  describe('getAccountInfo', () => {
    it('should fetch account information', () => {
      const accountNumber = '12345';
      const mockAccount: Account = {
        accountNumber: '12345',
        balance: 1500.00,
        accountType: 'SAVINGS' as AccountType,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-15T00:00:00Z',
        customerName: 'Test User'
      };

      service.getAccountInfo(accountNumber).subscribe(account => {
        expect(account).toEqual(mockAccount);
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/info`);
      expect(req.request.method).toBe('GET');
      req.flush(mockAccount);
    });
  });

  describe('deposit', () => {
    it('should make a deposit successfully', () => {
      const accountNumber = '12345';
      const transactionData: TransactionDto = {
        amount: 500.00,
        description: 'Salary deposit'
      };
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Deposit successful',
        accountNumber: '12345',
        newBalance: 2000.00,
        depositAmount: 500.00
      };

      service.deposit(accountNumber, transactionData).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/deposit`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(transactionData);
      req.flush(mockResponse);
    });

    it('should handle deposit error', () => {
      const accountNumber = '12345';
      const transactionData: TransactionDto = {
        amount: -100, // Invalid amount
        description: 'Invalid deposit'
      };

      service.deposit(accountNumber, transactionData).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/deposit`);
      req.flush('Invalid amount', { status: 400, statusText: 'Bad Request' });
    });
  });

  describe('withdraw', () => {
    it('should make a withdrawal successfully', () => {
      const accountNumber = '12345';
      const transactionData: TransactionDto = {
        amount: 200.00,
        description: 'ATM withdrawal'
      };
      const mockResponse: TransactionResponse = {
        success: true,
        message: 'Withdrawal successful',
        accountNumber: '12345',
        newBalance: 1300.00,
        withdrawalAmount: 200.00
      };

      service.withdraw(accountNumber, transactionData).subscribe(response => {
        expect(response).toEqual(mockResponse);
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/withdraw`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(transactionData);
      req.flush(mockResponse);
    });

    it('should handle insufficient funds error', () => {
      const accountNumber = '12345';
      const transactionData: TransactionDto = {
        amount: 10000.00, // More than available balance
        description: 'Large withdrawal'
      };

      service.withdraw(accountNumber, transactionData).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(`${baseUrl}/accounts/${accountNumber}/withdraw`);
      req.flush('Insufficient funds', { status: 400, statusText: 'Bad Request' });
    });
  });

  describe('getTransactionHistory', () => {
    it('should fetch transaction history with default limit', () => {
      const accountNumber = '12345';
      const mockTransactions: Transaction[] = [
        {
          id: 1,
          amount: 500.00,
          type: 'DEPOSIT' as TransactionType,
          description: 'Salary deposit',
          transactionDate: '2023-01-15T10:00:00Z',
          balanceAfter: 2000.00
        },
        {
          id: 2,
          amount: 200.00,
          type: 'WITHDRAWAL' as TransactionType,
          description: 'ATM withdrawal',
          transactionDate: '2023-01-14T15:30:00Z',
          balanceAfter: 1500.00
        }
      ];

      service.getTransactionHistory(accountNumber).subscribe(transactions => {
        expect(transactions).toEqual(mockTransactions);
        expect(transactions.length).toBe(2);
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions` &&
        request.params.get('limit') === '50'
      );
      expect(req.request.method).toBe('GET');
      req.flush(mockTransactions);
    });

    it('should fetch transaction history with custom limit', () => {
      const accountNumber = '12345';
      const limit = 10;
      const mockTransactions: Transaction[] = [
        {
          id: 1,
          amount: 500.00,
          type: 'DEPOSIT' as TransactionType,
          description: 'Salary deposit',
          transactionDate: '2023-01-15T10:00:00Z',
          balanceAfter: 2000.00
        }
      ];

      service.getTransactionHistory(accountNumber, limit).subscribe(transactions => {
        expect(transactions).toEqual(mockTransactions);
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions` &&
        request.params.get('limit') === '10'
      );
      expect(req.request.method).toBe('GET');
      req.flush(mockTransactions);
    });

    it('should handle error when fetching transaction history', () => {
      const accountNumber = 'invalid';

      service.getTransactionHistory(accountNumber).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(404);
        }
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions`
      );
      req.flush('Account not found', { status: 404, statusText: 'Not Found' });
    });
  });

  describe('getTransactionsByDateRange', () => {
    it('should fetch transactions by date range', () => {
      const accountNumber = '12345';
      const startDate = '2023-01-01';
      const endDate = '2023-01-31';
      const mockTransactions: Transaction[] = [
        {
          id: 1,
          amount: 500.00,
          type: 'DEPOSIT' as TransactionType,
          description: 'January deposit',
          transactionDate: '2023-01-15T10:00:00Z',
          balanceAfter: 2000.00
        },
        {
          id: 2,
          amount: 100.00,
          type: 'WITHDRAWAL' as TransactionType,
          description: 'January withdrawal',
          transactionDate: '2023-01-20T14:00:00Z',
          balanceAfter: 1900.00
        }
      ];

      service.getTransactionsByDateRange(accountNumber, startDate, endDate).subscribe(transactions => {
        expect(transactions).toEqual(mockTransactions);
        expect(transactions.length).toBe(2);
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions/date-range` &&
        request.params.get('startDate') === startDate &&
        request.params.get('endDate') === endDate
      );
      expect(req.request.method).toBe('GET');
      req.flush(mockTransactions);
    });

    it('should handle invalid date range error', () => {
      const accountNumber = '12345';
      const startDate = '2023-01-31'; // Start date after end date
      const endDate = '2023-01-01';

      service.getTransactionsByDateRange(accountNumber, startDate, endDate).subscribe({
        next: () => fail('Expected an error'),
        error: (error) => {
          expect(error.status).toBe(400);
        }
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions/date-range`
      );
      req.flush('Invalid date range', { status: 400, statusText: 'Bad Request' });
    });

    it('should return empty array for date range with no transactions', () => {
      const accountNumber = '12345';
      const startDate = '2022-01-01';
      const endDate = '2022-01-31';

      service.getTransactionsByDateRange(accountNumber, startDate, endDate).subscribe(transactions => {
        expect(transactions).toEqual([]);
        expect(transactions.length).toBe(0);
      });

      const req = httpMock.expectOne(request => 
        request.url === `${baseUrl}/accounts/${accountNumber}/transactions/date-range`
      );
      req.flush([]);
    });
  });
});