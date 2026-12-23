import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { buildOpenApiDocument } from './openapi.spec-builder';

@Controller('docs')
export class OpenApiController {
  @Public()
  @Get('openapi.json')
  getOpenApiSpec() {
    return buildOpenApiDocument();
  }
}
