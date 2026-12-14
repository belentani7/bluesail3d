// src/test/basic.test.tsx — Basic test to verify test setup
// Personalizar: añadir tests reales del proyecto

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

describe('Test setup verification', () => {
  it('should have jest-dom matchers available', () => {
    const div = document.createElement('div');
    div.textContent = 'Hello';
    document.body.appendChild(div);
    expect(div).toHaveTextContent('Hello');
    expect(div).toBeInTheDocument();
  });

  it('should have vi mock functions', () => {
    const fn = vi.fn();
    fn('test');
    expect(fn).toHaveBeenCalledWith('test');
  });

  it('should have globals available', () => {
    expect(describe).toBeDefined();
    expect(it).toBeDefined();
    expect(expect).toBeDefined();
  });
});

describe('Environment checks', () => {
  it('should have ResizeObserver mock', () => {
    expect(global.ResizeObserver).toBeDefined();
  });

  it('should have IntersectionObserver mock', () => {
    expect(global.IntersectionObserver).toBeDefined();
  });

  it('should have matchMedia mock', () => {
    expect(window.matchMedia).toBeDefined();
  });

  it('should have requestAnimationFrame mock', () => {
    expect(global.requestAnimationFrame).toBeDefined();
  });

  it('should have crypto.randomUUID mock', () => {
    expect(global.crypto.randomUUID()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });
});