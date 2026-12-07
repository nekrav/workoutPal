import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { HealthNuggetsService } from './health-nuggets.service';

@ApiTags('health-nuggets')
@Public()
@Controller('v1/health-nuggets')
export class HealthNuggetsController {
  constructor(private readonly nuggets: HealthNuggetsService) {}
  @Get()
  @ApiOperation({
    summary:
      'Up to three daily reviewed NLM wellness introductions; may be empty or stale.',
  })
  get() {
    return this.nuggets.getDaily();
  }
}
