
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsIn,
  IsPhoneNumber,
} from 'class-validator';
import { Match } from './match.decorator.js';

export class SignupDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  username: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsIn([
    'Intern',
    'Junior Developer',
    'Software Developer',
    'Senior Developer',
    'Team Lead',
    'Project Manager',
    'HR Executive',
    'HR Manager',
    'UI/UX Designer',
    'QA Engineer',
    'DevOps Engineer',
  ])
  designation: string;

  @IsIn([
    'Technology',
    'HR',
    'Finance',
    'Marketing',
    'Sales',
    'Design',
  ])
  department: string;

 @IsPhoneNumber('IN', {
  message: 'Please enter a valid Indian phone number with country code, e.g. +919876543210',
})
phone: string;

  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/,
    {
      message:
        'Password must contain uppercase, lowercase, number and special character',
    },
  )
  password: string;

  @IsString()
  @IsNotEmpty()
  @Match('password', {
    message: 'Confirm password must match password',
  })
  confirmPassword!: string;
}
