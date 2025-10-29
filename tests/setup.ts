// Configuração global para testes
import { jest } from '@jest/globals';

// Mock do console para evitar logs durante os testes
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
};

// Configuração de timeout para testes assíncronos
jest.setTimeout(10000);

// Mock global para setTimeout/setInterval para testes mais rápidos
global.setTimeout = jest.fn((callback: Function, delay: number) => {
  return callback();
}) as any;

global.setInterval = jest.fn((callback: Function, delay: number) => {
  return callback();
}) as any;
