import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  async getProfile(@Request() req) {
    const user = await this.usersService.findById(req.user.userId);
    return { user };
  }

  @Put('country')
  async updateCountry(@Request() req, @Body('countryId') countryId: number) {
    const user = await this.usersService.updateCountry(req.user.userId, countryId);
    return { user };
  }
}