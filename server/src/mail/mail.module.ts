import { Module } from '@nestjs/common';

import { MailService } from './mail.service';

/** Outbound email. Import wherever something needs to send a message. */
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
