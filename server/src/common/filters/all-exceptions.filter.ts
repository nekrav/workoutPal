import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Central error handler.
 *
 * - JSON API routes get a consistent envelope
 *   `{ statusCode, error, message, timestamp, path }`. Crucially the HTTP
 *   status is preserved, which is the contract the mobile client relies on
 *   (409 → email taken, 401 → invalid credentials, etc).
 * - Admin panel routes (`/admin/*`, excluding the JSON API under `/v1`) get
 *   friendly behaviour: an expired/absent session redirects to the login page,
 *   anything else renders an error view.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const { message, error } = this.describe(exception, status);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}: ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const isAdminPage = request.path.startsWith('/admin');

    if (isAdminPage) {
      if (
        status === HttpStatus.UNAUTHORIZED ||
        status === HttpStatus.FORBIDDEN
      ) {
        response.redirect('/admin/login');
        return;
      }
      response.status(status).render('error', {
        layout: false,
        status,
        message,
      });
      return;
    }

    response.status(status).json({
      statusCode: status,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private describe(
    exception: unknown,
    status: number,
  ): { message: string | string[]; error: string } {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { message: res, error: exception.name };
      }
      const body = res as Record<string, any>;
      return {
        message: body.message ?? exception.message,
        error: body.error ?? exception.name,
      };
    }
    return {
      message:
        status >= 500
          ? 'Internal server error.'
          : ((exception as Error)?.message ?? 'Unexpected error.'),
      error: 'Error',
    };
  }
}
