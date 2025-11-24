import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateProductWithImageDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsString()
  size: string;

  @IsNumber()
  categoryId: number;
}