import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class NaturalLanguageSearchDto {
  @ApiProperty({
    example: '500 kg coltan verified grade 30%',
    description:
      'Plain-language mineral sourcing request parsed into structured filters',
  })
  @IsString()
  @MinLength(2)
  query: string;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
