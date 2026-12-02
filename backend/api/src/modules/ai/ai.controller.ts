import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service.js';
import { NaturalLanguageSearchDto } from './dto/ai.dto.js';

@ApiTags('ai-assistant')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('search')
  @ApiOperation({
    summary:
      'Natural-language mineral lot search (parses mineral, kg/t, grade %, verified)',
  })
  search(@Body() dto: NaturalLanguageSearchDto) {
    return this.aiService.naturalLanguageSearch(dto);
  }

  @Get('lots/:id/summary')
  @ApiOperation({
    summary: 'Generate a plain-language buyer journey summary for a lot passport',
  })
  getLotSummary(@Param('id') id: string) {
    return this.aiService.getLotJourneySummary(id);
  }

  @Get('lots/:id/compliance-assistant')
  @ApiOperation({
    summary:
      'Compliance assistant checklist showing what is still required before listing',
  })
  getComplianceAssistant(@Param('id') id: string) {
    return this.aiService.getLotComplianceAssistant(id);
  }

  @Get('auditor/risk-ranking')
  @ApiOperation({
    summary: 'Prioritized auditor risk ranking across all lots with explainable reasons',
  })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  getRiskRanking(@Query('limit') limit?: string) {
    return this.aiService.getAuditorRiskRanking(
      Math.min(100, Math.max(1, Number(limit) || 20)),
    );
  }
}
