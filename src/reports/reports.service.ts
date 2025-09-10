import { Injectable } from '@nestjs/common';
import fs from 'fs';
import path from 'path';
import { performance } from 'perf_hooks';
import csv from 'csv-parser';

@Injectable()
export class ReportsService {
  private states = {
    prepareData: 'idle',
    accounts: 'idle',
    yearly: 'idle',
    fs: 'idle',
  };

  state(scope: string) {
    return this.states[scope] as string;
  }

  async handleReportGeneration(): Promise<void> {
    type Row = {
      account: string;
      debit?: string | number;
      credit?: string | number;
      date: string | Date;
    };
    this.states.prepareData = 'started';
    const start = performance.now();
    const tmpDir = 'tmp';
    const accountBalances: Record<string, number> = {};
    const cashByYear: Record<string, number> = {};
    const files: string[] = fs
      .readdirSync(tmpDir)
      .filter((file) => file.endsWith('.csv'));

    for (const file of files) {
      await new Promise<void>((resolve) => {
        fs.createReadStream(path.join(tmpDir, file))
          .pipe(csv(['date', 'account', 'description', 'debit', 'credit']))
          .on('data', (row: Row) => {
            const { account, debit, credit, date } = row;
            const year = new Date(date).getFullYear();
            const debitValue = Number(debit ?? 0);
            const creditValue = Number(credit ?? 0);

            if (!accountBalances[account]) {
              accountBalances[account] = 0;
            }

            if (!cashByYear[year]) {
              cashByYear[year] = 0;
            }

            const balance = debitValue - creditValue;

            accountBalances[account] += balance;
            cashByYear[year] += balance;
          })
          .once('end', resolve);
      });
    }

    this.states.prepareData = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;

    this.generateAccountReport(accountBalances);
    this.generateYearlyReport(cashByYear);
    this.generateFinancialStatementReport(accountBalances);
  }

  generateAccountReport(accountBalances: Record<string, number>) {
    this.states.accounts = 'started';
    const start = performance.now();
    const output = ['Account,Balance'];
    const outputFile = 'out/accounts.csv';
    for (const [account, balance] of Object.entries(accountBalances)) {
      output.push(`${account},${balance.toFixed(2)}`);
    }
    fs.writeFileSync(outputFile, output.join('\n'));
    this.states.accounts = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }

  generateYearlyReport(accountBalances: Record<string, number>) {
    this.states.yearly = 'started';
    const start = performance.now();
    const outputFile = 'out/yearly.csv';
    const output = ['Financial Year,Cash Balance'];
    Object.keys(accountBalances)
      .sort()
      .forEach((year) => {
        output.push(`${year},${accountBalances[year].toFixed(2)}`);
      });
    fs.writeFileSync(outputFile, output.join('\n'));
    this.states.yearly = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }

  generateFinancialStatementReport(accountBalances: Record<string, number>) {
    this.states.fs = 'started';
    const start = performance.now();
    const outputFile = 'out/fs.csv';
    const categories = {
      'Income Statement': {
        Revenues: ['Sales Revenue'],
        Expenses: [
          'Cost of Goods Sold',
          'Salaries Expense',
          'Rent Expense',
          'Utilities Expense',
          'Interest Expense',
          'Tax Expense',
        ],
      },
      'Balance Sheet': {
        Assets: [
          'Cash',
          'Accounts Receivable',
          'Inventory',
          'Fixed Assets',
          'Prepaid Expenses',
        ],
        Liabilities: [
          'Accounts Payable',
          'Loan Payable',
          'Sales Tax Payable',
          'Accrued Liabilities',
          'Unearned Revenue',
          'Dividends Payable',
        ],
        Equity: ['Common Stock', 'Retained Earnings'],
      },
    };

    const output: string[] = [];
    output.push('Basic Financial Statement');
    output.push('');
    output.push('Income Statement');
    let totalRevenue = 0;
    let totalExpenses = 0;
    for (const account of categories['Income Statement']['Revenues']) {
      const value = accountBalances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalRevenue += value;
    }
    for (const account of categories['Income Statement']['Expenses']) {
      const value = accountBalances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalExpenses += value;
    }
    output.push(`Net Income,${(totalRevenue - totalExpenses).toFixed(2)}`);
    output.push('');
    output.push('Balance Sheet');
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;
    output.push('Assets');
    for (const account of categories['Balance Sheet']['Assets']) {
      const value = accountBalances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalAssets += value;
    }
    output.push(`Total Assets,${totalAssets.toFixed(2)}`);
    output.push('');
    output.push('Liabilities');
    for (const account of categories['Balance Sheet']['Liabilities']) {
      const value = accountBalances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalLiabilities += value;
    }
    output.push(`Total Liabilities,${totalLiabilities.toFixed(2)}`);
    output.push('');
    output.push('Equity');
    for (const account of categories['Balance Sheet']['Equity']) {
      const value = accountBalances[account] || 0;
      output.push(`${account},${value.toFixed(2)}`);
      totalEquity += value;
    }
    output.push(
      `Retained Earnings (Net Income),${(totalRevenue - totalExpenses).toFixed(2)}`,
    );
    totalEquity += totalRevenue - totalExpenses;
    output.push(`Total Equity,${totalEquity.toFixed(2)}`);
    output.push('');
    output.push(
      `Assets = Liabilities + Equity, ${totalAssets.toFixed(2)} = ${(totalLiabilities + totalEquity).toFixed(2)}`,
    );
    fs.writeFileSync(outputFile, output.join('\n'));
    this.states.fs = `finished in ${((performance.now() - start) / 1000).toFixed(2)}`;
  }
}
