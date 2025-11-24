import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

interface ThrottleConfig {
  limit: number;
  ttl: number; // time to live in seconds
}

const requestCounts = new Map<string, { count: number; resetTime: number }>();

@Injectable()
export class ThrottleGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const throttleConfig = this.reflector.get<ThrottleConfig>('throttle', context.getHandler());
    
    if (!throttleConfig) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const key = `${request.ip}-${request.route.path}`;
    const now = Date.now();
    
    const existing = requestCounts.get(key);
    
    if (!existing || now > existing.resetTime) {
      requestCounts.set(key, {
        count: 1,
        resetTime: now + (throttleConfig.ttl * 1000)
      });
      return true;
    }
    
    if (existing.count >= throttleConfig.limit) {
      throw new HttpException('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
    }
    
    existing.count++;
    return true;
  }
}