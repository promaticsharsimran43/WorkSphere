import { IsInt, IsPositive } from 'class-validator';

export class CreateDirectConversationDto {
  @IsInt()
  @IsPositive()
  otherUserId!: number;
}
