import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
  IsPositive,
} from 'class-validator';

export class CreateGroupConversationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(99)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  memberIds!: number[];
}