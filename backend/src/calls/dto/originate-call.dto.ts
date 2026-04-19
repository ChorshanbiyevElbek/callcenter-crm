import { IsString, IsNotEmpty, Matches, IsOptional } from 'class-validator';

export class OriginateCallDto {
  @IsString()
  @IsNotEmpty({ message: 'Client number is required' })
  @Matches(/^[\d+\-() *.#]+$/, { message: 'Client number must be a valid phone number' })
  client_number: string;

  @IsString()
  @IsOptional()
  client_name?: string;

  @IsString()
  @IsOptional()
  call_result?: string;
}
