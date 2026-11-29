// __tests__/setup.js
// Test environment setup

require('@testing-library/jest-dom');

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.NEXTAUTH_SECRET = 'test-secret-key';
process.env.DATABASE_TEST_URL = process.env.DATABASE_URL || 'postgresql://localhost:5432/avanti_test';
