import { randomInt, randomUUID } from 'node:crypto';

export interface TestUser {
  title: 'Mr' | 'Mrs';
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  day: string;
  month: string;
  year: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  state: string;
  city: string;
  zipcode: string;
  mobileNumber: string;
}

const FIRST_NAMES = ['Aarav', 'Maya', 'Liam', 'Sophia', 'Noah', 'Priya', 'Ethan', 'Elena'];
const LAST_NAMES = ['Patel', 'Johnson', 'Sharma', 'Williams', 'Brown', 'Gupta', 'Davis', 'Miller'];
const COMPANIES = ['Acme QA Labs', 'Playwright Works', 'Quality First Inc', 'TestStack Co', 'Apex Systems'];
const STREETS = ['Automation Way', 'Cypress Ave', 'Selenium Blvd', 'Testing Lane', 'Broadway'];
const STATES = ['California', 'Texas', 'New York', 'Washington', 'Colorado'];
const CITIES = ['San Francisco', 'Austin', 'Seattle', 'Denver', 'Boston'];
const COUNTRIES = [
  'India',
  'United States',
  'Canada',
  'Australia',
  'Israel',
  'New Zealand',
  'Singapore',
];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pickRandom<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length)];
}

export class TestDataGenerator {
  static generateId(): string {
    return randomUUID().replace(/-/g, '').slice(0, 8);
  }

  static generateFirstName(): string {
    return pickRandom(FIRST_NAMES);
  }

  static generateLastName(): string {
    return pickRandom(LAST_NAMES);
  }

  static generateFullName(): string {
    return `${this.generateFirstName()} ${this.generateLastName()}`;
  }

  static generateEmail(prefix = 'pw-test'): string {
    return `${prefix}-${Date.now()}-${this.generateId()}@example.com`.toLowerCase();
  }

  static generateInvalidEmail(): string {
    return `invalid-email-${this.generateId()}`;
  }

  static generatePassword(length = 12): string {
    const safeLength = Math.max(length, 8);
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%&*';
    const all = upper + lower + digits + symbols;

    const chars = [
      upper[randomInt(0, upper.length)],
      lower[randomInt(0, lower.length)],
      digits[randomInt(0, digits.length)],
      symbols[randomInt(0, symbols.length)],
    ];

    while (chars.length < safeLength) {
      chars.push(all[randomInt(0, all.length)]);
    }

    // Fisher-Yates shuffle so guaranteed character classes are not always first
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(0, i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
  }

  static generatePhoneNumber(): string {
    return String(randomInt(2000000000, 9999999999));
  }

  static generateZipcode(): string {
    return String(randomInt(10000, 99999));
  }

  static generateUser(): TestUser {
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();

    return {
      title: pickRandom(['Mr', 'Mrs'] as const),
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      email: this.generateEmail('pw-e2e'),
      password: this.generatePassword(),
      day: String(randomInt(1, 29)),
      month: pickRandom(MONTHS),
      year: String(randomInt(1975, 2003)),
      company: pickRandom(COMPANIES),
      address1: `${randomInt(100, 9999)} ${pickRandom(STREETS)}`,
      address2: `Suite ${randomInt(100, 999)}`,
      country: pickRandom(COUNTRIES),
      state: pickRandom(STATES),
      city: pickRandom(CITIES),
      zipcode: this.generateZipcode(),
      mobileNumber: this.generatePhoneNumber(),
    };
  }
}
