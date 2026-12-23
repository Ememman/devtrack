import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from './openapi.spec-builder';

describe('OpenAPI 3.1 spec builder', () => {
  it('generates a valid OpenAPI 3.1.0 document covering auth, health, sync, wrapped, and step-up headers', () => {
    const doc = buildOpenApiDocument();
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.components.securitySchemes).toHaveProperty('bearerAuth');
    expect(doc.components.securitySchemes).toHaveProperty('deviceToken');
    expect(doc.components.securitySchemes).toHaveProperty('stepUpPassword');
    expect(doc.components.securitySchemes).toHaveProperty('stepUpTotp');
    expect(doc.paths).toHaveProperty('/health/ready');
    expect(doc.paths).toHaveProperty('/desktop/sync');
    expect(doc.paths).toHaveProperty('/settings/export');
    expect(doc.paths).toHaveProperty('/settings/account');
  });
});
