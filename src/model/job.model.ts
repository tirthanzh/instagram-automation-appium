import { IsNumber, IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GetCommentPostDto {
  @ApiProperty({
    description: 'The URL of instagram post',
    example: 'https://www.instagram.com/p/DN4-JZ4AZAj/',
    format: 'uri',
  })
  @IsUrl({ require_protocol: true }, { message: 'link must be a valid URL' })
  link: string;

  @ApiPropertyOptional({
    description: 'number of priority',
    example: 0,
    type: Number,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  priority?: number = 0;

  @ApiPropertyOptional({
    description: 'number of scroll',
    example: 10,
    type: Number,
    default: 10,
  })
  @IsOptional()
  @IsNumber()
  scrool?: number = 10;
}

export class GetProfileDto {
  @ApiProperty({
    description: 'The usernam of instagram profile',
    example: 'prabowo',
  })
  @IsString()
  link: string;

  @ApiPropertyOptional({
    description: 'number of priority',
    example: 0,
    type: Number,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  priority?: number = 0;

  @ApiPropertyOptional({
    description: 'number of scroll',
    example: 10,
    type: Number,
    default: 10,
  })
  @IsOptional()
  @IsNumber()
  scrool?: number = 10;
}

export class OpenPostDto {
  @ApiProperty({
    description: 'The URL of instagram post',
    example: 'https://www.instagram.com/p/DN4-JZ4AZAj/',
    format: 'uri',
  })
  @IsUrl({ require_protocol: true }, { message: 'link must be a valid URL' })
  link: string;

  @ApiPropertyOptional({
    description: 'number of priority',
    example: 0,
    type: Number,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  priority?: number = 0;
}
