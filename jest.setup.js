// Simplified Jest setup for unit testing utilities

// Mock console.error to avoid noise in tests
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
};
